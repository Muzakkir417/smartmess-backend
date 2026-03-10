const express = require('express');
const {
  issueWarning,
  getAllWarnings,
  getStudentWarnings,
  getMyWarnings,
  resolveWarning,
  getWarningStats,
} = require('../controllers/warningController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/stats', authorize('admin', 'manager'), getWarningStats);
router.get('/my', authorize('student'), getMyWarnings);
router.get('/student/:id', authorize('admin', 'manager'), getStudentWarnings);
router.get('/', authorize('admin', 'manager'), getAllWarnings);
router.post('/', authorize('admin', 'manager'), issueWarning);
router.put('/:id/resolve', authorize('admin'), resolveWarning);

module.exports = router;
