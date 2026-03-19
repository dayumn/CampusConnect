/**
 * Debug script to check message read status and recipient_id
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function debugMessages() {
  console.log('🔍 Debugging message read status...\n');

  // Get all messages with their details
  const { data: messages, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    console.error('❌ Error fetching messages:', error);
    return;
  }

  if (!messages || messages.length === 0) {
    console.log('📭 No messages found in database');
    return;
  }

  console.log(`📊 Found ${messages.length} recent messages:\n`);

  messages.forEach((msg, i) => {
    console.log(`Message ${i + 1}:`);
    console.log(`  ID: ${msg.id}`);
    console.log(`  Sender: ${msg.sender_id}`);
    console.log(`  Recipient: ${msg.recipient_id || '❌ NULL'}`);
    console.log(`  Read: ${msg.is_read ? '✅' : '❌'}`);
    console.log(`  Content: "${msg.content.substring(0, 50)}..."`);
    console.log(`  Created: ${new Date(msg.created_at).toLocaleString()}`);
    console.log('');
  });

  // Check for messages without recipient_id
  const missingRecipient = messages.filter(m => !m.recipient_id);
  if (missingRecipient.length > 0) {
    console.log(`⚠️  WARNING: ${missingRecipient.length} messages have NO recipient_id!`);
    console.log('This will break the unread count and mark-as-read functionality.\n');
    console.log('To fix: Run this SQL in Supabase Dashboard:\n');
    console.log(`UPDATE messages SET recipient_id = (
  SELECT CASE 
    WHEN c.user1_id = messages.sender_id THEN c.user2_id
    ELSE c.user1_id
  END
  FROM chats c
  WHERE c.id = messages.chat_id
)
WHERE recipient_id IS NULL;\n`);
  }

  // Get unread counts per chat
  const { data: chats } = await supabase
    .from('chats')
    .select('id, user1_id, user2_id');

  if (chats) {
    console.log('📬 Unread message counts per user:\n');
    for (const chat of chats) {
      const user1Unread = messages.filter(
        m => m.chat_id === chat.id && m.recipient_id === chat.user1_id && !m.is_read
      ).length;
      const user2Unread = messages.filter(
        m => m.chat_id === chat.id && m.recipient_id === chat.user2_id && !m.is_read
      ).length;

      if (user1Unread > 0 || user2Unread > 0) {
        console.log(`Chat ${chat.id}:`);
        console.log(`  User1 (${chat.user1_id.substring(0, 8)}...): ${user1Unread} unread`);
        console.log(`  User2 (${chat.user2_id.substring(0, 8)}...): ${user2Unread} unread`);
      }
    }
  }
}

debugMessages().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
