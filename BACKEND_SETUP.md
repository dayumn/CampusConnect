# Backend & Database Setup Guide

## ✅ What's Already Done

1. **Supabase Client Configuration** (`src/utils/client.ts`)
   - Connected to your Supabase project
   - Environment variables configured in `.env`
   
2. **Authentication System** (`src/utils/auth.ts`)
   - Login with email/password
   - Signup with profile creation
   - Session management
   - Password reset

3. **Database API** (`src/utils/api.ts`)
   - CRUD operations for items
   - User profile management
   - Image uploads to Supabase storage
   - Search functionality

4. **Environment Variables**
   - `.env` file created with your Supabase credentials
   - `.env.example` template for reference
   - `.gitignore` updated to protect credentials

## 🚀 Next Steps

### 1. Restart Your Expo Server

The environment variables need to be loaded. Stop the current server and restart:

```bash
# Press Ctrl+C in the terminal running Expo
# Then restart:
npx expo start --clear
```

### 2. Set Up Database Tables

You need to run the SQL migration in your Supabase project:

1. Go to https://supabase.com/dashboard/project/hvnhinpqvxhrazpdrsnu/sql/new
2. Copy the contents of `/src/supabase/migrations/001_initial_schema.sql`
3. Paste and run in the SQL editor

This creates these tables:
- `profiles` - User profiles with pseudonyms
- `items` - Lost/found items
- `verification_questions` - Security questions for claims
- `claims` - Item claim requests
- `chats` - Temporary messaging
- `messages` - Chat messages

### 3. Create Storage Bucket

For image uploads:

1. Go to https://supabase.com/dashboard/project/hvnhinpqvxhrazpdrsnu/storage/buckets
2. Click "New Bucket"
3. Name: `campus-connect-uploads`
4. Make it **Public**
5. Click "Create"

### 4. Create Test Accounts

Use the Supabase dashboard to create test users:

1. Go to https://supabase.com/dashboard/project/hvnhinpqvxhrazpdrsnu/auth/users
2. Click "Add User" → "Create new user"
3. Create accounts with these credentials:

**Test Account 1:**
- Email: `sarah.chen@campus.test`
- Password: `CampusConnect2026!`

**Test Account 2:**
- Email: `mike.johnson@campus.test`  
- Password: `CampusConnect2026!`

After creating each user in Auth, you need to create their profiles:

4. Go back to SQL Editor
5. For each user, get their UUID from the Auth Users table
6. Run this query (replace USER_ID):

```sql
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('USER_ID_HERE', 'sarah.chen@campus.test', '@nightowl_42', 'STU-2024-001', 'Verified'),
  ('USER_ID_HERE', 'mike.johnson@campus.test', '@techgeek_99', 'STU-2024-002', 'Verified');
```

### 5. Test Login

Once the database is set up:

1. Restart your app (refresh browser or press 'r' in terminal)
2. Try logging in with: `sarah.chen@campus.test` / `CampusConnect2026!`
3. You should be redirected to the Home screen

## 📁 Project Structure

```
src/
├── utils/
│   ├── client.ts       # Supabase client & TypeScript types
│   ├── auth.ts         # Authentication functions (signIn, signUp, signOut)
│   ├── api.ts          # Database operations (CRUD for items, profiles)
│   └── info.tsx        # (Legacy) Old credentials file - can be deleted
├── screens/
│   ├── LoginScreen.tsx # Now uses real Supabase auth
│   ├── HomeScreen.tsx  # Ready to fetch real items
│   └── ...
└── supabase/
    ├── migrations/     # Database schema SQL
    └── quick-setup.sql # Helper scripts
```

## 🔐 Environment Variables Explained

The `.env` file stores your sensitive Supabase credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=https://hvnhinpqvxhrazpdrsnu.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

**Why `EXPO_PUBLIC_` prefix?**
- Expo requires this prefix to expose variables to your app
- Without it, the variables won't be accessible in your React Native code

**How it works:**
1. Expo reads `.env` file on startup
2. Variables with `EXPO_PUBLIC_` are bundled into your app
3. Access them via `process.env.EXPO_PUBLIC_SUPABASE_URL`
4. `app.config.js` makes them available in `Constants.expoConfig.extra`

## 🧪 Testing the Backend

After setup, test each feature:

### Test Authentication
```typescript
import { signIn } from './src/utils/auth';

// In LoginScreen, this is already implemented
const { user, session, error } = await signIn(email, password);
```

### Test Fetching Items
```typescript
import { fetchItems } from './src/utils/api';

const { items, error } = await fetchItems('lost'); // or 'found'
console.log(items); // Should show array of items from database
```

### Test Creating Items
```typescript
import { createItem } from './src/utils/api';

const { item, error } = await createItem({
  title: 'Lost iPhone',
  description: 'Black iPhone 13 Pro',
  category: 'Phone',
  location: 'Library',
  date_lost_found: '2026-01-02',
  type: 'lost',
  posted_by: userId, // Current user's ID from auth
});
```

## 🐛 Troubleshooting

**"Supabase credentials not configured" error:**
- Make sure `.env` file exists in project root
- Restart Expo with `npx expo start --clear`
- Check that variables start with `EXPO_PUBLIC_`

**Login fails with "Invalid credentials":**
- Verify the test account exists in Supabase Auth dashboard
- Check that profile was created in `profiles` table
- Ensure password matches exactly

**Can't fetch items:**
- Run the database migration SQL first
- Check Row Level Security (RLS) policies in Supabase
- Verify storage bucket exists for images

**Environment variables undefined:**
- Must restart Expo server after changing `.env`
- Use `--clear` flag to clear cache
- Check `app.config.js` has correct extra config

## 📚 Additional Resources

- **Supabase Docs:** https://supabase.com/docs
- **Expo Environment Variables:** https://docs.expo.dev/guides/environment-variables/
- **React Navigation:** https://reactnavigation.org/docs/auth-flow
- **Migration SQL:** Check `/src/supabase/migrations/001_initial_schema.sql`

## ✨ What's Next?

After backend is working:

1. **Update HomeScreen** to fetch real items from database
2. **Implement item creation** screen with photo upload
3. **Add profile management** for updating user info
4. **Build claim system** for returning items
5. **Add real-time updates** with Supabase subscriptions
