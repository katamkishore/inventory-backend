const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const path = require('path')
const connectDB = require('./config/db')
const { startCronJobs } = require('./utils/cronJobs')

dotenv.config()

const app = express()

// Connect to MongoDB
connectDB()

// Middleware
app.use(cors({ origin: 'https://inventory-frontend-kappa-ivory.vercel.app', credentials: true }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Routes
app.use('/api/auth', require('./routes/auth'))
app.use('/api/products', require('./routes/products'))
app.use('/api/invoices', require('./routes/invoices'))
app.use('/api/dashboard', require('./routes/dashboard'))
app.use('/api/statistics', require('./routes/statistics'))
app.use('/api/settings', require('./routes/settings'))

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK' }))

// Start cron jobs
startCronJobs()

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
