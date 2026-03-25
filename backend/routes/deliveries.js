const express = require('express');
const router = express.Router();
const multer = require('multer');
const { verifyToken } = require('../middleware/auth');
const { validate, Joi } = require('../middleware/validate');
const {
  getNearbyDeliveries,
  getDeliveryById,
  acceptDelivery,
  cancelDelivery,
  getUserDeliveries,
  uploadImage,
} = require('../controllers/deliveryController');

// Multer setup for in-memory image uploads (5MB limit, images only)
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG and WebP images are allowed'), false);
    }
    cb(null, true);
  },
});

// Validation schemas
const nearbySchema = Joi.object({
  lat: Joi.number().min(-90).max(90).required(),
  lng: Joi.number().min(-180).max(180).required(),
  radius: Joi.number().min(0.1).max(100).default(10),
});

const uuidParamSchema = Joi.object({
  id: Joi.string().uuid({ version: 'uuidv4' }).required(),
});

const cancelBodySchema = Joi.object({
  reason: Joi.string().max(500).optional().allow(''),
});

const uploadBodySchema = Joi.object({
  deliveryId: Joi.string().uuid({ version: 'uuidv4' }).required(),
  type: Joi.string().valid('pickup', 'dropoff', 'item').required(),
});

// All routes require authentication
router.use(verifyToken);

// Get nearby delivery requests (must come before /:id to avoid route collision)
router.get('/nearby', validate(nearbySchema, 'query'), getNearbyDeliveries);

// Get user's deliveries (must come before /:id to avoid route collision)
router.get('/user/:userId', getUserDeliveries);

// Get delivery by ID
router.get('/:id', validate(uuidParamSchema, 'params'), getDeliveryById);

// Accept a delivery request
router.put('/:id/accept', validate(uuidParamSchema, 'params'), acceptDelivery);

// Upload image for a delivery (item verification or delivery proof)
router.post(
  '/upload-image',
  upload.single('image'),
  validate(uploadBodySchema, 'body'),
  uploadImage
);

// Cancel a delivery
router.put(
  '/:id/cancel',
  validate(uuidParamSchema, 'params'),
  validate(cancelBodySchema, 'body'),
  cancelDelivery
);

module.exports = router;
