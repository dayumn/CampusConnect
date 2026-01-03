# 🚀 Campus Connect - Complete Setup Instructions

## Step 1: Configure Supabase Environment Variables

You need to add your Supabase credentials to make the app work. Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

**Where to find these:**
1. Go to your Supabase project dashboard
2. Click on **Settings** (gear icon)
3. Click on **API**
4. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Anon/Public Key** → `VITE_SUPABASE_ANON_KEY`

---

## Step 2: Run Database Migration

1. Open your Supabase dashboard
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy the entire contents of `/supabase/migrations/001_initial_schema.sql`
5. Paste it into the SQL editor
6. Click **Run** (or press Ctrl+Enter)

This creates all the tables, policies, and indexes.

---

## Step 3: Create Storage Bucket

1. In Supabase dashboard, go to **Storage**
2. Click **New Bucket**
3. Name: `campus-connect-uploads`
4. Make it **Public**
5. Click **Create**

---

## Step 4: Create Test User Accounts

### Option A: Manual Creation (Recommended)

For each test account below:

1. Go to **Authentication** → **Users** in Supabase dashboard
2. Click **Add User** → **Create new user**
3. Enter the email and password
4. Click **Create User**
5. **Copy the User ID** that was created
6. Go back to **SQL Editor**
7. Run this query (replace `USER_ID` and other values):

```sql
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('USER_ID_HERE', 'sarah.chen@campus.test', '@nightowl_42', 'STU-2024-001', 'Verified');
```

**Test Accounts to Create:**

| Email | Password | Pseudonym | Student ID | Status |
|-------|----------|-----------|------------|---------|
| sarah.chen@campus.test | CampusConnect2026! | @nightowl_42 | STU-2024-001 | Verified |
| mike.johnson@campus.test | CampusConnect2026! | @techgeek_99 | STU-2024-002 | Verified |
| emily.rodriguez@campus.test | CampusConnect2026! | @bookworm_23 | STU-2024-003 | Pending |
| james.wilson@campus.test | CampusConnect2026! | @athlete_07 | STU-2024-004 | Verified |
| lisa.park@campus.test | CampusConnect2026! | @artlover_88 | STU-2024-005 | Rejected |

### Option B: Batch Insert (Advanced)

If you have the Supabase CLI installed, you can create users programmatically. Otherwise, stick with Option A.

---

## Step 5: Add Sample Items (Optional but Recommended)

Once you have at least one verified user:

1. Login to the app with a verified account (e.g., sarah.chen@campus.test)
2. Click the **+** button
3. Post a few lost/found items to populate the feed

**OR** manually insert via SQL (after getting user IDs):

```sql
-- Replace USER_ID with actual user ID from profiles table
INSERT INTO public.items (title, description, category, location, date_lost_found, type, status, image_url, posted_by)
VALUES
  ('Black Leather Wallet', 'Found near the library entrance. Contains cards and some cash.', 'Wallet', 'Library - Ground Floor', '2026-01-02', 'found', 'Open', 'https://images.unsplash.com/photo-1627123424574-724758594e93', 'USER_ID_HERE'),
  ('iPhone 13 Pro', 'Lost my phone with a purple case near the cafeteria.', 'Phone', 'Cafeteria', '2026-01-01', 'lost', 'Open', 'https://images.unsplash.com/photo-1592286927505-f0c6c778d7bf', 'USER_ID_HERE');
```

---

## Step 6: Test the Application

### Test Login
1. Open the app
2. Click "Sign In"
3. Use: `sarah.chen@campus.test` / `CampusConnect2026!`
4. You should see the home screen with your pseudonym **@nightowl_42**

### Test Multi-User
1. Open app in **Incognito/Private window**
2. Login as: `mike.johnson@campus.test` / `CampusConnect2026!`
3. You should see **@techgeek_99** pseudonym
4. Post items and verify they show up in the main window

### Test Different User States
- **Verified** (sarah, mike, james): Can post items and make claims
- **Pending** (emily): Can browse but cannot post
- **Rejected** (lisa): Can browse but cannot post

---

## ✅ Verification Checklist

- [ ] Environment variables configured
- [ ] Database migration run successfully
- [ ] Storage bucket created
- [ ] All 5 test accounts created in Supabase Auth
- [ ] All 5 profiles inserted in database
- [ ] Can login as different users
- [ ] Each user shows their unique pseudonym
- [ ] Can post items as verified users
- [ ] Items show correct creator pseudonym
- [ ] Can logout and login as different user
- [ ] Data persists after refresh

---

## 🐛 Common Issues

### Issue: "Session check error" or app won't load
**Fix:** Check that environment variables are correct and restart dev server

### Issue: "Login failed"
**Fix:** Verify user exists in Supabase Auth dashboard and password is correct

### Issue: Can see other users but not my items
**Fix:** Check that profile was created with correct user ID matching Auth user

### Issue: All users show same name
**Fix:** Make sure you're actually logging in with different accounts, not just switching screens

### Issue: "Verification status Pending" but should be Verified
**Fix:** Check the profile in database - run:
```sql
UPDATE public.profiles SET verification_status = 'Verified' WHERE email = 'user@campus.test';
```

### Issue: Can't post items even as verified user
**Fix:** Check RLS policies - the policies check verification_status = 'Verified'

---

## 📱 User Journey Testing

Once setup is complete, test these scenarios:

### Scenario 1: Sarah posts, Mike claims
1. Login as sarah.chen@campus.test
2. Post a found wallet
3. Logout
4. Login as mike.johnson@campus.test
5. Claim the wallet
6. Logout
7. Login as sarah.chen@campus.test
8. Approve Mike's claim
9. Start chat

### Scenario 2: Pending user experience
1. Login as emily.rodriguez@campus.test
2. Try to post an item (should show "verification pending" message)
3. Browse other items (should work)

---

## 🎉 You're All Set!

The app now has:
- ✅ Real authentication with Supabase
- ✅ Individual user profiles with pseudonyms
- ✅ Persistent data storage
- ✅ Unique data for each user
- ✅ Verification status enforcement
- ✅ Multi-user support

Happy testing!
