const fs = require('fs')
const Papa = require('papaparse')
const Product = require('../models/Product')
const { checkAndUpdateStockStatus, getStatus } = require('../utils/cronJobs')

/** Maps common CSV / Excel header variants to schema field names */
const HEADER_ALIASES = {
  productid: 'productId',
  'product id': 'productId',
  product_id: 'productId',
  sku: 'productId',
  'product sku': 'productId',
  itemid: 'productId',
  'item id': 'productId',
  item_id: 'productId',
  code: 'productId',
  'product code': 'productId',
  name: 'name',
  'product name': 'name',
  productname: 'name',
  category: 'category',
  price: 'price',
  'unit price': 'price',
  quantity: 'quantity',
  qty: 'quantity',
  stock: 'quantity',
  'stock qty': 'quantity',
  unit: 'unit',
  uom: 'unit',
  expirydate: 'expiryDate',
  'expiry date': 'expiryDate',
  expiry: 'expiryDate',
  thresholdvalue: 'thresholdValue',
  'threshold value': 'thresholdValue',
  threshold: 'thresholdValue',
}

function mapCsvHeader({ header }) {
  const raw = String(header ?? '').replace(/^\uFEFF/, '').trim()
  if (!raw) return '_empty'
  const key = raw.toLowerCase()
  if (HEADER_ALIASES[key]) return HEADER_ALIASES[key]
  const squashed = key.replace(/\s+/g, '')
  if (HEADER_ALIASES[squashed]) return HEADER_ALIASES[squashed]
  return squashed
}

/** Parse full file as UTF-8; Papa infers delimiter (comma / semicolon / tab). */
function parseCsvFileToRows(filePath) {
  const buf = fs.readFileSync(filePath)
  let text = buf.toString('utf8')
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => mapCsvHeader({ header: h }),
  })
  return Array.isArray(parsed.data) ? parsed.data : []
}

function parseNumericCell(val) {
  if (val == null || val === '') return NaN
  const s = String(val).replace(/[₹$€£\s]/g, '').replace(/,/g, '')
  const m = s.match(/^-?\d*\.?\d+/)
  const n = m ? Number(m[0]) : Number(s)
  return Number.isFinite(n) ? n : NaN
}

function rowHasAnyValue(row) {
  if (!row || typeof row !== 'object') return false
  return Object.entries(row).some(([k, v]) => k !== '_empty' && v != null && String(v).trim() !== '')
}

// GET /api/products
const getProducts = async (req, res) => {
  try {
    const { search = '' } = req.query
    const pageNum = Math.max(1, Number(req.query.page) || 1)
    const limitNum = Math.min(100, Math.max(1, Number(req.query.limit) || 10))
    const query = { createdBy: req.user._id }
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { productId: { $regex: search, $options: 'i' } },
    ]
    const total = await Product.countDocuments(query)
    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
    const pages = Math.max(1, Math.ceil(total / limitNum))
    res.json({ products, total, page: pageNum, pages, limit: limitNum })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/products
const createProduct = async (req, res) => {
  try {
    const { productId, name, category, price, quantity, unit, expiryDate, thresholdValue } = req.body
    if (!productId || !name || !category || !price || !quantity || !unit)
      return res.status(400).json({ message: 'Required fields missing' })
    const exists = await Product.findOne({ productId, createdBy: req.user._id })
    if (exists) return res.status(400).json({ message: 'Product ID already exists' })
    const qty = Number(quantity)
    const threshold = Number(thresholdValue) || 5
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : ''
    const product = await Product.create({
      productId, name, category,
      price: Number(price), quantity: qty, unit,
      expiryDate, thresholdValue: threshold,
      imageUrl,
      status: getStatus(qty, threshold),
      createdBy: req.user._id,
    })
    res.status(201).json(product)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// POST /api/products/csv
const uploadCSV = async (req, res) => {
  const filePath = req.file?.path
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
    const results = parseCsvFileToRows(filePath).filter(rowHasAnyValue)
    const errors = []
    let created = 0
    for (const row of results) {
      try {
        const name = row.name != null ? String(row.name).trim() : ''
        if (!name) { errors.push(`Row skipped: name is required`); continue }

        const priceNum = parseNumericCell(row.price)
        const qtyNum = parseNumericCell(row.quantity)
        if (!Number.isFinite(priceNum)) { errors.push(`Row skipped (${name}): invalid or missing price`); continue }
        if (!Number.isFinite(qtyNum)) { errors.push(`Row skipped (${name}): invalid or missing quantity`); continue }

        // Auto-generate productId from name if not provided
        const rawId = row.productId != null ? String(row.productId).trim() : ''
        const productId = rawId || name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now()

        // Default category and unit if not provided
        const category = (row.category != null ? String(row.category).trim() : '') || 'General'
        const unit = (row.unit != null ? String(row.unit).trim() : '') || 'pcs'

        const expiryDate = row.expiryDate != null ? String(row.expiryDate).trim() : ''
        const thresholdRaw = row.thresholdValue
        const exists = await Product.findOne({ productId, createdBy: req.user._id })
        if (exists) { errors.push(`Product ID ${productId} already exists`); continue }
        const threshold = thresholdRaw !== '' && thresholdRaw !== undefined && thresholdRaw !== null
          ? parseNumericCell(thresholdRaw)
          : 5
        const thresholdFinal = Number.isFinite(threshold) ? threshold : 5
        const qtyFinal = Math.max(0, Math.round(qtyNum))
        await Product.create({
          productId, name, category,
          price: priceNum, quantity: qtyFinal, unit,
          expiryDate: expiryDate || undefined,
          thresholdValue: thresholdFinal,
          status: getStatus(qtyFinal, thresholdFinal),
          createdBy: req.user._id,
        })
        created++
      } catch (e) {
        errors.push(`Error processing row: ${e.message}`)
      }
    }
    res.json({ success: true, created, rowsRead: results.length, errors })
  } catch (err) {
    res.status(500).json({ message: err.message || 'CSV processing failed' })
  } finally {
    if (filePath) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
      } catch (_) { /* ignore */ }
    }
  }
}

// POST /api/products/:id/buy
const buyProduct = async (req, res) => {
  try {
    const { quantity } = req.body
    if (!quantity || quantity <= 0) return res.status(400).json({ message: 'Invalid quantity' })
    const product = await Product.findOne({ _id: req.params.id, createdBy: req.user._id })
    if (!product) return res.status(404).json({ message: 'Product not found' })
    if (product.quantity < quantity) return res.status(400).json({ message: 'Insufficient stock' })

    product.quantity -= Number(quantity)
    product.salesCount += Number(quantity)
    product.status = getStatus(product.quantity, product.thresholdValue)
    await product.save()

    // Create invoice
    const Invoice = require('../models/Invoice')
    const count = await Invoice.countDocuments({ createdBy: req.user._id })
    const subtotal = product.price * quantity
    const tax = Math.round(subtotal * 0.1)
    const total = subtotal + tax
    const invoice = await Invoice.create({
      invoiceId: `INV-${String(1000 + count + 1).padStart(4, '0')}`,
      referenceNumber: `INV-${Math.floor(Math.random() * 900 + 100)}`,
      items: [{ productId: product.productId, name: product.name, qty: Number(quantity), price: product.price }],
      subtotal, tax, total,
      status: 'Unpaid',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdBy: req.user._id,
    })

    await checkAndUpdateStockStatus()
    res.json({ success: true, product, invoice })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// DELETE /api/products/:id
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id })
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

module.exports = { getProducts, createProduct, uploadCSV, buyProduct, deleteProduct }
