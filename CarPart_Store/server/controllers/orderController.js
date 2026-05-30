const Order = require('../models/Order')
const User  = require('../models/User')
const Part  = require('../models/Part')

const createOrder = async (req, res) => {
  try {
    const { items, shipping, paymentLast4, subtotal, shippingCost, total } = req.body

    if (!items?.length) return res.status(400).json({ message: 'Cart is empty' })

    // Validate stock for every item before touching anything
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
    }

    const order = await Order.create({
      userId: req.user?.id || null,
      items:  items.map(i => ({
        partId:        i.partId,
        name:          i.name,
        brand:         i.brand,
        category:      i.category,
        imageIndex:    i.imageIndex || 1,
        imageUrl:      i.imageUrl || '',
        quantity:      i.quantity,
        unitPrice:     i.unitPrice,
        originalPrice: i.originalPrice,
        lineTotal:     i.unitPrice * i.quantity,
      })),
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
      items.map(i => Part.findByIdAndUpdate(i.partId, { $inc: { stock: -i.quantity } }))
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
