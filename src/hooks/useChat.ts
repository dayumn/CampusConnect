import { useState, useEffect, useCallback } from 'react';
import { RealtimeChannel } from '@supabase/supabase-js';
import {
  getUserChats,
  getChatMessages,
  sendMessage,
  markMessagesAsRead,
  subscribeToMessages,
  subscribeToChats,
  unsubscribeChannel,
  ChatWithDetails,
  MessageWithProfile,
} from '../services/chatService';
import { chatEvents, CHAT_EVENTS } from '../utils/chatEvents';

/**
 * Filter out messages that should have disappeared based on their timer
 */
function filterVisibleMessages(messages: MessageWithProfile[]): MessageWithProfile[] {
  const now = Date.now();
  return messages.filter(msg => {
    // System messages are always visible
    if ((msg as any).is_system_message) {
      return true;
    }
    
    // No timer = always visible
    if (msg.disappear_after === null || msg.disappear_after === undefined) {
      return true;
    }

    // Instant messages (0) are never visible after initial send
    if (msg.disappear_after === 0) {
      console.log('[filterVisibleMessages] 🚫 Filtering instant message:', msg.id);
      return false;
    }

    // Check if message has expired
    const createdAt = new Date(msg.created_at).getTime();
    const expiresAt = createdAt + (msg.disappear_after * 1000);
    const isVisible = now < expiresAt;

    if (!isVisible) {
      console.log('[filterVisibleMessages] 🚫 Filtering expired message:', msg.id, {
        age: Math.floor((now - createdAt) / 1000),
        timer: msg.disappear_after,
      });
    }

    return isVisible;
  });
}

/**
 * Hook for managing chat list with real-time updates
 */
export function useChatList(userId: string | null) {
  const [chats, setChats] = useState<ChatWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadChats = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    const { chats: fetchedChats, error: fetchError } = await getUserChats(userId);

    if (fetchError) {
      setError(fetchError.message);
      console.error('Error loading chats:', fetchError);
    } else {
      setChats(fetchedChats);
      setError(null);
      console.log(`Loaded ${fetchedChats.length} chats for user ${userId}`);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    // Initial load
    loadChats();

    // Subscribe to real-time updates
    const channel = subscribeToChats(userId, () => {
      console.log('[useChatList] Chat update received, reloading chats...');
      loadChats();
    });

    // Listen for manual refresh events
    const handleRefresh = () => {
      console.log('[useChatList] Manual refresh event received');
      loadChats();
    };
    chatEvents.on(CHAT_EVENTS.MESSAGES_MARKED_READ, handleRefresh);

    // Optimistically clear badge when chat is opened
    const handleChatOpened = (data: { chatId: string }) => {
      console.log('[useChatList] Chat opened, optimistically clearing badge for:', data.chatId);
      setChats(prevChats => 
        prevChats.map(chat => 
          chat.id === data.chatId 
            ? { ...chat, unreadCount: 0 }
            : chat
        )
      );
    };
    chatEvents.on(CHAT_EVENTS.CHAT_UPDATED, handleChatOpened);

    return () => {
      unsubscribeChannel(channel);
      chatEvents.off(CHAT_EVENTS.MESSAGES_MARKED_READ, handleRefresh);
      chatEvents.off(CHAT_EVENTS.CHAT_UPDATED, handleChatOpened);
    };
  }, [userId, loadChats]);

  return { chats, loading, error, refetch: loadChats };
}

/**
 * Hook for managing messages in a chat with real-time updates
 */
