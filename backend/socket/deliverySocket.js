const { supabase } = require('../utils/supabase');
const { isWithinRadius } = require('../utils/distance');

// Handle delivery-related socket events
const handleDeliverySocket = (io, socket) => {
  console.log('Delivery socket handler initialized for:', socket.id);

  // User joins their personal room
  if (socket.user) {
    socket.join(`user:${socket.user.id}`);
    console.log(`User ${socket.user.id} joined their room`);
  }

  // Join a delivery room
  socket.on('join-delivery', ({ deliveryId }) => {
    if (!deliveryId) return;
    
    socket.join(`delivery:${deliveryId}`);
    console.log(`Socket ${socket.id} joined delivery:${deliveryId}`);
  });

  // Leave a delivery room
  socket.on('leave-delivery', ({ deliveryId }) => {
    if (!deliveryId) return;
    
    socket.leave(`delivery:${deliveryId}`);
    console.log(`Socket ${socket.id} left delivery:${deliveryId}`);
  });

  // Location update from delivery partner
  socket.on('location-update', async ({ deliveryId, lat, lng }) => {
    if (!socket.user || !deliveryId) return;

    try {
      // Update user location in database
      await supabase
        .from('users')
        .update({
          current_location_lat: lat,
          current_location_lng: lng,
          updated_at: new Date().toISOString(),
        })
        .eq('id', socket.user.id);

      // Broadcast location to delivery room (sender can see)
      io.to(`delivery:${deliveryId}`).emit('location-updated', {
        deliveryId,
        partnerId: socket.user.id,
        location: { lat, lng },
        timestamp: new Date(),
      });

      console.log(`Location updated for delivery ${deliveryId}`);
    } catch (error) {
      console.error('Error updating location:', error);
    }
  });

  // Notify when delivery is created
  socket.on('delivery-created', async ({ deliveryId, sourceLocation }) => {
    if (!deliveryId || !sourceLocation) return;

    try {
      // Get delivery details
      const { data: delivery, error } = await supabase
        .from('deliveries')
        .select('*')
        .eq('id', deliveryId)
        .single();

      if (error || !delivery) return;

      // Find available delivery partners nearby
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('*')
        .eq('is_available', true);

      if (usersError) throw usersError;

      const nearbyPartners = [];
      users.forEach(user => {
        if (user.current_location_lat && user.current_location_lng) {
          const distance = isWithinRadius(
            sourceLocation.lat,
            sourceLocation.lng,
            user.current_location_lat,
            user.current_location_lng,
            10 // 10 km radius
          );
          if (distance) {
            nearbyPartners.push(user.id);
          }
        }
      });

      // Notify nearby partners
      nearbyPartners.forEach(userId => {
        io.to(`user:${userId}`).emit('delivery-available', {
          delivery,
          message: 'New delivery request nearby!',
        });
      });

      console.log(`Notified ${nearbyPartners.length} partners about delivery ${deliveryId}`);
    } catch (error) {
      console.error('Error notifying partners:', error);
    }
  });

  // Notify when delivery is accepted
  socket.on('delivery-accepted', async ({ deliveryId, senderId, partnerId }) => {
    if (!deliveryId) return;

    try {
      // Notify sender
      io.to(`user:${senderId}`).emit('delivery-accepted', {
        deliveryId,
        partnerId,
        message: 'Your delivery request has been accepted!',
        timestamp: new Date(),
      });

      // Notify partner
      io.to(`user:${partnerId}`).emit('delivery-accepted-confirm', {
        deliveryId,
        message: 'You have successfully accepted the delivery',
        timestamp: new Date(),
      });

      console.log(`Delivery ${deliveryId} accepted notification sent`);
    } catch (error) {
      console.error('Error sending acceptance notification:', error);
    }
  });

  // Notify when delivery is cancelled
  socket.on('delivery-cancelled', async ({ deliveryId, cancelledBy, reason }) => {
    if (!deliveryId) return;

    try {
      // Broadcast to delivery room
      io.to(`delivery:${deliveryId}`).emit('delivery-cancelled', {
        deliveryId,
        cancelledBy,
        reason,
        message: 'Delivery has been cancelled',
        timestamp: new Date(),
      });

      console.log(`Delivery ${deliveryId} cancellation notification sent`);
    } catch (error) {
      console.error('Error sending cancellation notification:', error);
    }
  });

  // Notify when item verification happens
  socket.on('item-verified', async ({ deliveryId, verified }) => {
    if (!deliveryId) return;

    try {
      io.to(`delivery:${deliveryId}`).emit('item-verified', {
        deliveryId,
        verified,
        message: verified ? 'Item verified! Proceed to delivery.' : 'Item verification rejected',
        timestamp: new Date(),
      });

      console.log(`Item verification for ${deliveryId}: ${verified}`);
    } catch (error) {
      console.error('Error sending verification notification:', error);
    }
  });

  // Notify when delivery is marked as delivered
  socket.on('delivery-marked-delivered', async ({ deliveryId, senderId }) => {
    if (!deliveryId || !senderId) return;

    try {
      io.to(`user:${senderId}`).emit('delivery-marked-delivered', {
        deliveryId,
        message: 'Your item has been delivered! Please confirm receipt.',
        timestamp: new Date(),
      });

      console.log(`Delivery marked notification sent for ${deliveryId}`);
    } catch (error) {
      console.error('Error sending delivered notification:', error);
    }
  });

  // Notify when delivery is completed
  socket.on('delivery-completed', async ({ deliveryId, senderId, partnerId }) => {
    if (!deliveryId) return;

    try {
      // Notify both parties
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

      console.log(`Delivery ${deliveryId} completion notification sent`);
    } catch (error) {
      console.error('Error sending completion notification:', error);
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
};

module.exports = { handleDeliverySocket };
