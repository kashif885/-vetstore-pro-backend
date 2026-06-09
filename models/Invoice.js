const mongoose = require('mongoose');

const invoiceItemSchema = new mongoose.Schema({
  product:      { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  productName:  { type: String },
  sku:          { type: String },
  lotNumber:    { type: String },
  quantity:     { type: Number, required: true },
  unitPrice:    { type: Number, required: true },
  discount:     { type: Number, default: 0 },
  total:        { type: Number, required: true },
});

const paymentSchema = new mongoose.Schema({
  method:     { type: String, enum: ['cash', 'card', 'bank_transfer', 'cheque', 'credit'] },
  amount:     { type: Number },
  reference:  { type: String },
  notes:      { type: String },
  paidAt:     { type: Date, default: Date.now },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const invoiceSchema = new mongoose.Schema({
  invoiceNumber:   { type: String, unique: true },
  customer:        { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  customerName:    { type: String },
  items:           [invoiceItemSchema],
  subtotal:        { type: Number, default: 0 },
  taxAmount:       { type: Number, default: 0 },
  discountAmount:  { type: Number, default: 0 },
  grandTotal:      { type: Number, default: 0 },
  amountPaid:      { type: Number, default: 0 },
  balance:         { type: Number, default: 0 },
  status:          { type: String, enum: ['paid', 'draft', 'partially_refunded', 'refunded', 'void'], default: 'draft' },
  paymentMethod:   { type: String, enum: ['cash', 'card', 'bank_transfer', 'cheque', 'credit'] },
  payments:        [paymentSchema],
  refundRef:       { type: String },
  originalInvoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
  notes:           { type: String },
  createdBy:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Remove next() — Mongoose 9 awaits async pre hooks automatically
invoiceSchema.pre('save', async function () {
  if (!this.invoiceNumber) {
    const count = await mongoose.model('Invoice').countDocuments();
    this.invoiceNumber = `INV-${String(count + 1).padStart(5, '0')}`;
  }
});

module.exports = mongoose.model('Invoice', invoiceSchema);