const mongoose = require('mongoose');

const deliverySupplySchema = new mongoose.Schema(
  {
    supplyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supply',
      required: true,
    },
    category: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    by: { type: String, default: 'system' },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    deliveryId: {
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
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
    },
    destination: {
      name: { type: String, required: true },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    supplies: {
      type: [deliverySupplySchema],
      required: true,
    },
    route: {
      distanceKm: { type: Number, default: 0 },
      durationMin: { type: Number, default: 0 },
      geometry: { type: mongoose.Schema.Types.Mixed, default: null },
      verified: { type: Boolean, default: false },
      hazardDataAvailable: { type: Boolean, default: false },
      estimated: { type: Boolean, default: false },
      notes: { type: String, default: '' },
      alternatives: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    estimatedArrival: {
      type: Date,
      default: null,
    },
    deliveryStatus: {
      type: String,
      enum: ['Planned', 'Approved', 'Dispatched', 'In Transit', 'Delivered', 'Cancelled', 'Failed'],
      default: 'Planned',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    progressPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

deliverySchema.index({ reliefRequestId: 1, deliveryStatus: 1 });

module.exports = mongoose.model('Delivery', deliverySchema);