export function useChatMessages(chatId: string | null, currentUserId: string | null, onMessagesRead?: () => void) {
  const [messages, setMessages] = useState<MessageWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Static chat policy: messages expire after 1 day
  const [disappearTimer] = useState<number>(86400);

  // Immediately emit event that chat was opened (for optimistic badge clearing)
  useEffect(() => {
    if (chatId) {
      console.log('[useChatMessages] Chat opened, optimistically clearing badge for:', chatId);
      chatEvents.emit(CHAT_EVENTS.CHAT_UPDATED, { chatId });
    }
  }, [chatId]);


  // Load initial messages
  useEffect(() => {
    if (!chatId) return;

    const loadMessages = async () => {
      setLoading(true);
      const { messages: fetchedMessages, error: fetchError} = await getChatMessages(chatId);

      if (fetchError) {
        setError(fetchError.message);
      } else {
        const visibleMessages = filterVisibleMessages(fetchedMessages);
        console.log('[useChatMessages] ✅ Loaded messages:', {
          total: fetchedMessages.length,
          visible: visibleMessages.length,
          filtered: fetchedMessages.length - visibleMessages.length,
        });
        setMessages(visibleMessages);
        setError(null);
      }
      setLoading(false);
    };

    loadMessages();
  }, [chatId]);

  // Mark messages as read when chat is opened
  useEffect(() => {
    if (!chatId || !currentUserId) return;

    const markAsRead = async () => {
      console.log('[useChat] Marking messages as read for chat:', chatId);
      const result = await markMessagesAsRead(chatId, currentUserId);
      if (result.success) {
        console.log('[useChat] ✅ Messages marked as read successfully');
        // Emit event to trigger immediate refresh in all chat lists
        chatEvents.emit(CHAT_EVENTS.MESSAGES_MARKED_READ, { chatId, userId: currentUserId });
        // Also trigger callback for local updates
        if (onMessagesRead) {
          onMessagesRead();
        }
      } else {
        console.error('[useChat] ❌ Failed to mark messages as read:', result.error);
      }
    };

    // Small delay to ensure messages are loaded first
    const timer = setTimeout(() => {
      markAsRead();
    }, 300);

    return () => clearTimeout(timer);
  }, [chatId, currentUserId, onMessagesRead]);

  // Subscribe to new messages
  useEffect(() => {
    if (!chatId || !currentUserId) return;

    let channel: RealtimeChannel;

    const setupSubscription = () => {
      channel = subscribeToMessages(chatId, async (newMessage) => {
        setMessages((prev) => {
          // Avoid duplicates
          if (prev.some((msg) => msg.id === newMessage.id)) {
            return prev;
          }
          return [...prev, newMessage];
        });

        // Auto-mark as read if it's for the current user and they're viewing the chat
        if (newMessage.recipient_id === currentUserId && newMessage.sender_id !== currentUserId) {
          console.log('[useChat] Auto-marking new message as read (user is viewing chat)');
          const result = await markMessagesAsRead(chatId, currentUserId);
          if (result.success) {
            onMessagesRead?.();
          }
        }
      });
    };

    setupSubscription();

    return () => {
      if (channel) {
        unsubscribeChannel(channel);
      }
    };
  }, [chatId, currentUserId]);

  // Send message function with optimistic update
  const send = useCallback(
    async (senderId: string, content: string) => {
      if (!chatId || !content.trim()) return { success: false };

      console.log('[useChatMessages] Sending message with timer:', disappearTimer);

      // Don't show instant messages optimistically (they disappear immediately)
      const shouldShowOptimistically = disappearTimer !== 0;

      let optimisticMessage: MessageWithProfile | null = null;

      if (shouldShowOptimistically) {
        // Create optimistic message
        optimisticMessage = {
          id: `temp-${Date.now()}`,
          chat_id: chatId,
          sender_id: senderId,
          content: content.trim(),
          created_at: new Date().toISOString(),
          is_read: false,
          recipient_id: undefined,
          profile: undefined,
          disappear_after: disappearTimer,
        } as MessageWithProfile;

        // Add optimistic message immediately
        setMessages((prev) => [...prev, optimisticMessage!]);
      }

      setSending(true);

      const { message, error: sendError } = await sendMessage(
        chatId,
        senderId,
        content,
        disappearTimer,
        false
      );

      if (sendError || !message) {
        // Remove optimistic message on error
        if (optimisticMessage) {
          setMessages((prev) => prev.filter((msg) => msg.id !== optimisticMessage!.id));
        }
        setError(sendError?.message || 'Failed to send message');
        setSending(false);
        return { success: false, error: sendError?.message };
      }

      // For instant messages, don't add to list (they're filtered out immediately)
      if (disappearTimer === 0) {
        console.log('[useChatMessages] 📤 Instant message sent, not adding to list');
      } else if (optimisticMessage) {
        // Replace optimistic message with real one
        setMessages((prev) => 
          prev.map((msg) => 
            msg.id === optimisticMessage!.id ? message : msg
          )
        );
      } else {
        // Add message if not shown optimistically
        setMessages((prev) => [...prev, message]);
      }

      setSending(false);
      return { success: true };
    },
    [chatId, disappearTimer]
  );

  return {
    messages,
    loading,
    sending,
    error,
    sendMessage: send,
    disappearTimer,
  };
}
