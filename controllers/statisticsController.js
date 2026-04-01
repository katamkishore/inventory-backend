const Product = require('../models/Product')
const Invoice = require('../models/Invoice')
const User = require('../models/User')

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const getStatistics = async (req, res) => {
  try {
    const userId = req.user._id
    const products = await Product.find({ createdBy: userId })
    const invoices = await Invoice.find({ createdBy: userId })
    const user = await User.findById(userId)

    const paidInvoices = invoices.filter(i => i.status === 'Paid')
    const totalRevenue = paidInvoices.reduce((s, i) => s + i.total, 0)
    const productsSold = paidInvoices.reduce((s, i) => s + i.items.reduce((a, it) => a + it.qty, 0), 0)
    const productsInStock = products.filter(p => p.status !== 'Out of stock').reduce((s, p) => s + p.quantity, 0)

    // Monthly chart data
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

    const topProducts = [...products]
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 6)
      .map(p => ({ name: p.name, salesCount: p.salesCount }))

    res.json({
      totalRevenue,
      productsSold,
      productsInStock,
      chartData,
      topProducts,
      cardOrder: user.cardOrder || ['revenue', 'sold', 'stock'],
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

const updateCardOrder = async (req, res) => {
  try {
    const { order } = req.body
    await User.findByIdAndUpdate(req.user._id, { cardOrder: order })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

module.exports = { getStatistics, updateCardOrder }
