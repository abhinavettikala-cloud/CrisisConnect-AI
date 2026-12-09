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

const emergencySchema = new mongoose.Schema(
  {
    emergencyId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      trim: true,
    },
    disasterType: {
      type: String,
      enum: ['flood', 'earthquake', 'cyclone', 'landslide', 'other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      name: { type: String, required: true, trim: true },
      region: { type: String, trim: true, default: '' },
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Location coordinates must be [longitude, latitude]',
        },
      },
    },
    affectedPopulation: {
      type: Number,
      required: true,
      min: 0,
    },
    requiredSupplies: {
      type: [requiredSupplySchema],
      default: [],
    },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Medium',
    },
    severityScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 50,
    },
    weatherConditions: {
      source: { type: String, default: null },
      fetchedAt: { type: Date, default: null },
      available: { type: Boolean, default: false },
      riskLevel: { type: String, default: null },
      rainfallMmHr: { type: Number, default: null },
      windKmh: { type: Number, default: null },
      temperatureC: { type: Number, default: null },
      summary: { type: String, default: null },
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed', 'Cancelled'],
      default: 'Pending',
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

emergencySchema.index({ location: '2dsphere' });
emergencySchema.index({ status: 1, priority: 1 });

module.exports = mongoose.model('Emergency', emergencySchema);
