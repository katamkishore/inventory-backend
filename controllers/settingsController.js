const bcrypt = require('bcryptjs')
const User = require('../models/User')

const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password')
    res.json(user)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

const updateSettings = async (req, res) => {
  try {
    const { firstName, lastName, password, confirmPassword } = req.body
    const user = await User.findById(req.user._id)
    if (firstName) user.firstName = firstName
    if (lastName) user.lastName = lastName
    if (password) {
      if (password !== confirmPassword)
        return res.status(400).json({ message: 'Passwords do not match' })
      if (password.length < 8)
        return res.status(400).json({ message: 'Password must be at least 8 characters' })
      user.password = await bcrypt.hash(password, 10)
    }
    await user.save()
    res.json({
      success: true,
      user: { id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email },
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

module.exports = { getSettings, updateSettings }
