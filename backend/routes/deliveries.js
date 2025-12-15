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

// Configure multer for image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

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

// Upload image (item or delivery proof)
router.post('/upload-image', upload.single('image'), uploadImage);

module.exports = router;

