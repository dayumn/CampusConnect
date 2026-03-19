const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function debugDisappearTimer() {
  console.log('🔍 Debugging disappear_timer issue...\n');

  // 1. List all chats
  const { data: chats, error: chatsError } = await supabase
    .from('chats')
    .select('*');

  if (chatsError) {
    console.error('❌ Error fetching chats:', chatsError);
    return;
  }

  console.log('📊 All chats:');
  chats.forEach((chat, i) => {
    console.log(`\nChat ${i + 1}:`, {
      id: chat.id,
      disappear_timer: chat.disappear_timer,
      created_at: chat.created_at
    });
  });

  // 2. Test updating a chat
  if (chats.length > 0) {
    const testChatId = chats[0].id;
    console.log(`\n🧪 Testing update on chat: ${testChatId}`);
    
    // Update to "instantly" (0)
    const { error: updateError } = await supabase
      .from('chats')
      .update({ disappear_timer: 0 })
      .eq('id', testChatId);

    if (updateError) {
      console.error('❌ Update error:', updateError);
    } else {
      console.log('✅ Update successful');
    }

    // Fetch back to verify
    const { data: updatedChat, error: fetchError } = await supabase
      .from('chats')
      .select('id, disappear_timer')
      .eq('id', testChatId)
      .single();

    if (fetchError) {
      console.error('❌ Fetch error:', fetchError);
    } else {
      console.log('✅ After update, chat has disappear_timer:', updatedChat.disappear_timer);
    }
  }

  // 3. Check messages for disappear_after
  console.log('\n📨 Checking messages for disappear_after...');
  const { data: messages, error: messagesError } = await supabase
    .from('messages')
    .select('id, content, disappear_after, is_system_message')
    .limit(5)
    .order('created_at', { ascending: false });

  if (messagesError) {
    console.error('❌ Messages error:', messagesError);
  } else {
    console.log('Recent messages:');
    messages.forEach(msg => {
      console.log({
        id: msg.id.substring(0, 8) + '...',
        content: msg.content?.substring(0, 30) + '...',
        disappear_after: msg.disappear_after,
        is_system_message: msg.is_system_message
      });
    });
  }
}

debugDisappearTimer().then(() => process.exit());
