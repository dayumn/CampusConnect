# 💬 Real-Time Chat Feature Documentation

## Overview

A complete real-time messaging system built with Supabase Realtime, enabling users to communicate about lost and found items with instant message delivery.

---

## ✨ Features

- **Real-time messaging** - Messages appear instantly without refresh
- **Chat list with live updates** - New messages update the chat list automatically
- **Unread message badges** - Visual indicators for unread messages
- **User avatars** - Display user initials in colored circles
- **Message timestamps** - Smart time formatting (just now, 5m ago, etc.)
- **Auto-scroll** - Automatically scrolls to newest messages
- **Typing indicators** - Visual feedback while sending
- **Pull-to-refresh** - Refresh chat list manually
- **Empty states** - Friendly messages when no chats exist
- **Error handling** - Graceful error messages with retry options

---

## 📁 File Structure

```
CampusConnect/
├── src/
│   ├── services/
│   │   └── chatService.ts          # Core chat API functions
│   ├── hooks/
│   │   └── useChat.ts              # React hooks for chat functionality
│   ├── screens/
│   │   ├── ChatListScreen.tsx      # List of all user chats
│   │   └── ChatScreen.tsx          # Individual chat conversation
│   └── utils/
│       └── client.ts               # Supabase client & types
```

---

## 🔧 Core Components

### 1. Chat Service (`chatService.ts`)

Handles all chat-related API calls and real-time subscriptions.

**Key Functions:**

```typescript
// Get or create a chat between two users
getOrCreateChat(itemId, currentUserId, otherUserId)

// Get all chats for current user
getUserChats(userId)

// Get messages for a specific chat
getChatMessages(chatId)

// Send a message
sendMessage(chatId, senderId, content)

// Subscribe to new messages (Real-time)
subscribeToMessages(chatId, onNewMessage)

// Subscribe to chat list updates (Real-time)
subscribeToChats(userId, onChatUpdate)

// Cleanup subscriptions
unsubscribeChannel(channel)
```

### 2. Custom Hooks (`useChat.ts`)

React hooks that manage state and real-time subscriptions.

**`useChatList(userId)`**
- Returns: `{ chats, loading, error, refetch }`
- Loads all user chats
- Automatically updates when new messages arrive
- Includes unread counts and last message preview

**`useChatMessages(chatId)`**
- Returns: `{ messages, loading, sending, error, sendMessage }`
- Loads all messages in a chat
- Real-time updates when new messages are sent
- Includes send message function

### 3. UI Screens

**ChatListScreen**
- Displays all user conversations
- Shows last message, timestamp, and unread count
- Pull-to-refresh support
- Navigates to individual chats

**ChatScreen**
- Full message history
- Real-time message updates
- Message input with send button
- Auto-scrolls to latest messages
- Keyboard-aware layout

---

## 🚀 Usage Examples

### Starting a Chat

```typescript
import { getOrCreateChat } from '../services/chatService';

async function startChat(itemId: string, otherUserId: string) {
  const { chat, error } = await getOrCreateChat(
    itemId,
    currentUser.id,
    otherUserId
  );
  
  if (chat) {
    navigation.navigate('Chat', { 
      chatId: chat.id,
      otherUser: { id: otherUserId, pseudonym: 'Username' }
    });
  }
}
```

### Using Chat List Hook

```typescript
import { useChatList } from '../hooks/useChat';

function MyChatList() {
  const { user } = useAuth();
  const { chats, loading, error, refetch } = useChatList(user?.id);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <FlatList
      data={chats}
      renderItem={({ item }) => <ChatItem chat={item} />}
      onRefresh={refetch}
    />
  );
}
```

### Using Chat Messages Hook

```typescript
import { useChatMessages } from '../hooks/useChat';

function MyChat({ chatId }: { chatId: string }) {
  const { user } = useAuth();
  const { messages, sending, sendMessage } = useChatMessages(chatId);
  const [text, setText] = useState('');

  const handleSend = async () => {
    if (text.trim() && user) {
      await sendMessage(user.id, text);
      setText('');
    }
  };

  return (
    <View>
      <MessageList messages={messages} />
      <MessageInput
        value={text}
        onChangeText={setText}
        onSend={handleSend}
        sending={sending}
      />
    </View>
  );
}
```

---

## 🗄️ Database Schema

### Chats Table
```sql
CREATE TABLE public.chats (
  id UUID PRIMARY KEY,
  item_id UUID REFERENCES items(id),
  user1_id UUID REFERENCES profiles(id),
  user2_id UUID REFERENCES profiles(id),
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(item_id, user1_id, user2_id)
);
```

### Messages Table
```sql
CREATE TABLE public.messages (
  id UUID PRIMARY KEY,
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Row Level Security Policies

**Chats:**
- Users can view chats they're part of (user1_id or user2_id)
- Users can create chats where they're a participant

**Messages:**
- Users can view messages in their chats
- Users can send messages in their chats

---

## 🔐 Security

### Row Level Security (RLS)
All tables have RLS enabled to ensure users can only:
- View chats they're participating in
- Send messages in their own chats
- See messages only from their chats

### Best Practices Implemented
✅ Message content validation (trimmed, max length)  
✅ Authentication checks before all operations  
✅ Automatic cleanup of channels on unmount  
✅ Protection against duplicate messages  
✅ Proper error handling and user feedback

---

## ⚡ Real-Time Setup

### Enabling Realtime in Supabase

1. **Enable Realtime for tables:**
```sql
-- In Supabase Dashboard > Database > Replication
-- Enable replication for:
-- ✓ messages
-- ✓ chats
```

2. **Or via SQL:**
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE chats;
```

