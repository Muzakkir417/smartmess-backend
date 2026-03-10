/**
 * seed.js – Populate MongoDB with realistic Smartmess test data
 * Usage: node seed.js           (add data)
 *        node seed.js --destroy  (wipe and re-seed)
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Attendance = require('./models/Attendance');
const FoodWaste = require('./models/FoodWaste');
const Feedback = require('./models/Feedback');
const Menu = require('./models/Menu');
const Warning = require('./models/Warning');
const AttendanceWindow = require('./models/AttendanceWindow');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/smartmess';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];

const MENU_ITEMS = {
  breakfast: [
    ['Idli', 'Sambar', 'Chutney', 'Tea'],
    ['Poha', 'Upma', 'Juice', 'Bread'],
    ['Paratha', 'Curd', 'Pickle', 'Milk'],
  ],
  lunch: [
    ['Rice', 'Dal', 'Sabzi', 'Roti', 'Salad', 'Papad'],
    ['Biryani', 'Raita', 'Pickle', 'Salad'],
    ['Rajma Rice', 'Roti', 'Curd', 'Salad'],
  ],
  dinner: [
    ['Roti', 'Dal Makhani', 'Paneer Butter Masala', 'Rice', 'Salad'],
    ['Chole Bhature', 'Pickle', 'Curd', 'Tea'],
    ['Khichdi', 'Kadhi', 'Papad', 'Pickle'],
  ],
};

const STUDENT_NAMES = [
  'Arjun Sharma', 'Priya Patel', 'Rohan Kumar', 'Neha Singh', 'Vikram Mehta',
  'Ananya Gupta', 'Siddharth Joshi', 'Kavya Nair', 'Rahul Verma', 'Pooja Reddy',
  'Aditya Iyer', 'Shreya Bose', 'Manish Tiwari', 'Ritu Agarwal', 'Deepak Yadav',
  'Divya Pillai', 'Kartik Srivastava', 'Swati Choudhary', 'Nikhil Saxena', 'Sneha Mishra',
];

function rollNumber(i) {
  const depts = ['CS', 'ECE', 'ME', 'CE', 'EE'];
  return `${depts[i % depts.length]}${String(101 + i).padStart(3, '0')}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  if (process.argv.includes('--destroy')) {
    await Promise.all([
      User.deleteMany({}), Attendance.deleteMany({}), FoodWaste.deleteMany({}),
      Feedback.deleteMany({}), Menu.deleteMany({}), Warning.deleteMany({}),
      AttendanceWindow.deleteMany({}),
    ]);
    console.log('🗑  Cleared all collections');
  }

  // ── Users ──────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('password123', 10);

  const adminUser = await User.findOneAndUpdate(
    { email: 'admin@smartmess.com' },
    { name: 'Admin User', email: 'admin@smartmess.com', password: passwordHash, role: 'admin' },
    { upsert: true, new: true }
  );

  const managerUser = await User.findOneAndUpdate(
    { email: 'manager@smartmess.com' },
    { name: 'Ramesh Manager', email: 'manager@smartmess.com', password: passwordHash, role: 'manager', messName: 'Main Mess' },
    { upsert: true, new: true }
  );

  const students = [];
  for (let i = 0; i < STUDENT_NAMES.length; i++) {
    const email = `student${i + 1}@smartmess.com`;
    const s = await User.findOneAndUpdate(
      { email },
      {
        name: STUDENT_NAMES[i],
        email,
        password: passwordHash,
        role: 'student',
        rollNumber: rollNumber(i),
        mealPlan: i % 4 === 0 ? 'premium' : 'standard',
        points: 80 + Math.floor(Math.random() * 25),
        warningCount: i < 3 ? i + 1 : 0,
        isActive: true,
      },
      { upsert: true, new: true }
    );
    students.push(s);
  }
  console.log(`👤 Seeded 1 admin, 1 manager, ${students.length} students`);

  // ── Menus (last 7 days + today) ────────────────────────────────────────────
  for (let d = 7; d >= 0; d--) {
    const date = daysAgo(d);
    for (const mealType of MEAL_TYPES) {
      const items = MENU_ITEMS[mealType][Math.floor(Math.random() * MENU_ITEMS[mealType].length)];
      await Menu.findOneAndUpdate(
        { date, mealType },
        { date, mealType, items, cuisine: 'Indian', createdBy: managerUser._id },
        { upsert: true, new: true }
      );
    }
  }
  console.log('🍽  Seeded menus for last 8 days');

  // ── Attendance Windows ─────────────────────────────────────────────────────
  for (let d = 7; d >= 0; d--) {
    const date = daysAgo(d);
    for (const mealType of MEAL_TYPES) {
      await AttendanceWindow.findOneAndUpdate(
        { date, mealType },
        { date, mealType, status: d === 0 ? 'open' : 'closed', openedBy: managerUser._id, openedAt: date },
        { upsert: true, new: true }
      );
    }
  }
  console.log('🪟  Seeded attendance windows');

  // ── Attendance Records ─────────────────────────────────────────────────────
  let attendanceCount = 0;
  for (let d = 7; d >= 1; d--) {
    const date = daysAgo(d);
    for (const student of students) {
      for (const mealType of MEAL_TYPES) {
        const rand = Math.random();
        const status = rand < 0.70 ? 'coming' : rand < 0.90 ? 'not-coming' : null;
        if (!status) continue;
        await Attendance.findOneAndUpdate(
          { student: student._id, date, mealType },
          { student: student._id, date, mealType, status, submittedAt: new Date(date.getTime() + 3600000) },
          { upsert: true, new: true }
        );
        attendanceCount++;
      }
    }
  }
  console.log(`📋 Seeded ${attendanceCount} attendance records`);

  // ── Food Waste ─────────────────────────────────────────────────────────────
  for (let d = 30; d >= 1; d--) {
    const date = daysAgo(d);
    for (const mealType of MEAL_TYPES) {
      const studentCount = 120 + Math.floor(Math.random() * 40);
      const wasteInKg = parseFloat((studentCount * (0.04 + Math.random() * 0.12)).toFixed(2));
      await FoodWaste.findOneAndUpdate(
        { date, mealType },
        { date, mealType, wasteInKg, studentCount, notes: '', recordedBy: managerUser._id },
        { upsert: true, new: true }
      );
    }
  }
  console.log('♻️  Seeded 30 days of food waste records');

  // ── Feedback ───────────────────────────────────────────────────────────────
  const categories = ['food-quality', 'portion-size', 'complaint', 'suggestion'];
  const comments = [
    'Food was great today!', 'Portions could be larger.', 'Dal was too salty.',
    'Please add more variety.', 'Rice was undercooked.', 'Excellent breakfast!',
    'More fruits needed.', 'The sambar was delicious!',
  ];
  let feedbackCount = 0;
  for (let d = 14; d >= 1; d--) {
    const date = daysAgo(d);
    for (const student of students.slice(0, 12)) {
      const mealType = MEAL_TYPES[Math.floor(Math.random() * MEAL_TYPES.length)];
      try {
        await Feedback.create({
          student: student._id,
          date,
          mealType,
          rating: 2 + Math.floor(Math.random() * 4),
          comment: comments[Math.floor(Math.random() * comments.length)],
          category: categories[Math.floor(Math.random() * categories.length)],
          complainedItems: Math.random() < 0.3 ? ['Rice', 'Dal'][Math.floor(Math.random() * 2)] ? ['Rice'] : ['Dal'] : [],
          resolved: Math.random() < 0.5,
        });
        feedbackCount++;
      } catch (_) { /* skip duplicates */ }
    }
  }
  console.log(`💬 Seeded ~${feedbackCount} feedback records`);

  // ── Warnings ───────────────────────────────────────────────────────────────
  const warningReasons = [
    'Excessive food waste observed', 'Poor attendance over 2 weeks',
    'Repeated complaints from staff', 'Policy violation - took extra food without permission',
  ];
  const warningCategories = ['excessive-waste', 'poor-attendance', 'behavioral', 'policy-violation'];
  let warningCount = 0;
  for (let i = 0; i < 3; i++) {
    const student = students[i];
    for (let w = 0; w < student.warningCount; w++) {
      await Warning.create({
        student: student._id,
        reason: warningReasons[w % warningReasons.length],
        category: warningCategories[w % warningCategories.length],
        issuedBy: managerUser._id,
        resolved: false,
      });
      warningCount++;
    }
  }
  console.log(`⚠️  Seeded ${warningCount} warnings`);

  console.log('\n✅ Seed complete!');
  console.log('\n🔑 Login credentials (password: password123):');
  console.log('   Admin:   admin@smartmess.com');
  console.log('   Manager: manager@smartmess.com');
  console.log('   Student: student1@smartmess.com  (up to student20@smartmess.com)\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
