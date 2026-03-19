const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function checkMigration() {
  console.log('🔍 Checking if migration 003 has been applied...\n');

  // Check if columns exist by trying to query them
  try {
    const { data: messages, error: messagesError } = await supabase
      .from('messages')
      .select('id, disappear_after, is_system_message')
      .limit(1);

    if (messagesError) {
      console.log('❌ Messages table columns NOT found');
      console.log('Error:', messagesError.message);
      console.log('\n⚠️  Migration 003 has NOT been applied yet!\n');
      return false;
    }

    console.log('✅ Messages table has disappear_after and is_system_message columns');

    const { data: chats, error: chatsError } = await supabase
      .from('chats')
      .select('id, disappear_timer')
      .limit(1);

    if (chatsError) {
      console.log('❌ Chats table disappear_timer column NOT found');
      console.log('Error:', chatsError.message);
      console.log('\n⚠️  Migration 003 has NOT been applied yet!\n');
      return false;
    }

    console.log('✅ Chats table has disappear_timer column');
    console.log('\n✨ Migration 003 has been successfully applied!\n');

    // Show sample data
    if (chats && chats.length > 0) {
      console.log('Sample chat data:');
      console.log(JSON.stringify(chats[0], null, 2));
    }

    return true;
  } catch (error) {
    console.log('❌ Error checking migration:', error.message);
    return false;
  }
}

checkMigration().then(() => process.exit());
