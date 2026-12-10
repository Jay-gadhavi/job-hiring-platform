# SkillHire — Skilled Worker Hiring Platform

SkillHire is a full-stack web application built on the MERN stack (MongoDB, Express, React, Node.js) that connects local skilled workers (electricians, plumbers, carpenters, etc.) with customers in Tier-3 cities and towns. It features a high-contrast **Workwear Navy & Warm Stone** design system (Light & Dark Mode), an interactive **Three.js 3D Nearby Workers Map**, **Manual Town & GPS Radius Search**, **GSAP** motion choreography, and real-time **Socket.io** updates.

---

## 📸 Application Screenshots

| Login & Rotating Preview | Main Search Dashboard (Customer View) |
| :---: | :---: |
| ![Login Page](./Screenshots/login.png) | ![Home Page](./Screenshots/Home.png) |

| Worker Request Dashboard (Worker View) | Customer Job Requests Tracking |
| :---: | :---: |
| ![Worker Dashboard](./Screenshots/Dashboard.png) | ![Customer Requests](./Screenshots/myrequests.png) |

| Payment Modal | Worker Profile & Location Setup |
| :---: | :---: |
| ![Payment Modal](./Screenshots/payment.png) | ![Worker Profile](./Screenshots/Profile.png) |


---

## ✨ Features

### 🔍 For Customers
* **Find Services Easily:** Search by skill or city, filter with one-tap trade pills, or use **GPS & Manual Town Radius Search** (`5km`–`50km`) powered by OpenStreetMap Nominatim geocoding and MongoDB `$geoNear` (with automatic city fallback when GPS is off).
* **Interactive 3D Nearby Workers Map:** Powered by **Three.js**, plotting workers around your location with dynamically scaled distance rings, clickable name/rate/distance labels, and direct **Call** or **Book** actions.
* **Booking Modal & Cancellation:** Describe the issue and service address in a dedicated booking modal, and cancel pending requests if needed.
* **4-Digit Completion Verification:** Receive a unique 4-digit completion code when a job is accepted; share it with the worker only after the work is finished.
* **Real-Time Chat & Notifications:** Message your worker once a job is accepted (with read-only chat history after completion) and get instant **Socket.io** updates.
* **Feedback & Reviews:** Rate completed jobs (1–5 stars) and write comments that update the worker's average rating.

### 🛠️ For Workers
* **Profile & Auto-Location Setup:** Configure skills, city, hourly rate, experience, phone, bio, and GPS coordinates—or automatically geocode your town/city on save without turning on GPS.
* **Live Availability Toggle:** Switch between **Available** and **Busy** with real-time Socket.io updates across customer directories.
* **Job Details & Status Tabs:** Filter bookings (`All`, `Pending`, `Accepted`, `Completed`, `Rejected`), inspect full customer descriptions and Google Maps links, and verify completion with the customer's 4-digit code.
* **Earnings Overview:** Track total earned, pending payouts, and settled orders.

### 🛡️ For Admins
* **Admin Panel:** Moderation suite to inspect global platform stats, manage users/workers, and handle disputes.

### 💳 Payments
* **Payment Integration:** Integrated payment modal and backend payment routes for handling job payments.

---

## 💻 Tech Stack

* **Frontend:** React.js (v19), React Router DOM (v7), Three.js (3D local coverage map), GSAP (animations), Socket.io Client, Axios, CSS Variables (Light & Dark themes)
* **Backend:** Node.js, Express.js (v5), Mongoose / MongoDB Atlas (`2dsphere` & compound indexes), Socket.io, Rate Limiting & CORS allowlist
* **Authentication:** JSON Web Tokens (JWT) with `401` session handling, `bcryptjs` for password hashing

---

## 🚀 Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) installed (v18+)
* [MongoDB](https://www.mongodb.com/) account or local community server running

### 1. Clone the Repository
```bash
git clone https://github.com/Jay-gadhavi/job-hiring-platform.git
cd job-hiring-platform
```

### 2. Configure Backend `.env` Settings
Create a `.env` file in the `backend/` folder:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_jwt_key
```

### 3. Install Dependencies & Launch Backend
```bash
cd backend
npm install
node server.js
```
*The server will boot up on port `5000`.*

### 4. Install Dependencies & Launch Frontend
Open a new terminal window:
```bash
cd frontend
npm install
npm start
```
*The app will launch on [http://localhost:3000](http://localhost:3000).*

---

## 📂 Codebase Directory Structure

```text
├── backend/
│   ├── config/             # Database connection setup
│   ├── middleware/         # Authentication check middleware
│   ├── models/             # Mongoose Schemas (User, Worker, Job, Review, Notification)
│   ├── routes/             # Express API Endpoints (auth, workers, jobs, payments, admin, etc.)
│   ├── .env                # Local configuration (Ignored in Git)
│   ├── seedAdmin.js        # Admin account seeding script
│   └── server.js           # Server startup script
├── frontend/
│   ├── public/             # Static page assets
│   └── src/
│       ├── api/            # Axios API config
│       ├── components/     # Reusable components (AuthBrandPanel, LocalRadarCanvas, BookingModal, ChatModal, PaymentModal, NotificationBell, ThemeToggle)
│       ├── context/        # React Contexts (SocketContext, ThemeContext)
│       ├── pages/          # Page layouts (Home, WorkerDashboard, WorkerProfile, MyRequests, AdminDashboard, Login, Register)
│       ├── App.js          # Route routing tree
│       └── index.css       # Core styling & Light/Dark theme variables
├── Screenshots/            # Application screenshots
└── README.md               # Documentation guide
```

---

## 🗺️ Project Roadmap (Future Upgrades)

- [x] **Admin Panel:** A moderation suite to handle user disputes and inspect global stats.
- [x] **Payment Integration:** Sandbox payment flows with Stripe/Razorpay verification hooks and digital receipts.
- [x] **Real-Time WebSockets:** Live notifications, chat, job status, and worker availability via `socket.io`.
- [x] **Geospatial Searches:** MongoDB `$geoNear` queries to filter workers by GPS radius distances.
- [ ] **Mobile Client:** Build a React Native version for mobile devices.
