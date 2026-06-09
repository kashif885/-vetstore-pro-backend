const User = require('../models/User');

const getStaff = async (req, res) => {
  try {
    const staff = await User.find({}, '-password -pin').sort({ createdAt: -1 });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createStaff = async (req, res) => {
  try {
    const { fullName, username, password, pin, email, role } = req.body;
    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'Username already taken' });
    const user = await User.create({ fullName, username, password, pin, email, role });
    res.status(201).json({ _id: user._id, fullName: user.fullName, username: user.username, role: user.role });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updateStaff = async (req, res) => {
  try {
    const { fullName, email, role, password, pin } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.fullName = fullName || user.fullName;
    user.email    = email    || user.email;
    user.role     = role     || user.role;
    if (password) user.password = password;
    if (pin)      user.pin      = pin;
    await user.save();
    res.json({ _id: user._id, fullName: user.fullName, username: user.username, role: user.role });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deactivateStaff = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'User deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getStaff, createStaff, updateStaff, deactivateStaff };