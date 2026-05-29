const mongoose = require('mongoose')

const servicePartSchema = new mongoose.Schema({
  partId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true },
  name:      String,
  quantity:  { type: Number, required: true },
  unitPrice: { type: Number, required: true },
}, { _id: false })

const serviceOrderSchema = new mongoose.Schema({
  clientId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  technicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  vehicleInfo:  String,
  description:  String,
  parts:        [servicePartSchema],
  laborCost:    { type: Number, default: 0 },
  status:       {
    type: String,
    enum: ['open', 'in_progress', 'completed', 'cancelled'],
    default: 'open',
  },
}, { timestamps: true })

module.exports = mongoose.model('ServiceOrder', serviceOrderSchema)
