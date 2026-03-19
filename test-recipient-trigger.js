/**
 * Test script to verify that the recipient_id trigger is working properly
 * This will help diagnose why messages aren't being marked as read
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in environment');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testRecipientTrigger() {
  console.log('🧪 Testing recipient_id trigger...\n');

  // 1. Get all chats
  const { data: chats, error: chatsError } = await supabase
    .from('chats')
    .select('*')
    .limit(5);

  if (chatsError) {
    console.error('❌ Error fetching chats:', chatsError);
    return;
  }

  if (!chats || chats.length === 0) {
    console.log('⚠️  No chats found in database');
    return;
  }

  console.log(`✅ Found ${chats.length} chats\n`);

  // 2. For each chat, check messages and their recipient_id
  for (const chat of chats) {
    console.log(`\n📝 Chat: ${chat.id}`);
    console.log(`   user1_id: ${chat.user1_id}`);
    console.log(`   user2_id: ${chat.user2_id}`);

    const { data: messages, error: messagesError } = await supabase
      .from('messages')
      .select('id, sender_id, recipient_id, content, is_read, created_at')
      .eq('chat_id', chat.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (messagesError) {
      console.error('   ❌ Error fetching messages:', messagesError);
      continue;
    }

    if (!messages || messages.length === 0) {
      console.log('   ⚠️  No messages in this chat');
      continue;
    }

    console.log(`   Found ${messages.length} messages:`);
    messages.forEach((msg, idx) => {
      const recipientStatus = msg.recipient_id ? '✅' : '❌';
      const readStatus = msg.is_read ? '👀 read' : '📬 unread';
      console.log(`   ${idx + 1}. ${recipientStatus} sender: ${msg.sender_id.substring(0, 8)}... → recipient: ${msg.recipient_id ? msg.recipient_id.substring(0, 8) + '...' : 'NULL'} (${readStatus})`);
      
      // Validate recipient_id logic
      if (msg.recipient_id) {
        if (msg.sender_id === chat.user1_id && msg.recipient_id !== chat.user2_id) {
          console.log(`      ⚠️  WARNING: recipient_id should be user2_id but is ${msg.recipient_id.substring(0, 8)}...`);
        } else if (msg.sender_id === chat.user2_id && msg.recipient_id !== chat.user1_id) {
          console.log(`      ⚠️  WARNING: recipient_id should be user1_id but is ${msg.recipient_id.substring(0, 8)}...`);
        }
      } else {
        console.log(`      ❌ CRITICAL: recipient_id is NULL - trigger not working!`);
      }
    });
  }

  console.log('\n\n📊 Summary:');
  
  // Get count of messages without recipient_id
  const { count: nullRecipientCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .is('recipient_id', null);

  // Get count of unread messages
  const { count: unreadCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false);

  console.log(`   Messages with NULL recipient_id: ${nullRecipientCount || 0}`);
  console.log(`   Unread messages: ${unreadCount || 0}`);

  if (nullRecipientCount > 0) {
    console.log('\n❌ PROBLEM FOUND: Some messages have NULL recipient_id!');
    console.log('   This means the trigger is not working properly.');
    console.log('   Run this SQL to check the trigger:');
    console.log('   SELECT * FROM pg_trigger WHERE tgname = \'set_message_recipient_trigger\';');
  } else {
    console.log('\n✅ All messages have recipient_id set correctly!');
  }
}

testRecipientTrigger()
  .then(() => {
    console.log('\n✅ Test complete');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ Test failed:', err);
    process.exit(1);
  });
