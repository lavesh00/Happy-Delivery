const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
  getNearbyDeliveries,
  getDeliveryById,
  acceptDelivery,
  cancelDelivery,
  getUserDeliveries,
} = require('../controllers/deliveryController');

// All routes require authentication
router.use(verifyToken);

// Get nearby delivery requests
router.get('/nearby', getNearbyDeliveries);

// Get delivery by ID
router.get('/:id', getDeliveryById);

// Accept a delivery request
router.put('/:id/accept', acceptDelivery);

// Cancel a delivery
router.put('/:id/cancel', cancelDelivery);

// Get user's deliveries
router.get('/user/:userId', getUserDeliveries);

module.exports = router;

