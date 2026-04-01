const Product = require('../models/Product')
const Invoice = require('../models/Invoice')

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id
    const products = await Product.find({ createdBy: userId })
    const invoices = await Invoice.find({ createdBy: userId })

    const paidInvoices = invoices.filter(i => i.status === 'Paid')
    const unpaidInvoices = invoices.filter(i => i.status === 'Unpaid')

    const totalRevenue = paidInvoices.reduce((s, i) => s + i.total, 0)
    const totalSales = paidInvoices.reduce((s, i) => s + i.items.reduce((a, it) => a + it.qty, 0), 0)
    const totalCost = unpaidInvoices.reduce((s, i) => s + i.total, 0)
    const inStockQty = products.filter(p => p.status !== 'Out of stock').reduce((s, p) => s + p.quantity, 0)
    const categories = [...new Set(products.map(p => p.category).filter(Boolean))]
    const topProducts = [...products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 6).map(p => p.name)

    // Monthly chart data for last 10 months
    const chartData = []
    for (let i = 9; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const m = d.getMonth()
      const y = d.getFullYear()
      const monthInvoices = invoices.filter(inv => {
        const created = new Date(inv.createdAt)
        return created.getMonth() === m && created.getFullYear() === y
      })
      const purchase = monthInvoices.reduce((s, inv) => s + inv.total, 0)
      const sales = monthInvoices.filter(inv => inv.status === 'Paid').reduce((s, inv) => s + inv.total, 0)
      chartData.push({ month: MONTH_NAMES[m], purchase, sales })
    }

    res.json({
      salesOverview: {
        sales: totalSales,
        revenue: totalRevenue,
        profit: Math.round(totalRevenue * 0.15),
        cost: Math.round(totalRevenue * 0.85) + totalCost,
      },
      purchaseOverview: {
        purchase: invoices.length,
        cost: invoices.reduce((s, i) => s + i.subtotal, 0),
        cancel: 0,
        return: 0,
      },
      inventorySummary: { inStock: inStockQty, toBeReceived: 0 },
      productSummary: {
        suppliers: Math.max(1, Math.floor(products.length / 3)),
        categories: categories.length,
      },
      topProducts: topProducts.length > 0 ? topProducts : ['No products yet'],
      chartData,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

module.exports = { getDashboard }
