import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reason: {
      type: String,
      enum: ['fake_listing', 'incorrect_price', 'already_rented', 'scam', 'duplicate', 'other'],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['open', 'reviewing', 'resolved', 'dismissed'],
      default: 'open',
    },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNote: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ listingId: 1 });

export default mongoose.model('Report', reportSchema);
