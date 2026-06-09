// staffRoutes.js
const express = require('express');
const r = express.Router();
const { getStaff, createStaff, updateStaff, deactivateStaff } = require('../controllers/staffController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
r.use(protect, adminOnly);
r.route('/').get(getStaff).post(createStaff);
r.route('/:id').put(updateStaff).delete(deactivateStaff);
module.exports = r;