const mongoose = require('mongoose');

const warningSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['excessive-waste', 'poor-attendance', 'behavioral', 'policy-violation', 'other'],
      default: 'other',
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    resolvedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

warningSchema.index({ student: 1 });
warningSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Warning', warningSchema);
