const express = require('express');
const {
  getOverview,
  getEnvironmentalReport,
  getReport,
  getActivityFeed,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/overview', getOverview);
router.get('/environmental', getEnvironmentalReport);
router.get('/reports', getReport);
router.get('/activity', getActivityFeed);

module.exports = router;
