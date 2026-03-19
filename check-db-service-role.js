const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Use service role key to bypass RLS
const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function checkDatabase() {
  console.log('🔍 Checking database (bypassing RLS)...\n');

  const { data: chats, error: chatsError } = await supabase
    .from('chats')
    .select('id, disappear_timer, created_at');

  if (chatsError) {
    console.error('❌ Chats error:', chatsError);
  } else {
    console.log(`✅ Found ${chats.length} chats`);
    if (chats.length > 0) {
      console.log('\nFirst chat:');
      console.log(JSON.stringify(chats[0], null, 2));
    }
  }

  const { data: messages, error: messagesError } = await supabase
    .from('messages')
    .select('id, content, disappear_after, is_system_message')
    .order('created_at', { ascending: false })
    .limit(3);

  if (messagesError) {
    console.error('❌ Messages error:', messagesError);
  } else {
    console.log(`\n✅ Found ${messages.length} messages`);
    if (messages.length > 0) {
      console.log('\nLast 3 messages:');
      messages.forEach((msg, i) => {
        console.log(`\n${i + 1}.`, {
          id: msg.id.substring(0, 8),
          content: msg.content?.substring(0, 40),
          disappear_after: msg.disappear_after,
          is_system_message: msg.is_system_message
        });
      });
    }
  }
}

checkDatabase().then(() => process.exit());
