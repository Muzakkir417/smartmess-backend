const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'manager', 'admin'],
      default: 'student',
    },
    rollNumber: {
      type: String,
      unique: true,
      sparse: true, // only required for students
    },
    mealPlan: {
      type: String,
      enum: ['standard', 'premium'],
      default: 'standard',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    warningCount: {
      type: Number,
      default: 0,
    },
    points: {
      type: Number,
      default: 100, // students start with 100 points
    },
    messName: {
      type: String,
      trim: true,
      default: 'Main Mess', // for managers
    },
    joinDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
