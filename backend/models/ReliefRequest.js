const mongoose = require('mongoose');

const requiredSupplySchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['food', 'water', 'medicine', 'first-aid', 'blankets', 'equipment'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const reliefRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    emergencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Emergency',
      default: null,
    },
    location: {
      name: { type: String, required: true, trim: true },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    disasterType: {
      type: String,
      enum: ['flood', 'earthquake', 'cyclone', 'landslide', 'other'],
      required: true,
    },
    requiredSupplies: {
      type: [requiredSupplySchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one required supply item must be specified.',
      },
    },
    affectedPeople: {
      type: Number,
      required: true,
      min: 1,
    },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Pending', 'Planned', 'Approved', 'In Progress', 'Completed', 'Rejected', 'Failed'],
      default: 'Pending',
    },
    assignedWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      default: null,
    },
    assignedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    aiPlan: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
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

reliefRequestSchema.index({ status: 1, priority: 1 });

module.exports = mongoose.model('ReliefRequest', reliefRequestSchema);
