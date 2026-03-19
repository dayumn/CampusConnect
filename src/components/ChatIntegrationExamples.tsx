/**
 * Example Integration: Adding Chat to Item Detail Screen
 * 
 * This file demonstrates how to integrate the chat feature
 * into your existing screens, particularly the Item Detail Screen
 * where users can message the item owner.
 */

import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { getOrCreateChat } from '../services/chatService';

// Type for navigation
type RootStackParamList = {
  Chat: { chatId: string; otherUser?: { pseudonym: string; id: string } };
  [key: string]: any;
};

// ============================================
// Example 1: Message Button in Item Detail
// ============================================

interface MessageButtonProps {
  itemId: string;
  ownerId: string;
  ownerName: string;
}

export function MessageOwnerButton({ itemId, ownerId, ownerName }: MessageButtonProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const [loading, setLoading] = React.useState(false);

  const handleMessageOwner = async () => {
    if (!user) {
      Alert.alert('Not Logged In', 'Please log in to send messages.');
      return;
    }

    if (user.id === ownerId) {
      Alert.alert('Info', 'You cannot message yourself.');
      return;
    }

    setLoading(true);
    try {
      const { chat, error } = await getOrCreateChat(itemId, user.id, ownerId);

      if (error) {
        Alert.alert('Error', 'Failed to start chat. Please try again.');
        console.error('Chat error:', error);
        return;
      }

      if (chat) {
        navigation.navigate('Chat', {
          chatId: chat.id,
          otherUser: {
            id: ownerId,
            pseudonym: ownerName,
          },
        });
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred.');
      console.error('Chat error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={styles.messageButton}
      onPress={handleMessageOwner}
      disabled={loading}
    >
      <Text style={styles.messageButtonText}>
        {loading ? 'Loading...' : '💬 Message Owner'}
      </Text>
    </TouchableOpacity>
  );
}

// ============================================
// Example 2: Chat List Navigation Button
// ============================================

export function ChatListButton() {
  const navigation = useNavigation();

  return (
    <TouchableOpacity
      style={styles.chatListButton}
      onPress={() => navigation.navigate('ChatList' as never)}
    >
      <Text style={styles.chatListButtonText}>💬</Text>
    </TouchableOpacity>
  );
}

// ============================================
// Example 3: Quick Message from Claim Screen
// ============================================

interface QuickMessageButtonProps {
  itemId: string;
  claimantId: string;
  claimantName: string;
}

export function MessageClaimantButton({ 
  itemId, 
  claimantId, 
  claimantName 
}: QuickMessageButtonProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();

  const handleMessage = async () => {
    if (!user) return;

    const { chat } = await getOrCreateChat(itemId, user.id, claimantId);
    
    if (chat) {
      navigation.navigate('Chat', {
        chatId: chat.id,
        otherUser: { id: claimantId, pseudonym: claimantName },
      });
    }
  };

  return (
    <TouchableOpacity style={styles.quickMessageButton} onPress={handleMessage}>
      <Text style={styles.quickMessageText}>Message</Text>
    </TouchableOpacity>
  );
}

// ============================================
// Example 4: Usage in ItemDetailScreen
// ============================================

/*
// Add to your ItemDetailScreen.tsx:

import { MessageOwnerButton } from '../components/ChatIntegrationExamples';

export default function ItemDetailScreen() {
  const route = useRoute();
  const { itemId } = route.params;
  const [item, setItem] = useState<Item | null>(null);

  // ... existing code to load item ...

  return (
    <View style={styles.container}>
      {item && (
        <>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.description}>{item.description}</Text>
          
          {/* Add the message button *\/}
          {item.posted_by && (
            <MessageOwnerButton
              itemId={item.id}
              ownerId={item.posted_by}
              ownerName={item.profile?.pseudonym || 'Owner'}
            />
          )}
        </>
      )}
    </View>
  );
}
*/

// ============================================
// Example 5: Add Chat Icon to Header
// ============================================

/*
// In your AppNavigator.tsx or screen options:

<Stack.Screen 
  name="Home" 
  component={HomeScreen}
  options={{
    headerShown: true,
    headerRight: () => (
      <ChatListButton />
    ),
  }}
/>
*/

// ============================================
// Example 6: Direct Chat from Profile
// ============================================

interface ProfileMessageButtonProps {
  userId: string;
  userName: string;
  itemId?: string;
}

export function ProfileMessageButton({ 
  userId, 
  userName, 
  itemId 
}: ProfileMessageButtonProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();

  const handleMessage = async () => {
    if (!user || !itemId) {
      Alert.alert('Error', 'Unable to start chat. Item context required.');
      return;
    }

    const { chat } = await getOrCreateChat(itemId, user.id, userId);
    
    if (chat) {
      navigation.navigate('Chat', {
        chatId: chat.id,
        otherUser: { id: userId, pseudonym: userName },
      });
    }
  };

  return (
    <TouchableOpacity style={styles.profileMessageButton} onPress={handleMessage}>
      <Text style={styles.profileMessageText}>Send Message</Text>
    </TouchableOpacity>
  );
}

// ============================================
// Styles
// ============================================

const styles = StyleSheet.create({
  messageButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 16,
  },
  messageButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  chatListButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatListButtonText: {
    fontSize: 20,
  },
  quickMessageButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  quickMessageText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  profileMessageButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  profileMessageText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});

// ============================================
// Advanced: Chat with Notifications Badge
// ============================================

/*
export function ChatListButtonWithBadge() {
  const { user } = useAuth();
  const { chats } = useChatList(user?.id || null);
  const navigation = useNavigation();

  // Calculate total unread count
  const unreadCount = chats.reduce((sum, chat) => sum + (chat.unreadCount || 0), 0);

  return (
    <TouchableOpacity
      style={styles.chatListButton}
      onPress={() => navigation.navigate('ChatList')}
    >
      <Text style={styles.chatListButtonText}>💬</Text>
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
*/
