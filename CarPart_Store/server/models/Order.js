const mongoose = require('mongoose')

const orderItemSchema = new mongoose.Schema({
  partId:        String,
  name:          String,
  brand:         String,
  category:      String,
  imageIndex:    Number,
  imageUrl:      String,
  quantity:      { type: Number, required: true },
  unitPrice:     { type: Number, required: true },
  originalPrice: { type: Number, required: true },
  lineTotal:     { type: Number, required: true },
}, { _id: false })

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  items:  [orderItemSchema],
  shipping: {
    fullName:    String,
    email:       String,
    address:     String,
    city:        String,
    country:     String,
    postalCode:  String,
    distanceKm:  Number,
    lat:         Number,
    lng:         Number,
    cost:        { type: Number, default: 0 },
    status:      { type: String, enum: ['preparing', 'dispatched', 'delivered'], default: 'preparing' },
    trackingCode: String,
  },
  payment: {
    method: { type: String, default: 'card' },
    last4:  String,
    status: { type: String, enum: ['pending', 'succeeded', 'failed'], default: 'succeeded' },
    paidAt: { type: Date, default: Date.now },
  },
  subtotal:     { type: Number, required: true },
  shippingCost: { type: Number, default: 0 },
  total:        { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'paid', 'fulfilled', 'shipped', 'completed', 'cancelled'],
    default: 'paid',
  },
}, { timestamps: true })

module.exports = mongoose.model('Order', orderSchema)
