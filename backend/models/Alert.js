const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    alertId: {
      type: String,
      trim: true,
    },
    alertType: {
      type: String,
      required: true,
      trim: true,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    acknowledged: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

alertSchema.index({ severity: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
