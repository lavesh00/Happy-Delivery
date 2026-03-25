const { supabaseAdmin, createUserClient } = require('../utils/supabase');
const { calculateDistance } = require('../utils/distance');
const logger = require('../utils/logger');

const MAX_DELIVERY_RADIUS_KM = parseFloat(process.env.MAX_DELIVERY_RADIUS_KM) || 10;

// Handle delivery-related socket events
const handleDeliverySocket = (io, socket) => {
  // socket.user is guaranteed to exist here — server.js disconnects unauthenticated sockets
  // before this handler is ever called.
  const userClient = createUserClient(socket.user.token);

  socket.join(`user:${socket.user.id}`);
  logger.info(`User ${socket.user.id} joined their room`, { socketId: socket.id });

  // Join a delivery room
  socket.on('join-delivery', ({ deliveryId }) => {
    if (!socket.user || !deliveryId) return;
    socket.join(`delivery:${deliveryId}`);
    logger.info(`Socket joined delivery room`, { socketId: socket.id, deliveryId });
  });

  // Leave a delivery room
  socket.on('leave-delivery', ({ deliveryId }) => {
    if (!socket.user || !deliveryId) return;
    socket.leave(`delivery:${deliveryId}`);
    logger.info(`Socket left delivery room`, { socketId: socket.id, deliveryId });
  });

  // Location update from delivery partner
  socket.on('location-update', async ({ deliveryId, lat, lng }) => {
    if (!socket.user || !deliveryId) return;

    // Validate coordinate bounds
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (
      isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90 ||
      isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180
    ) {
      return; // Silently drop invalid coordinates
    }

    try {
      await userClient
        .from('users')
        .update({
          current_location_lat: parsedLat,
          current_location_lng: parsedLng,
          updated_at: new Date().toISOString(),
        })
        .eq('id', socket.user.id);

      io.to(`delivery:${deliveryId}`).emit('location-updated', {
        deliveryId,
        partnerId: socket.user.id,
        location: { lat: parsedLat, lng: parsedLng },
        timestamp: new Date(),
      });
    } catch (error) {
      logger.error('Error updating location', { error: error.message, deliveryId });
    }
  });

  // Notify when a delivery is created — find and alert nearby available partners
  socket.on('delivery-created', async ({ deliveryId, sourceLocation }) => {
    if (!socket.user || !deliveryId || !sourceLocation) return;

    try {
      // Verify the delivery exists and belongs to the requesting user (via user client = RLS)
      const { data: delivery, error } = await userClient
        .from('deliveries')
        .select('*')
        .eq('id', deliveryId)
        .single();

      if (error || !delivery) return;

      // Use admin client to find nearby available partners across all users
      const { data: users, error: usersError } = await supabaseAdmin
        .from('users')
        .select('id, current_location_lat, current_location_lng')
        .eq('is_available', true);

      if (usersError) throw usersError;

      const nearbyPartners = [];
      users.forEach(user => {
        if (user.current_location_lat && user.current_location_lng) {
          const distanceKm = calculateDistance(
            sourceLocation.lat,
            sourceLocation.lng,
            user.current_location_lat,
            user.current_location_lng
          );
          if (distanceKm <= MAX_DELIVERY_RADIUS_KM) {
            nearbyPartners.push(user.id);
          }
        }
      });

      nearbyPartners.forEach(userId => {
        io.to(`user:${userId}`).emit('delivery-available', {
          delivery,
          message: 'New delivery request nearby!',
        });
      });

      logger.info(`Notified nearby partners about delivery`, {
        deliveryId,
        partnerCount: nearbyPartners.length,
      });
    } catch (error) {
      logger.error('Error notifying partners', { error: error.message, deliveryId });
    }
  });

  // Notify when delivery is accepted
  socket.on('delivery-accepted', async ({ deliveryId, senderId, partnerId }) => {
    if (!socket.user || !deliveryId) return;

    try {
      io.to(`user:${senderId}`).emit('delivery-accepted', {
        deliveryId,
        partnerId,
        message: 'Your delivery request has been accepted!',
        timestamp: new Date(),
      });

      io.to(`user:${partnerId}`).emit('delivery-accepted-confirm', {
        deliveryId,
        message: 'You have successfully accepted the delivery',
        timestamp: new Date(),
      });

      logger.info(`Delivery accepted notification sent`, { deliveryId });
    } catch (error) {
      logger.error('Error sending acceptance notification', { error: error.message, deliveryId });
    }
  });

  // Notify when delivery is cancelled
  socket.on('delivery-cancelled', async ({ deliveryId, cancelledBy, reason }) => {
    if (!socket.user || !deliveryId) return;

    try {
      io.to(`delivery:${deliveryId}`).emit('delivery-cancelled', {
        deliveryId,
        cancelledBy,
        reason,
        message: 'Delivery has been cancelled',
        timestamp: new Date(),
      });

      logger.info(`Delivery cancellation notification sent`, { deliveryId });
    } catch (error) {
      logger.error('Error sending cancellation notification', { error: error.message, deliveryId });
    }
  });

  // Notify when item verification happens
  socket.on('item-verified', async ({ deliveryId, verified }) => {
    if (!socket.user || !deliveryId) return;

    try {
      io.to(`delivery:${deliveryId}`).emit('item-verified', {
        deliveryId,
        verified,
        message: verified ? 'Item verified! Proceed to delivery.' : 'Item verification rejected',
        timestamp: new Date(),
      });

      logger.info(`Item verification notification sent`, { deliveryId, verified });
    } catch (error) {
      logger.error('Error sending verification notification', { error: error.message, deliveryId });
    }
  });

  // Notify when delivery is marked as delivered
  socket.on('delivery-marked-delivered', async ({ deliveryId, senderId }) => {
    if (!socket.user || !deliveryId || !senderId) return;

    try {
      io.to(`user:${senderId}`).emit('delivery-marked-delivered', {
        deliveryId,
        message: 'Your item has been delivered! Please confirm receipt.',
        timestamp: new Date(),
      });

      logger.info(`Delivery marked-delivered notification sent`, { deliveryId });
    } catch (error) {
      logger.error('Error sending delivered notification', { error: error.message, deliveryId });
    }
  });

  // Notify when delivery is completed
  socket.on('delivery-completed', async ({ deliveryId, senderId, partnerId }) => {
    if (!socket.user || !deliveryId) return;

    try {
      io.to(`user:${senderId}`).emit('delivery-completed', {
        deliveryId,
        message: 'Delivery completed successfully!',
        timestamp: new Date(),
      });

      io.to(`user:${partnerId}`).emit('delivery-completed', {
        deliveryId,
        message: 'Delivery completed! You earned reward points.',
        timestamp: new Date(),
      });

      logger.info(`Delivery completion notification sent`, { deliveryId });
    } catch (error) {
      logger.error('Error sending completion notification', { error: error.message, deliveryId });
    }
  });

  socket.on('disconnect', () => {
    logger.info(`User disconnected`, { socketId: socket.id, userId: socket.user.id });
  });
};

module.exports = { handleDeliverySocket };
