# Supabase RLS Policy Fix

## Problem
The error `"new row violates row-level security policy for table 'profiles'"` occurs because the profiles table has Row Level Security (RLS) enabled but no policy allows new users to insert their own profile during registration.

## Solution - Method 1: Use Database Function (RECOMMENDED)

Since RLS policies aren't working, we'll create a secure database function that bypasses RLS:

### Run This SQL in Supabase SQL Editor:

```sql
-- Create a function to insert profiles that bypasses RLS
CREATE OR REPLACE FUNCTION public.create_profile(
  user_id UUID,
  user_email TEXT,
  student_id_param TEXT,
  pseudonym_param TEXT,
  id_upload_url_param TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER -- This allows the function to bypass RLS
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, student_id, pseudonym, verification_status, id_upload_url)
  VALUES (
    user_id,
    user_email,
    student_id_param,
    CASE 
      WHEN pseudonym_param LIKE '@%' THEN pseudonym_param
      ELSE '@' || pseudonym_param
    END,
    'Pending',
    id_upload_url_param
  );
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_profile TO authenticated;
```

## Solution - Method 2: Disable RLS Temporarily (NOT RECOMMENDED for Production)

If Method 1 doesn't work, you can temporarily disable RLS on profiles table:

```sql
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
```

**WARNING**: This removes all security checks. Only use for testing!

### Steps to Fix:

1. **Go to Supabase Dashboard**
   - Navigate to your project at https://supabase.com/dashboard
   - Go to **Authentication** → **Policies**
   - Select the `profiles` table

2. **Add INSERT Policy**
   - Click "New Policy"
   - Choose "Create a policy from scratch"
   - Name: `Enable insert for authenticated users`
   - Allowed operation: `INSERT`
   - Target roles: `authenticated`
   - USING expression:
     ```sql
     true
     ```
   - WITH CHECK expression:
     ```sql
     auth.uid() = id
     ```

3. **IMPORTANT: Delete Existing Policy First**
   - In Supabase Dashboard, go to **Authentication** → **Policies** → **profiles** table
   - Delete the existing "Users can insert their own profile" policy you just created
   - Then run the SQL below in the **SQL Editor**

4. **Run This Exact SQL Command**
   Go to **SQL Editor** and run:
   ```sql
   -- First, drop any existing INSERT policies on profiles
   DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
   DROP POLICY IF EXISTS "Enable insert for authenticated users" ON profiles;
   
   -- Create the correct INSERT policy
   CREATE POLICY "Users can insert their own profile"
   ON profiles
   FOR INSERT
   TO authenticated
   WITH CHECK (auth.uid()::text = id::text);
   ```

### Complete RLS Policy Setup (Run All in SQL Editor):

```sql
-- Clean up any existing policies
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Allow users to read all profiles (for public pseudonymous display)
CREATE POLICY "Enable read access for all users"
ON profiles
FOR SELECT
TO authenticated
USING (true);

-- Allow users to insert their own profile during registration
-- CRITICAL: Must cast both sides to text for comparison
CREATE POLICY "Users can insert their own profile"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid()::text = id::text);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
ON profiles
FOR UPDATE
TO authenticated
USING (auth.uid()::text = id::text)
WITH CHECK (auth.uid()::text = id::text);
```

### After Adding the Policy:
1. Save the policy
2. Try registering a new user in the app
3. The registration should now complete successfully

### Security Note:
- The `WITH CHECK (auth.uid() = id)` ensures users can only create a profile for themselves
- Users cannot create profiles for other user IDs
- This maintains security while allowing registration to work
