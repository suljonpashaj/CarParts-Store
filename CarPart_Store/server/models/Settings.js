const mongoose = require('mongoose')

const settingsSchema = new mongoose.Schema({
  warehouseLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  shippingRatePerKm: { type: Number, required: true, default: 0.5 },
  discountTiers: {
    bronze: { type: Number, default: 5  },
    silver: { type: Number, default: 10 },
    gold:   { type: Number, default: 15 },
  },
})

module.exports = mongoose.model('Settings', settingsSchema)
