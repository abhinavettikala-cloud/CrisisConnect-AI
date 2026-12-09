const mongoose = require('mongoose');

const agentLogSchema = new mongoose.Schema({
  agentName: {
    type: String,
    required: true,
    trim: true,
  },
  workflowRunId: {
    type: String,
    default: null,
    index: true,
  },
  task: {
    type: String,
    required: true,
  },
  input: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  output: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  status: {
    type: String,
    enum: ['success', 'failed', 'skipped', 'partial'],
    required: true,
  },
  error: {
    type: String,
    default: null,
  },
  durationMs: {
    type: Number,
    default: 0,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

agentLogSchema.index({ agentName: 1, timestamp: -1 });

module.exports = mongoose.model('AgentLog', agentLogSchema);
