/**
 * Apply Chat Read Status Migration
 * 
 * This script applies the database migration to add read status tracking to messages.
 * Run this after setting up your Supabase environment variables.
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL) {
  console.error('❌ Error: EXPO_PUBLIC_SUPABASE_URL not found in environment');
  process.exit(1);
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('\n⚠️  SUPABASE_SERVICE_ROLE_KEY not found.');
  console.error('\nTo run this migration automatically, you need:');
  console.error('1. Get your Service Role Key from Supabase Dashboard > Settings > API');
  console.error('2. Add it to your .env file: SUPABASE_SERVICE_ROLE_KEY=your-key-here');
  console.error('\n📝 MANUAL MIGRATION REQUIRED');
  console.error('================================\n');
  console.error('Please run the following SQL in your Supabase SQL Editor:\n');
  
  const sqlFile = path.join(__dirname, 'src/supabase/migrations/002_add_message_read_status.sql');
  const sql = fs.readFileSync(sqlFile, 'utf8');
  console.log(sql);
  console.error('\n================================\n');
  console.error('Or go to: Supabase Dashboard > SQL Editor and paste the file contents\n');
  process.exit(1);
}

async function applyMigration() {
  console.log('🚀 Starting migration...\n');
  
  // Create Supabase client with service role key
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  // Read migration file
  const sqlFile = path.join(__dirname, 'src/supabase/migrations/002_add_message_read_status.sql');
  
  if (!fs.existsSync(sqlFile)) {
    console.error(`❌ Error: Migration file not found: ${sqlFile}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlFile, 'utf8');
  
  console.log('📄 Migration file loaded');
  console.log('🔗 Connecting to Supabase...\n');

  try {
    // Execute the SQL
    // Note: Supabase JS client doesn't have a direct SQL execution method
    // We'll need to use the REST API
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({ query: sql })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    console.log('✅ Migration applied successfully!\n');
    console.log('🎉 Your chat features are now ready with:');
    console.log('   - Message read status tracking');
    console.log('   - Automatic unread badge clearing');
    console.log('   - Optimistic UI updates');
    console.log('\n💡 Restart your app to see the changes:\n');
    console.log('   npx expo start --clear\n');
    
  } catch (error) {
    console.error('\n❌ Error applying migration:');
    console.error(error.message);
    console.error('\n📝 Please apply the migration manually:');
    console.error('1. Go to Supabase Dashboard > SQL Editor');
    console.error('2. Copy contents from: src/supabase/migrations/002_add_message_read_status.sql');
    console.error('3. Paste and execute\n');
    process.exit(1);
  }
}

// Run the migration
applyMigration().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
