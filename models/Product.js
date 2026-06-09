const mongoose = require('mongoose');

const lotSchema = new mongoose.Schema({
  lotNumber:   { type: String, required: true },
  expiryDate:  { type: Date },
  quantity:    { type: Number, default: 0 },
  receivedAt:  { type: Date, default: Date.now },
});

const stockMovementSchema = new mongoose.Schema({
  date:        { type: Date, default: Date.now },
  type:        { type: String, enum: ['received', 'sold', 'adjusted', 'returned', 'voided'] },
  quantity:    { type: Number }, // positive = in, negative = out
  lotNumber:   { type: String },
  reason:      { type: String },
  reference:   { type: String }, // invoice number or PO number
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes:       { type: String },
});

const productSchema = new mongoose.Schema({
  sku:                { type: String, required: true, unique: true, uppercase: true, trim: true },
  name:               { type: String, required: true, trim: true },
  genericName:        { type: String, trim: true },
  category:           { type: String, enum: ['Medication', 'Vaccine', 'CS', 'Feed', 'Equipment', 'Supplies', 'Other'], default: 'Medication' },
  unit:               { type: String, default: 'piece' },
  salePrice:          { type: Number, required: true, default: 0 },
  costPrice:          { type: Number, default: 0 },
  taxPercent:         { type: Number, default: 0 },
  reorderPoint:       { type: Number, default: 10 },
  currentStock:       { type: Number, default: 0 },
  lotStrategy:        { type: String, enum: ['FEFO', 'FIFO'], default: 'FEFO' },
  lotTracking:        { type: Boolean, default: false },
  controlledSubstance:{ type: Boolean, default: false },
  lots:               [lotSchema],
  stockMovements:     [stockMovementSchema],
  isActive:           { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);