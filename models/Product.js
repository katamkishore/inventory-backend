const mongoose = require('mongoose')

const productSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, default: 0 },
  unit: { type: String, required: true },
  expiryDate: { type: String },
  thresholdValue: { type: Number, required: true, default: 5 },
  imageUrl: { type: String, default: '' },
  status: { type: String, enum: ['In stock', 'Low stock', 'Out of stock'], default: 'In stock' },
  salesCount: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })

productSchema.index({ productId: 1, createdBy: 1 }, { unique: true })

module.exports = mongoose.model('Product', productSchema)
