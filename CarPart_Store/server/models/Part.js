const mongoose = require('mongoose')

const partSchema = new mongoose.Schema({
  code:         { type: String, required: true, unique: true },
  name:         { type: String, required: true },
  description:  String,
  brand:        { type: String, required: true },
  category:     { type: String, required: true },
  manufacturer: String,
  price:        { type: Number, required: true },
  stock:        { type: Number, required: true, default: 0 },
  weightKg:     { type: Number, required: true, default: 1 },
  imageUrl:     String,
  isActive:     { type: Boolean, default: true },
}, { timestamps: true })

module.exports = mongoose.model('Part', partSchema)
