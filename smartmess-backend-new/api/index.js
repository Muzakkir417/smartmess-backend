require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('../config/db');
const errorHandler = require('../middleware/errorHandler');

// Route imports
const authRoutes = require('../routes/auth');
const userRoutes = require('../routes/users');
const attendanceRoutes = require('../routes/attendance');
const wasteRoutes = require('../routes/waste');
const menuRoutes = require('../routes/menu');
const feedbackRoutes = require('../routes/feedback');
const warningRoutes = require('../routes/warnings');
const adminRoutes = require('../routes/admin');

const app = express();

// Connect to MongoDB (cached for serverless)
connectDB();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'https://smartmess-frontend.vercel.app',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Smartmess API is running', timestamp: new Date() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/waste', wasteRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/warnings', warningRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
