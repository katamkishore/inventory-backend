const express = require('express')
const router = express.Router()
const { protect } = require('../middleware/auth')
const { getInvoices, getInvoice, updateInvoice, deleteInvoice } = require('../controllers/invoiceController')

router.get('/', protect, getInvoices)
router.get('/:id', protect, getInvoice)
router.put('/:id', protect, updateInvoice)
router.delete('/:id', protect, deleteInvoice)

module.exports = router
