# SpendWise — Smart Budget, Expense & Vehicle Fuel Management Platform

SpendWise is a production-quality full-stack fintech SaaS application built with **React, Vite, Tailwind CSS, Recharts, Framer Motion, Node.js, Express, and MongoDB (Mongoose)**.

## Key Features
- **Authentication & Security**: Bcrypt password hashing, HTTP-only JWT cookie authentication, forgot/reset password flow, Helmet headers, CORS, rate-limiting on auth routes, and strict per-user data isolation.
- **Exact Minor-Unit Ledger**: All currency amounts are stored as integer minor units (e.g., paise for INR) to eliminate floating-point rounding drift across aggregations.
- **Real-Time Dashboard**: 6 KPI cards (Total Income, Total Expenses, Remaining Balance, Total Savings, Monthly Budget, Monthly Spending), Income vs Expense line chart, Category doughnut, 6-month bar chart, date presets + custom range, recent transactions, budget progress, vehicle fuel summary, and upcoming bill reminders.
- **Income & Expense Management**: Full CRUD, 35+ grouped default categories, custom categories with safe transaction reassignment before deletion, payment method tracking, and optional receipt file upload (JPG/PNG/WEBP/PDF up to 5 MB).
- **Vehicle Management & Full-Tank Mileage Calculator**: Multi-vehicle support (Bike, Scooter, Car, Auto Rickshaw, Van, Bus, Truck, Other; Petrol/Diesel/CNG/Electric). Implements true **full-tank-to-full-tank** mileage calculation—partial refills accumulate until the next full tank closes the cycle.
- **Budgets & Threshold Alerts**: Overall, category, and custom monthly budgets with automatic notifications at **50%**, **80%**, and **100%** usage.
- **Savings Goals & Bill Reminders**: Milestone progress tracking, quick contributions, recurring bills (weekly/monthly/quarterly/yearly), overdue detection, and one-click "Mark Paid" expense logging.
- **Personal, Family & Small Business Modes**: Switch workspaces seamlessly; invite family members with `admin`, `member`, and `viewer` roles enforced on the backend, plus member-wise spending breakdowns.
- **Analytics & Exports**: 8 interactive charts with filters and instant **PDF** and **Excel (.xlsx)** report downloads.

## Project Structure
```text
client/         React + Vite + Tailwind CSS frontend
server/         Express + Mongoose REST API backend
.env.example    Environment variable template
```

## Setup & Running Locally

### 1. Prerequisites
- Node.js 20+
- MongoDB 6+ running locally (default `mongodb://127.0.0.1:27017/spendwise`) or MongoDB Atlas URI.

### 2. Configure Environment
Copy `.env.example` into `server/.env`:
```bash
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/spendwise
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
COOKIE_NAME=spendwise_token
MAX_UPLOAD_SIZE_MB=5
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Start Backend & Frontend
Terminal 1 (API Server):
```bash
npm run dev:server
```

Terminal 2 (React Frontend):
```bash
npm run dev:client
```

Open `http://localhost:5173`.

### 5. Run Integration Tests
Ensure MongoDB is running, then run:
```bash
npm run test:server
```

