# Capstone Backend — Inventory & Invoice Management API

A Node.js/Express REST API for the Capstone inventory and invoice management system. Handles authentication, product management, invoicing, and analytics.

## Features

- **JWT Authentication** — Register, login, OTP-based password reset
- **Product API** — CRUD, image upload, CSV bulk import, stock threshold alerts
- **Invoice API** — Auto-created on purchase, payment status tracking
- **Dashboard API** — Real-time sales, revenue, profit, and inventory metrics
- **Statistics API** — Monthly sales charts, top products, customizable card order
- **Scheduled Jobs** — Daily midnight cron to recalculate stock statuses

## Tech Stack

- Node.js + Express.js
- MongoDB (Atlas) + Mongoose
- JWT + bcryptjs
- Multer (file uploads) + csv-parser
- node-cron

## Prerequisites

- Node.js 18+
- MongoDB Atlas cluster (or local MongoDB)

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Start production server
npm start
```

The API runs at `http://localhost:5000` by default.

## Environment Variables

Create a `.env` file in the project root:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/capstone?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_here
PORT=5000
```

> Never commit `.env` to version control.

## API Overview

| Method | Endpoint                  | Description                      | Auth |
|--------|---------------------------|----------------------------------|------|
| POST   | `/api/auth/register`      | Register new user                | No   |
| POST   | `/api/auth/login`         | Login                            | No   |
| POST   | `/api/auth/forgot-password` | Request OTP                   | No   |
| POST   | `/api/auth/verify-otp`    | Verify OTP                       | No   |
| POST   | `/api/auth/reset-password` | Reset password                  | No   |
| GET    | `/api/products`           | List products (search/paginate)  | Yes  |
| POST   | `/api/products`           | Create product (with image)      | Yes  |
| POST   | `/api/products/csv`       | Bulk import via CSV              | Yes  |
| POST   | `/api/products/:id/buy`   | Buy product (creates invoice)    | Yes  |
| DELETE | `/api/products/:id`       | Delete product                   | Yes  |
| GET    | `/api/invoices`           | List invoices with stats         | Yes  |
| GET    | `/api/invoices/:id`       | Get invoice details              | Yes  |
| PUT    | `/api/invoices/:id`       | Update payment status            | Yes  |
| DELETE | `/api/invoices/:id`       | Delete invoice                   | Yes  |
| GET    | `/api/dashboard`          | Dashboard analytics              | Yes  |
| GET    | `/api/statistics`         | Statistics data                  | Yes  |
| PUT    | `/api/statistics/card-order` | Save card layout preference  | Yes  |
| GET    | `/api/settings`           | Get user profile                 | Yes  |
| PUT    | `/api/settings`           | Update profile/password          | Yes  |
| GET    | `/api/health`             | Health check                     | No   |

## Project Structure

```
capstone-backend/
├── config/
│   └── db.js             # MongoDB connection
├── controllers/          # Business logic per resource
├── middleware/
│   └── auth.js           # JWT verification middleware
├── models/               # Mongoose schemas (User, Product, Invoice)
├── routes/               # Express route definitions
├── utils/
│   └── cronJobs.js       # Scheduled stock status updates
├── uploads/              # Uploaded images and CSVs
└── server.js             # App entry point
```

## Scripts

| Command         | Description               |
|-----------------|---------------------------|
| `npm start`     | Start server              |
| `npm run dev`   | Start with nodemon (watch)|
