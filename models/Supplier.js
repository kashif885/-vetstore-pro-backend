const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  companyName:   { type: String, required: true, trim: true },
  contactPerson: { type: String, trim: true },
  phone:         { type: String, trim: true },
  email:         { type: String, trim: true, lowercase: true },
  address:       { type: String, trim: true },
  notes:         { type: String },
  isActive:      { type: Boolean, default: true },
}, { timestamps: true });

const poItemSchema = new mongoose.Schema({
  product:     { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String },
  quantity:    { type: Number, required: true },
  unitCost:    { type: Number, required: true },
  lotNumber:   { type: String },
  expiryDate:  { type: Date },
  total:       { type: Number },
});

const purchaseOrderSchema = new mongoose.Schema({
  poNumber:         { type: String, unique: true },
  supplier:         { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  items:            [poItemSchema],
  grandTotal:       { type: Number, default: 0 },
  status:           { type: String, enum: ['draft', 'ordered', 'partial', 'received', 'cancelled'], default: 'draft' },
  expectedDelivery: { type: Date },
  notes:            { type: String },
  createdBy:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  receivedAt:       { type: Date },
}, { timestamps: true });

// Remove next() — Mongoose 9 awaits async pre hooks automatically
purchaseOrderSchema.pre('save', async function () {
  if (!this.poNumber) {
    const count = await mongoose.model('PurchaseOrder').countDocuments();
    this.poNumber = `PO-${String(count + 1).padStart(5, '0')}`;
  }
});

const Supplier      = mongoose.model('Supplier', supplierSchema);
const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);

module.exports = { Supplier, PurchaseOrder };