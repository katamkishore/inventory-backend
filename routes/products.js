const express = require('express')
const router = express.Router()
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const { protect } = require('../middleware/auth')
const { getProducts, createProduct, uploadCSV, buyProduct, deleteProduct } = require('../controllers/productController')

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads')
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
})
const csvStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `csv-${Date.now()}.csv`),
})

const uploadImage = multer({ storage: imageStorage })
const uploadCsvFile = multer({ storage: csvStorage })

router.get('/', protect, getProducts)
router.post('/', protect, uploadImage.single('image'), createProduct)
router.post('/csv', protect, uploadCsvFile.single('file'), uploadCSV)
router.post('/:id/buy', protect, buyProduct)
router.delete('/:id', protect, deleteProduct)

module.exports = router
