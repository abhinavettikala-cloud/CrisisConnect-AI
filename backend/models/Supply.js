const mongoose = require('mongoose');

const supplySchema = new mongoose.Schema(
  {
    supplyId: {
      type: String,
      trim: true,
    },
    supplyName: {
      type: String,
      required: [true, 'Supply name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['food', 'water', 'medicine', 'first-aid', 'blankets', 'equipment'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative'],
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Reserved quantity cannot be negative'],
    },
    distributedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Distributed quantity cannot be negative'],
    },
    unit: {
      type: String,
      required: true,
      default: 'units',
      trim: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
    },
    minThreshold: {
      type: Number,
      default: 100,
      min: 0,
    },
    expiryDate: {
      type: Date,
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

supplySchema.virtual('availableQuantity').get(function getAvailable() {
  return Math.max(0, (this.quantity || 0) - (this.reservedQuantity || 0) - (this.distributedQuantity || 0));
});

supplySchema.pre('validate', function validateStockInvariant(next) {
  if (this.quantity < 0 || this.reservedQuantity < 0 || this.distributedQuantity < 0) {
    return next(new Error('Supply quantities cannot be negative.'));
  }
  if (this.reservedQuantity + this.distributedQuantity > this.quantity) {
    return next(new Error('reservedQuantity + distributedQuantity cannot exceed total quantity.'));
  }
  return next();
});

supplySchema.index({ warehouseId: 1, category: 1 });

module.exports = mongoose.model('Supply', supplySchema);
