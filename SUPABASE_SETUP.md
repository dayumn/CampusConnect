# Complete Supabase Setup Guide for Campus Connect

## The Problem
You're getting this error: `"insert or update on table \"chats\" violates foreign key constraint \"chats_user1_id_fkey\""`

**Root Cause:** When you sign up a user in Supabase Auth, a profile record is NOT automatically created in the `profiles` table. The chat feature requires profiles to exist.

---

## Solution: Automatic Profile Creation

### Step 1: Create Database Trigger (RECOMMENDED)

Run this SQL in **Supabase SQL Editor** to automatically create profiles when users sign up:

```sql
-- Function to automatically create a profile when a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, pseudonym, verification_status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'pseudonym', '@user_' || substr(NEW.id::text, 1, 8)),
    'Pending'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger that runs after user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

### Step 2: Fix Existing Users

If you have users already signed up without profiles, run this to create missing profiles:

```sql
-- Create profiles for existing auth users who don't have profiles yet
INSERT INTO public.profiles (id, email, pseudonym, verification_status)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'pseudonym', '@user_' || substr(au.id::text, 1, 8)),
  'Pending'
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;
```

---

### Step 3: Enable Realtime for Chat

Run this SQL to enable real-time subscriptions for the chat feature:

```sql
-- Enable realtime for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Enable realtime for chats table  
ALTER PUBLICATION supabase_realtime ADD TABLE chats;
```

**OR** via Supabase Dashboard:
1. Go to **Database** → **Replication**
2. Find `messages` table and click **Enable**
3. Find `chats` table and click **Enable**

---

## Step 4: Update Registration Code

Update your registration to include pseudonym in metadata:

```typescript
// In your registration/signup code
const { data, error } = await supabase.auth.signUp({
  email: email,
  password: password,
  options: {
    data: {
      pseudonym: pseudonym, // Add this!
    }
  }
});
```

---

## Complete Database Schema

Here's the full schema setup (run in **SQL Editor**):

```sql
-- ============================================
-- COMPLETE CAMPUS CONNECT DATABASE SETUP
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLES
-- ============================================

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT NOT NULL,
  pseudonym TEXT NOT NULL UNIQUE,
  student_id TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Pending' CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
  id_upload_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Items table
CREATE TABLE IF NOT EXISTS public.items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  date_lost_found DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('lost', 'found')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resolved')),
  image_url TEXT,
  posted_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification questions
CREATE TABLE IF NOT EXISTS public.verification_questions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_id UUID REFERENCES public.items(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Claims table
CREATE TABLE IF NOT EXISTS public.claims (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_id UUID REFERENCES public.items(id) ON DELETE CASCADE,
  claimant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  answers JSONB,
  supporting_photo_url TEXT,
  additional_info TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chats table
CREATE TABLE IF NOT EXISTS public.chats (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_id UUID REFERENCES public.items(id) ON DELETE CASCADE,
  user1_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  user2_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(item_id, user1_id, user2_id)
);

-- Messages table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Items are viewable by everyone" ON public.items;
DROP POLICY IF EXISTS "Verified users can create items" ON public.items;
DROP POLICY IF EXISTS "Users can update own items" ON public.items;
DROP POLICY IF EXISTS "Questions viewable by everyone" ON public.verification_questions;
DROP POLICY IF EXISTS "Item owners can create questions" ON public.verification_questions;
DROP POLICY IF EXISTS "Claims viewable by item owner and claimant" ON public.claims;
DROP POLICY IF EXISTS "Users can create claims" ON public.claims;
DROP POLICY IF EXISTS "Item owners can update claims" ON public.claims;
DROP POLICY IF EXISTS "Users can view their own chats" ON public.chats;
DROP POLICY IF EXISTS "Users can create chats" ON public.chats;
DROP POLICY IF EXISTS "Users can view messages in their chats" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages in their chats" ON public.messages;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Items policies
CREATE POLICY "Items are viewable by everyone"
  ON public.items FOR SELECT
  USING (true);

CREATE POLICY "Verified users can create items"
  ON public.items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND verification_status = 'Verified'
    )
  );

CREATE POLICY "Users can update own items"
  ON public.items FOR UPDATE
  USING (posted_by = auth.uid());

-- Verification questions policies
CREATE POLICY "Questions viewable by everyone"
  ON public.verification_questions FOR SELECT
  USING (true);

CREATE POLICY "Item owners can create questions"
  ON public.verification_questions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.items
      WHERE items.id = item_id AND items.posted_by = auth.uid()
    )
  );

