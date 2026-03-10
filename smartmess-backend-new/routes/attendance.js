const express = require('express');
const {
  submitAttendance, getMyAttendance, getMyStats,
  openWindow, closeWindow, getWindows,
  getAttendanceSummary, getAllAttendance, getAttendanceTrend,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// Student
router.post('/', authorize('student'), submitAttendance);
router.get('/my', authorize('student'), getMyAttendance);
router.get('/my/stats', authorize('student'), getMyStats);

// All roles – window status
router.get('/windows', getWindows);

// Manager
router.post('/window/open', authorize('manager', 'admin'), openWindow);
router.post('/window/close', authorize('manager', 'admin'), closeWindow);
router.get('/summary', authorize('manager', 'admin'), getAttendanceSummary);
router.get('/trend', authorize('manager', 'admin'), getAttendanceTrend);
router.get('/', authorize('manager', 'admin'), getAllAttendance);

module.exports = router;