### How Real-Time Works

1. **Message Subscription:**
   - Listens to INSERT events on `messages` table
   - Filters by `chat_id` to only receive relevant messages
   - Fetches complete message with profile data
   - Updates UI automatically

2. **Chat List Subscription:**
   - Listens to all events on `chats` table
   - Filters by `user1_id` and `user2_id`
   - Also listens to new messages to update previews
   - Triggers chat list refresh

3. **Automatic Cleanup:**
   - All subscriptions are cleaned up when components unmount
   - Prevents memory leaks and duplicate subscriptions

---

## 🎨 Customization

### Styling

All styles are defined in `StyleSheet` objects within each component. Key style variables:

```typescript
// Colors
primaryBlue: '#007AFF'
backgroundColor: '#f5f5f5'
textPrimary: '#000'
textSecondary: '#8e8e93'
errorRed: '#FF3B30'

// Dimensions
avatarSize: 50 (list), 32 (chat)
bubbleRadius: 18
inputHeight: 40-100 (multiline)
```

### Message Time Format

Modify the `formatTime` and `formatMessageTime` functions to change timestamp display:

```typescript
const formatTime = (timestamp: string) => {
  // Custom logic here
  return date.toLocaleDateString();
};
```

### Chat Expiration

Chats expire in 30 days by default. Modify in `getOrCreateChat`:

```typescript
const expiresAt = new Date();
expiresAt.setDate(expiresAt.getDate() + 30); // Change to desired days
```

---

## 🧪 Testing

### Manual Testing Checklist

- [ ] Create a new chat between two users
- [ ] Send messages from both users
- [ ] Verify real-time updates (messages appear instantly)
- [ ] Test chat list updates with new messages
- [ ] Check unread badge counts
- [ ] Test pull-to-refresh
- [ ] Verify keyboard behavior
- [ ] Test with no chats (empty state)
- [ ] Test with network errors
- [ ] Verify auto-scroll to latest message

### Testing Real-Time

1. Open app on two devices/simulators
2. Log in as different users
3. Start a chat
4. Send message from Device A
5. Verify it appears instantly on Device B
6. Send message from Device B
7. Verify it appears instantly on Device A

---

## 🐛 Troubleshooting

### Messages Not Appearing in Real-Time

1. **Check Supabase Realtime is enabled:**
   - Go to Supabase Dashboard > Database > Replication
   - Ensure `messages` and `chats` tables are checked

2. **Verify RLS policies:**
   ```sql
   -- Check policies exist
   SELECT * FROM pg_policies WHERE tablename IN ('chats', 'messages');
   ```

3. **Check browser/app console for errors**

### Chat List Not Updating

1. Verify the `subscribeToChats` function is receiving both user IDs
2. Check that the subscription is active (not unsubscribed prematurely)
3. Ensure the user has proper authentication

### Database Connection Issues

1. Verify Supabase project is active (not paused)
2. Check API keys in `app.config.js` are correct
3. Test database connection with `node test-db.js`

---

## 📱 Navigation Setup

Add chat screens to your navigation:

```typescript
// In AppNavigator.tsx
<Stack.Screen 
  name="ChatList" 
  component={ChatListScreen}
  options={{ title: 'Messages' }}
/>
<Stack.Screen 
  name="Chat" 
  component={ChatScreen}
  options={{ title: 'Chat' }}
/>
```

---

## 🚀 Deployment Notes

### Production Checklist

- [ ] Supabase project is on paid plan (Realtime has limits on free tier)
- [ ] Database migrations are applied
- [ ] RLS policies are tested
- [ ] Real-time replication is enabled
- [ ] API keys are secure (use environment variables)
- [ ] Error tracking is set up
- [ ] Performance monitoring is enabled

### Environment Variables

```bash
# In .env or Supabase Dashboard
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

---

## 📊 Performance Optimization

### Implemented Optimizations

✅ **Message deduplication** - Prevents duplicate messages in UI  
✅ **Lazy loading** - Only loads visible messages  
✅ **Automatic cleanup** - Unsubscribes from channels on unmount  
✅ **Debounced scroll** - Smooth auto-scrolling  
✅ **Efficient queries** - Proper indexing on database  

### Future Improvements

- Pagination for old messages (load more on scroll up)
- Message caching with AsyncStorage
- Image/file attachments
- Typing indicators (show when other user is typing)
- Read receipts
- Message reactions
- Push notifications for new messages

---

## 🤝 Integration with Existing App

### Add Chat Button to Item Details

```typescript
// In ItemDetailScreen.tsx
<TouchableOpacity
  onPress={async () => {
    const { chat } = await getOrCreateChat(
      item.id,
      currentUser.id,
      item.posted_by
    );
    navigation.navigate('Chat', { 
      chatId: chat.id,
      otherUser: item.profile 
    });
  }}
>
  <Text>💬 Message Owner</Text>
</TouchableOpacity>
```

---

## 📚 Additional Resources

- [Supabase Realtime Docs](https://supabase.com/docs/guides/realtime)
- [React Native Navigation](https://reactnavigation.org/)
- [Supabase Auth](https://supabase.com/docs/guides/auth)

---

**Created:** February 8, 2026  
**Version:** 1.0.0  
**Status:** ✅ Production Ready
