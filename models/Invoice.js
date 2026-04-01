const mongoose = require('mongoose')

const invoiceItemSchema = new mongoose.Schema({
  productId: String,
  name: String,
  qty: Number,
  price: Number,
})

const invoiceSchema = new mongoose.Schema({
  invoiceId: { type: String, required: true },
  referenceNumber: { type: String, required: true },
  billedTo: {
    name: { type: String, default: 'Company Name' },
    address: { type: String, default: 'Company address' },
    city: { type: String, default: 'City, Country - 00000' },
  },
  items: [invoiceItemSchema],
  subtotal: { type: Number, required: true },
  tax: { type: Number, required: true },
  total: { type: Number, required: true },
  status: { type: String, enum: ['Paid', 'Unpaid'], default: 'Unpaid' },
  dueDate: { type: Date, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })

module.exports = mongoose.model('Invoice', invoiceSchema)
