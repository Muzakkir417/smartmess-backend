const mongoose = require('mongoose');

const foodWasteSchema = new mongoose.Schema(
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
    wasteInKg: {
      type: Number,
      required: [true, 'Waste amount is required'],
      min: 0,
    },
    studentCount: {
      type: Number,
      required: [true, 'Student count is required'],
      min: 0,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Virtual: compute status based on waste per student
foodWasteSchema.virtual('status').get(function () {
  if (this.studentCount === 0) return 'moderate';
  const perStudent = this.wasteInKg / this.studentCount;
  if (perStudent < 0.05) return 'good';
  if (perStudent < 0.1) return 'moderate';
  return 'high';
});

foodWasteSchema.set('toJSON', { virtuals: true });
foodWasteSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('FoodWaste', foodWasteSchema);
