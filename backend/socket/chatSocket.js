const { db } = require('../utils/firebase');

// Handle chat-related socket events
const handleChatSocket = (io, socket) => {
  console.log('Chat socket handler initialized for:', socket.id);

  // Send a chat message
  socket.on('send-message', async ({ deliveryId, message }) => {
    if (!socket.user || !deliveryId || !message) return;

    try {
      const chatRef = db.collection('chats').doc(deliveryId);
      const chatDoc = await chatRef.get();

      if (!chatDoc.exists) {
        console.error('Chat not found for delivery:', deliveryId);
        return;
      }

      const newMessage = {
        id: Date.now().toString(),
        senderId: socket.user.uid,
        senderName: message.senderName || 'User',
        text: message.text,
        timestamp: new Date(),
        type: 'user',
      };

      // Add message to Firestore
      await chatRef.update({
        messages: require('firebase-admin').firestore.FieldValue.arrayUnion(newMessage),
        lastMessageAt: new Date(),
      });

      // Broadcast message to delivery room
      io.to(`delivery:${deliveryId}`).emit('message-received', {
        deliveryId,
        message: newMessage,
      });

      console.log(`Message sent in delivery ${deliveryId}`);
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('message-error', {
        error: 'Failed to send message',
      });
    }
  });

  // Typing indicator
  socket.on('typing', ({ deliveryId, isTyping }) => {
    if (!socket.user || !deliveryId) return;

    // Broadcast typing status to others in the room (exclude sender)
    socket.to(`delivery:${deliveryId}`).emit('user-typing', {
      deliveryId,
      userId: socket.user.uid,
      isTyping,
    });
  });

  // Pin amount
  socket.on('pin-amount', async ({ deliveryId, amount }) => {
    if (!socket.user || !deliveryId || !amount) return;

    try {
      const chatRef = db.collection('chats').doc(deliveryId);
      
      await chatRef.update({
        pinnedAmount: parseFloat(amount),
        pinnedBy: socket.user.uid,
        pinnedAt: new Date(),
        amountConfirmed: false,
      });

      // Broadcast to delivery room
      io.to(`delivery:${deliveryId}`).emit('amount-pinned', {
        deliveryId,
        amount: parseFloat(amount),
        pinnedBy: socket.user.uid,
      });

      console.log(`Amount pinned in delivery ${deliveryId}: ${amount}`);
    } catch (error) {
      console.error('Error pinning amount:', error);
    }
  });

  // Confirm amount
  socket.on('confirm-amount', async ({ deliveryId }) => {
    if (!socket.user || !deliveryId) return;

    try {
      const chatRef = db.collection('chats').doc(deliveryId);
      const chatDoc = await chatRef.get();
      
      if (!chatDoc.exists) return;

      const chatData = chatDoc.data();
      
      await chatRef.update({
        amountConfirmed: true,
      });

      // Update delivery agreed amount
      await db.collection('deliveries').doc(deliveryId).update({
        agreedAmount: chatData.pinnedAmount,
      });

      // Broadcast to delivery room
      io.to(`delivery:${deliveryId}`).emit('amount-confirmed', {
        deliveryId,
        amount: chatData.pinnedAmount,
      });

      console.log(`Amount confirmed in delivery ${deliveryId}`);
    } catch (error) {
      console.error('Error confirming amount:', error);
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Chat user disconnected:', socket.id);
  });
};

module.exports = { handleChatSocket };

