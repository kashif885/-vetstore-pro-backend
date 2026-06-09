const mongoose = require('mongoose');

const allergySchema = new mongoose.Schema({
  allergen:  { type: String, required: true },
  reaction:  { type: String },
});

const patientSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  owner:        { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  species:      { type: String, enum: ['Dog', 'Cat', 'Bird', 'Cattle', 'Horse', 'Goat', 'Sheep', 'Rabbit', 'Other'], default: 'Dog' },
  breed:        { type: String, trim: true },
  sex:          { type: String, enum: ['Male', 'Female', 'Unknown'], default: 'Unknown' },
  dateOfBirth:  { type: Date },
  weight:       { type: Number }, // kg
  microchip:    { type: String, trim: true },
  allergies:    [allergySchema],
  isDeleted:    { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Patient', patientSchema);