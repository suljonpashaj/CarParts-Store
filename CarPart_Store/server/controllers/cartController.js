const User = require('../models/User')

const getCart = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('cart')
    res.json({ cart: user.cart || [] })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

const updateCart = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { cart: req.body.cart || [] })
    res.json({ success: true })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = { getCart, updateCart }
