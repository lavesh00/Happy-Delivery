import { supabase } from './supabase';

/**
 * Subscribe to a delivery partner's location changes.
 * Returns the channel (call supabase.removeChannel(channel) to clean up).
 */
export const subscribeToPartnerLocation = (partnerId, callback) => {
  if (!partnerId) return null;

  const channel = supabase
    .channel(`partner-location:${partnerId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'users',
        filter: `id=eq.${partnerId}`,
      },
      (payload) => {
        const { current_location_lat, current_location_lng } = payload.new;
        if (current_location_lat != null && current_location_lng != null) {
          callback({
            lat: parseFloat(current_location_lat),
            lng: parseFloat(current_location_lng),
          });
        }
      }
    )
    .subscribe();

  return channel;
};

/**
 * Subscribe to new pending deliveries (for delivery partners).
 * Fires callback whenever a delivery row is inserted or updated to pending status.
 */
export const subscribeToNewDeliveries = (callback) => {
  const channel = supabase
    .channel('new-pending-deliveries')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'deliveries',
      },
      (payload) => {
        if (payload.new.status === 'pending') {
          callback(payload.new);
        }
      }
    )
    .subscribe();

  return channel;
};

/**
 * Subscribe to active deliveries for a sender (replaces polling).
 * Fires callback on any change to the sender's deliveries.
 */
export const subscribeToSenderDeliveries = (senderId, callback) => {
  if (!senderId) return null;

  const channel = supabase
    .channel(`sender-active:${senderId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'deliveries',
        filter: `sender_id=eq.${senderId}`,
      },
      () => {
        callback();
      }
    )
    .subscribe();

  return channel;
};

/**
 * Create a Supabase Presence channel for typing indicators in chat.
 * Returns { channel, trackTyping, onPresenceChange, cleanup }.
 */
export const createTypingPresence = (chatId, userId) => {
  if (!chatId || !userId) return null;

  const channel = supabase.channel(`typing:${chatId}`, {
    config: { presence: { key: userId } },
  });

  const trackTyping = (isTyping) => {
    channel.track({ typing: isTyping, userId });
  };

  const onPresenceChange = (callback) => {
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      // Collect typing users (excluding self)
      const typingUsers = [];
      for (const [key, presences] of Object.entries(state)) {
        if (key !== userId) {
          const latest = presences[presences.length - 1];
          if (latest?.typing) {
            typingUsers.push(key);
          }
        }
      }
      callback(typingUsers);
    });
  };

  channel.subscribe();

  const cleanup = () => {
    supabase.removeChannel(channel);
  };

  return { channel, trackTyping, onPresenceChange, cleanup };
};

/**
 * Helper to remove a Supabase channel safely.
 */
export const removeChannel = (channel) => {
  if (channel) {
    supabase.removeChannel(channel);
  }
};
