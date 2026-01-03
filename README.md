# 🔍 Campus Connect - Lost & Found App

A mobile-first Lost & Found application for students with **pseudonymous profiles**, **verification workflows**, **structured claim processes**, and **temporary monitored chat**.

Built for **Bauan Technical Integrated High School** using React, Tailwind CSS, and Supabase.

---

## 🚀 Quick Start

### 1. Configure Supabase

The app will show a setup screen if credentials are missing. Follow these steps:

1. **Get credentials from Supabase:**
   - Go to your Supabase project → Settings → API
   - Copy Project URL and Anon Key

2. **Create `.env` file:**
   ```env
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

3. **Restart dev server:**
   ```bash
   npm run dev
   ```

### 2. Setup Database

See **[SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md)** for complete steps:
- Run database migration
- Create storage bucket
- Create test accounts

### 3. Test Login

Use any of these test accounts:

| Email | Password | Pseudonym | Status |
|-------|----------|-----------|--------|
| sarah.chen@campus.test | CampusConnect2026! | @nightowl_42 | Verified ✅ |
| mike.johnson@campus.test | CampusConnect2026! | @techgeek_99 | Verified ✅ |

See **[TEST_ACCOUNTS.md](./TEST_ACCOUNTS.md)** for all 5 test accounts and usage scenarios.

---

## 📚 Documentation

| File | Purpose |
|------|---------|
| **SETUP_INSTRUCTIONS.md** | Step-by-step setup guide |
| **TEST_ACCOUNTS.md** | Test account details & user journeys |
| **TEST_CREDENTIALS.md** | Comprehensive testing scenarios |
| **SUPABASE_SETUP.md** | Detailed Supabase configuration |
| **supabase/quick-setup.sql** | Quick SQL setup queries |
| **supabase/migrations/001_initial_schema.sql** | Database schema |

---

## ✨ Features

### User Management
- 🎭 **Pseudonymous profiles** - System-generated handles (@nightowl_42)
- ✅ **Verification workflows** - Student ID upload & admin approval
- 🔒 **Privacy-first** - Real names hidden, only pseudonyms visible

### Lost & Found
- 📱 **Post lost items** - Report missing belongings
- 🔍 **Post found items** - Help return lost items with verification questions
- 📸 **Photo uploads** - Visual proof for better matching
- 🏷️ **Categories** - Wallet, Phone, Bag, Keys, ID, Notebook, Clothing, Others

### Claims & Verification
- 📝 **Structured claim process** - Multi-step verification
- ❓ **Custom security questions** - Owners create questions to verify rightful owners
- 📷 **Photo verification** - Claimants submit proof
- ✅ **Approve/Reject** - Owners review and decide

### Communication
- 💬 **Temporary chat** - 48-hour expiration for safety
- 🔔 **Contact info warnings** - Alert when sharing phone/email
- 🛡️ **Monitored messaging** - School staff can review if needed

### Activity Tracking
- 📊 **Personal dashboard** - Track your posted items and claims
- 🔄 **Status updates** - Open, Pending, Accepted, Rejected, Resolved
- 📜 **History** - View all your interactions

---

## 🎨 Design System

**Colors:**
- Primary: Navy Blue (#1e3a8a) - Bauan Technical Integrated HS
- Accent: Yellow/Gold (#fbbf24)
- Text: Navy (#1e3a8a)
- Background: White & Gray

**Typography:**
- Font: Inter
- Mobile-first responsive design

**Spacing:**
- Base unit: 8px
- Consistent padding/margins

**Components:**
- Soft rounded corners (16-24px)
- Clean cards with shadows
- Status badges
- Emoji avatars

---

## 🗄️ Database Schema

```
profiles (user accounts)
  ↓
items (lost & found items)
  ↓
verification_questions (for found items)
  ↓
claims (return/claim requests)
  ↓
chats (temporary conversations)
  ↓
messages (chat messages)
```

**Security:** Row Level Security (RLS) policies enforce:
- Users can only edit their own data
- Verified users can post items
- Proper access control on all tables

---

## 🔐 User States

| Status | Can Browse | Can Post | Can Claim | Can Chat |
|--------|-----------|----------|-----------|----------|
| **Verified** ✅ | Yes | Yes | Yes | Yes |
| **Pending** ⏳ | Yes | No | Limited | No |
| **Rejected** ❌ | Yes | No | No | No |

---

## 🧪 Testing

### Test User Journeys

**Journey 1: Lost Item Recovery**
1. Sarah posts lost wallet
2. Mike finds and claims it
3. Sarah approves claim
4. They chat to coordinate return
5. Sarah marks as resolved

**Journey 2: Found Item with Verification**
1. Mike finds phone, posts with questions
2. James claims it, answers questions
3. Mike verifies answers, approves
4. Chat for coordination

**Journey 3: Pending User**
1. Emily registers, uploads ID
2. Can browse but not post
3. Waits for admin verification

See **[TEST_ACCOUNTS.md](./TEST_ACCOUNTS.md)** for detailed scenarios.

---

## 🛠️ Tech Stack

- **Frontend:** React 18 + TypeScript
- **Styling:** Tailwind CSS v4
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **Real-time:** Supabase Realtime subscriptions
- **Build:** Vite
- **Deployment:** Ready for Vercel/Netlify

---

## 📱 Screens

1. **Onboarding** - 3-slide carousel intro
2. **Registration** - Sign up with ID upload
3. **Email Verification** - Confirm account
4. **Login** - Secure authentication
5. **Home Feed** - Browse all items with filters
6. **Create Item** - Post lost/found items
7. **Item Detail** - View details, match, claim
8. **Claim Flow** - Multi-step claim submission
9. **Chat** - Temporary messaging
10. **Activity** - Personal dashboard
11. **Profile** - User settings

---

## 🚦 Next Steps After Setup

1. ✅ Verify all test accounts work
2. ✅ Test posting items as different users
3. ✅ Test claim/approval workflow
4. ✅ Test chat functionality
5. ✅ Test verification states
6. ✅ Customize for your school (logos, colors)
7. ✅ Add admin dashboard for verification
8. ✅ Configure email notifications
9. ✅ Set up production environment
10. ✅ Train staff & students

---

## 📞 Support

- Check documentation files for detailed guidance
- Review SQL migration files for database structure
- Test with provided test accounts first
- Check browser console for debugging

---

## 📄 License

Created for Bauan Technical Integrated High School.

---

**Built with ❤️ for reuniting students with their lost items!** 🎒📚📱

**Current Status:** ✅ Fully functional with Supabase backend - ready for testing!
