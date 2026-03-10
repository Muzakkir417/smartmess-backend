const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner'],
      required: [true, 'Meal type is required'],
    },
    items: {
      type: [String],
      required: [true, 'Menu items are required'],
      validate: [(arr) => arr.length > 0, 'At least one menu item is required'],
    },
    cuisine: {
      type: String,
      trim: true,
      default: 'Indian',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// One menu per meal type per date
menuSchema.index({ date: 1, mealType: 1 }, { unique: true });

module.exports = mongoose.model('Menu', menuSchema);
