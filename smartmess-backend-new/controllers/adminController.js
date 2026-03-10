const User = require('../models/User');
const Attendance = require('../models/Attendance');
const FoodWaste = require('../models/FoodWaste');
const Feedback = require('../models/Feedback');
const Warning = require('../models/Warning');
const Menu = require('../models/Menu');

// @desc    Get admin overview stats (dashboard summary)
// @route   GET /api/admin/overview
// @access  Admin
const getOverview = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalManagers,
      activeStudents,
      studentsWithWarnings,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'manager' }),
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'student', warningCount: { $gt: 0 } }),
    ]);

    // Attendance rate over last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [totalAttendanceRecords, comingRecords] = await Promise.all([
      Attendance.countDocuments({ date: { $gte: sevenDaysAgo } }),
      Attendance.countDocuments({ date: { $gte: sevenDaysAgo }, status: 'coming' }),
    ]);

    const attendanceRate =
      totalAttendanceRecords > 0
        ? ((comingRecords / totalAttendanceRecords) * 100).toFixed(1)
        : 0;

    // Average daily waste (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const wasteAgg = await FoodWaste.aggregate([
      { $match: { date: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          dailyTotal: { $sum: '$wasteInKg' },
        },
      },
      { $group: { _id: null, avgPerDay: { $avg: '$dailyTotal' } } },
    ]);
    const avgWastePerDay = wasteAgg[0]?.avgPerDay?.toFixed(2) || 0;

    // Unresolved feedback count
    const unresolvedFeedback = await Feedback.countDocuments({ resolved: false });

    // Pending warnings (unresolved)
    const pendingWarnings = await Warning.countDocuments({ resolved: false });

    res.json({
      totalStudents,
      totalManagers,
      activeStudents,
      studentsWithWarnings,
      attendanceRate: parseFloat(attendanceRate),
      avgWastePerDay: parseFloat(avgWastePerDay),
      unresolvedFeedback,
      pendingWarnings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get environmental impact report
// @route   GET /api/admin/environmental
// @access  Admin
const getEnvironmentalReport = async (req, res, next) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period);
    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    // Total waste over period
    const wasteAgg = await FoodWaste.aggregate([
      { $match: { date: { $gte: since } } },
      {
        $group: {
          _id: null,
          totalWaste: { $sum: '$wasteInKg' },
          totalStudentMeals: { $sum: '$studentCount' },
          recordCount: { $sum: 1 },
        },
      },
    ]);

    const totalWasteKg = wasteAgg[0]?.totalWaste || 0;
    const totalStudentMeals = wasteAgg[0]?.totalStudentMeals || 0;

    // Daily trend
    const dailyTrend = await FoodWaste.aggregate([
      { $match: { date: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalWaste: { $sum: '$wasteInKg' },
          studentCount: { $avg: '$studentCount' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Waste by meal type
    const byMealType = await FoodWaste.aggregate([
      { $match: { date: { $gte: since } } },
      {
        $group: {
          _id: '$mealType',
          totalWaste: { $sum: '$wasteInKg' },
          avgWaste: { $avg: '$wasteInKg' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Environmental impact metrics (standard coefficients)
    const co2Kg = parseFloat((totalWasteKg * 2.5).toFixed(2));
    const waterLitres = parseFloat((totalWasteKg * 1000).toFixed(0));
    const treesEquivalent = parseFloat((totalWasteKg * 0.05).toFixed(1));
    const energyKwh = parseFloat((totalWasteKg * 4.5).toFixed(2));

    res.json({
      period: days,
      totalWasteKg: parseFloat(totalWasteKg.toFixed(2)),
      totalStudentMeals,
      wastePerStudentMeal:
        totalStudentMeals > 0
          ? parseFloat((totalWasteKg / totalStudentMeals).toFixed(4))
          : 0,
      environmentalImpact: {
        co2Kg,
        waterLitres,
        treesEquivalent,
        energyKwh,
      },
      dailyTrend,
      byMealType,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate a comprehensive report (attendance + waste + feedback summary)
// @route   GET /api/admin/reports
// @access  Admin
const getReport = async (req, res, next) => {
  try {
    const { startDate, endDate, type = 'combined' } = req.query;

    const start = startDate ? new Date(startDate) : (() => { const d = new Date(); d.setDate(d.getDate() - 30); d.setHours(0,0,0,0); return d; })();
    const end = endDate ? new Date(endDate) : new Date();

    const dateFilter = { $gte: start, $lte: end };

    let report = { period: { start, end }, generatedAt: new Date() };

    if (type === 'combined' || type === 'attendance') {
      const totalRecords = await Attendance.countDocuments({ date: dateFilter });
      const comingCount = await Attendance.countDocuments({ date: dateFilter, status: 'coming' });
      const byMeal = await Attendance.aggregate([
        { $match: { date: dateFilter } },
        {
          $group: {
            _id: '$mealType',
            total: { $sum: 1 },
            coming: { $sum: { $cond: [{ $eq: ['$status', 'coming'] }, 1, 0] } },
          },
        },
      ]);
      report.attendance = {
        totalRecords,
        comingCount,
        notComingCount: totalRecords - comingCount,
        overallRate: totalRecords > 0 ? ((comingCount / totalRecords) * 100).toFixed(1) : 0,
        byMeal,
      };
    }

    if (type === 'combined' || type === 'waste') {
      const wasteData = await FoodWaste.aggregate([
        { $match: { date: dateFilter } },
        {
          $group: {
            _id: null,
            totalWaste: { $sum: '$wasteInKg' },
            avgWaste: { $avg: '$wasteInKg' },
            maxWaste: { $max: '$wasteInKg' },
            minWaste: { $min: '$wasteInKg' },
          },
        },
      ]);
      report.waste = wasteData[0] || { totalWaste: 0, avgWaste: 0 };
    }

    if (type === 'combined' || type === 'feedback') {
      const [totalFeedback, avgRatingAgg, unresolved] = await Promise.all([
        Feedback.countDocuments({ date: dateFilter }),
        Feedback.aggregate([
          { $match: { date: dateFilter } },
          { $group: { _id: null, avg: { $avg: '$rating' } } },
        ]),
        Feedback.countDocuments({ date: dateFilter, resolved: false }),
      ]);
      report.feedback = {
        totalFeedback,
        avgRating: avgRatingAgg[0]?.avg?.toFixed(2) || 0,
        unresolvedCount: unresolved,
      };
    }

    if (type === 'combined' || type === 'students') {
      const [total, active, withWarnings, topStudents] = await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'student', isActive: true }),
        User.countDocuments({ role: 'student', warningCount: { $gt: 0 } }),
        User.find({ role: 'student', isActive: true })
          .select('name rollNumber points warningCount')
          .sort({ points: -1 })
          .limit(5),
      ]);
      report.students = { total, active, withWarnings, topStudents };
    }

    res.json(report);
  } catch (error) {
    next(error);
  }
};

// @desc    Get system-wide activity feed (recent actions)
// @route   GET /api/admin/activity
// @access  Admin
const getActivityFeed = async (req, res, next) => {
  try {
    const limit = 20;

    const [recentFeedback, recentWaste, recentWarnings] = await Promise.all([
      Feedback.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('student', 'name rollNumber'),
      FoodWaste.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('recordedBy', 'name'),
      Warning.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('student', 'name rollNumber')
        .populate('issuedBy', 'name'),
    ]);

    // Merge and sort by time
    const activity = [
      ...recentFeedback.map((f) => ({
        type: 'feedback',
        description: `${f.student?.name || 'Student'} submitted feedback (${f.mealType}, ⭐${f.rating})`,
        timestamp: f.createdAt,
        meta: { mealType: f.mealType, rating: f.rating },
      })),
      ...recentWaste.map((w) => ({
        type: 'waste',
        description: `${w.recordedBy?.name || 'Manager'} logged ${w.wasteInKg}kg waste for ${w.mealType}`,
        timestamp: w.createdAt,
        meta: { mealType: w.mealType, wasteInKg: w.wasteInKg },
      })),
      ...recentWarnings.map((w) => ({
        type: 'warning',
        description: `Warning issued to ${w.student?.name || 'Student'} by ${w.issuedBy?.name || 'Staff'}`,
        timestamp: w.createdAt,
        meta: { category: w.category, reason: w.reason },
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);

    res.json(activity);
  } catch (error) {
    next(error);
  }
};

module.exports = { getOverview, getEnvironmentalReport, getReport, getActivityFeed };
