const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function testDirectQuery() {
  console.log('🔍 Testing direct SQL query...\n');

  // Use RPC to run raw SQL
  const { data, error } = await supabase.rpc('sql', { 
    query: `
      SELECT 
        column_name,
        data_type,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_name IN ('chats', 'messages')
        AND column_name IN ('disappear_timer', 'disappear_after', 'is_system_message')
      ORDER BY table_name, column_name;
    `
  });

  if (error) {
    console.error('❌ Error:', error.message);
    console.log('\n📝 Trying alternative: Direct table query...\n');
    
    // Alternative: Just query the tables
    const { data: chatsData, error: chatsError } = await supabase
      .from('chats')
      .select('id')
      .limit(1);
    
    if (chatsError) {
      console.error('Chats error:', chatsError.message);
      if (chatsError.message.includes('disappear_timer')) {
        console.log('✅ Column disappear_timer exists but query failed');
      } else {
        console.log('❌ Column disappear_timer might not exist');
      }
    } else {
      console.log('✅ Chats table accessible');
      console.log('Chats count:', chatsData?.length || 0);
    }

    const { data: messagesData, error: messagesError } = await supabase
      .from('messages')
      .select('id')
      .limit(1);
    
    if (messagesError) {
      console.error('Messages error:', messagesError.message);
    } else {
      console.log('✅ Messages table accessible');
      console.log('Messages count:', messagesData?.length || 0);
    }
  } else {
    console.log('📋 Column information:');
    console.table(data);
  }
}

testDirectQuery().then(() => process.exit());
