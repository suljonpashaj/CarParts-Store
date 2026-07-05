const Order = require('../models/Order')
const User  = require('../models/User')
const Part  = require('../models/Part')

// Mirrors the shipping table in webservice.js — single source of truth would be better,
// but kept here to avoid a circular dependency for now.
const SHIPPING_TABLE = [
  { country: 'Albania',              cost: 3  },
  { country: 'Kosovo',               cost: 5  },
  { country: 'North Macedonia',      cost: 7  },
  { country: 'Montenegro',           cost: 8  },
  { country: 'Serbia',               cost: 10 },
  { country: 'Bosnia & Herzegovina', cost: 12 },
  { country: 'Croatia',              cost: 14 },
  { country: 'Slovenia',             cost: 16 },
  { country: 'Greece',               cost: 12 },
  { country: 'Bulgaria',             cost: 14 },
  { country: 'Romania',              cost: 16 },
  { country: 'Hungary',              cost: 18 },
  { country: 'Austria',              cost: 20 },
  { country: 'Switzerland',          cost: 24 },
  { country: 'Germany',              cost: 26 },
  { country: 'Czech Republic',       cost: 22 },
  { country: 'Poland',               cost: 22 },
  { country: 'Italy',                cost: 18 },
  { country: 'France',               cost: 30 },
  { country: 'Spain',                cost: 34 },
  { country: 'Netherlands',          cost: 30 },
  { country: 'Belgium',              cost: 30 },
  { country: 'Sweden',               cost: 34 },
  { country: 'Norway',               cost: 38 },
  { country: 'United Kingdom',       cost: 36 },
  { country: 'Other',                cost: 45 },
]

const DISCOUNT_RATES = { bronze: 0.05, silver: 0.10, gold: 0.15 }

const createOrder = async (req, res) => {
  try {
    const { items, shipping, paymentLast4 } = req.body

    if (!items?.length) return res.status(400).json({ message: 'Cart is empty' })

    // Validate stock and fetch server-side prices for every item
    const verifiedItems = []
    for (const item of items) {
      const part = await Part.findById(item.partId)
      if (!part || !part.isActive) {
        return res.status(400).json({ message: `"${item.name}" is no longer available.` })
      }
      if (part.stock < item.quantity) {
        return res.status(400).json({
          message: part.stock === 0
            ? `"${item.name}" is out of stock.`
            : `Only ${part.stock} unit(s) of "${item.name}" available.`,
        })
      }
      verifiedItems.push({ item, part })
    }

    // Recalculate totals server-side — never trust client prices
    const discountRate = DISCOUNT_RATES[req.user?.discountTier] || 0
    const serverItems  = verifiedItems.map(({ item, part }) => {
      const unitPrice = +(part.price * (1 - discountRate)).toFixed(2)
      return {
        partId:        part._id,
        name:          part.name,
        brand:         part.brand,
        category:      part.category,
        imageIndex:    item.imageIndex || 1,
        imageUrl:      item.imageUrl || '',
        quantity:      item.quantity,
        unitPrice,
        originalPrice: part.price,
        lineTotal:     +(unitPrice * item.quantity).toFixed(2),
      }
    })

    const subtotal = +serverItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2)

    const shippingEntry =
      SHIPPING_TABLE.find(s => s.country.toLowerCase() === (shipping?.country || '').toLowerCase()) ||
      SHIPPING_TABLE.find(s => s.country === 'Other')
    const shippingCost = shippingEntry.cost
    const total = +(subtotal + shippingCost).toFixed(2)

    const order = await Order.create({
      userId: req.user?.id || null,
      items:  serverItems,
      shipping: {
        fullName:   shipping.fullName,
        email:      shipping.email,
        address:    shipping.address,
        city:       shipping.city,
        country:    shipping.country,
        postalCode: shipping.postalCode,
        distanceKm: shipping.distanceKm,
        lat:        shipping.lat,
        lng:        shipping.lng,
        cost:       shippingCost,
      },
      payment: {
        method: 'card',
        last4:  paymentLast4,
        status: 'succeeded',
        paidAt: new Date(),
      },
      subtotal,
      shippingCost,
      total,
      status: 'paid',
    })

    // Decrement stock for each ordered item
    await Promise.all(
      serverItems.map(i => Part.findByIdAndUpdate(i.partId, { $inc: { stock: -i.quantity } }))
    )

    // Clear server cart for logged-in users
    if (req.user) {
      await User.findByIdAndUpdate(req.user.id, { cart: [] })
    }

    // Tier progression: bronze → silver at 3 orders, silver → gold at 6 (clients only)
    let newTier = null
    if (req.user?.role === 'client') {
      const totalOrders = await Order.countDocuments({ userId: req.user.id })
      const currentTier = req.user.discountTier
      let calculatedTier = currentTier
      if (totalOrders >= 6)      calculatedTier = 'gold'
      else if (totalOrders >= 3) calculatedTier = 'silver'
      else                       calculatedTier = 'bronze'

      if (calculatedTier !== currentTier) {
        await User.findByIdAndUpdate(req.user.id, { discountTier: calculatedTier })
        newTier = calculatedTier
      }
    }

    res.status(201).json({ order, newTier })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to place order' })
  }
}

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 })
    res.json({ orders })
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
}

module.exports = { createOrder, getOrders }
