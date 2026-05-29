const Part = require('../models/Part')

const getParts = async (req, res) => {
  try {
    const { brand, category } = req.query
    const filter = { isActive: true }
    if (brand) filter.brand = new RegExp(`^${brand}$`, 'i')
    if (category) filter.category = category
    const parts = await Part.find(filter).sort({ category: 1, name: 1 })
    res.json(parts)
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch parts' })
  }
}

const getPartById = async (req, res) => {
  try {
    const part = await Part.findOne({ _id: req.params.id, isActive: true })
    if (!part) return res.status(404).json({ message: 'Part not found' })
    res.json(part)
  } catch (err) {
    res.status(500).json({ message: 'Part not found' })
  }
}

module.exports = { getParts, getPartById }
