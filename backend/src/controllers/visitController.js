import Visit from '../models/Visit.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import { createNotification } from '../services/notificationService.js';
import { isValidObjectId, stripHtml } from '../utils/sanitize.js';

export const createVisit = async (req, res, next) => {
  try {
    if (req.user.role !== 'tenant') {
      return res.status(403).json({ message: 'Only tenants can schedule property visits' });
    }

    const { listingId, scheduledDate, slotLabel, notes } = req.body;
    if (!isValidObjectId(listingId) || !scheduledDate || !slotLabel) {
      return res.status(400).json({ message: 'Listing, date, and time slot are required' });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    let hostId = listing.landlordId;
    if (!hostId && (listing.isDemo || listing.sourceType === 'demo')) {
      const adminUser = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 }).select('_id');
      if (adminUser) hostId = adminUser._id;
    }

    if (!hostId) {
      return res.status(400).json({
        message: 'Direct visit scheduling is not supported for this external listing.',
      });
    }
    if (listing.status !== 'active') {
      return res.status(400).json({ message: 'This property is not currently accepting visits.' });
    }

    // Parse IST slot into UTC Date
    const scheduledAt = new Date(`${scheduledDate}T${slotLabel}:00+05:30`);
    if (Number.isNaN(scheduledAt.getTime())) {
      return res.status(400).json({ message: 'Invalid visit date or time slot' });
    }
    if (scheduledAt.getTime() < Date.now() - 60 * 1000) {
      return res.status(400).json({ message: 'Please choose a future date and time' });
    }

    // Double-booking guard
    const conflict = await Visit.findOne({
      listingId: listing._id,
      scheduledAt,
      status: { $in: ['pending', 'confirmed'] },
    });
    if (conflict) {
      return res.status(409).json({
        message: 'That time slot is already requested or booked. Please select another slot.',
      });
    }

    const visit = await Visit.create({
      listingId: listing._id,
      tenantId: req.userId,
      landlordId: hostId,
      scheduledAt,
      slotLabel,
      notes: stripHtml(notes || '').slice(0, 500),
      status: 'pending',
    });

    await createNotification({
      userId: hostId,
      type: 'visit_request',
      title: `New visit request for ${listing.title}`,
      body: `${req.user.name} requested a visit on ${scheduledDate} at ${slotLabel} IST.`,
      link: '/dashboard?tab=visits',
      metadata: { visitId: visit._id, listingId: listing._id },
    });

    const populated = await Visit.findById(visit._id)
      .populate('listingId', 'title city locality images rent')
      .populate('tenantId', 'name email phone')
      .populate('landlordId', 'name phone');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

export const getMyVisits = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'landlord'
        ? { landlordId: req.userId }
        : req.user.role === 'admin'
          ? {}
          : { tenantId: req.userId };

    const visits = await Visit.find(filter)
      .populate('listingId', 'title city locality images rent sourceType')
      .populate('tenantId', 'name email phone')
      .populate('landlordId', 'name email phone')
      .sort({ scheduledAt: -1 })
      .limit(100);

    res.json(visits);
  } catch (err) {
    next(err);
  }
};

export const updateVisitStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid visit ID' });
    }

    const { status, landlordNote, proposedTime } = req.body;
    const visit = await Visit.findById(req.params.id).populate('listingId', 'title');
    if (!visit) return res.status(404).json({ message: 'Visit not found' });

    const isTenant = visit.tenantId.toString() === req.userId;
    const isLandlord = visit.landlordId.toString() === req.userId;
    if (!isTenant && !isLandlord) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (isTenant && !['cancelled'].includes(status)) {
      return res.status(403).json({ message: 'Tenants can only cancel their visits' });
    }
    if (isLandlord && !['confirmed', 'rejected', 'rescheduled', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status update' });
    }

    visit.status = status;
    if (landlordNote) visit.landlordNote = stripHtml(landlordNote).slice(0, 500);
    if (status === 'rescheduled' && proposedTime) {
      const dt = new Date(proposedTime);
      if (!Number.isNaN(dt.getTime())) visit.proposedTime = dt;
    }

    await visit.save();

    const notifyTarget = isTenant ? visit.landlordId : visit.tenantId;
    const notifTypeMap = {
      confirmed: 'visit_confirmed',
      rejected: 'visit_rejected',
      rescheduled: 'visit_rescheduled',
      cancelled: 'visit_cancelled',
    };
    if (notifTypeMap[status]) {
      await createNotification({
        userId: notifyTarget,
        type: notifTypeMap[status],
        title: `Visit ${status}: ${visit.listingId?.title || 'Property'}`,
        body: landlordNote || `Your scheduled visit status has been updated to ${status}.`,
        link: '/dashboard?tab=visits',
        metadata: { visitId: visit._id, status },
      });
    }

    res.json(visit);
  } catch (err) {
    next(err);
  }
};
