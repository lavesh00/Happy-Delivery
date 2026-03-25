const { supabaseAdmin } = require('../utils/supabase');
const { isWithinRadius } = require('../utils/distance');

// Magic-byte signatures for allowed image types.
// Validates the actual file content, not the spoofable mimetype header.
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const validateMagicBytes = (buffer, mimetype) => {
  const b = buffer;
  if (mimetype === 'image/jpeg' || mimetype === 'image/jpg') {
    return b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
  }
  if (mimetype === 'image/png') {
    return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47;
  }
  if (mimetype === 'image/webp') {
    // RIFF....WEBP
    return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46;
  }
  return false;
};

// Get nearby delivery requests for delivery partners
const getNearbyDeliveries = async (req, res) => {
  try {
    // lat, lng, radius are already validated and coerced by the validate middleware
    const { lat, lng, radius = 10 } = req.query;
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusKm = parseFloat(radius);

    // Pre-filter with a bounding box to avoid loading ALL pending deliveries.
    // ~111 km per degree of latitude; longitude varies with cos(lat).
    const deltaLat = radiusKm / 111;
    const deltaLng = radiusKm / (111 * Math.cos((latitude * Math.PI) / 180));

    // Use admin client: partners need cross-user visibility of all pending deliveries.
    const { data: deliveries, error } = await supabaseAdmin
      .from('deliveries')
      .select('*')
      .eq('status', 'pending')
      .is('delivery_partner_id', null)
      .gte('source_lat', latitude - deltaLat)
      .lte('source_lat', latitude + deltaLat)
      .gte('source_lng', longitude - deltaLng)
      .lte('source_lng', longitude + deltaLng);

    if (error) throw error;

    // Fine-grained Haversine check on the reduced set
    const nearbyDeliveries = [];
    deliveries.forEach(delivery => {
      if (isWithinRadius(latitude, longitude, delivery.source_lat, delivery.source_lng, radiusKm)) {
        nearbyDeliveries.push(delivery);
      }
    });

    res.json({
      deliveries: nearbyDeliveries,
      count: nearbyDeliveries.length,
    });
  } catch (error) {
    console.error('Error fetching nearby deliveries:', error.message);
    res.status(500).json({
      error: 'Failed to fetch nearby deliveries',
    });
  }
};

// Get delivery by ID
const getDeliveryById = async (req, res) => {
  try {
    const { id } = req.params;

    // RLS policies on the deliveries table ensure users can only read their own deliveries.
    // The user client will return null/error if the record doesn't belong to this user.
    const { data: delivery, error } = await req.supabase
      .from('deliveries')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !delivery) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    res.json(delivery);
  } catch (error) {
    console.error('Error fetching delivery:', error.message);
    res.status(500).json({
      error: 'Failed to fetch delivery',
    });
  }
};

