const Invoice = require('../models/Invoice');
const Product = require('../models/Product');

const getDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    // Today's revenue
    const todayInvoices = await Invoice.find({ status: 'paid', createdAt: { $gte: today } });
    const revenueToday = todayInvoices.reduce((s, i) => s + i.amountPaid, 0);

    // This month revenue
    const monthInvoices = await Invoice.find({ status: 'paid', createdAt: { $gte: monthStart } });
    const revenueMonth = monthInvoices.reduce((s, i) => s + i.amountPaid, 0);

    // Outstanding
    const outstanding = await Invoice.find({ status: 'draft' });
    const outstandingTotal = outstanding.reduce((s, i) => s + i.balance, 0);

    // Low stock
    const products = await Product.find({ isActive: true }, 'name currentStock reorderPoint');
    const lowStock  = products.filter(p => p.currentStock <= p.reorderPoint && p.currentStock > 0);
    const outOfStock = products.filter(p => p.currentStock === 0);

    // Recent sales
    const recentSales = await Invoice.find()
      .populate('customer', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(8)
      .select('invoiceNumber customerName customer grandTotal status createdAt');

    res.json({
      revenueToday,
      revenueMonth,
      outstandingCount: outstanding.length,
      outstandingTotal,
      lowStockCount:  lowStock.length,
      outOfStockCount: outOfStock.length,
      lowStockItems:  [...outOfStock, ...lowStock].map(p => ({
        _id: p._id, name: p.name, currentStock: p.currentStock, reorderPoint: p.reorderPoint,
      })),
      recentSales,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboard };