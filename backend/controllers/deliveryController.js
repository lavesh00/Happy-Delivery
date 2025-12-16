const { db } = require('../utils/firebase');
const { isWithinRadius } = require('../utils/distance');
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary (free image storage)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Get nearby delivery requests for delivery partners
const getNearbyDeliveries = async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        error: 'Latitude and longitude are required',
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusKm = parseFloat(radius);

    // Get all pending deliveries
    const deliveriesRef = db.collection('deliveries');
    const snapshot = await deliveriesRef.where('status', '==', 'pending').get();

    const nearbyDeliveries = [];
    snapshot.forEach(doc => {
      const delivery = { id: doc.id, ...doc.data() };
      const source = delivery.sourceLocation;
      
      // Check if delivery is within radius
      if (isWithinRadius(latitude, longitude, source.lat, source.lng, radiusKm)) {
        nearbyDeliveries.push(delivery);
      }
    });

    res.json({
      deliveries: nearbyDeliveries,
      count: nearbyDeliveries.length,
    });
  } catch (error) {
    console.error('Error fetching nearby deliveries:', error);
    res.status(500).json({
      error: 'Failed to fetch nearby deliveries',
    });
  }
};

// Get delivery by ID
const getDeliveryById = async (req, res) => {
  try {
    const { id } = req.params;

    const doc = await db.collection('deliveries').doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    const delivery = { id: doc.id, ...doc.data() };

    // Check if user has access to this delivery
    if (
      delivery.senderId !== req.user.uid &&
      delivery.deliveryPartnerId !== req.user.uid
    ) {
      return res.status(403).json({
        error: 'Unauthorized access to this delivery',
      });
    }

    res.json(delivery);
  } catch (error) {
    console.error('Error fetching delivery:', error);
    res.status(500).json({
      error: 'Failed to fetch delivery',
    });
  }
};

// Accept a delivery request
const acceptDelivery = async (req, res) => {
  try {
    const { id } = req.params;
    const { partnerName, partnerPhone } = req.body;

    const deliveryRef = db.collection('deliveries').doc(id);
    const doc = await deliveryRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    const delivery = doc.data();

    // Check if delivery is still pending
    if (delivery.status !== 'pending') {
      return res.status(400).json({
        error: 'Delivery is no longer available',
      });
    }

    // Check if user is trying to accept their own delivery
    if (delivery.senderId === req.user.uid) {
      return res.status(400).json({
        error: 'Cannot accept your own delivery request',
      });
    }

    // Update delivery
    await deliveryRef.update({
      deliveryPartnerId: req.user.uid,
      partnerName,
      partnerPhone,
      status: 'accepted',
      acceptedAt: new Date(),
    });

    // Create chat for this delivery
    await db.collection('chats').doc(id).set({
      deliveryId: id,
      senderId: delivery.senderId,
      deliveryPartnerId: req.user.uid,
      messages: [
        {
          id: Date.now().toString(),
          senderId: 'system',
          senderName: 'System',
          text: `Payment for this delivery: Rs. ${delivery.deliveryAmount}. This is the initial amount. You can discuss and negotiate directly. The platform does not handle payments - settle directly after delivery.`,
          timestamp: new Date(),
          type: 'system',
        },
      ],
      pinnedAmount: null,
      pinnedBy: null,
      pinnedAt: null,
      amountConfirmed: false,
      expiresAt: null,
      createdAt: new Date(),
      lastMessageAt: new Date(),
    });

    res.json({
      message: 'Delivery accepted successfully',
      deliveryId: id,
    });
  } catch (error) {
    console.error('Error accepting delivery:', error);
    res.status(500).json({
      error: 'Failed to accept delivery',
    });
  }
};

