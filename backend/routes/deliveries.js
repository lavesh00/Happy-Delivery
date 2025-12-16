const express = require('express');
const router = express.Router();
const multer = require('multer');
const { verifyToken } = require('../middleware/auth');
const {
  getNearbyDeliveries,
  getDeliveryById,
  acceptDelivery,
  cancelDelivery,
  getUserDeliveries,
  uploadImage,
} = require('../controllers/deliveryController');

// Multer setup for in-memory image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// All routes require authentication
router.use(verifyToken);

// Get nearby delivery requests
router.get('/nearby', getNearbyDeliveries);

// Get delivery by ID
router.get('/:id', getDeliveryById);

// Accept a delivery request
router.put('/:id/accept', acceptDelivery);

// Upload image for a delivery (item verification or delivery proof)
router.post('/upload-image', upload.single('image'), uploadImage);

// Cancel a delivery
router.put('/:id/cancel', cancelDelivery);

// Get user's deliveries
router.get('/user/:userId', getUserDeliveries);

module.exports = router;

