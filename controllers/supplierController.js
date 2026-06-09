const { Supplier, PurchaseOrder } = require('../models/Supplier');
const Product = require('../models/Product');

const getSuppliers = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { isActive: true };
    if (search) filter.companyName = { $regex: search, $options: 'i' };
    res.json(await Supplier.find(filter).sort({ companyName: 1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createSupplier = async (req, res) => {
  try {
    res.status(201).json(await Supplier.create(req.body));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updateSupplier = async (req, res) => {
  try {
    const s = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!s) return res.status(404).json({ message: 'Supplier not found' });
    res.json(s);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deleteSupplier = async (req, res) => {
  try {
    await Supplier.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Supplier removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getPurchaseOrders = async (req, res) => {
  try {
    const filter = req.params.supplierId ? { supplier: req.params.supplierId } : {};
    const pos = await PurchaseOrder.find(filter)
      .populate('supplier', 'companyName')
      .populate('items.product', 'name sku')
      .sort({ createdAt: -1 });
    res.json(pos);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createPurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(po);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const receivePurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: 'PO not found' });
    if (po.status === 'received') return res.status(400).json({ message: 'Already received' });

    for (const item of po.items) {
      const product = await Product.findById(item.product);
      if (!product) continue;
      product.currentStock += item.quantity;
      if (product.lotTracking && item.lotNumber) {
        const lot = product.lots.find(l => l.lotNumber === item.lotNumber);
        if (lot) {
          lot.quantity += item.quantity;
        } else {
          product.lots.push({ lotNumber: item.lotNumber, expiryDate: item.expiryDate, quantity: item.quantity });
        }
      }
      product.stockMovements.push({
        type: 'received', quantity: item.quantity, lotNumber: item.lotNumber,
        reference: po.poNumber, performedBy: req.user._id,
      });
      await product.save();
    }

    po.status = 'received';
    po.receivedAt = new Date();
    await po.save();
    res.json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const cancelPurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findByIdAndUpdate(req.params.id, { status: 'cancelled' }, { new: true });
    if (!po) return res.status(404).json({ message: 'PO not found' });
    res.json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getSuppliers, createSupplier, updateSupplier, deleteSupplier, getPurchaseOrders, createPurchaseOrder, receivePurchaseOrder, cancelPurchaseOrder };