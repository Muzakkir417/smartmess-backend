const express = require('express');
const {
  logWaste,
  updateWaste,
  getWasteRecords,
  getTodayWaste,
  getWasteAnalytics,
} = require('../controllers/wasteController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', authorize('manager'), logWaste);
router.put('/:id', authorize('manager'), updateWaste);
router.get('/today', authorize('manager', 'admin'), getTodayWaste);
router.get('/analytics', authorize('admin'), getWasteAnalytics);
router.get('/', authorize('manager', 'admin'), getWasteRecords);

module.exports = router;
