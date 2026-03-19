/**
 * Deep diagnostic of why messages aren't being marked as read
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

const CHAT_ID = '0f31a227-b081-4395-854f-d5278d3c4f3b';
const USER_ID = 'e4eef911-0396-4c58-bd14-c8db50749633';

async function diagnose() {
  console.log('\n🔍 DEEP DIAGNOSTIC\n');
  console.log(`Chat ID: ${CHAT_ID}`);
  console.log(`User ID: ${USER_ID}\n`);

  // 1. Get chat info
  console.log('1️⃣ Checking chat participants...');
  const { data: chat, error: chatError } = await supabase
    .from('chats')
    .select('*')
    .eq('id', CHAT_ID)
    .single();

  if (chatError) {
    console.error('❌ Error fetching chat:', chatError);
    // Try with auth
    console.log('\nTrying to authenticate first...');
    
    // Get all chats to see if we can access any
    const { data: allChats } = await supabase.from('chats').select('id').limit(5);
    console.log('Accessible chats:', allChats);
    
    if (!allChats || allChats.length === 0) {
      console.log('\n❌ RLS (Row Level Security) is blocking access.');
      console.log('Run this query directly in Supabase SQL Editor:\n');
      console.log(`SELECT 
  m.id,
  m.chat_id,
  m.sender_id,
  m.recipient_id,
  m.is_read,
  m.content,
  c.user1_id,
  c.user2_id
FROM messages m
LEFT JOIN chats c ON m.chat_id = c.id
WHERE m.chat_id = '${CHAT_ID}'
ORDER BY m.created_at;`);
      return;
    }
  }

  if (chat) {
    console.log('✅ Chat found');
    console.log(`   user1_id: ${chat.user1_id}`);
    console.log(`   user2_id: ${chat.user2_id}`);
    console.log(`   Current user is: ${chat.user1_id === USER_ID ? 'user1' : chat.user2_id === USER_ID ? 'user2' : 'NEITHER (PROBLEM!)'}\n`);
  }

  // 2. Get messages with detailed info
  console.log('2️⃣ Checking messages in this chat...');
  const { data: messages, error: msgError } = await supabase
    .from('messages')
    .select('*')
    .eq('chat_id', CHAT_ID)
    .order('created_at', { ascending: true });

  if (msgError) {
    console.error('❌ Error fetching messages:', msgError);
    return;
  }

  if (!messages || messages.length === 0) {
    console.log('❌ No messages found - RLS may be blocking access\n');
    console.log('Run this in Supabase SQL Editor to check:');
    console.log(`SELECT * FROM messages WHERE chat_id = '${CHAT_ID}';`);
    return;
  }

  console.log(`✅ Found ${messages.length} messages\n`);

  // 3. Analyze each message
  console.log('3️⃣ Message Analysis:\n');
  
  let nullRecipients = 0;
  let unreadForUser = 0;
  let messagesWithWrongRecipient = 0;

  messages.forEach((msg, i) => {
    const isFromUser = msg.sender_id === USER_ID;
    const isToUser = msg.recipient_id === USER_ID;
    const matchesQuery = msg.chat_id === CHAT_ID && 
                         msg.recipient_id === USER_ID && 
                         msg.is_read === false;

    console.log(`Message ${i + 1}:`);
    console.log(`   ID: ${msg.id}`);
    console.log(`   sender_id: ${msg.sender_id.substring(0, 12)}... ${isFromUser ? '(THIS USER)' : '(OTHER USER)'}`);
    console.log(`   recipient_id: ${msg.recipient_id ? msg.recipient_id.substring(0, 12) + '... ' + (isToUser ? '(THIS USER)' : '(OTHER USER)') : '❌ NULL'}`);
    console.log(`   is_read: ${msg.is_read ? '✅ true' : '📬 false'}`);
    console.log(`   Matches UPDATE query: ${matchesQuery ? '✅ YES' : '❌ NO'}`);
    
    if (!msg.recipient_id) {
      console.log(`   ⚠️  PROBLEM: recipient_id is NULL`);
      nullRecipients++;
    }
    
    if (!isFromUser && !isToUser && msg.recipient_id) {
      console.log(`   ⚠️  PROBLEM: Message not FROM or TO this user, but has a recipient_id`);
      messagesWithWrongRecipient++;
    }

    if (matchesQuery) {
      unreadForUser++;
    }
    
    console.log();
  });

  // 4. Summary
  console.log('\n4️⃣ SUMMARY:\n');
  console.log(`Total messages: ${messages.length}`);
  console.log(`Messages with NULL recipient_id: ${nullRecipients}`);
  console.log(`Messages with wrong recipient_id: ${messagesWithWrongRecipient}`);
  console.log(`Messages that SHOULD be marked as read: ${unreadForUser}`);
  
  // 5. Show the exact UPDATE query that would run
  console.log('\n5️⃣ The UPDATE query being executed:\n');
  console.log(`UPDATE messages`);
  console.log(`SET is_read = true`);
  console.log(`WHERE chat_id = '${CHAT_ID}'`);
  console.log(`  AND recipient_id = '${USER_ID}'`);
  console.log(`  AND is_read = false;`);
  console.log(`\nThis query would match: ${unreadForUser} rows\n`);

  // 6. Root cause
  if (nullRecipients > 0) {
    console.log('❌ ROOT CAUSE: recipient_id is NULL on some messages');
    console.log('   The trigger may not have been created or the SQL fix did not run.\n');
    console.log('✅ SOLUTION: Run this in Supabase SQL Editor:\n');
    console.log(`UPDATE messages m
SET recipient_id = (
  CASE 
    WHEN m.sender_id = c.user1_id THEN c.user2_id
    WHEN m.sender_id = c.user2_id THEN c.user1_id
    ELSE NULL
  END
)
FROM chats c
WHERE m.chat_id = c.id
  AND m.chat_id = '${CHAT_ID}'
  AND m.recipient_id IS NULL;`);
  } else if (unreadForUser === 0) {
    console.log('❌ ROOT CAUSE: No messages match the UPDATE criteria');
    console.log('   Either:');
    console.log('   - All messages are already read (is_read = true)');
    console.log('   - recipient_id doesn\'t match this user');
    console.log('   - Messages are FROM this user (not TO this user)');
  } else {
    console.log(`✅ Data looks correct! ${unreadForUser} messages should be marked as read.`);
    console.log('   The issue may be in the application code or RLS policies.');
  }
}

diagnose()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('\n❌ Diagnostic failed:', err);
    process.exit(1);
  });
