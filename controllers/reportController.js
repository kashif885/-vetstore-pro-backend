const Invoice = require('../models/Invoice');

const getMedicineLedger = async (req, res) => {
  try {
    const { from, to, product: productSearch, batch, customer: customerSearch, staff } = req.query;

    const matchFilter = { status: { $nin: ['void', 'refunded'] } };
    if (from || to) {
      matchFilter.createdAt = {};
      if (from) matchFilter.createdAt.$gte = new Date(from);
      if (to)   matchFilter.createdAt.$lte = new Date(new Date(to).setHours(23, 59, 59));
    }

    const invoices = await Invoice.find(matchFilter)
      .populate('customer', 'firstName lastName phone')
      .populate('items.product', 'name sku category')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 });

    // Flatten to item-level rows
    let rows = [];
    for (const inv of invoices) {
      for (const item of inv.items) {
        rows.push({
          date:       inv.createdAt,
          invoice:    inv.invoiceNumber,
          customer:   inv.customer ? `${inv.customer.firstName} ${inv.customer.lastName}` : inv.customerName,
          phone:      inv.customer?.phone || '',
          staff:      inv.createdBy?.fullName || '',
          product:    item.productName,
          sku:        item.sku,
          batch:      item.lotNumber || '',
          quantity:   item.quantity,
          unitPrice:  item.unitPrice,
          total:      item.total,
        });
      }
    }

    // Apply item-level filters
    if (productSearch) rows = rows.filter(r => r.product?.toLowerCase().includes(productSearch.toLowerCase()) || r.sku?.toLowerCase().includes(productSearch.toLowerCase()));
    if (batch)         rows = rows.filter(r => r.batch?.toLowerCase().includes(batch.toLowerCase()));
    if (customerSearch) rows = rows.filter(r => r.customer?.toLowerCase().includes(customerSearch.toLowerCase()));
    if (staff)         rows = rows.filter(r => r.staff?.toLowerCase().includes(staff.toLowerCase()));

    const totalRevenue  = rows.reduce((s, r) => s + r.total, 0);
    const totalQty      = rows.reduce((s, r) => s + r.quantity, 0);
    const uniqueCustomers = new Set(rows.map(r => r.customer)).size;
    const uniqueProducts  = new Set(rows.map(r => r.product)).size;

    res.json({ rows, stats: { totalRevenue, totalQty, uniqueCustomers, uniqueProducts } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getMedicineLedger };