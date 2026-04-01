const Invoice = require('../models/Invoice')

// GET /api/invoices
const getInvoices = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query
    const query = { createdBy: req.user._id }
    if (search) query.$or = [
      { invoiceId: { $regex: search, $options: 'i' } },
      { referenceNumber: { $regex: search, $options: 'i' } },
    ]
    const total = await Invoice.countDocuments(query)
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
    const overallStats = await getInvoiceStats(req.user._id)
    res.json({ invoices, total, page: Number(page), pages: Math.ceil(total / limit), overallStats })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

async function getInvoiceStats(userId) {
  const allInvoices = await Invoice.find({ createdBy: userId })
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const recentTxns = allInvoices.filter(i => new Date(i.createdAt) >= sevenDaysAgo).length
  const total = allInvoices.length
  const processed = allInvoices.filter(i => i.status === 'Paid').length
  const paidInvoices = allInvoices.filter(i => i.status === 'Paid')
  const unpaidInvoices = allInvoices.filter(i => i.status === 'Unpaid')
  const paidAmount = paidInvoices.reduce((s, i) => s + i.total, 0)
  const unpaidAmount = unpaidInvoices.reduce((s, i) => s + i.total, 0)
  return {
    recentTransactions: recentTxns,
    totalInvoices: total,
    processed,
    paidAmount,
    paidCustomers: paidInvoices.length,
    unpaidAmount,
    unpaidOrders: unpaidInvoices.length,
    pendingPayment: unpaidInvoices.length,
  }
}

// GET /api/invoices/:id
const getInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, createdBy: req.user._id })
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    res.json(invoice)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// PUT /api/invoices/:id
const updateInvoice = async (req, res) => {
  try {
    const { status } = req.body
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { status },
      { new: true }
    )
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    res.json(invoice)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// DELETE /api/invoices/:id
const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id })
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

module.exports = { getInvoices, getInvoice, updateInvoice, deleteInvoice }