// Cancel a delivery
const cancelDelivery = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const deliveryRef = db.collection('deliveries').doc(id);
    const doc = await deliveryRef.get();

    if (!doc.exists) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    const delivery = doc.data();

    // Check if user has permission to cancel
    if (
      delivery.senderId !== req.user.uid &&
      delivery.deliveryPartnerId !== req.user.uid
    ) {
      return res.status(403).json({
        error: 'Unauthorized to cancel this delivery',
      });
    }

    // Check if delivery can be cancelled
    if (['completed', 'cancelled'].includes(delivery.status)) {
      return res.status(400).json({
        error: 'Delivery cannot be cancelled in current status',
      });
    }

    // Update delivery
    await deliveryRef.update({
      status: 'cancelled',
      cancellationReason: reason || 'No reason provided',
      cancelledBy: req.user.uid,
      cancelledAt: new Date(),
    });

    // Update chat expiration if accepted
    if (delivery.status !== 'pending') {
      const chatRef = db.collection('chats').doc(id);
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes from now

      await chatRef.update({
        expiresAt,
      });
    }

    res.json({
      message: 'Delivery cancelled successfully',
    });
  } catch (error) {
    console.error('Error cancelling delivery:', error);
    res.status(500).json({
      error: 'Failed to cancel delivery',
    });
  }
};

// Get user's deliveries
const getUserDeliveries = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role, status } = req.query; // role: 'sender' | 'partner', status: optional

    // Check authorization
    if (userId !== req.user.uid) {
      return res.status(403).json({
        error: 'Unauthorized access',
      });
    }

    let query = db.collection('deliveries');

    if (role === 'sender') {
      query = query.where('senderId', '==', userId);
    } else if (role === 'partner') {
      query = query.where('deliveryPartnerId', '==', userId);
    } else {
      // Get both sender and partner deliveries
      const senderSnapshot = await db.collection('deliveries')
        .where('senderId', '==', userId)
        .get();
      
      const partnerSnapshot = await db.collection('deliveries')
        .where('deliveryPartnerId', '==', userId)
        .get();

      const deliveries = [];
      senderSnapshot.forEach(doc => {
        deliveries.push({ id: doc.id, ...doc.data(), userRole: 'sender' });
      });
      partnerSnapshot.forEach(doc => {
        deliveries.push({ id: doc.id, ...doc.data(), userRole: 'partner' });
      });

      // Sort by creation date
      deliveries.sort((a, b) => b.createdAt - a.createdAt);

      return res.json({ deliveries });
    }

    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    const deliveries = [];
    snapshot.forEach(doc => {
      deliveries.push({ id: doc.id, ...doc.data() });
    });

    res.json({ deliveries });
  } catch (error) {
    console.error('Error fetching user deliveries:', error);
    res.status(500).json({
      error: 'Failed to fetch deliveries',
    });
  }
};

// Upload image (item verification or delivery proof)
const uploadImage = async (req, res) => {
  try {
    const { deliveryId, type } = req.body;
    const file = req.file;

    console.log('Upload request received:', { deliveryId, type, hasFile: !!file });

    if (!file) {
      console.error('No file in request');
      return res.status(400).json({ error: 'No image file provided' });
    }

    if (!deliveryId || !type) {
      console.error('Missing deliveryId or type:', { deliveryId, type });
      return res.status(400).json({ error: 'Missing deliveryId or type' });
    }

    // Check Cloudinary config
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      console.error('Cloudinary not configured:', {
        hasCloudName: !!process.env.CLOUDINARY_CLOUD_NAME,
        hasApiKey: !!process.env.CLOUDINARY_API_KEY,
        hasApiSecret: !!process.env.CLOUDINARY_API_SECRET,
      });
      return res.status(500).json({ error: 'Image storage is not configured on the server. Please check environment variables.' });
    }

    console.log('Uploading to Cloudinary...', {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      fileSize: file.buffer.length,
      mimetype: file.mimetype,
      deliveryId,
      type,
    });

    // Upload to Cloudinary using upload_stream (more reliable for large files)
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `happy-delivery/${deliveryId}`,
          resource_type: 'image',
          public_id: `${type}_${Date.now()}`,
          transformation: [
            { width: 1200, height: 1200, crop: 'limit' }, // Limit size
            { quality: 'auto:good' }, // Auto quality
            { fetch_format: 'auto' }, // Auto format
          ],
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            return reject(error);
          }
          console.log('Upload successful:', result.secure_url);
          return resolve(result);
        }
      );

      // Write the buffer to the stream
      uploadStream.end(file.buffer);
    });

    return res.json({ imageUrl: uploadResult.secure_url });
  } catch (error) {
    console.error('Error uploading image:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).json({ 
      error: 'Failed to upload image',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  getNearbyDeliveries,
  getDeliveryById,
  acceptDelivery,
  cancelDelivery,
  getUserDeliveries,
  uploadImage,
};

