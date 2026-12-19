import mongoose from 'mongoose';

const ingestionLogSchema = new mongoose.Schema(
  {
    sourceName: { type: String, required: true },
    adapterType: {
      type: String,
      enum: ['csv', 'json', 'demo', 'external_api'],
      required: true,
    },
    trigger: {
      type: String,
      enum: ['manual', 'scheduled', 'cli'],
      default: 'manual',
    },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['running', 'success', 'partial', 'failed'],
      default: 'running',
    },
    fetched: { type: Number, default: 0 },
    created: { type: Number, default: 0 },
    updated: { type: Number, default: 0 },
    duplicates: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    staleMarked: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    errorMessages: [{ type: String }],
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ingestionLogSchema.index({ startedAt: -1 });
ingestionLogSchema.index({ sourceName: 1, startedAt: -1 });

export default mongoose.model('IngestionLog', ingestionLogSchema);