-- Claims policies
CREATE POLICY "Claims viewable by item owner and claimant"
  ON public.claims FOR SELECT
  USING (
    claimant_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.items
      WHERE items.id = claims.item_id AND items.posted_by = auth.uid()
    )
  );

CREATE POLICY "Users can create claims"
  ON public.claims FOR INSERT
  WITH CHECK (claimant_id = auth.uid());

CREATE POLICY "Item owners can update claims"
  ON public.claims FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.items
      WHERE items.id = claims.item_id AND items.posted_by = auth.uid()
    )
  );

-- Chats policies
CREATE POLICY "Users can view their own chats"
  ON public.chats FOR SELECT
  USING (user1_id = auth.uid() OR user2_id = auth.uid());

CREATE POLICY "Users can create chats"
  ON public.chats FOR INSERT
  WITH CHECK (user1_id = auth.uid() OR user2_id = auth.uid());

-- Messages policies
CREATE POLICY "Users can view messages in their chats"
  ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.chats
      WHERE chats.id = messages.chat_id
      AND (chats.user1_id = auth.uid() OR chats.user2_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages in their chats"
  ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.chats
      WHERE chats.id = chat_id
      AND (chats.user1_id = auth.uid() OR chats.user2_id = auth.uid())
    )
  );

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_items_type ON public.items(type);
CREATE INDEX IF NOT EXISTS idx_items_status ON public.items(status);
CREATE INDEX IF NOT EXISTS idx_items_posted_by ON public.items(posted_by);
CREATE INDEX IF NOT EXISTS idx_claims_item_id ON public.claims(item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant_id ON public.claims(claimant_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON public.messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chats_users ON public.chats(user1_id, user2_id);

-- ============================================
-- TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_items_updated_at ON public.items;
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_claims_updated_at ON public.claims;
CREATE TRIGGER update_claims_updated_at BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- AUTO-CREATE PROFILES ON USER SIGNUP
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, pseudonym, verification_status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'pseudonym', '@user_' || substr(NEW.id::text, 1, 8)),
    'Pending'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- FIX EXISTING USERS (Run once to fix current users)
-- ============================================

INSERT INTO public.profiles (id, email, pseudonym, verification_status)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'pseudonym', '@user_' || substr(au.id::text, 1, 8)),
  'Pending'
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- ENABLE REALTIME
-- ============================================

ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE chats;
```

---

## Quick Setup Steps

### 1. Go to your Supabase Dashboard
Visit: https://app.supabase.com

### 2. Select your Campus Connect project

### 3. Run the complete SQL script
- Click **SQL Editor** in left sidebar
- Click **New query**
- Copy the entire SQL script above
- Click **Run**

### 4. Verify Setup
Run this query to check:

```sql
-- Check if profiles exist for all auth users
SELECT 
  au.email,
  CASE WHEN p.id IS NULL THEN '❌ Missing Profile' ELSE '✅ Has Profile' END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id;
```

---

## Testing the Chat Feature

After setup, test with these steps:

1. **Sign up or sign in** on your app
2. **Check profile was created:**
   ```sql
   SELECT * FROM profiles ORDER BY created_at DESC LIMIT 5;
   ```

3. **Create a test item** (make sure you're verified first)
4. **Try messaging** from Item Detail screen
5. **Check logs** - error should be gone!

---

## Common Issues

### Issue: "User not verified"
**Solution:** Update verification status:
```sql
UPDATE profiles SET verification_status = 'Verified' WHERE email = 'your@email.com';
```

### Issue: "Still getting foreign key error"
**Solution:** Check if profile exists:
```sql
SELECT id, email, pseudonym FROM profiles WHERE id = 'YOUR_USER_ID';
```

If missing, manually create:
```sql
INSERT INTO profiles (id, email, pseudonym, verification_status)
VALUES ('YOUR_USER_ID', 'your@email.com', '@yourpseudonym', 'Verified');
```

### Issue: "Realtime not working"
**Solution:** Verify realtime is enabled:
```sql
-- Check realtime tables
SELECT schemaname, tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime';
```

Should show `messages` and `chats` tables.

---

## Environment Variables

Make sure your `.env` has:

```env
EXPO_PUBLIC_SUPABASE_URL=https://hvnhinpqvxhrazpdrsnu.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

---

## Next Steps

1. ✅ Run the complete SQL script
2. ✅ Verify existing users have profiles
3. ✅ Enable realtime for chat tables
4. ✅ Test registration creates profiles automatically
5. ✅ Test messaging feature

**After running this setup, your chat feature should work perfectly!**