// Accept a delivery request
// Uses a single atomic conditional UPDATE to eliminate the race condition
// where two partners could simultaneously accept the same delivery.
const acceptDelivery = async (req, res) => {
  try {
    const { id } = req.params;

    // Atomic check-and-update: only succeeds if the delivery is still pending
    // with no assigned partner and the user is not the sender.
    // If two requests arrive simultaneously, the DB serializes them and only
    // one will match all four conditions — the other returns zero rows.
    // Use admin client: partner accepting someone else's delivery is cross-user.
    // User is authenticated via verifyToken; the .neq('sender_id') guard
    // ensures a user cannot accept their own delivery.
    const { data: updated, error: updateError } = await supabaseAdmin
      .from('deliveries')
      .update({
        delivery_partner_id: req.user.id,
        status: 'accepted',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('status', 'pending')
      .is('delivery_partner_id', null)
      .neq('sender_id', req.user.id)
      .select()
      .single();

    if (updateError || !updated) {
      return res.status(409).json({
        error: 'Delivery is no longer available or you are not eligible to accept it',
      });
    }

    // Create chat for this delivery
    const { data: chat, error: chatError } = await supabaseAdmin
      .from('chats')
      .insert({
        delivery_id: id,
        sender_id: updated.sender_id,
        delivery_partner_id: req.user.id,
        agreed_amount: null,
      })
      .select()
      .single();

    if (chatError) throw chatError;

    // Add system message
    await supabaseAdmin
      .from('messages')
      .insert({
        chat_id: chat.id,
        sender_id: updated.sender_id,
        content: `Payment for this delivery: Rs. ${updated.delivery_amount}. This is the initial amount. You can discuss and negotiate directly. The platform does not handle payments - settle directly after delivery.`,
        is_system: true,
      });

    res.json({
      message: 'Delivery accepted successfully',
      deliveryId: id,
    });
  } catch (error) {
    console.error('Error accepting delivery:', error.message);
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

    // Get delivery (RLS ensures user can only see their own)
    const { data: delivery, error: deliveryError } = await req.supabase
      .from('deliveries')
      .select('*')
      .eq('id', id)
      .single();

    if (deliveryError || !delivery) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    // Check if user has permission to cancel
    if (
      delivery.sender_id !== req.user.id &&
      delivery.delivery_partner_id !== req.user.id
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

    const { error: updateError } = await req.supabase
      .from('deliveries')
      .update({
        status: 'cancelled',
        cancellation_reason: reason || 'No reason provided',
        cancelled_by: req.user.id,
        cancelled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) throw updateError;

    res.json({
      message: 'Delivery cancelled successfully',
    });
  } catch (error) {
    console.error('Error cancelling delivery:', error.message);
    res.status(500).json({
      error: 'Failed to cancel delivery',
    });
  }
};

// Get user's deliveries
const getUserDeliveries = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role, status, page = 1, limit = 20 } = req.query;

    // Authorization check
    if (userId !== req.user.id) {
      return res.status(403).json({
        error: 'Unauthorized access',
      });
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    let deliveries = [];

    if (role === 'sender') {
      let query = req.supabase
        .from('deliveries')
        .select('*')
        .eq('sender_id', userId);
      if (status) query = query.eq('status', status);
      const { data, error } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limitNum - 1);
      if (error) throw error;
      deliveries = data || [];
    } else if (role === 'partner') {
      let query = req.supabase
        .from('deliveries')
        .select('*')
        .eq('delivery_partner_id', userId);
      if (status) query = query.eq('status', status);
      const { data, error } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limitNum - 1);
      if (error) throw error;
      deliveries = data || [];
    } else {
      const [senderResult, partnerResult] = await Promise.all([
        req.supabase
          .from('deliveries')
          .select('*')
          .eq('sender_id', userId)
          .order('created_at', { ascending: false })
          .range(offset, offset + limitNum - 1),
        req.supabase
          .from('deliveries')
          .select('*')
          .eq('delivery_partner_id', userId)
          .order('created_at', { ascending: false })
          .range(offset, offset + limitNum - 1),
      ]);

      if (senderResult.error) throw senderResult.error;
      if (partnerResult.error) throw partnerResult.error;

      deliveries = [
        ...(senderResult.data || []).map(d => ({ ...d, userRole: 'sender' })),
        ...(partnerResult.data || []).map(d => ({ ...d, userRole: 'partner' })),
      ];
      deliveries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    res.json({ deliveries, page: pageNum, limit: limitNum });
  } catch (error) {
    console.error('Error fetching user deliveries:', error.message);
    res.status(500).json({
      error: 'Failed to fetch deliveries',
    });
  }
};

// Upload image (item verification or delivery proof) to Supabase Storage.
// Storage uploads use the admin client because the storage bucket policies
// require service-level access for writes from the backend.
const uploadImage = async (req, res) => {
  try {
    const { deliveryId, type } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    if (!deliveryId || !type) {
      return res.status(400).json({ error: 'Missing deliveryId or type' });
    }

    // Verify user is the sender or partner of this delivery
    const { data: delivery, error: ownerError } = await req.supabase
      .from('deliveries')
      .select('sender_id, delivery_partner_id')
      .eq('id', deliveryId)
      .single();

    if (ownerError || !delivery) {
      return res.status(403).json({ error: 'Unauthorized: delivery not found or access denied' });
    }

    // Validate MIME type against allowlist
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return res.status(400).json({ error: 'Only JPEG, PNG and WebP images are allowed' });
    }

    // Validate actual file content via magic bytes (mimetype header is client-controlled)
    if (!validateMagicBytes(file.buffer, file.mimetype)) {
      return res.status(400).json({ error: 'Invalid image file content' });
    }

    const extension = file.mimetype.split('/')[1].replace('jpeg', 'jpg');
    const filePath = `deliveries/${deliveryId}/${type}_${Date.now()}.${extension}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from('delivery-images')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabaseAdmin.storage
      .from('delivery-images')
      .getPublicUrl(filePath);

    return res.json({ imageUrl: urlData.publicUrl });
  } catch (error) {
    console.error('Error uploading image:', error.message);
    return res.status(500).json({
      error: 'Failed to upload image',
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
