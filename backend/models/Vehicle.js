const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    vehicleName: {
      type: String,
      trim: true,
      default: '',
    },
    vehicleType: {
      type: String,
      required: true,
      trim: true,
    },
    driverName: {
      type: String,
      required: true,
      trim: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      default: null,
    },
    currentLocation: {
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
          message: 'Vehicle coordinates must be [longitude, latitude]',
        },
      },
    },
    locationSource: {
      type: String,
      enum: ['simulated', 'gps'],
      default: 'gps',
    },
    locationUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    currentLoad: {
      type: Number,
      default: 0,
      min: 0,
    },
    fuelStatus: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    availability: {
      type: String,
      enum: ['Available', 'Assigned', 'On the Way', 'Maintenance'],
      default: 'Available',
    },
    assignedDelivery: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Delivery',
      default: null,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

vehicleSchema.virtual('remainingCapacity').get(function getRemainingCapacity() {
  return Math.max(0, (this.capacity || 0) - (this.currentLoad || 0));
});

vehicleSchema.pre('validate', function validateVehicleLoad(next) {
  if (this.currentLoad < 0) {
    return next(new Error('Vehicle currentLoad cannot be negative.'));
  }
  if (this.currentLoad > this.capacity) {
    return next(new Error('Vehicle currentLoad cannot exceed capacity.'));
  }
  return next();
});

vehicleSchema.index({ currentLocation: '2dsphere' });

module.exports = mongoose.model('Vehicle', vehicleSchema);
