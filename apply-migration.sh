#!/bin/bash

# Apply the message read status migration
# This script will add the is_read, recipient_id columns and necessary triggers

echo "📝 Applying message read status migration..."

# Check if .env file exists
if [ ! -f .env ]; then
  echo "❌ Error: .env file not found"
  exit 1
fi

# Source the .env file
export $(cat .env | grep -v '^#' | xargs)

# Check if we have the Supabase URL and key
if [ -z "$EXPO_PUBLIC_SUPABASE_URL" ] || [ -z "$EXPO_PUBLIC_SUPABASE_ANON_KEY" ]; then
  echo "❌ Error: EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY not found in .env"
  exit 1
fi

echo "🔗 Connecting to Supabase..."
echo "URL: $EXPO_PUBLIC_SUPABASE_URL"

# Read and execute the migration SQL
SQL_FILE="src/supabase/migrations/002_add_message_read_status.sql"

if [ ! -f "$SQL_FILE" ]; then
  echo "❌ Error: Migration file not found: $SQL_FILE"
  exit 1
fi

echo "📄 Reading migration file: $SQL_FILE"

# Use Node.js to execute the SQL via Supabase client
node -e "
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

const sql = fs.readFileSync('$SQL_FILE', 'utf8');

// Note: This requires a service role key for direct SQL execution
// For now, you'll need to run this migration manually in Supabase SQL Editor
console.log('\n⚠️  IMPORTANT: This migration needs to be run manually in Supabase SQL Editor');
console.log('');
console.log('Steps:');
console.log('1. Go to your Supabase Dashboard');
console.log('2. Navigate to SQL Editor');
console.log('3. Copy and paste the contents of: $SQL_FILE');
console.log('4. Execute the SQL');
console.log('');
console.log('✅ Then your chat features will work properly!');
"

echo ""
echo "🎯 MANUAL MIGRATION REQUIRED"
echo "================================"
echo ""
echo "Please run the following SQL in your Supabase SQL Editor:"
echo ""
cat "$SQL_FILE"
echo ""
echo "================================"
echo ""
echo "Or copy the file contents from: $SQL_FILE"
