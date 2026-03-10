const Menu = require('../models/Menu');

// @desc    Create a new menu entry
// @route   POST /api/menu
// @access  Manager
const createMenu = async (req, res, next) => {
  try {
    const { date, mealType, items, cuisine } = req.body;

    const menu = await Menu.create({
      date: new Date(date),
      mealType,
      items,
      cuisine,
      createdBy: req.user._id,
    });

    res.status(201).json(menu);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a menu entry
// @route   PUT /api/menu/:id
// @access  Manager
const updateMenu = async (req, res, next) => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) return res.status(404).json({ message: 'Menu not found' });

    const { items, cuisine } = req.body;
    if (items) menu.items = items;
    if (cuisine) menu.cuisine = cuisine;

    const updated = await menu.save();
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a menu entry
// @route   DELETE /api/menu/:id
// @access  Manager
const deleteMenu = async (req, res, next) => {
  try {
    const menu = await Menu.findByIdAndDelete(req.params.id);
    if (!menu) return res.status(404).json({ message: 'Menu not found' });
    res.json({ message: 'Menu deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get menus for a specific date (or today)
// @route   GET /api/menu
// @access  Private
const getMenus = async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const menus = await Menu.find({ date: { $gte: targetDate, $lt: nextDay } })
      .populate('createdBy', 'name')
      .sort({ mealType: 1 });

    res.json(menus);
  } catch (error) {
    next(error);
  }
};

// @desc    Get menus within a date range
// @route   GET /api/menu/range
// @access  Private
const getMenuRange = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const menus = await Menu.find(query)
      .populate('createdBy', 'name')
      .sort({ date: 1, mealType: 1 });

    res.json(menus);
  } catch (error) {
    next(error);
  }
};

module.exports = { createMenu, updateMenu, deleteMenu, getMenus, getMenuRange };
