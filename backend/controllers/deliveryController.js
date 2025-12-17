const { supabase } = require('../utils/supabase');
const { isWithinRadius } = require('../utils/distance');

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
    const { data: deliveries, error } = await supabase
      .from('deliveries')
      .select('*')
      .eq('status', 'pending')
      .is('delivery_partner_id', null);

    if (error) throw error;

    const nearbyDeliveries = [];
    deliveries.forEach(delivery => {
      // Check if delivery is within radius
      if (isWithinRadius(latitude, longitude, delivery.source_lat, delivery.source_lng, radiusKm)) {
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

    const { data: delivery, error } = await supabase
      .from('deliveries')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !delivery) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    // Check if user has access to this delivery
    if (
      delivery.sender_id !== req.user.id &&
      delivery.delivery_partner_id !== req.user.id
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

    // Get delivery
    const { data: delivery, error: deliveryError } = await supabase
      .from('deliveries')
      .select('*')
      .eq('id', id)
      .single();

    if (deliveryError || !delivery) {
      return res.status(404).json({
        error: 'Delivery not found',
      });
    }

    // Check if delivery is still pending
    if (delivery.status !== 'pending') {
      return res.status(400).json({
        error: 'Delivery is no longer available',
      });
    }

    // Check if user is trying to accept their own delivery
    if (delivery.sender_id === req.user.id) {
      return res.status(400).json({
        error: 'Cannot accept your own delivery request',
      });
    }

    // Update delivery
    const { error: updateError } = await supabase
      .from('deliveries')
      .update({
        delivery_partner_id: req.user.id,
        status: 'accepted',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) throw updateError;

    // Create chat for this delivery
    const { data: chat, error: chatError } = await supabase
      .from('chats')
      .insert({
        delivery_id: id,
        sender_id: delivery.sender_id,
        delivery_partner_id: req.user.id,
        agreed_amount: null,
      })
      .select()
      .single();

    if (chatError) throw chatError;

    // Add system message (use sender_id as sender_id for system messages - required by schema)
    await supabase
      .from('messages')
      .insert({
        chat_id: chat.id,
        sender_id: delivery.sender_id, // Use sender's ID (required by schema, but marked as system)
        content: `Payment for this delivery: Rs. ${delivery.delivery_amount}. This is the initial amount. You can discuss and negotiate directly. The platform does not handle payments - settle directly after delivery.`,
        is_system: true, // Mark as system message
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

    // Get delivery
    const { data: delivery, error: deliveryError } = await supabase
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

    // Update delivery
    const { error: updateError } = await supabase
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
    if (userId !== req.user.id) {
      return res.status(403).json({
        error: 'Unauthorized access',
      });
    }

    let deliveries = [];

    if (role === 'sender') {
      let query = supabase
        .from('deliveries')
        .select('*')
        .eq('sender_id', userId);
      
      if (status) {
        query = query.eq('status', status);
      }
      
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      deliveries = data || [];
    } else if (role === 'partner') {
      let query = supabase
        .from('deliveries')
        .select('*')
        .eq('delivery_partner_id', userId);
      
      if (status) {
        query = query.eq('status', status);
      }
      
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      deliveries = data || [];
    } else {
      // Get both sender and partner deliveries
      const [senderResult, partnerResult] = await Promise.all([
        supabase
          .from('deliveries')
          .select('*')
          .eq('sender_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('deliveries')
          .select('*')
          .eq('delivery_partner_id', userId)
          .order('created_at', { ascending: false }),
      ]);

      if (senderResult.error) throw senderResult.error;
      if (partnerResult.error) throw partnerResult.error;

      deliveries = [
        ...(senderResult.data || []).map(d => ({ ...d, userRole: 'sender' })),
        ...(partnerResult.data || []).map(d => ({ ...d, userRole: 'partner' })),
      ];

      // Sort by creation date
      deliveries.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    res.json({ deliveries });
  } catch (error) {
    console.error('Error fetching user deliveries:', error);
    res.status(500).json({
      error: 'Failed to fetch deliveries',
    });
  }
};

// Upload image (item verification or delivery proof) to Supabase Storage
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

    // Upload to Supabase Storage
    const fileName = `${deliveryId}/${type}_${Date.now()}.${file.mimetype.split('/')[1]}`;
    const filePath = `deliveries/${fileName}`;

    console.log('Uploading to Supabase Storage...', {
      filePath,
      fileSize: file.buffer.length,
      mimetype: file.mimetype,
    });

    const { data, error } = await supabase.storage
      .from('delivery-images')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      console.error('Supabase Storage upload error:', error);
      throw error;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('delivery-images')
      .getPublicUrl(filePath);

    const imageUrl = urlData.publicUrl;

    console.log('Upload successful:', imageUrl);

    return res.json({ imageUrl });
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

