const Invoice = require('../models/Invoice');
const Product = require('../models/Product');

// GET /api/invoices
const getInvoices = async (req, res) => {
  try {
    const { status, search, from, to, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { customerName:  { $regex: search, $options: 'i' } },
      ];
    }
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(new Date(to).setHours(23, 59, 59));
    }
    const invoices = await Invoice.find(filter)
      .populate('customer', 'firstName lastName phone')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Invoice.countDocuments(filter);
    res.json({ invoices, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/invoices/:id
const getInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('customer', 'firstName lastName phone email address')
      .populate('items.product', 'name sku')
      .populate('createdBy', 'fullName')
      .populate('payments.receivedBy', 'fullName');
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/invoices  (POS Checkout)
const createInvoice = async (req, res) => {
  try {
    const { customer, customerName, items, paymentMethod, amountPaid, notes } = req.body;

    // Validate required fields
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'At least one item is required' });
    }
    if (!paymentMethod) {
      return res.status(400).json({ message: 'Payment method is required' });
    }

    let subtotal = 0;
    let taxAmount = 0;
    const processedItems = [];

    for (const item of items) {
      if (!item.product) {
        return res.status(400).json({ message: 'Product ID missing in cart item' });
      }

      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(400).json({ message: `Product not found: ${item.product}` });
      }

      const qty       = Number(item.quantity) || 1;
      const unitPrice = Number(item.unitPrice) || product.salePrice;
      const discount  = Number(item.discount)  || 0;
      const lineTotal = qty * unitPrice - discount;
      const lineTax   = lineTotal * ((product.taxPercent || 0) / 100);

      subtotal  += lineTotal;
      taxAmount += lineTax;

      processedItems.push({
        product:     product._id,
        productName: product.name,
        sku:         product.sku,
        lotNumber:   item.lotNumber || '',
        quantity:    qty,
        unitPrice:   unitPrice,
        discount:    discount,
        total:       lineTotal,
      });

      // Deduct stock (allow negative for now — adjust per business rules)
      product.currentStock = Math.max(0, product.currentStock - qty);

      if (product.lotTracking && item.lotNumber) {
        const lot = product.lots.find(l => l.lotNumber === item.lotNumber);
        if (lot) lot.quantity = Math.max(0, lot.quantity - qty);
      }

      product.stockMovements.push({
        type:        'sold',
        quantity:    -qty,
        lotNumber:   item.lotNumber || '',
        performedBy: req.user._id,
      });

      await product.save();
    }

    const grandTotal = subtotal + taxAmount;
    const paid = paymentMethod === 'credit'
      ? 0
      : Number(amountPaid) > 0 ? Number(amountPaid) : grandTotal;

    const status = paid >= grandTotal ? 'paid' : 'draft';

    const invoice = await Invoice.create({
      customer:     customer || null,
      customerName: customerName || 'Walk-in',
      items:        processedItems,
      subtotal,
      taxAmount,
      grandTotal,
      amountPaid:   paid,
      balance:      Math.max(0, grandTotal - paid),
      status,
      paymentMethod,
      notes:        notes || '',
      createdBy:    req.user._id,
      payments: paid > 0 ? [{
        method:     paymentMethod,
        amount:     paid,
        receivedBy: req.user._id,
      }] : [],
    });

    await invoice.populate('customer', 'firstName lastName phone');
    res.status(201).json(invoice);

  } catch (err) {
    console.error('Invoice create error:', err);
    res.status(400).json({ message: err.message });
  }
};

// POST /api/invoices/:id/payment
const receivePayment = async (req, res) => {
  try {
    const { method, amount, reference, notes } = req.body;
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    if (invoice.status === 'paid') return res.status(400).json({ message: 'Invoice already paid' });

    invoice.payments.push({
      method,
      amount:     Number(amount),
      reference:  reference || '',
      notes:      notes || '',
      receivedBy: req.user._id,
    });
    invoice.amountPaid += Number(amount);
    invoice.balance     = Math.max(0, invoice.grandTotal - invoice.amountPaid);
    invoice.status      = invoice.balance <= 0 ? 'paid' : 'draft';

    await invoice.save();
    res.json(invoice);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// POST /api/invoices/:id/refund
const refundInvoice = async (req, res) => {
  try {
    const { items, reason } = req.body;
    const original = await Invoice.findById(req.params.id);
    if (!original) return res.status(404).json({ message: 'Invoice not found' });

    let refundTotal = 0;
    const refundItems = [];

    for (const ri of items) {
      const origItem = original.items.find(i => i._id.toString() === ri.itemId);
      if (!origItem) continue;

      const qty       = Number(ri.quantity);
      const lineTotal = qty * origItem.unitPrice;
      refundTotal += lineTotal;

      refundItems.push({
        ...origItem.toObject(),
        quantity: qty,
        total:    lineTotal,
      });

      // Restore stock
      const product = await Product.findById(origItem.product);
      if (product) {
        product.currentStock += qty;
        product.stockMovements.push({
          type:        'returned',
          quantity:    qty,
          performedBy: req.user._id,
          reason:      reason || 'Customer return',
        });
        await product.save();
      }
    }

    const count = await Invoice.countDocuments({ refundRef: { $exists: true, $ne: null } });
    const refundInvoice = await Invoice.create({
      invoiceNumber:   `REF-${String(count + 1).padStart(5, '0')}`,
      customer:        original.customer,
      customerName:    original.customerName,
      items:           refundItems,
      grandTotal:      -refundTotal,
      amountPaid:      -refundTotal,
      balance:         0,
      status:          'refunded',
      originalInvoice: original._id,
      refundRef:       original.invoiceNumber,
      createdBy:       req.user._id,
    });

    original.status = refundItems.length >= original.items.length
      ? 'refunded'
      : 'partially_refunded';
    await original.save();

    res.json(refundInvoice);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// POST /api/invoices/:id/void
const voidInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    if (invoice.status === 'void') return res.status(400).json({ message: 'Already voided' });

    for (const item of invoice.items) {
      const product = await Product.findById(item.product);
      if (product) {
        product.currentStock += item.quantity;
        product.stockMovements.push({
          type:        'voided',
          quantity:    item.quantity,
          performedBy: req.user._id,
        });
        await product.save();
      }
    }

    invoice.status = 'void';
    await invoice.save();
    res.json({ message: 'Invoice voided', invoice });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

module.exports = {
  getInvoices,
  getInvoice,
  createInvoice,
  receivePayment,
  refundInvoice,
  voidInvoice,
};