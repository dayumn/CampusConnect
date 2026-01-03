import { supabase, isSupabaseConfigured } from './client';

/**
 * Check if Supabase is properly configured and connected
 */
export async function checkSupabaseConnection() {
  console.log('🔍 Checking Supabase configuration...\n');

  // Check environment variables
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.error('❌ Environment variables not found!');
    console.error('   Please create .env file with:');
    console.error('   - EXPO_PUBLIC_SUPABASE_URL');
    console.error('   - EXPO_PUBLIC_SUPABASE_ANON_KEY');
    console.error('\n   Then restart with: npx expo start --clear\n');
    return false;
  }

  console.log('✅ Environment variables configured');
  console.log(`   URL: ${url.substring(0, 30)}...`);
  console.log(`   Key: ${key.substring(0, 20)}...\n`);

  // Test database connection
  try {
    console.log('🔌 Testing database connection...');
    const { data, error } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);

    if (error) {
      console.error('❌ Database connection failed!');
      console.error(`   Error: ${error.message}`);
      console.error('\n   Make sure you ran the migration SQL in Supabase dashboard.\n');
      return false;
    }

    console.log('✅ Database connected successfully\n');
  } catch (err: any) {
    console.error('❌ Database error:', err.message, '\n');
    return false;
  }

  // Test storage
  try {
    console.log('📦 Testing storage...');
    const { data, error } = await supabase.storage.getBucket('campus-connect-uploads');

    if (error) {
      console.error('❌ Storage bucket not found!');
      console.error('   Please create bucket "campus-connect-uploads" in Supabase dashboard.\n');
      return false;
    }

    console.log('✅ Storage bucket configured\n');
  } catch (err: any) {
    console.error('⚠️  Storage check skipped:', err.message, '\n');
  }

  console.log('🎉 Supabase is fully configured and ready!\n');
  return true;
}

/**
 * Get setup status summary
 */
export async function getSetupStatus() {
  const status = {
    envConfigured: isSupabaseConfigured,
    databaseConnected: false,
    storageConfigured: false,
    testAccountExists: false,
  };

  if (!status.envConfigured) {
    return status;
  }

  // Test database
  try {
    const { error } = await supabase.from('profiles').select('count').limit(1);
    status.databaseConnected = !error;
  } catch {
    status.databaseConnected = false;
  }

  // Test storage
  try {
    const { error } = await supabase.storage.getBucket('campus-connect-uploads');
    status.storageConfigured = !error;
  } catch {
    status.storageConfigured = false;
  }

  // Check for test account
  try {
    const { data } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', 'test@campus.test')
      .single();
    status.testAccountExists = !!data;
  } catch {
    status.testAccountExists = false;
  }

  return status;
}
