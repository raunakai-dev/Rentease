import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'message',
        'visit_request',
        'visit_confirmed',
        'visit_rejected',
        'visit_rescheduled',
        'visit_cancelled',
        'price_drop',
        'availability_change',
        'saved_search_match',
        'listing_approved',
        'listing_rejected',
        'system',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, default: '/dashboard' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    dedupeKey: { type: String, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupeKey: 1 }, { sparse: true });

export default mongoose.model('Notification', notificationSchema);
