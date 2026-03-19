/**
 * Quick Test Component for Chat Feature
 * 
 * Drop this into any screen to test the chat feature immediately!
 * 
 * Usage:
 * import { ChatTestPanel } from './ChatTestPanel';
 * 
 * // In your screen:
 * <ChatTestPanel />
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { useChatList } from '../hooks/useChat';

// Type for navigation
type RootStackParamList = {
  Chat: { chatId: string; otherUser?: { pseudonym: string; id: string } };
  ChatList: undefined;
  [key: string]: any;
};

export function ChatTestPanel() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, profile } = useAuth();
  const { chats, loading, error } = useChatList(user?.id || null);

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🔐 Not Logged In</Text>
        <Text style={styles.subtitle}>Please log in to test chat</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.title}>💬 Chat Feature Test Panel</Text>
        
        {/* User Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current User</Text>
          <Text style={styles.text}>ID: {user.id.substring(0, 8)}...</Text>
          <Text style={styles.text}>Name: {profile?.pseudonym || 'Unknown'}</Text>
          <Text style={styles.text}>Email: {user.email}</Text>
        </View>

        {/* Chat Status */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Chat Status</Text>
          {loading ? (
            <Text style={styles.text}>⏳ Loading chats...</Text>
          ) : error ? (
            <Text style={styles.errorText}>❌ Error: {error}</Text>
          ) : (
            <>
              <Text style={styles.successText}>
                ✅ Chat service connected
              </Text>
              <Text style={styles.text}>Total Chats: {chats.length}</Text>
              {chats.length > 0 && (
                <Text style={styles.text}>
                  Unread: {chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0)}
                </Text>
              )}
            </>
          )}
        </View>

        {/* Navigation Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigation.navigate('ChatList' as never)}
          >
            <Text style={styles.buttonText}>📱 Open Chat List</Text>
          </TouchableOpacity>

          {chats.length > 0 && chats[0] && (
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() =>
                navigation.navigate('Chat', {
                  chatId: chats[0]!.id,
                  otherUser: chats[0]!.otherUser,
                })
              }
            >
              <Text style={styles.buttonText}>💬 Open First Chat</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Recent Chats Preview */}
        {chats.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Recent Chats Preview</Text>
            {chats.slice(0, 3).map((chat) => (
              <View key={chat.id} style={styles.chatPreview}>
                <Text style={styles.chatName}>
                  {chat.otherUser?.pseudonym || 'Unknown'}
                </Text>
                <Text style={styles.chatMessage} numberOfLines={1}>
                  {chat.lastMessage?.content || 'No messages yet'}
                </Text>
                {chat.unreadCount ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{chat.unreadCount}</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Instructions */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📋 How to Test</Text>
          <Text style={styles.instruction}>
            1. Open Chat List above
          </Text>
          <Text style={styles.instruction}>
            2. If no chats, create one from an item
          </Text>
          <Text style={styles.instruction}>
            3. Send a test message
          </Text>
          <Text style={styles.instruction}>
            4. Open on another device/browser
          </Text>
          <Text style={styles.instruction}>
            5. Watch messages appear in real-time! ⚡
          </Text>
        </View>

        {/* Feature Checklist */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>✅ Features Available</Text>
          <Text style={styles.feature}>✅ Real-time messaging</Text>
          <Text style={styles.feature}>✅ Chat list with previews</Text>
          <Text style={styles.feature}>✅ Unread message badges</Text>
          <Text style={styles.feature}>✅ Auto-scroll to latest</Text>
          <Text style={styles.feature}>✅ Pull-to-refresh</Text>
          <Text style={styles.feature}>✅ Typing indicators</Text>
          <Text style={styles.feature}>✅ User avatars</Text>
          <Text style={styles.feature}>✅ Smart timestamps</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  section: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 20,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  text: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  successText: {
    fontSize: 14,
    color: '#34C759',
    marginBottom: 8,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: '#FF3B30',
    marginBottom: 4,
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#5856D6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  chatPreview: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  chatMessage: {
    fontSize: 14,
    color: '#666',
  },
  badge: {
    position: 'absolute',
    right: 0,
    top: 8,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  instruction: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    paddingLeft: 8,
  },
  feature: {
    fontSize: 14,
    color: '#333',
    marginBottom: 6,
  },
});

/**
 * HOW TO USE THIS TEST PANEL:
 * 
 * 1. Add to any existing screen:
 * 
 *    import { ChatTestPanel } from '../components/ChatTestPanel';
 * 
 *    export default function HomeScreen() {
 *      return (
 *        <View>
 *          <ChatTestPanel />
 *        </View>
 *      );
 *    }
 * 
 * 2. Or create a dedicated test screen:
 * 
 *    // In AppNavigator.tsx
 *    import { ChatTestPanel } from '../components/ChatTestPanel';
 * 
 *    <Stack.Screen 
 *      name="ChatTest" 
 *      component={() => <ChatTestPanel />}
 *      options={{ title: 'Chat Test' }}
 *    />
 * 
 * 3. Or add as a modal:
 * 
 *    const [showTest, setShowTest] = useState(false);
 * 
 *    <Modal visible={showTest}>
 *      <ChatTestPanel />
 *    </Modal>
 */
