const express = require('express');
const router = express.Router();
const { getMedicineLedger } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.get('/medicine-ledger', getMedicineLedger);
module.exports = router;