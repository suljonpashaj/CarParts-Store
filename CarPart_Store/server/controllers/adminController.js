const bcrypt   = require('bcryptjs')
const crypto   = require('crypto')
const Part     = require('../models/Part')
const Order    = require('../models/Order')
const User     = require('../models/User')

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

// ── Stats ─────────────────────────────────────────────────────────────────────

const getPeriodDate = (period) => {
  const now = new Date()
  if (period === 'week')  { const d = new Date(now); d.setDate(d.getDate() - 7);        return d }
  if (period === 'month') { const d = new Date(now); d.setMonth(d.getMonth() - 1);       return d }
  if (period === 'year')  { const d = new Date(now); d.setFullYear(d.getFullYear() - 1); return d }
  return null
}

const getStats = async (req, res) => {
  try {
    const since = getPeriodDate(req.query.period)
    const orderMatch = since ? { createdAt: { $gte: since } } : {}

    const [revAgg, totalOrders, totalUsers, totalParts, lowStock, outOfStock, recentOrders,
           statusAgg, brandAgg, tierAgg] = await Promise.all([
      Order.aggregate([{ $match: orderMatch }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.countDocuments(orderMatch),
      User.countDocuments(),
      Part.countDocuments({ isActive: true }),
      Part.countDocuments({ stock: { $gt: 0, $lte: 5 } }),
      Part.countDocuments({ stock: 0 }),
      Order.find(orderMatch).sort({ createdAt: -1 }).limit(5)
        .populate('userId', 'name email').lean(),
      Order.aggregate([{ $match: orderMatch }, { $group: { _id: '$shipping.status', count: { $sum: 1 } } }]),
      Part.aggregate([{ $group: { _id: '$brand', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      User.aggregate([
        { $match: { role: 'client' } },
        { $group: { _id: '$discountTier', count: { $sum: 1 } } },
      ]),
    ])

    res.json({
      totalRevenue:     revAgg[0]?.total || 0,
      totalOrders,
      totalUsers,
      totalParts,
      lowStock,
      outOfStock,
      recentOrders,
      ordersByStatus:   Object.fromEntries(statusAgg.map(s => [s._id, s.count])),
      partsByBrand:     brandAgg.map(b => ({ brand: b._id, count: b.count })),
      tierDistribution: Object.fromEntries(tierAgg.map(t => [t._id || 'none', t.count])),
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch stats' })
  }
}

// ── Parts ─────────────────────────────────────────────────────────────────────

const getAllParts = async (req, res) => {
  try {
    const { search, brand, category } = req.query
    const filter = {}
    if (brand)    filter.brand    = brand
    if (category) filter.category = category
    if (search)   filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { manufacturer: { $regex: search, $options: 'i' } },
    ]
    const parts = await Part.find(filter).sort({ brand: 1, category: 1, code: 1 })
    res.json({ parts })
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch parts' })
  }
}

const addPart = async (req, res) => {
  try {
    const { code, name, brand, category, price, stock, manufacturer, weightKg, description } = req.body
    if (!code || !name || !brand || !category || price == null || stock == null) {
      return res.status(400).json({ message: 'Missing required fields' })
    }
    const exists = await Part.findOne({ code })
    if (exists) return res.status(400).json({ message: 'Part code already exists' })
    const { imageUrl } = req.body
    const part = await Part.create({ code, name, brand, category, price, stock,
      manufacturer: manufacturer || '', weightKg: weightKg || 1,
      description: description || '', imageUrl: imageUrl || '' })
    res.status(201).json({ part })
  } catch (err) {
    res.status(500).json({ message: 'Failed to add part' })
  }
}

const updatePart = async (req, res) => {
  try {
    const { name, brand, category, price, stock, manufacturer, weightKg, description, isActive, imageUrl } = req.body
    const part = await Part.findByIdAndUpdate(
      req.params.id,
      { name, brand, category, price, stock, manufacturer, weightKg, description, isActive, imageUrl: imageUrl || '' },
      { new: true }
    )
    if (!part) return res.status(404).json({ message: 'Part not found' })
    res.json({ part })
  } catch (err) {
    res.status(500).json({ message: 'Failed to update part' })
  }
}

const deletePart = async (req, res) => {
  try {
    const part = await Part.findByIdAndDelete(req.params.id)
    if (!part) return res.status(404).json({ message: 'Part not found' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete part' })
  }
}

// ── Orders ────────────────────────────────────────────────────────────────────

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email')
      .lean()
    res.json({ orders })
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
}

const updateShippingStatus = async (req, res) => {
  const { status } = req.body
  const allowed = ['preparing', 'dispatched', 'delivered']
  if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' })
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { 'shipping.status': status },
      { new: true }
    )
    if (!order) return res.status(404).json({ message: 'Order not found' })
    res.json({ order })
  } catch (err) {
    res.status(500).json({ message: 'Failed to update shipping status' })
  }
}

// ── Users ─────────────────────────────────────────────────────────────────────

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-passwordHash -apiKey -cart')
      .sort({ createdAt: -1 })
      .lean()

    const orderCounts = await Order.aggregate([
      { $match: { userId: { $ne: null } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ])
    const countMap = Object.fromEntries(orderCounts.map(o => [o._id.toString(), o.count]))
    const enriched = users.map(u => ({ ...u, orderCount: countMap[u._id.toString()] || 0 }))
    res.json({ users: enriched })
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch users' })
  }
}

const addUser = async (req, res) => {
  try {
    const { name, email, password, role, discountTier } = req.body
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password required' })
    const exists = await User.findOne({ email })
    if (exists) return res.status(400).json({ message: 'Email already in use' })
    const passwordHash = await bcrypt.hash(password, 10)
    const apiKey = crypto.randomBytes(32).toString('hex')
    const tier = role === 'admin' ? null : (discountTier || 'bronze')
    const user = await User.create({ name, email, passwordHash, role: role || 'client',
      discountTier: tier, apiKey })
    res.status(201).json({
      user: { id: user._id, name, email, role: user.role, discountTier: user.discountTier, createdAt: user.createdAt }
    })
  } catch (err) {
    res.status(500).json({ message: 'Failed to add user' })
  }
}

const updateUser = async (req, res) => {
  try {
    const { name, email, password, role, discountTier } = req.body
    const updates = { name, email, role }
    updates.discountTier = role === 'admin' ? null : (discountTier || null)
    if (password) updates.passwordHash = await bcrypt.hash(password, 10)
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true })
      .select('-passwordHash -apiKey -cart')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({ user })
  } catch (err) {
    res.status(500).json({ message: 'Failed to update user' })
  }
}

const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete user' })
  }
}

module.exports = { getStats, getAllParts, addPart, updatePart, deletePart,
                   getAllOrders, updateShippingStatus, getAllUsers, addUser, updateUser, deleteUser }
