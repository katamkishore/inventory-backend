const express = require('express')
const router = express.Router()
const { protect } = require('../middleware/auth')
const { getStatistics, updateCardOrder } = require('../controllers/statisticsController')

router.get('/', protect, getStatistics)
router.put('/card-order', protect, updateCardOrder)

module.exports = router
