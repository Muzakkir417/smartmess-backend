const FoodWaste = require('../models/FoodWaste');

// @desc    Log food waste for a meal
// @route   POST /api/waste
// @access  Manager
const logWaste = async (req, res, next) => {
  try {
    const { date, mealType, wasteInKg, studentCount, notes } = req.body;

    const entry = await FoodWaste.create({
      date: new Date(date),
      mealType,
      wasteInKg,
      studentCount,
      notes,
      recordedBy: req.user._id,
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a waste entry
// @route   PUT /api/waste/:id
// @access  Manager
const updateWaste = async (req, res, next) => {
  try {
    const entry = await FoodWaste.findById(req.params.id);
    if (!entry) return res.status(404).json({ message: 'Waste entry not found' });

    const { wasteInKg, studentCount, notes } = req.body;
    if (wasteInKg !== undefined) entry.wasteInKg = wasteInKg;
    if (studentCount !== undefined) entry.studentCount = studentCount;
    if (notes !== undefined) entry.notes = notes;

    const updated = await entry.save();
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Get waste records with optional filters
// @route   GET /api/waste
// @access  Manager, Admin
const getWasteRecords = async (req, res, next) => {
  try {
    const { startDate, endDate, mealType, page = 1, limit = 30 } = req.query;
    const query = {};

    if (mealType) query.mealType = mealType;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const records = await FoodWaste.find(query)
      .populate('recordedBy', 'name')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await FoodWaste.countDocuments(query);

    res.json({ records, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get today's waste summary
// @route   GET /api/waste/today
// @access  Manager, Admin
const getTodayWaste = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const records = await FoodWaste.find({ date: { $gte: today, $lt: tomorrow } });

    const totalWaste = records.reduce((sum, r) => sum + r.wasteInKg, 0);
    const totalStudents = records.reduce((sum, r) => sum + r.studentCount, 0);

    res.json({
      date: today,
      records,
      totalWasteKg: parseFloat(totalWaste.toFixed(2)),
      averageWastePerStudent:
        totalStudents > 0 ? parseFloat((totalWaste / totalStudents).toFixed(3)) : 0,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get waste analytics (weekly/monthly trend)
// @route   GET /api/waste/analytics
// @access  Admin
const getWasteAnalytics = async (req, res, next) => {
  try {
    const { period = '7' } = req.query; // days
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const data = await FoodWaste.aggregate([
      { $match: { date: { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            mealType: '$mealType',
          },
          totalWaste: { $sum: '$wasteInKg' },
          avgStudents: { $avg: '$studentCount' },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]);

    // Environmental impact calculations
    const totalWaste = await FoodWaste.aggregate([
      { $group: { _id: null, total: { $sum: '$wasteInKg' } } },
    ]);

    const totalWasteKg = totalWaste[0]?.total || 0;
    const environmentalImpact = {
      totalWasteKg: parseFloat(totalWasteKg.toFixed(2)),
      co2OffsetKg: parseFloat((totalWasteKg * 2.5).toFixed(2)),   // ~2.5 kg CO2 per kg food waste
      waterSavedLitres: parseFloat((totalWasteKg * 1000).toFixed(0)), // ~1000L per kg food
      treesEquivalent: parseFloat((totalWasteKg * 0.05).toFixed(1)),
    };

    res.json({ trend: data, environmentalImpact });
  } catch (error) {
    next(error);
  }
};

module.exports = { logWaste, updateWaste, getWasteRecords, getTodayWaste, getWasteAnalytics };
