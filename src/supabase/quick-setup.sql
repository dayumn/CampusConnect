-- CAMPUS CONNECT - QUICK SETUP SQL
-- Run this AFTER creating auth users in Supabase dashboard

-- ============================================
-- STEP 1: Create profiles for test accounts
-- ============================================
-- IMPORTANT: Replace the UUIDs with the actual user IDs from Supabase Auth
-- To get user IDs: Go to Authentication > Users in Supabase dashboard

-- Sarah Chen - @nightowl_42 (Verified)
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('REPLACE_WITH_SARAH_USER_ID', 'sarah.chen@campus.test', '@nightowl_42', 'STU-2024-001', 'Verified');

-- Mike Johnson - @techgeek_99 (Verified)
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('REPLACE_WITH_MIKE_USER_ID', 'mike.johnson@campus.test', '@techgeek_99', 'STU-2024-002', 'Verified');

-- Emily Rodriguez - @bookworm_23 (Pending)
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('REPLACE_WITH_EMILY_USER_ID', 'emily.rodriguez@campus.test', '@bookworm_23', 'STU-2024-003', 'Pending');

-- James Wilson - @athlete_07 (Verified)
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('REPLACE_WITH_JAMES_USER_ID', 'james.wilson@campus.test', '@athlete_07', 'STU-2024-004', 'Verified');

-- Lisa Park - @artlover_88 (Rejected)
INSERT INTO public.profiles (id, email, pseudonym, student_id, verification_status)
VALUES 
  ('REPLACE_WITH_LISA_USER_ID', 'lisa.park@campus.test', '@artlover_88', 'STU-2024-005', 'Rejected');


-- ============================================
-- STEP 2: Add sample items (Optional)
-- ============================================
-- Replace USER_IDs with verified user IDs (Sarah, Mike, or James)

-- Sample Found Item - Black Wallet (by Sarah)
INSERT INTO public.items (title, description, category, location, date_lost_found, type, status, image_url, posted_by)
VALUES (
  'Black Leather Wallet',
  'Found near the library entrance. Contains cards and some cash.',
  'Wallet',
  'Library - Ground Floor',
  '2026-01-02',
  'found',
  'Open',
  'https://images.unsplash.com/photo-1627123424574-724758594e93',
  'REPLACE_WITH_SARAH_USER_ID'
);

-- Sample Lost Item - iPhone (by Mike)
INSERT INTO public.items (title, description, category, location, date_lost_found, type, status, image_url, posted_by)
VALUES (
  'iPhone 13 with Purple Case',
  'Lost my phone with a purple silicone case. Has a small crack on the screen protector.',
  'Phone',
  'Cafeteria',
  '2026-01-01',
  'lost',
  'Open',
  'https://images.unsplash.com/photo-1592286927505-f0c6c778d7bf',
  'REPLACE_WITH_MIKE_USER_ID'
);

-- Sample Found Item - Blue Backpack (by James)
INSERT INTO public.items (title, description, category, location, date_lost_found, type, status, image_url, posted_by)
VALUES (
  'Blue Backpack with Laptop',
  'Found in classroom 305. Contains notebooks and a laptop.',
  'Bag',
  'Building A - Room 305',
  '2026-01-02',
  'found',
  'Open',
  'https://images.unsplash.com/photo-1553062407-98eeb64c6a62',
  'REPLACE_WITH_JAMES_USER_ID'
);

-- Sample Lost Item - Student ID (by Sarah)
INSERT INTO public.items (title, description, category, location, date_lost_found, type, status, image_url, posted_by)
VALUES (
  'Student ID Card',
  'Lost my student ID card somewhere near Building B.',
  'ID',
  'Building B',
  '2025-12-30',
  'lost',
  'Open',
  'https://images.unsplash.com/photo-1585975766936-6eaae1596918',
  'REPLACE_WITH_SARAH_USER_ID'
);

-- Sample Found Item - Car Keys (by Mike)  
INSERT INTO public.items (title, description, category, location, date_lost_found, type, status, image_url, posted_by)
VALUES (
  'Car Keys with Toyota Fob',
  'Set of car keys with Toyota key fob and house keys attached. Found near parking lot.',
  'Keys',
  'Parking Lot',
  '2026-01-01',
  'found',
  'Open',
  'https://images.unsplash.com/photo-1582139329536-e7284fece509',
  'REPLACE_WITH_MIKE_USER_ID'
);


-- ============================================
-- STEP 3: Verification (Optional - check data)
-- ============================================

-- Check all profiles
SELECT id, email, pseudonym, verification_status FROM public.profiles;

-- Check all items
SELECT id, title, type, posted_by FROM public.items;

-- Check profile-item relationship
SELECT 
  i.title,
  i.type,
  p.pseudonym as posted_by,
  p.verification_status
FROM public.items i
JOIN public.profiles p ON i.posted_by = p.id;


-- ============================================
-- HELPFUL QUERIES
-- ============================================

-- Update verification status
-- UPDATE public.profiles SET verification_status = 'Verified' WHERE email = 'user@campus.test';

-- Delete all items (reset)
-- DELETE FROM public.items;

-- Delete all profiles (reset - be careful!)
-- DELETE FROM public.profiles;

-- Get user ID by email
-- SELECT id FROM public.profiles WHERE email = 'sarah.chen@campus.test';
