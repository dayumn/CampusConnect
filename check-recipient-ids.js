/**
 * Direct check of message recipient_ids
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRecipientIds() {
  const chatId = '0f31a227-b081-4395-854f-d5278d3c4f3b';
  const userId = 'e4eef911-0396-4c58-bd14-c8db50749633';

  console.log(`\n🔍 Checking messages in chat ${chatId}`);
  console.log(`   Current user: ${userId}\n`);

  // Get all messages in this chat
  const { data: messages, error } = await supabase
    .from('messages')
    .select('id, sender_id, recipient_id, is_read, content, created_at')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  if (!messages || messages.length === 0) {
    console.log('⚠️  No messages found');
    return;
  }

  console.log(`Found ${messages.length} messages:\n`);

  let nullRecipients = 0;
  let incorrectRecipients = 0;

  messages.forEach((msg, i) => {
    const isFromCurrentUser = msg.sender_id === userId;
    const recipientStatus = msg.recipient_id 
      ? (msg.recipient_id === userId ? '👤 TO me' : '👤 TO other') 
      : '❌ NULL';
    
    console.log(`${i + 1}. ${msg.is_read ? '✅ READ' : '📬 UNREAD'}`);
    console.log(`   sender: ${msg.sender_id.substring(0, 8)}... ${isFromCurrentUser ? '(me)' : '(other)'}`);
    console.log(`   recipient: ${recipientStatus}`);
    console.log(`   content: "${msg.content.substring(0, 40)}..."`);
    console.log();

    if (!msg.recipient_id) {
      nullRecipients++;
    } else if (!isFromCurrentUser && msg.recipient_id !== userId) {
      incorrectRecipients++;
      console.log(`   ⚠️  PROBLEM: This message is FROM another user TO me, but recipient_id is not my ID!`);
    }
  });

  console.log('\n📊 Summary:');
  console.log(`   Total messages: ${messages.length}`);
  console.log(`   Messages with NULL recipient_id: ${nullRecipients}`);
  console.log(`   Messages with incorrect recipient_id: ${incorrectRecipients}`);

  const unreadForUser = messages.filter(m => 
    !m.is_read && 
    m.recipient_id === userId && 
    m.sender_id !== userId
  ).length;
  
  console.log(`   Unread messages for user ${userId.substring(0, 8)}...: ${unreadForUser}`);

  if (nullRecipients > 0 || incorrectRecipients > 0) {
    console.log('\n❌ ISSUE FOUND: recipient_id is not set correctly!');
    console.log('   The trigger may not have been applied to existing messages.');
    console.log('   Would you like me to fix existing messages? (create fix-recipient-ids.sql)');
  } else {
    console.log('\n✅ All recipient_ids look correct!');
  }
}

checkRecipientIds()
  .then(() => {
    console.log('\n✅ Check complete');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ Failed:', err);
    process.exit(1);
  });
