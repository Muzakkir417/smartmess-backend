const Feedback = require('../models/Feedback');

// @desc    Submit meal feedback
// @route   POST /api/feedback
// @access  Student
const submitFeedback = async (req, res, next) => {
  try {
    const { date, mealType, rating, complainedItems, comment, category } = req.body;

    const feedback = await Feedback.create({
      student: req.user._id,
      date: new Date(date),
      mealType,
      rating,
      complainedItems: complainedItems || [],
      comment,
      category: category || 'food-quality',
    });

    res.status(201).json(await feedback.populate('student', 'name rollNumber'));
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in student's feedback history
// @route   GET /api/feedback/my
// @access  Student
const getMyFeedback = async (req, res, next) => {
  try {
    const records = await Feedback.find({ student: req.user._id })
      .sort({ date: -1 })
      .limit(30);
    res.json(records);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all feedback (manager/admin view)
// @route   GET /api/feedback
// @access  Manager, Admin
const getAllFeedback = async (req, res, next) => {
  try {
    const { mealType, category, resolved, startDate, endDate, page = 1, limit = 20 } = req.query;
    const query = {};

    if (mealType) query.mealType = mealType;
    if (category) query.category = category;
    if (resolved !== undefined) query.resolved = resolved === 'true';
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const total = await Feedback.countDocuments(query);
    const records = await Feedback.find(query)
      .populate('student', 'name rollNumber')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ records, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark feedback as resolved
// @route   PUT /api/feedback/:id/resolve
// @access  Manager
const resolveFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });

    feedback.resolved = true;
    feedback.resolvedBy = req.user._id;
    feedback.resolvedAt = new Date();

    await feedback.save();
    res.json(feedback);
  } catch (error) {
    next(error);
  }
};

// @desc    Get feedback analytics (most complained items, avg ratings)
// @route   GET /api/feedback/analytics
// @access  Manager, Admin
const getFeedbackAnalytics = async (req, res, next) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    // Average rating per meal type
    const ratingsByMeal = await Feedback.aggregate([
      { $match: { date: { $gte: since } } },
      {
        $group: {
          _id: '$mealType',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Most complained items
    const complainedItems = await Feedback.aggregate([
      { $match: { date: { $gte: since }, complainedItems: { $exists: true, $ne: [] } } },
      { $unwind: '$complainedItems' },
      {
        $group: {
          _id: '$complainedItems',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const totalFeedback = await Feedback.countDocuments({ date: { $gte: since } });
    const unresolvedCount = await Feedback.countDocuments({
      date: { $gte: since },
      resolved: false,
    });

    res.json({
      ratingsByMeal,
      complainedItems,
      totalFeedback,
      unresolvedCount,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitFeedback,
  getMyFeedback,
  getAllFeedback,
  resolveFeedback,
  getFeedbackAnalytics,
};
