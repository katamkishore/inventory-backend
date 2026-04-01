const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const MOCK_OTPS = ['123456', '234567', '345678', '456789', '567890', '654321']
const otpStore = new Map() // email -> { otp, expiresAt }

function generateToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body
    if (!firstName || !lastName || !email || !password)
      return res.status(400).json({ message: 'All fields are required' })
    if (await User.findOne({ email }))
      return res.status(400).json({ message: 'Email already registered' })
    const hashedPassword = await bcrypt.hash(password, 10)
    const user = await User.create({ firstName, lastName, email, password: hashedPassword })
    res.status(201).json({
      token: generateToken(user._id),
      user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email },
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' })
    const user = await User.findOne({ email })
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Invalid email or password' })
    res.json({
      token: generateToken(user._id),
      user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email },
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'No account with this email' })
    const otp = MOCK_OTPS[Math.floor(Math.random() * MOCK_OTPS.length)]
    otpStore.set(email, { otp, expiresAt: Date.now() + 10 * 60 * 1000 })
    // Return OTP in response (mock - shown as toast in frontend)
    res.json({ success: true, otp, message: 'OTP generated successfully' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/auth/verify-otp
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body
    const stored = otpStore.get(email)
    if (!stored) return res.status(400).json({ message: 'OTP not found. Request a new one.' })
    if (Date.now() > stored.expiresAt) {
      otpStore.delete(email)
      return res.status(400).json({ message: 'OTP expired. Request a new one.' })
    }
    if (stored.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' })
    res.json({ success: true, message: 'OTP verified' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(404).json({ message: 'User not found' })
    user.password = await bcrypt.hash(password, 10)
    await user.save()
    otpStore.delete(email)
    res.json({ success: true, message: 'Password reset successfully' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

module.exports = { register, login, forgotPassword, verifyOTP, resetPassword }
