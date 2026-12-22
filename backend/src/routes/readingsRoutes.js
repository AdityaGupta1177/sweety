const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  listReadings,
  getReadingById,
  createReading,
  updateReading,
  deleteReading,
} = require('../controllers/readingsController');

const router = express.Router();

router.use(requireAuth);

router.get('/', listReadings);
router.get('/:id', getReadingById);
router.post('/', createReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;
