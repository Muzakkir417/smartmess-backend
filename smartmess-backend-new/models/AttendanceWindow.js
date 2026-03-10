const mongoose = require('mongoose');

// Managers open a window for each meal; students can only submit during an open window
const attendanceWindowSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner'],
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'closed',
    },
    openedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    openedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
    deadline: {
      type: Date, // optional cutoff time for student submissions
    },
  },
  { timestamps: true }
);

attendanceWindowSchema.index({ date: 1, mealType: 1 }, { unique: true });

module.exports = mongoose.model('AttendanceWindow', attendanceWindowSchema);
