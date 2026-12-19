import mongoose from 'mongoose';

const savedSearchSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    filters: { type: mongoose.Schema.Types.Mixed, required: true },
    priceAlertEnabled: { type: Boolean, default: true },
    lastNotifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

savedSearchSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('SavedSearch', savedSearchSchema);
