import mongoose from 'mongoose';

const visitSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    scheduledAt: {
      type: Date, // stored in UTC
      required: true,
    },
    slotLabel: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'rescheduled', 'cancelled', 'completed'],
      default: 'pending',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    proposedTime: {
      type: Date,
      default: null,
    },
    landlordNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

// Prevent duplicate active bookings for the same listing and time slot
visitSchema.index(
  { listingId: 1, scheduledAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } },
  }
);
visitSchema.index({ tenantId: 1, scheduledAt: -1 });
visitSchema.index({ landlordId: 1, scheduledAt: -1 });

export default mongoose.model('Visit', visitSchema);
