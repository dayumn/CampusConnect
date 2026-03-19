/**
 * Check if the chat read status migration has been applied
 * This will help diagnose notification badge issues
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function checkMigration() {
  console.log('🔍 Checking if chat read status migration has been applied...\n');

  try {
    // Try to query messages with the new columns
    const { data, error } = await supabase
      .from('messages')
      .select('id, is_read, recipient_id, sender_id')
      .limit(1);

    if (error) {
      if (error.message.includes('is_read') || error.message.includes('recipient_id')) {
        console.log('❌ MIGRATION NOT APPLIED\n');
        console.log('The messages table is missing the required columns.');
        console.log('\n📝 You need to apply the migration:');
        console.log('1. Go to Supabase Dashboard → SQL Editor');
        console.log('2. Run: src/supabase/migrations/002_add_message_read_status.sql\n');
        console.log('Without this migration:');
        console.log('- Notification badges will not work correctly');
        console.log('- Messages cannot be marked as read');
        console.log('- Unread counts will be incorrect\n');
        return false;
      }
      throw error;
    }

    console.log('✅ MIGRATION APPLIED SUCCESSFULLY!\n');
    console.log('The messages table has the required columns:');
    console.log('- is_read (boolean)');
    console.log('- recipient_id (uuid)\n');

    // Check if there are any messages and their read status
    const { data: messages, count } = await supabase
      .from('messages')
      .select('*', { count: 'exact' });

    console.log(`📊 Database Status:`);
    console.log(`- Total messages: ${count || 0}`);

    if (messages && messages.length > 0) {
      const unreadCount = messages.filter(m => !m.is_read).length;
      const withRecipient = messages.filter(m => m.recipient_id).length;
      
      console.log(`- Messages with recipient_id set: ${withRecipient}`);
      console.log(`- Unread messages: ${unreadCount}`);
      console.log(`- Read messages: ${count - unreadCount}\n`);

      if (withRecipient === 0 && count > 0) {
        console.log('⚠️  WARNING: Messages exist but recipient_id is not set!');
        console.log('This might happen if:');
        console.log('1. The trigger function is not working');
        console.log('2. Messages were created before migration');
        console.log('\nTo fix: Re-run the migration SQL to update existing messages.\n');
      }
    }

    console.log('✅ Your chat notification system should work correctly!\n');
    console.log('If badges still don\'t clear:');
    console.log('1. Restart your app: npx expo start --clear');
    console.log('2. Check the console logs when opening chats');
    console.log('3. Look for "Marked X messages as read" messages\n');

    return true;

  } catch (error) {
    console.error('❌ Error checking migration:', error.message);
    return false;
  }
}

checkMigration().then(success => {
  process.exit(success ? 0 : 1);
});
