const Attendance = require('../models/Attendance');
const AttendanceWindow = require('../models/AttendanceWindow');
const User = require('../models/User');

// ─── STUDENT ROUTES ───────────────────────────────────────────────────────────

const submitAttendance = async (req, res, next) => {
  try {
    const { date, mealType, status } = req.body;
    if (!['coming', 'not-coming'].includes(status)) {
      return res.status(400).json({ message: 'Status must be "coming" or "not-coming"' });
    }
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const window = await AttendanceWindow.findOne({ date: targetDate, mealType });
    if (window && window.status === 'closed') {
      return res.status(400).json({ message: 'Attendance window is closed for this meal' });
    }

    const attendance = await Attendance.findOneAndUpdate(
      { student: req.user._id, date: targetDate, mealType },
      { status, submittedAt: new Date() },
      { upsert: true, new: true, runValidators: true }
    ).populate('student', 'name rollNumber');

    res.status(201).json(attendance);
  } catch (error) { next(error); }
};

const getMyAttendance = async (req, res, next) => {
  try {
    const { startDate, endDate, mealType } = req.query;
    const query = { student: req.user._id };
    if (mealType) query.mealType = mealType;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    const records = await Attendance.find(query).sort({ date: -1, mealType: 1 });
    res.json(records);
  } catch (error) { next(error); }
};

const getMyStats = async (req, res, next) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));
    since.setHours(0, 0, 0, 0);

    const all = await Attendance.find({ student: req.user._id, date: { $gte: since } });
    const total = all.length;
    const coming = all.filter((r) => r.status === 'coming').length;

    const byMeal = ['breakfast', 'lunch', 'dinner'].map((meal) => {
      const mealRecords = all.filter((r) => r.mealType === meal);
      const mealComing = mealRecords.filter((r) => r.status === 'coming').length;
      return {
        mealType: meal,
        total: mealRecords.length,
        coming: mealComing,
        rate: mealRecords.length > 0 ? parseFloat(((mealComing / mealRecords.length) * 100).toFixed(1)) : 0,
      };
    });

    res.json({
      period: parseInt(days),
      total, coming,
      notComing: total - coming,
      attendanceRate: total > 0 ? parseFloat(((coming / total) * 100).toFixed(1)) : 0,
      byMeal,
    });
  } catch (error) { next(error); }
};

// ─── MANAGER ROUTES ───────────────────────────────────────────────────────────

const openWindow = async (req, res, next) => {
  try {
    const { date, mealType, deadline } = req.body;
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const window = await AttendanceWindow.findOneAndUpdate(
      { date: targetDate, mealType },
      { status: 'open', openedBy: req.user._id, openedAt: new Date(), closedAt: null, deadline: deadline ? new Date(deadline) : undefined },
      { upsert: true, new: true }
    );
    res.json(window);
  } catch (error) { next(error); }
};

const closeWindow = async (req, res, next) => {
  try {
    const { date, mealType } = req.body;
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const window = await AttendanceWindow.findOneAndUpdate(
      { date: targetDate, mealType },
      { status: 'closed', closedAt: new Date() },
      { new: true }
    );
    if (!window) return res.status(404).json({ message: 'Attendance window not found' });
    res.json(window);
  } catch (error) { next(error); }
};

const getWindows = async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const windows = await AttendanceWindow.find({ date: { $gte: targetDate, $lt: nextDay } })
      .populate('openedBy', 'name');

    const meals = ['breakfast', 'lunch', 'dinner'];
    const result = meals.map((meal) => {
      return windows.find((w) => w.mealType === meal) || { mealType: meal, status: 'closed', date: targetDate };
    });
    res.json(result);
  } catch (error) { next(error); }
};

const getAttendanceSummary = async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });

    const summary = await Attendance.aggregate([
      { $match: { date: { $gte: targetDate, $lt: nextDay } } },
      {
        $group: {
          _id: '$mealType',
          comingCount: { $sum: { $cond: [{ $eq: ['$status', 'coming'] }, 1, 0] } },
          notComingCount: { $sum: { $cond: [{ $eq: ['$status', 'not-coming'] }, 1, 0] } },
          submittedCount: { $sum: 1 },
        },
      },
    ]);

    const result = ['breakfast', 'lunch', 'dinner'].map((meal) => {
      const found = summary.find((s) => s._id === meal) || { comingCount: 0, notComingCount: 0, submittedCount: 0 };
      return {
        mealType: meal,
        comingCount: found.comingCount,
        notComingCount: found.notComingCount,
        notSubmittedCount: totalStudents - found.submittedCount,
        totalStudents,
        attendanceRate: totalStudents > 0 ? parseFloat(((found.comingCount / totalStudents) * 100).toFixed(1)) : 0,
      };
    });

    res.json(result);
  } catch (error) { next(error); }
};

const getAllAttendance = async (req, res, next) => {
  try {
    const { startDate, endDate, mealType, studentId, page = 1, limit = 30 } = req.query;
    const query = {};
    if (mealType) query.mealType = mealType;
    if (studentId) query.student = studentId;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const [records, total] = await Promise.all([
      Attendance.find(query)
        .populate('student', 'name rollNumber')
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Attendance.countDocuments(query),
    ]);

    res.json({ records, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const getAttendanceTrend = async (req, res, next) => {
  try {
    const { days = 14 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));
    since.setHours(0, 0, 0, 0);

    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
    const trend = await Attendance.aggregate([
      { $match: { date: { $gte: since } } },
      {
        $group: {
          _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, mealType: '$mealType' },
          coming: { $sum: { $cond: [{ $eq: ['$status', 'coming'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]);

    res.json({ trend, totalStudents });
  } catch (error) { next(error); }
};

module.exports = {
  submitAttendance, getMyAttendance, getMyStats,
  openWindow, closeWindow, getWindows,
  getAttendanceSummary, getAllAttendance, getAttendanceTrend,
};
