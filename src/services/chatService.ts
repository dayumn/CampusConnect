import { supabase, Chat, Message, Profile } from '../utils/client';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface ChatWithDetails extends Chat {
  otherUser?: Profile;
  lastMessage?: Message;
  unreadCount?: number;
}

export interface MessageWithProfile extends Message {
  profile?: Profile;
  is_read?: boolean;
  recipient_id?: string;
}

/**
 * Get or create a chat between two users for a specific item
 */
export async function getOrCreateChat(
  itemId: string,
  currentUserId: string,
  otherUserId: string
): Promise<{ chat: Chat | null; error: any }> {
  try {
    // First, try to find an existing chat
    const { data: existingChats, error: findError } = await supabase
      .from('chats')
      .select('*')
      .eq('item_id', itemId)
      .or(`and(user1_id.eq.${currentUserId},user2_id.eq.${otherUserId}),and(user1_id.eq.${otherUserId},user2_id.eq.${currentUserId})`)
      .single();

    if (existingChats) {
      return { chat: existingChats, error: null };
    }

    // Create a new chat (expires in 1 day)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 1);

    const { data: newChat, error: createError } = await supabase
      .from('chats')
      .insert({
        item_id: itemId,
        user1_id: currentUserId,
        user2_id: otherUserId,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    return { chat: newChat, error: createError };
  } catch (error) {
    return { chat: null, error };
  }
}

/**
 * Get all chats for the current user
 */
export async function getUserChats(
  userId: string
): Promise<{ chats: ChatWithDetails[]; error: any }> {
  try {
    const { data, error } = await supabase
      .from('chats')
      .select(`
        *,
        item:items(*),
        user1:profiles!chats_user1_id_fkey(*),
        user2:profiles!chats_user2_id_fkey(*)
      `)
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error) {
      return { chats: [], error };
    }

    // Process chats to include the "other user" and last message
    const chatsWithDetails = await Promise.all(
      (data || []).map(async (chat: any) => {
        const otherUser = chat.user1_id === userId ? chat.user2 : chat.user1;

        // Get the last message
        const { data: messages } = await supabase
          .from('messages')
          .select('*')
          .eq('chat_id', chat.id)
          .order('created_at', { ascending: false })
          .limit(1);

        const lastMessage = messages?.[0];

        // Get unread count - only count messages sent TO the current user that are unread
        const { count, error: countError } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('chat_id', chat.id)
          .eq('recipient_id', userId)
          .eq('is_read', false);

        if (countError) {
          console.error('Error getting unread count for chat', chat.id, ':', countError);
        }

        return {
          ...chat,
          otherUser,
          lastMessage,
          unreadCount: count || 0,
        };
      })
    );

    return { chats: chatsWithDetails, error: null };
  } catch (error) {
    return { chats: [], error };
  }
}

/**
 * Get messages for a specific chat
 */
export async function getChatMessages(
  chatId: string
): Promise<{ messages: MessageWithProfile[]; error: any }> {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        profile:profiles!messages_sender_id_fkey(*)
      `)
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });

    return { messages: data || [], error };
  } catch (error) {
    return { messages: [], error };
  }
}

/**
 * Get chat settings including disappear timer
 */
export async function getChatSettings(chatId: string): Promise<{ disappearTimer: number | null; error: any }> {
  try {
    console.log('[getChatSettings] Fetching settings for chat:', chatId);
    const { data, error } = await supabase
      .from('chats')
      .select('disappear_timer')
      .eq('id', chatId)
      .single();

    if (error) {
      console.error('[getChatSettings] ❌ Error:', error);
      return { disappearTimer: null, error };
    }

    console.log('[getChatSettings] ✅ Full data:', JSON.stringify(data));
    console.log('[getChatSettings] ✅ Timer setting:', data.disappear_timer);
    console.log('[getChatSettings] ✅ Timer type:', typeof data.disappear_timer);
    return { disappearTimer: data.disappear_timer, error: null };
  } catch (error) {
    console.error('[getChatSettings] ❌ Exception:', error);
    return { disappearTimer: null, error };
  }
}

/**
 * Update chat disappear timer
 */
export async function updateChatDisappearTimer(
  chatId: string,
  disappearTimer: number | null
): Promise<{ success: boolean; error: any }> {
  try {
    console.log('[updateChatDisappearTimer] Setting timer to:', disappearTimer, 'for chat:', chatId);
    const { data, error } = await supabase
      .from('chats')
      .update({ disappear_timer: disappearTimer })
      .eq('id', chatId)
      .select();  // Add select to see what was updated

    if (error) {
      console.error('[updateChatDisappearTimer] ❌ Error:', error);
      return { success: false, error };
    }

    console.log('[updateChatDisappearTimer] ✅ Timer updated successfully');
    console.log('[updateChatDisappearTimer] ✅ Updated data:', JSON.stringify(data));
    return { success: true, error: null };
  } catch (error) {
    console.error('[updateChatDisappearTimer] ❌ Exception:', error);
    return { success: false, error };
  }
}

/**
 * Send a message in a chat
 */
export async function sendMessage(
  chatId: string,
  senderId: string,
  content: string,
  disappearAfter: number | null = null,
  isSystemMessage: boolean = false
): Promise<{ message: MessageWithProfile | null; error: any }> {
  try {
    console.log(`[sendMessage] 📤 Sending message from ${senderId} in chat ${chatId}`, {
      disappearAfter,
      isSystemMessage,
    });

    const { data, error } = await supabase
      .from('messages')
      .insert({
        chat_id: chatId,
        sender_id: senderId,
        content: content.trim(),
        disappear_after: disappearAfter,
        is_system_message: isSystemMessage,
      })
      .select(`
        *,
        profile:profiles!messages_sender_id_fkey(*)
      `)
      .single();

    if (error) {
      console.error('[sendMessage] ❌ Error:', error);
      return { message: null, error };
    }

    console.log(`[sendMessage] ✅ Message sent:`, {
      id: data.id,
      sender_id: data.sender_id,
      recipient_id: data.recipient_id,
      is_read: data.is_read,
      disappear_after: data.disappear_after,
      is_system_message: data.is_system_message,
    });

    return { message: data, error: null };
  } catch (error) {
    console.error('[sendMessage] ❌ Exception:', error);
    return { message: null, error };
  }
}

/**
 * Mark all messages in a chat as read for the current user
 */
export async function markMessagesAsRead(
  chatId: string,
  userId: string
): Promise<{ success: boolean; error: any }> {
  try {
    console.log(`[markMessagesAsRead] 🔍 Marking messages as read for user ${userId} in chat ${chatId}`);

    const { error, data } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('chat_id', chatId)
      .eq('recipient_id', userId)
      .eq('is_read', false)
      .select();

    if (error) {
      console.error('[markMessagesAsRead] ❌ Error:', error);
      return { success: false, error };
    }

    const count = data?.length || 0;
    console.log(`[markMessagesAsRead] ✅ Marked ${count} messages as read in chat ${chatId}`);
    
    if (count === 0) {
      console.warn(`[markMessagesAsRead] ⚠️ No messages were marked - either no unread messages exist, or recipient_id is not set properly`);
    } else {
      // Manually broadcast update since realtime might have a delay
      console.log('[markMessagesAsRead] 📡 Broadcasting manual update...');
      supabase.channel('manual-update').send({
        type: 'broadcast',
        event: 'messages_marked_read',
        payload: { chatId, userId, count },
      });
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('[markMessagesAsRead] ❌ Exception:', error);
    return { success: false, error };
  }
}

/**
 * Subscribe to new messages in a chat (Real-time)
 */
export function subscribeToMessages(
  chatId: string,
  onNewMessage: (message: MessageWithProfile) => void
): RealtimeChannel {
  const channel = supabase
    .channel(`messages:${chatId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${chatId}`,
      },
      async (payload) => {
        // Fetch the complete message with profile data
        const { data } = await supabase
          .from('messages')
          .select(`
            *,
            profile:profiles!messages_sender_id_fkey(*)
          `)
          .eq('id', payload.new.id)
          .single();

        if (data) {
          onNewMessage(data);
        }
      }
    )
    .subscribe();

  return channel;
}

/**
 * Subscribe to chat list updates (Real-time)
 */
export function subscribeToChats(
  userId: string,
  onChatUpdate: () => void
): RealtimeChannel {
  const channel = supabase
    .channel(`chats:${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chats',
        filter: `user1_id=eq.${userId}`,
      },
      () => {
        console.log('Chat list update (user1)');
        onChatUpdate();
      }
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chats',
        filter: `user2_id=eq.${userId}`,
      },
      () => {
        console.log('Chat list update (user2)');
        onChatUpdate();
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      },
      () => {
        console.log('New message inserted, updating chat list');
        onChatUpdate();
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
      },
      (payload) => {
        console.log('Message updated (possibly marked as read), updating chat list');
        onChatUpdate();
      }
    )
    .subscribe();

  return channel;
}

/**
 * Unsubscribe from a channel
 */
export async function unsubscribeChannel(channel: RealtimeChannel) {
  await supabase.removeChannel(channel);
}

/**
 * Delete a chat
 */
export async function deleteChat(chatId: string): Promise<{ error: any }> {
  try {
    const { error } = await supabase
      .from('chats')
      .delete()
      .eq('id', chatId);

    return { error };
  } catch (error) {
    return { error };
  }
}
