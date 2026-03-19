// Quick database diagnostic script
// Run with: node diagnose-db.js

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function diagnose() {
  console.log('\n🔍 CAMPUS CONNECT - DATABASE DIAGNOSTIC\n');
  console.log('=' .repeat(50));

  // Check auth users
  console.log('\n1️⃣  Checking Auth Users...');
  const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();
  
  if (authError) {
    console.log('❌ Cannot access auth.users (admin only)');
    console.log('   Using alternative method...\n');
  } else {
    console.log(`✅ Found ${users?.length || 0} auth users`);
  }

  // Check profiles
  console.log('\n2️⃣  Checking Profiles Table...');
  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, pseudonym, verification_status, created_at')
    .order('created_at', { ascending: false });

  if (profileError) {
    console.log('❌ Error fetching profiles:', profileError.message);
  } else {
    console.log(`✅ Found ${profiles?.length || 0} profiles\n`);
    if (profiles && profiles.length > 0) {
      profiles.forEach((p, i) => {
        console.log(`   ${i + 1}. ${p.pseudonym} (${p.email})`);
        console.log(`      ID: ${p.id}`);
        console.log(`      Status: ${p.verification_status}`);
        console.log(`      Created: ${new Date(p.created_at).toLocaleString()}\n`);
      });
    } else {
      console.log('   ⚠️  No profiles found!');
    }
  }

  // Check items
  console.log('\n3️⃣  Checking Items Table...');
  const { data: items, error: itemError } = await supabase
    .from('items')
    .select(`
      id,
      title,
      type,
      posted_by,
      profile:profiles!items_posted_by_fkey(pseudonym, id)
    `)
    .order('created_at', { ascending: false })
    .limit(10);

  if (itemError) {
    console.log('❌ Error fetching items:', itemError.message);
  } else {
    console.log(`✅ Found ${items?.length || 0} items\n`);
    if (items && items.length > 0) {
      items.forEach((item, i) => {
        console.log(`   ${i + 1}. ${item.title} (${item.type})`);
        console.log(`      Posted by ID: ${item.posted_by}`);
        console.log(`      Profile exists: ${item.profile ? '✅ ' + item.profile.pseudonym : '❌ MISSING!'}`);
        if (!item.profile) {
          console.log(`      ⚠️  THIS ITEM HAS NO PROFILE - WILL CAUSE CHAT ERRORS!`);
        }
        console.log('');
      });
    }
  }

  // Check for orphaned items (items where posted_by user has no profile)
  console.log('\n4️⃣  Checking for Orphaned Items...');
  const { data: orphaned, error: orphanError } = await supabase
    .from('items')
    .select('id, title, posted_by')
    .is('profiles.id', null);

  // Since we can't directly check for missing profiles, we'll use a different approach
  if (items && profiles) {
    const profileIds = new Set(profiles.map(p => p.id));
    const orphanedItems = items.filter(item => !profileIds.has(item.posted_by));
    
    if (orphanedItems.length > 0) {
      console.log(`❌ Found ${orphanedItems.length} items with missing profiles!`);
      orphanedItems.forEach(item => {
        console.log(`   - "${item.title}" (ID: ${item.id})`);
        console.log(`     Posted by user: ${item.posted_by} (NO PROFILE)`);
      });
      console.log('\n   🔧 FIX: Run this SQL to create missing profiles:');
      orphanedItems.forEach(item => {
        console.log(`   INSERT INTO profiles (id, email, pseudonym, verification_status) VALUES ('${item.posted_by}', 'unknown@campus.test', '@user_${item.posted_by.substring(0, 8)}', 'Verified');`);
      });
    } else {
      console.log('✅ All items have valid profiles');
    }
  }

  // Check chats
  console.log('\n5️⃣  Checking Chats Table...');
  const { data: chats, error: chatError } = await supabase
    .from('chats')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);

  if (chatError) {
    console.log('❌ Error fetching chats:', chatError.message);
  } else {
    console.log(`✅ Found ${chats?.length || 0} chats`);
  }

  console.log('\n' + '='.repeat(50));
  console.log('✅ Diagnostic complete!\n');
}

diagnose().catch(console.error);
