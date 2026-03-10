const User = require('../models/User');
const Warning = require('../models/Warning');
const Attendance = require('../models/Attendance');
const Feedback = require('../models/Feedback');

// @desc    Get all students
// @route   GET /api/users/students
const getStudents = async (req, res, next) => {
  try {
    const { search, mealPlan, isActive, page = 1, limit = 20 } = req.query;
    const query = { role: 'student' };

    if (mealPlan) query.mealPlan = mealPlan;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [students, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      User.countDocuments(query),
    ]);

    res.json({ students, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

// @desc    Get a single student by ID
// @route   GET /api/users/students/:id
const getStudentById = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' }).select('-password');
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) { next(error); }
};

// @desc    Update student (admin)
// @route   PUT /api/users/students/:id
const updateStudent = async (req, res, next) => {
  try {
    const { name, email, mealPlan, isActive, warningCount, points } = req.body;
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    if (name !== undefined) student.name = name;
    if (email !== undefined) student.email = email;
    if (mealPlan !== undefined) student.mealPlan = mealPlan;
    if (isActive !== undefined) student.isActive = isActive;
    if (warningCount !== undefined) student.warningCount = warningCount;
    if (points !== undefined) student.points = points;

    const updated = await student.save();
    res.json(updated);
  } catch (error) { next(error); }
};

// @desc    Deactivate / reactivate a student
// @route   PUT /api/users/students/:id/status
const setStudentStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { isActive },
      { new: true, select: '-password' }
    );
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) { next(error); }
};

// @desc    Get students with warnings
// @route   GET /api/users/students/warnings
const getStudentsWithWarnings = async (req, res, next) => {
  try {
    const { minWarnings = 1 } = req.query;
    const students = await User.find({ role: 'student', warningCount: { $gte: parseInt(minWarnings) } })
      .select('-password')
      .sort({ warningCount: -1 });
    res.json(students);
  } catch (error) { next(error); }
};

// @desc    Get leaderboard ranked by points
// @route   GET /api/users/leaderboard
const getLeaderboard = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;
    const students = await User.find({ role: 'student', isActive: true })
      .select('name rollNumber warningCount points mealPlan joinDate')
      .sort({ points: -1, warningCount: 1 })
      .limit(Number(limit));

    const leaderboard = students.map((s, index) => ({
      rank: index + 1,
      _id: s._id,
      name: s.name,
      rollNumber: s.rollNumber,
      mealPlan: s.mealPlan,
      points: s.points,
      warningCount: s.warningCount,
      status:
        s.warningCount === 0 && s.points >= 90
          ? 'excellent'
          : s.warningCount <= 2
          ? 'good'
          : 'fair',
    }));

    res.json(leaderboard);
  } catch (error) { next(error); }
};

// @desc    Get logged-in student's own rank on the leaderboard
// @route   GET /api/users/leaderboard/me
const getMyRank = async (req, res, next) => {
  try {
    const me = await User.findById(req.user._id).select('name rollNumber points warningCount');
    if (!me) return res.status(404).json({ message: 'User not found' });

    const rank = await User.countDocuments({
      role: 'student',
      isActive: true,
      $or: [
        { points: { $gt: me.points } },
        { points: me.points, warningCount: { $lt: me.warningCount } },
      ],
    });

    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });

    res.json({
      rank: rank + 1,
      totalStudents,
      points: me.points,
      warningCount: me.warningCount,
      percentile: parseFloat((((totalStudents - rank) / totalStudents) * 100).toFixed(1)),
    });
  } catch (error) { next(error); }
};

// @desc    Get all managers
// @route   GET /api/users/managers
const getManagers = async (req, res, next) => {
  try {
    const managers = await User.find({ role: 'manager' }).select('-password');
    res.json(managers);
  } catch (error) { next(error); }
};

// @desc    Create a manager account (admin only)
// @route   POST /api/users/managers
const createManager = async (req, res, next) => {
  try {
    const { name, email, password, messName } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already in use' });

    const manager = await User.create({ name, email, password, role: 'manager', messName });
    res.status(201).json({
      _id: manager._id,
      name: manager.name,
      email: manager.email,
      role: manager.role,
      messName: manager.messName,
    });
  } catch (error) { next(error); }
};

// @desc    Get a student's full profile with stats
// @route   GET /api/users/students/:id/profile
const getStudentProfile = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' }).select('-password');
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [warnings, attendanceStats, feedbackStats] = await Promise.all([
      Warning.find({ student: req.params.id }).sort({ createdAt: -1 }).limit(10),
      Attendance.aggregate([
        { $match: { student: student._id, date: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            coming: { $sum: { $cond: [{ $eq: ['$status', 'coming'] }, 1, 0] } },
          },
        },
      ]),
      Feedback.aggregate([
        { $match: { student: student._id } },
        { $group: { _id: null, count: { $sum: 1 }, avgRating: { $avg: '$rating' } } },
      ]),
    ]);

    res.json({
      student,
      stats: {
        attendance: attendanceStats[0] || { total: 0, coming: 0 },
        feedback: feedbackStats[0] || { count: 0, avgRating: 0 },
        warningCount: student.warningCount,
      },
      recentWarnings: warnings,
    });
  } catch (error) { next(error); }
};

module.exports = {
  getStudents, getStudentById, updateStudent, setStudentStatus,
  getStudentsWithWarnings,
  getLeaderboard, getMyRank,
  getManagers, createManager,
  getStudentProfile,
};
