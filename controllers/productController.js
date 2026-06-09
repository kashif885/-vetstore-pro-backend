const Product = require('../models/Product');

const getProducts = async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = { isActive: true };
    if (category && category !== 'All') filter.category = category;
    if (search) {
      filter.$or = [
        { name:        { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { sku:         { $regex: search, $options: 'i' } },
      ];
    }
    const products = await Product.find(filter, '-stockMovements').sort({ name: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('stockMovements.performedBy', 'fullName');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createProduct = async (req, res) => {
  try {
    // Auto-generate SKU if not provided
    if (!req.body.sku) {
      const count = await Product.countDocuments();
      req.body.sku = `PRD-${String(count + 1).padStart(5, '0')}`;
    }
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const receiveStock = async (req, res) => {
  try {
    const { quantity, lotNumber, expiryDate, notes } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    product.currentStock += Number(quantity);

    if (product.lotTracking && lotNumber) {
      const existingLot = product.lots.find(l => l.lotNumber === lotNumber);
      if (existingLot) {
        existingLot.quantity += Number(quantity);
      } else {
        product.lots.push({ lotNumber, expiryDate, quantity: Number(quantity) });
      }
    }

    product.stockMovements.push({
      type: 'received', quantity: Number(quantity), lotNumber,
      notes, performedBy: req.user._id,
    });

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const adjustStock = async (req, res) => {
  try {
    const { type, quantity, reason, lotNumber, notes } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const qty = Number(quantity);
    const change = type === 'add' ? qty : -qty;

    product.currentStock += change;
    if (product.currentStock < 0) product.currentStock = 0;

    if (product.lotTracking && lotNumber) {
      const lot = product.lots.find(l => l.lotNumber === lotNumber);
      if (lot) lot.quantity += change;
    }

    product.stockMovements.push({
      type: 'adjusted', quantity: change, lotNumber, reason, notes, performedBy: req.user._id,
    });

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, receiveStock, adjustStock };