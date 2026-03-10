const express = require('express');
const {
  getStudents, getStudentById, updateStudent, setStudentStatus,
  getStudentsWithWarnings,
  getLeaderboard, getMyRank,
  getManagers, createManager,
  getStudentProfile,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// Leaderboard (all roles)
router.get('/leaderboard', getLeaderboard);
router.get('/leaderboard/me', authorize('student'), getMyRank);

// Students
router.get('/students/warnings', authorize('admin'), getStudentsWithWarnings);
router.get('/students', authorize('admin', 'manager'), getStudents);
router.get('/students/:id/profile', authorize('admin', 'manager'), getStudentProfile);
router.get('/students/:id', authorize('admin', 'manager'), getStudentById);
router.put('/students/:id/status', authorize('admin'), setStudentStatus);
router.put('/students/:id', authorize('admin'), updateStudent);

// Managers
router.get('/managers', authorize('admin'), getManagers);
router.post('/managers', authorize('admin'), createManager);

module.exports = router;
