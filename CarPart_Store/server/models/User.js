const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name:         { type: String, required: true },
  email:        { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role:         { type: String, enum: ['client', 'admin', 'technician'], default: 'client' },
  discountTier: { type: String, enum: ['bronze', 'silver', 'gold'], default: null },
  address: {
    street: String,
    city:   String,
    lat:    Number,
    lng:    Number,
  },
  apiKey: { type: String, default: null },
  cart:   { type: Array, default: [] },
}, { timestamps: true })

module.exports = mongoose.model('User', userSchema)
