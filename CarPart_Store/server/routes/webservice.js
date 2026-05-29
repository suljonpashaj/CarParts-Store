const express = require('express')
const router  = express.Router()
const Part    = require('../models/Part')
const User    = require('../models/User')

const SHIPPING = [
  { country: 'Albania',              distance: 50,   cost: 3  },
  { country: 'Kosovo',               distance: 95,   cost: 5  },
  { country: 'North Macedonia',      distance: 160,  cost: 7  },
  { country: 'Montenegro',           distance: 210,  cost: 8  },
  { country: 'Serbia',               distance: 360,  cost: 10 },
  { country: 'Bosnia & Herzegovina', distance: 460,  cost: 12 },
  { country: 'Croatia',              distance: 560,  cost: 14 },
  { country: 'Slovenia',             distance: 700,  cost: 16 },
  { country: 'Greece',               distance: 490,  cost: 12 },
  { country: 'Bulgaria',             distance: 630,  cost: 14 },
  { country: 'Romania',              distance: 810,  cost: 16 },
  { country: 'Hungary',              distance: 910,  cost: 18 },
  { country: 'Austria',              distance: 1100, cost: 20 },
  { country: 'Switzerland',          distance: 1250, cost: 24 },
  { country: 'Germany',              distance: 1450, cost: 26 },
  { country: 'Czech Republic',       distance: 1150, cost: 22 },
  { country: 'Poland',               distance: 1200, cost: 22 },
  { country: 'Italy',                distance: 820,  cost: 18 },
  { country: 'France',               distance: 1620, cost: 30 },
  { country: 'Spain',                distance: 1900, cost: 34 },
  { country: 'Netherlands',          distance: 1650, cost: 30 },
  { country: 'Belgium',              distance: 1700, cost: 30 },
  { country: 'Sweden',               distance: 1900, cost: 34 },
  { country: 'Norway',               distance: 2100, cost: 38 },
  { country: 'United Kingdom',       distance: 2000, cost: 36 },
  { country: 'Other',                distance: 2500, cost: 45 },
]
const DISCOUNT_RATES = { bronze: 0.05, silver: 0.10, gold: 0.15 }

const apiKeyAuth = async (req, res, next) => {
  const key = req.headers['x-api-key']
  if (!key) return res.status(401).json({ error: 'X-API-Key header required' })
  const user = await User.findOne({ apiKey: key }).select('-passwordHash')
  if (!user) return res.status(403).json({ error: 'Invalid API key' })
  req.apiUser = user
  next()
}

// GET /api/ws/price/:partId
// Returns part price + member discount for the authenticated API user
router.get('/price/:partId', apiKeyAuth, async (req, res) => {
  try {
    const part = await Part.findOne({ _id: req.params.partId, isActive: true })
    if (!part) return res.status(404).json({ error: 'Part not found' })
    const rate = DISCOUNT_RATES[req.apiUser.discountTier] || 0
    res.json({
      partId:          part._id,
      code:            part.code,
      name:            part.name,
      brand:           part.brand,
      category:        part.category,
      stock:           part.stock,
      basePrice:       part.price,
      discountTier:    req.apiUser.discountTier || 'none',
      discountRate:    `${(rate * 100).toFixed(0)}%`,
      discountedPrice: +(part.price * (1 - rate)).toFixed(2),
      currency:        'EUR',
    })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// GET /api/ws/shipping?country=Germany&subtotal=150
// Returns shipping cost + total for the given destination
router.get('/shipping', apiKeyAuth, async (req, res) => {
  const { country, subtotal } = req.query
  const entry = SHIPPING.find(s => s.country.toLowerCase() === (country || '').toLowerCase())
             || SHIPPING.find(s => s.country === 'Other')
  const sub = parseFloat(subtotal) || 0
  res.json({
    country:      entry.country,
    distanceKm:   entry.distance,
    shippingCost: entry.cost,
    subtotal:     +sub.toFixed(2),
    total:        +(sub + entry.cost).toFixed(2),
    currency:     'EUR',
  })
})

// GET /api/ws/parts?brand=bmw&category=engine&inStock=true
// Returns filtered parts with member-discounted prices
router.get('/parts', apiKeyAuth, async (req, res) => {
  try {
    const { brand, category, inStock } = req.query
    const filter = { isActive: true }
    if (brand)              filter.brand    = new RegExp(`^${brand}$`, 'i')
    if (category)           filter.category = category
    if (inStock === 'true') filter.stock    = { $gt: 0 }
    const parts = await Part.find(filter).sort({ brand: 1, name: 1 }).limit(100)
    const rate  = DISCOUNT_RATES[req.apiUser.discountTier] || 0
    res.json({
      count:        parts.length,
      discountTier: req.apiUser.discountTier || 'none',
      parts: parts.map(p => ({
        id:              p._id,
        code:            p.code,
        name:            p.name,
        brand:           p.brand,
        category:        p.category,
        stock:           p.stock,
        basePrice:       p.price,
        discountedPrice: +(p.price * (1 - rate)).toFixed(2),
      })),
    })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
