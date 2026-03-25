const { createUserClient } = require('../utils/supabase');
const logger = require('../utils/logger');

// Handle chat-related socket events.
// Note: Chat messages themselves are handled via Supabase real-time subscriptions
// in the frontend. This handler covers typing indicators and amount negotiation.
const handleChatSocket = (io, socket) => {
  // socket.user is guaranteed to exist — server.js disconnects unauthenticated sockets first.
  const userClient = createUserClient(socket.user.token);

  // Typing indicator
  socket.on('typing', ({ deliveryId, isTyping }) => {
    if (!socket.user || !deliveryId) return;

    socket.to(`delivery:${deliveryId}`).emit('user-typing', {
      deliveryId,
      userId: socket.user.id,
      isTyping,
    });
  });

  // Pin a negotiated amount on the chat
  socket.on('pin-amount', async ({ deliveryId, amount }) => {
    if (!socket.user || !deliveryId) return;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1000000) {
      socket.emit('error', { message: 'Invalid amount value' });
      return;
    }

    try {
      const { data: chat, error } = await userClient
        .from('chats')
        .select('id')
        .eq('delivery_id', deliveryId)
        .single();

      if (error || !chat) return;

      await userClient
        .from('chats')
        .update({
          agreed_amount: parsedAmount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', chat.id);

      io.to(`delivery:${deliveryId}`).emit('amount-pinned', {
        deliveryId,
        amount: parsedAmount,
        pinnedBy: socket.user.id,
      });

      logger.info(`Amount pinned`, { deliveryId, amount: parsedAmount });
    } catch (error) {
      logger.error('Error pinning amount', { error: error.message, deliveryId });
    }
  });

  // Confirm the agreed amount
  socket.on('confirm-amount', async ({ deliveryId }) => {
    if (!socket.user || !deliveryId) return;

    try {
      const { data: chat, error } = await userClient
        .from('chats')
        .select('id, agreed_amount')
        .eq('delivery_id', deliveryId)
        .single();

      if (error || !chat || !chat.agreed_amount) return;

      io.to(`delivery:${deliveryId}`).emit('amount-confirmed', {
        deliveryId,
        amount: chat.agreed_amount,
      });

      logger.info(`Amount confirmed`, { deliveryId, amount: chat.agreed_amount });
    } catch (error) {
      logger.error('Error confirming amount', { error: error.message, deliveryId });
    }
  });

  socket.on('disconnect', () => {
    logger.info(`Chat user disconnected`, { socketId: socket.id });
  });
};

module.exports = { handleChatSocket };
