const mongoose = require('mongoose');

// Individual student meal attendance record
const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner'],
      required: [true, 'Meal type is required'],
    },
    status: {
      type: String,
      enum: ['coming', 'not-coming', 'not-submitted'],
      default: 'not-submitted',
    },
    submittedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Ensure one record per student per date per meal
attendanceSchema.index({ student: 1, date: 1, mealType: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
