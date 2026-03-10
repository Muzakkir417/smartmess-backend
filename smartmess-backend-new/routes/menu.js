const express = require('express');
const {
  createMenu,
  updateMenu,
  deleteMenu,
  getMenus,
  getMenuRange,
} = require('../controllers/menuController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', authorize('manager'), createMenu);
router.put('/:id', authorize('manager'), updateMenu);
router.delete('/:id', authorize('manager'), deleteMenu);
router.get('/range', getMenuRange);
router.get('/', getMenus);

module.exports = router;
