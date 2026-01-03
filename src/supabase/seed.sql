-- Seed data for Campus Connect testing

-- Note: Test user passwords are all "CampusConnect2026!"
-- These users will need to be created via Supabase Auth API

-- Sample profiles (will be created after auth users are created)
-- User IDs will be inserted after authentication setup

-- Test Items (using placeholder UUIDs - will be updated after users are created)
INSERT INTO public.items (id, title, description, category, location, date_lost_found, type, status, image_url, posted_by) VALUES
('a1111111-1111-1111-1111-111111111111', 'Black Leather Wallet', 'Small black leather wallet with multiple card slots. Last seen near the cafeteria entrance.', 'Wallet', 'Cafeteria', '2026-01-01', 'lost', 'Open', 'https://images.unsplash.com/photo-1627123424574-724758594e93', NULL),
('a2222222-2222-2222-2222-222222222222', 'iPhone 13 Pro', 'Space gray iPhone 13 Pro with a cracked screen protector and blue case.', 'Phone', 'Library', '2025-12-30', 'found', 'Open', 'https://images.unsplash.com/photo-1592286927505-f0c6c778d7bf', NULL),
('a3333333-3333-3333-3333-333333333333', 'Student ID Card', 'Found a student ID card with name partially visible. Contact to verify identity.', 'ID', 'Building A', '2026-01-02', 'found', 'Open', 'https://images.unsplash.com/photo-1585975766936-6eaae1596918', NULL),
('a4444444-4444-4444-4444-444444444444', 'Blue Nike Backpack', 'Royal blue Nike backpack with black straps. Contains notebooks and pens.', 'Bag', 'Gym', '2025-12-28', 'lost', 'Open', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62', NULL),
('a5555555-5555-5555-5555-555555555555', 'Car Keys with Toyota Fob', 'Set of car keys with Toyota key fob and house keys attached. Found near parking lot.', 'Keys', 'Parking Lot', '2026-01-01', 'found', 'Open', 'https://images.unsplash.com/photo-1582139329536-e7284fece509', NULL),
('a6666666-6666-6666-6666-666666666666', 'Purple Notebook', 'Purple spiral notebook with chemistry notes. Name written on first page.', 'Notebook', 'Library', '2025-12-29', 'lost', 'Resolved', 'https://images.unsplash.com/photo-1585976324314-b3e9f0d69a8d', NULL),
('a7777777-7777-7777-7777-777777777777', 'Red Hoodie', 'Red pullover hoodie, size M, with school logo on the back.', 'Clothing', 'Building B', '2026-01-02', 'found', 'Open', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7', NULL),
('a8888888-8888-8888-8888-888888888888', 'Wireless Earbuds', 'White wireless earbuds in black charging case. Found in cafeteria.', 'Others', 'Cafeteria', '2025-12-31', 'found', 'Open', 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df', NULL);

-- Sample verification questions (for found items that need verification)
INSERT INTO public.verification_questions (item_id, question, answer) VALUES
('a2222222-2222-2222-2222-222222222222', 'What is the lock screen wallpaper?', 'family photo'),
('a2222222-2222-2222-2222-222222222222', 'What color is the phone case?', 'blue'),
('a3333333-3333-3333-3333-333333333333', 'What is the first letter of your last name?', 'r'),
('a5555555-5555-5555-5555-555555555555', 'What is the car model?', 'corolla'),
('a8888888-8888-8888-8888-888888888888', 'What brand are the earbuds?', 'apple');

-- Note: The following data structure shows what test accounts will be created
-- These will be created via the authentication system

/*
TEST ACCOUNTS STRUCTURE:

1. Sarah Chen (@nightowl_42)
   Email: sarah.chen@campus.test
   Password: CampusConnect2026!
   Status: Verified
   Role: Student who lost items and reports found items
   
2. Mike Johnson (@techgeek_99)
   Email: mike.johnson@campus.test
   Password: CampusConnect2026!
   Status: Verified
   Role: Student who found items and claims lost items
   
3. Emily Rodriguez (@bookworm_23)
   Email: emily.rodriguez@campus.test
   Password: CampusConnect2026!
   Status: Pending
   Role: New student with pending verification
   
4. James Wilson (@athlete_07)
   Email: james.wilson@campus.test
   Password: CampusConnect2026!
   Status: Verified
   Role: Active user with multiple interactions
   
5. Lisa Park (@artlover_88)
   Email: lisa.park@campus.test
   Password: CampusConnect2026!
   Status: Rejected
   Role: User with rejected verification (test case)
*/
