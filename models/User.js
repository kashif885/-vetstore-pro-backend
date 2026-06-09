const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  fullName:  { type: String, required: true, trim: true },
  username:  { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true, minlength: 8 },
  pin:       { type: String },
  email:     { type: String, trim: true, lowercase: true },
  role:      { type: String, enum: ['admin', 'veterinarian', 'pharmacist', 'receptionist'], default: 'receptionist' },
  isActive:  { type: Boolean, default: true },
}, { timestamps: true });

// Use return pattern instead of next() — works in all Mongoose versions
userSchema.pre('save', async function () {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (this.isModified('pin') && this.pin) {
    this.pin = await bcrypt.hash(this.pin, 10);
  }
});

userSchema.methods.matchPassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

userSchema.methods.matchPin = async function (entered) {
  if (!this.pin) return false;
  return await bcrypt.compare(entered, this.pin);
};

module.exports = mongoose.model('User', userSchema);