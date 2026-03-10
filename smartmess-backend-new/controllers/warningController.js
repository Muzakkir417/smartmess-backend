const Warning = require('../models/Warning');
const User = require('../models/User');

// @desc    Issue a warning to a student
// @route   POST /api/warnings
// @access  Manager, Admin
const issueWarning = async (req, res, next) => {
  try {
    const { studentId, reason, category } = req.body;

    const student = await User.findOne({ _id: studentId, role: 'student' });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const warning = await Warning.create({
      student: studentId,
      reason,
      category: category || 'other',
      issuedBy: req.user._id,
    });

    // Increment warning count and deduct points on the student
    student.warningCount += 1;
    student.points = Math.max(0, student.points - 10);
    await student.save();

    await warning.populate([
      { path: 'student', select: 'name rollNumber email warningCount points' },
      { path: 'issuedBy', select: 'name role' },
    ]);

    res.status(201).json(warning);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all warnings (optionally filtered by student)
// @route   GET /api/warnings
// @access  Admin, Manager
const getAllWarnings = async (req, res, next) => {
  try {
    const { studentId, category, resolved, page = 1, limit = 20 } = req.query;
    const query = {};

    if (studentId) query.student = studentId;
    if (category) query.category = category;
    if (resolved !== undefined) query.resolved = resolved === 'true';

    const total = await Warning.countDocuments(query);
    const warnings = await Warning.find(query)
      .populate('student', 'name rollNumber email warningCount')
      .populate('issuedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ warnings, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get warnings for a specific student
// @route   GET /api/warnings/student/:id
// @access  Admin, Manager
const getStudentWarnings = async (req, res, next) => {
  try {
    const warnings = await Warning.find({ student: req.params.id })
      .populate('issuedBy', 'name role')
      .sort({ createdAt: -1 });

    const student = await User.findById(req.params.id).select('name rollNumber warningCount points');
    if (!student) return res.status(404).json({ message: 'Student not found' });

    res.json({ student, warnings });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my own warnings (student view)
// @route   GET /api/warnings/my
// @access  Student
const getMyWarnings = async (req, res, next) => {
  try {
    const warnings = await Warning.find({ student: req.user._id })
      .populate('issuedBy', 'name role')
      .sort({ createdAt: -1 });

    res.json(warnings);
  } catch (error) {
    next(error);
  }
};

// @desc    Resolve a warning
// @route   PUT /api/warnings/:id/resolve
// @access  Admin
const resolveWarning = async (req, res, next) => {
  try {
    const warning = await Warning.findById(req.params.id);
    if (!warning) return res.status(404).json({ message: 'Warning not found' });

    warning.resolved = true;
    warning.resolvedAt = new Date();
    await warning.save();

    // Restore 5 points on resolve
    await User.findByIdAndUpdate(warning.student, {
      $inc: { points: 5 },
    });

    res.json(warning);
  } catch (error) {
    next(error);
  }
};

// @desc    Get warning statistics (for admin dashboard)
// @route   GET /api/warnings/stats
// @access  Admin
const getWarningStats = async (req, res, next) => {
  try {
    const totalWarnings = await Warning.countDocuments();
    const unresolvedWarnings = await Warning.countDocuments({ resolved: false });
    const highRiskStudents = await User.countDocuments({ role: 'student', warningCount: { $gte: 5 } });
    const studentsWithWarnings = await User.countDocuments({ role: 'student', warningCount: { $gt: 0 } });

    // Warnings by category
    const byCategory = await Warning.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Warnings issued this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const thisMonthWarnings = await Warning.countDocuments({ createdAt: { $gte: startOfMonth } });

    res.json({
      totalWarnings,
      unresolvedWarnings,
      highRiskStudents,
      studentsWithWarnings,
      thisMonthWarnings,
      byCategory,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  issueWarning,
  getAllWarnings,
  getStudentWarnings,
  getMyWarnings,
  resolveWarning,
  getWarningStats,
};
