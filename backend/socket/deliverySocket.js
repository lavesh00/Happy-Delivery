const { db } = require('../utils/firebase');
const { isWithinRadius } = require('../utils/distance');

// Handle delivery-related socket events
const handleDeliverySocket = (io, socket) => {
  console.log('Delivery socket handler initialized for:', socket.id);

  // User joins their personal room
  if (socket.user) {
    socket.join(`user:${socket.user.uid}`);
    console.log(`User ${socket.user.uid} joined their room`);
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
      await db.collection('users').doc(socket.user.uid).update({
        currentLocation: { lat, lng },
        updatedAt: new Date(),
      });

      // Broadcast location to delivery room (sender can see)
      io.to(`delivery:${deliveryId}`).emit('location-updated', {
        deliveryId,
        partnerId: socket.user.uid,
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
      const deliveryDoc = await db.collection('deliveries').doc(deliveryId).get();
      if (!deliveryDoc.exists) return;

      const delivery = { id: deliveryDoc.id, ...deliveryDoc.data() };

      // Find available delivery partners nearby
      const usersSnapshot = await db.collection('users')
        .where('isAvailable', '==', true)
        .get();

      const nearbyPartners = [];
      usersSnapshot.forEach(doc => {
        const user = doc.data();
        if (user.currentLocation && user.currentLocation.lat) {
          const distance = isWithinRadius(
            sourceLocation.lat,
            sourceLocation.lng,
            user.currentLocation.lat,
            user.currentLocation.lng,
            10 // 10 km radius
          );
          if (distance) {
            nearbyPartners.push(doc.id);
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

