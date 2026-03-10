# 🍃 Smartmess Backend API

Express + MongoDB REST API for the Smartmess College Food Waste Management System.

---

## 🚀 Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy and configure environment variables
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret

# 3. Seed the database with test data
node seed.js

# 4. Start development server
npm run dev

# Server runs at http://localhost:5000
```

---

## 📁 Project Structure

```
smartmess-backend/
├── server.js              # Entry point
├── seed.js                # DB seed script
├── config/
│   └── db.js              # MongoDB connection
├── middleware/
│   ├── auth.js            # JWT protect + authorize
│   └── errorHandler.js    # Global error handler
├── models/
│   ├── User.js            # Student / Manager / Admin
│   ├── Attendance.js      # Student meal attendance
│   ├── AttendanceWindow.js# Manager opens/closes windows
│   ├── Menu.js            # Daily meal menus
│   ├── FoodWaste.js       # Waste log per meal
│   ├── Feedback.js        # Student meal feedback
│   └── Warning.js         # Student warnings
├── controllers/           # Business logic
└── routes/                # Express routers
```

---

## 🔐 Authentication

All protected routes require a Bearer token in the Authorization header:
```
Authorization: Bearer <token>
```

**Roles:** `student` | `manager` | `admin`

---

## 📡 API Endpoints

### Auth (`/api/auth`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/register` | Public | Register new user |
| POST | `/login` | Public | Login, get JWT |
| GET | `/me` | Private | Get own profile |
| PUT | `/password` | Private | Change password |

### Users (`/api/users`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/students` | Manager, Admin | List students (search, filter, paginate) |
| GET | `/students/warnings` | Admin | Students with 1+ warnings |
| GET | `/students/:id` | Manager, Admin | Single student |
| GET | `/students/:id/profile` | Manager, Admin | Student + stats + recent warnings |
| PUT | `/students/:id` | Admin | Update student |
| PUT | `/students/:id/status` | Admin | Activate / deactivate |
| GET | `/managers` | Admin | List managers |
| POST | `/managers` | Admin | Create manager account |
| GET | `/leaderboard` | All | Points leaderboard |
| GET | `/leaderboard/me` | Student | Own rank + percentile |

### Attendance (`/api/attendance`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/` | Student | Submit coming/not-coming |
| GET | `/my` | Student | Own records (filterable) |
| GET | `/my/stats` | Student | Own attendance stats |
| GET | `/windows` | All | Window status for a date |
| POST | `/window/open` | Manager, Admin | Open attendance window |
| POST | `/window/close` | Manager, Admin | Close attendance window |
| GET | `/summary` | Manager, Admin | Counts per meal for a date |
| GET | `/trend` | Manager, Admin | Daily trend (last N days) |
| GET | `/` | Manager, Admin | All records (paginated) |

### Menu (`/api/menu`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/` | Manager | Create menu |
| PUT | `/:id` | Manager | Update menu |
| DELETE | `/:id` | Manager | Delete menu |
| GET | `/` | All | Menus for a date |
| GET | `/range` | All | Menus for a date range |

### Food Waste (`/api/waste`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/` | Manager | Log waste for a meal |
| PUT | `/:id` | Manager | Update waste entry |
| GET | `/today` | Manager, Admin | Today's waste summary |
| GET | `/analytics` | Admin | Trend + environmental impact |
| GET | `/` | Manager, Admin | All records (paginated) |

### Feedback (`/api/feedback`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/` | Student | Submit feedback |
| GET | `/my` | Student | Own feedback history |
| GET | `/` | Manager, Admin | All feedback (filterable) |
| GET | `/analytics` | Manager, Admin | Ratings + top complained items |
| PUT | `/:id/resolve` | Manager | Mark resolved |

### Warnings (`/api/warnings`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/` | Manager, Admin | Issue warning (deducts 10 pts) |
| GET | `/` | Manager, Admin | All warnings |
| GET | `/stats` | Manager, Admin | Warning statistics |
| GET | `/my` | Student | Own warnings |
| GET | `/student/:id` | Manager, Admin | Warnings for a student |
| PUT | `/:id/resolve` | Admin | Resolve warning (restores 5 pts) |

### Admin (`/api/admin`)
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/overview` | Admin | Dashboard summary stats |
| GET | `/environmental` | Admin | Environmental impact report |
| GET | `/reports` | Admin | Combined/filtered report |
| GET | `/activity` | Admin | Recent system activity feed |

---

## 🌱 Seed Script

```bash
node seed.js            # Add seed data
node seed.js --destroy  # Wipe DB and re-seed
```

**Default credentials (password: `password123`)**
- Admin:   `admin@smartmess.com`
- Manager: `manager@smartmess.com`
- Student: `student1@smartmess.com` … `student20@smartmess.com`

---

## ⚠️ Points System

Students start with **100 points**.
- Issue a warning → **−10 points**
- Resolve a warning → **+5 points**

Points drive the Leaderboard ranking.

---

## 🏗 Tech Stack

- Node.js + Express
- MongoDB + Mongoose
- JWT (jsonwebtoken)
- bcryptjs
- express-validator
