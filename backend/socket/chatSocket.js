const { supabase } = require('../utils/supabase');

// Handle chat-related socket events
// Note: Chat messages are now handled via Supabase real-time subscriptions in the frontend
// This socket handler is kept for typing indicators and other real-time features
const handleChatSocket = (io, socket) => {
  console.log('Chat socket handler initialized for:', socket.id);

  // Typing indicator
  socket.on('typing', ({ deliveryId, isTyping }) => {
    if (!socket.user || !deliveryId) return;

    // Broadcast typing status to others in the room (exclude sender)
    socket.to(`delivery:${deliveryId}`).emit('user-typing', {
      deliveryId,
      userId: socket.user.id,
      isTyping,
    });
  });

  // Pin amount (kept for real-time updates)
  socket.on('pin-amount', async ({ deliveryId, amount }) => {
    if (!socket.user || !deliveryId || !amount) return;

    try {
      // Get chat by delivery ID
      const { data: chat, error } = await supabase
        .from('chats')
        .select('*')
        .eq('delivery_id', deliveryId)
        .single();

      if (error || !chat) return;

      await supabase
        .from('chats')
        .update({
          agreed_amount: parseFloat(amount),
          updated_at: new Date().toISOString(),
        })
        .eq('id', chat.id);

      // Broadcast to delivery room
      io.to(`delivery:${deliveryId}`).emit('amount-pinned', {
        deliveryId,
        amount: parseFloat(amount),
        pinnedBy: socket.user.id,
      });

      console.log(`Amount pinned in delivery ${deliveryId}: ${amount}`);
    } catch (error) {
      console.error('Error pinning amount:', error);
    }
  });

  // Confirm amount (kept for real-time updates)
  socket.on('confirm-amount', async ({ deliveryId }) => {
    if (!socket.user || !deliveryId) return;

    try {
      // Get chat by delivery ID
      const { data: chat, error } = await supabase
        .from('chats')
        .select('*')
        .eq('delivery_id', deliveryId)
        .single();

      if (error || !chat || !chat.agreed_amount) return;

      // Broadcast to delivery room
      io.to(`delivery:${deliveryId}`).emit('amount-confirmed', {
        deliveryId,
        amount: chat.agreed_amount,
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
