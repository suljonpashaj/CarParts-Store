const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const User = require('../models/User')

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })

const register = async (req, res) => {
  const { name, email, password } = req.body
  if (!name || !email || !password)
    return res.status(400).json({ message: 'All fields required' })

  const exists = await User.findOne({ email })
  if (exists) return res.status(400).json({ message: 'Email already in use' })

  const passwordHash = await bcrypt.hash(password, 10)
  const apiKey = crypto.randomBytes(32).toString('hex')

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'client',
    discountTier: 'bronze',
    apiKey,
  })

  res.status(201).json({
    token: generateToken(user._id),
    user: { id: user._id, name, email, role: user.role, discountTier: user.discountTier },
  })
}

const login = async (req, res) => {
  const { email, password } = req.body
  if (!email || !password)
    return res.status(400).json({ message: 'All fields required' })

  const user = await User.findOne({ email })
  if (!user) return res.status(401).json({ message: 'Invalid credentials' })

  const match = await bcrypt.compare(password, user.passwordHash)
  if (!match) return res.status(401).json({ message: 'Invalid credentials' })

  res.json({
    token: generateToken(user._id),
    user: { id: user._id, name: user.name, email, role: user.role, discountTier: user.discountTier },
  })
}

module.exports = { register, login }
