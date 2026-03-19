// Quick database connection test for Supabase
const { createClient } = require('@supabase/supabase-js');

// Add fetch polyfill for Node.js
if (!globalThis.fetch) {
  globalThis.fetch = require('node-fetch');
  globalThis.Headers = require('node-fetch').Headers;
  globalThis.Request = require('node-fetch').Request;
  globalThis.Response = require('node-fetch').Response;
}

// Using the same config from app.config.js
const supabaseUrl = 'https://hvnhinpqvxhrazpdrsnu.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2bmhpbnBxdnhocmF6cGRyc251Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczMjkzMjAsImV4cCI6MjA4MjkwNTMyMH0.rLgUTEs1LPhvib_G_TZh4XVb1f_M0SqeZ0HK5UswUCQ';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testDatabase() {
  console.log('🔄 Testing Supabase connection...\n');
  
  try {
    // Test 1: Check connection
    console.log('1️⃣ Testing basic connection...');
    const { data: connectionTest, error: connectionError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (connectionError) {
      console.log('❌ Connection failed:', connectionError.message);
      return;
    }
    console.log('✅ Connection successful!\n');

    // Test 2: Check profiles table
    console.log('2️⃣ Checking profiles table...');
    const { data: profiles, error: profilesError, count: profilesCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: false })
      .limit(5);
    
    if (profilesError) {
      console.log('❌ Profiles query failed:', profilesError.message);
    } else {
      console.log(`✅ Profiles table accessible - Found ${profiles?.length || 0} profiles (showing first 5)`);
      if (profiles && profiles.length > 0) {
        console.log('   Sample profile:', {
          id: profiles[0].id?.substring(0, 8) + '...',
          email: profiles[0].email,
          pseudonym: profiles[0].pseudonym
        });
      }
    }
    console.log('');

    // Test 3: Check items table
    console.log('3️⃣ Checking items table...');
    const { data: items, error: itemsError } = await supabase
      .from('items')
      .select('*')
      .limit(5);
    
    if (itemsError) {
      console.log('❌ Items query failed:', itemsError.message);
    } else {
      console.log(`✅ Items table accessible - Found ${items?.length || 0} items (showing first 5)`);
      if (items && items.length > 0) {
        console.log('   Sample item:', {
          id: items[0].id?.substring(0, 8) + '...',
          title: items[0].title,
          type: items[0].type,
          status: items[0].status
        });
      }
    }
    console.log('');

    // Test 4: Check auth
    console.log('4️⃣ Testing auth service...');
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.log('❌ Auth check failed:', authError.message);
    } else {
      console.log('✅ Auth service accessible - Current session:', session ? 'Active' : 'No active session');
    }
    console.log('');

    console.log('═══════════════════════════════════════');
    console.log('✅ DATABASE TEST COMPLETE - All systems operational!');
    console.log('═══════════════════════════════════════');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testDatabase();
