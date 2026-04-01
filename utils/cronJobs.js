const cron = require('node-cron')
const Product = require('../models/Product')

function getStatus(quantity, threshold) {
  if (quantity === 0) return 'Out of stock'
  if (quantity <= threshold) return 'Low stock'
  return 'In stock'
}

async function checkAndUpdateStockStatus() {
  try {
    const products = await Product.find({})
    const updates = products.map(p => {
      const newStatus = getStatus(p.quantity, p.thresholdValue)
      if (newStatus !== p.status) {
        return Product.findByIdAndUpdate(p._id, { status: newStatus })
      }
      return null
    })
    await Promise.all(updates.filter(Boolean))
    console.log('[Cron] Stock status check complete')
  } catch (err) {
    console.error('[Cron] Error:', err.message)
  }
}

function startCronJobs() {
  // Run every day at midnight (12:00 AM)
  cron.schedule('0 0 * * *', checkAndUpdateStockStatus)
  console.log('[Cron] Stock check job scheduled (every day at midnight)')
}

module.exports = { startCronJobs, checkAndUpdateStockStatus, getStatus }
