const express = require('express');
const {
  submitFeedback,
  getMyFeedback,
  getAllFeedback,
  resolveFeedback,
  getFeedbackAnalytics,
} = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', authorize('student'), submitFeedback);
router.get('/my', authorize('student'), getMyFeedback);
router.get('/analytics', authorize('manager', 'admin'), getFeedbackAnalytics);
router.get('/', authorize('manager', 'admin'), getAllFeedback);
router.put('/:id/resolve', authorize('manager'), resolveFeedback);

module.exports = router;
