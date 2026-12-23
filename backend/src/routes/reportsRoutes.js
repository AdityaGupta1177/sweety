const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getReports } = require('../controllers/reportsController');

const router = express.Router();

router.use(requireAuth);
router.get('/', getReports);

module.exports = router;
