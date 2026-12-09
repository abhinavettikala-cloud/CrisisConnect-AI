const mongoose = require('mongoose');

const workflowStepSchema = new mongoose.Schema(
  {
    agentName: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'running', 'success', 'failed', 'skipped', 'partial'],
      default: 'pending',
    },
    durationMs: { type: Number, default: 0 },
    summary: { type: String, default: '' },
    warnings: { type: [String], default: [] },
    error: { type: String, default: null },
  },
  { _id: false }
);

const workflowRunSchema = new mongoose.Schema(
  {
    workflowRunId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    reliefRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefRequest',
      required: true,
    },
    status: {
      type: String,
      enum: ['running', 'awaiting_approval', 'approved', 'failed', 'completed'],
      default: 'running',
    },
    steps: {
      type: [workflowStepSchema],
      default: [],
    },
    plan: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    failureReason: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

workflowRunSchema.index({ reliefRequestId: 1, createdAt: -1 });

module.exports = mongoose.model('WorkflowRun', workflowRunSchema);
