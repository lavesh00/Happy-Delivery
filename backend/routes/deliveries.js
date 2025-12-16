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
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images only
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files are allowed'), false);
      return;
    }
    cb(null, true);
  },
});

// Test endpoint to verify Cloudinary config (no auth needed)
router.get('/test-cloudinary', (req, res) => {
  const hasConfig = !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
  
  res.json({
    configured: hasConfig,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ? 'Set' : 'Missing',
    apiKey: process.env.CLOUDINARY_API_KEY ? 'Set' : 'Missing',
    apiSecret: process.env.CLOUDINARY_API_SECRET ? 'Set' : 'Missing',
  });
});

// All routes below require authentication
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

