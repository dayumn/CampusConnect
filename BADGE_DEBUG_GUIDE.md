# Badge Not Disappearing - Debugging Guide

## What I've Added

### 1. **More Aggressive Refresh Logic**
- Added callback `onMessagesRead` to force chat list refresh immediately
- Chat list now refreshes when:
  - You return to the screen (focus event)
  - Messages are marked as read (immediate callback)
  - Real-time updates (INSERT and UPDATE on messages)

### 2. **Enhanced Logging**
Look for these console messages to diagnose the issue:

```
[useChat] Marking messages as read for chat: <chatId>
[useChat] ✅ Messages marked as read successfully
[ChatScreen] Messages marked as read, triggering navigation refresh
[ChatList] Chat <id>: X unread messages
Chat list update received, reloading chats...
Loaded X chats for user <userId>
Marked X messages as read in chat <chatId>
```

## How to Test & Debug

### Step 1: Open the App Console
Make sure you can see the console logs from your app.

### Step 2: Send Test Messages
1. Login as User A
2. Send a message to User B
3. **Look for in console:**
   ```
   New message inserted, updating chat list
   ```

### Step 3: Check Badge Appears
1. Switch to User B
2. Go to Chats screen
3. **Look for in console:**
   ```
   [ChatList] Chat xxx: 1 unread messages
   Loaded X chats for user <userId>
   ```
4. **You should see:** Red badge with "1"

### Step 4: Open the Chat
1. Tap on the chat
2. **Look for in console:**
   ```
   [useChat] Marking messages as read for chat: xxx
   [useChat] ✅ Messages marked as read successfully
   Marked 1 messages as read in chat xxx
   [ChatScreen] Messages marked as read, triggering navigation refresh
   ```

### Step 5: Go Back to Chat List
1. Go back to the Chats screen
2. **Look for in console:**
   ```
   ChatListScreen focused, refreshing...
   Chat list update received, reloading chats...
   Loaded X chats for user <userId>
   ```
3. **Badge should be GONE** ✨

## If Badge Still Doesn't Disappear

### Check 1: Is recipient_id Set?
Run this command:
```bash
node debug-messages.js
```

Look for messages with `Recipient: ❌ NULL`

**If you see NULL recipients:**
Go to Supabase Dashboard → SQL Editor and run:
```sql
UPDATE messages SET recipient_id = (
  SELECT CASE 
    WHEN c.user1_id = messages.sender_id THEN c.user2_id
    ELSE c.user1_id
  END
  FROM chats c
  WHERE c.id = messages.chat_id
)
WHERE recipient_id IS NULL;
```

### Check 2: Is the Trigger Working?
Create a new message and immediately check:
```bash
node debug-messages.js
```

The newest message should have `Recipient: <uuid>` (not NULL)

**If still NULL:** Re-run the migration SQL:
```sql
-- Make sure the trigger exists
DROP TRIGGER IF EXISTS set_message_recipient_trigger ON public.messages;
CREATE TRIGGER set_message_recipient_trigger
  BEFORE INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION set_message_recipient();
```

### Check 3: Console Errors?
Look for these error messages:
```
Error marking messages as read:
Error getting unread count for chat:
[useChat] ❌ Failed to mark messages as read:
```

**If you see errors:** The issue is likely permissions or the query failing.

### Check 4: Real-time Not Working?
If you don't see `Chat list update received...`:

1. Check Supabase Realtime is enabled:
   - Go to Supabase Dashboard → Database → Replication
   - Make sure `messages` table has replication enabled

2. Check the subscription is working:
   - You should see logs when ANY message is inserted/updated

## Quick Fixes

### Fix 1: Force Refresh on Navigation
The chat list now refreshes every time you navigate back to it.
This should work even if real-time fails.

### Fix 2: Manual Refresh
Pull down on the chat list to manually refresh.
This should update badge counts.

### Fix 3: Restart App
Sometimes the real-time connection needs a restart:
```bash
# Kill the app completely
# Restart: npx expo start --clear
```

## Files Changed
- `src/hooks/useChat.ts` - Added onMessagesRead callback
- `src/screens/ChatScreen.tsx` - Pass callback to trigger refresh
- `src/screens/ChatListScreen.tsx` - Added debug logging
- `debug-messages.js` - New debugging script

## Next Steps

1. **Test with console open** and watch the logs
2. **Take note of which logs appear** and which don't
3. **Share the console output** if the issue persists

The enhanced logging will tell us exactly where the process is failing!
