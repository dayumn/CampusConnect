-- ============================================
-- COMPLETE DATABASE RESET TO ORIGINAL STATE
-- ============================================
-- WARNING: This will delete ALL data and recreate from scratch
-- Only use if you have no important data or have a backup

-- Step 1: Drop all tables (cascades will remove dependent objects)
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.chats CASCADE;
DROP TABLE IF EXISTS public.claims CASCADE;
DROP TABLE IF EXISTS public.verification_questions CASCADE;
DROP TABLE IF EXISTS public.items CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Step 2: Drop any leftover functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;

-- Step 3: Now run your migration files in order:
-- Go to src/supabase/migrations/ and run each file in order:
-- 1. 001_initial_schema.sql
-- 2. 002_fix_verification_questions_policy.sql
-- 3. 003_add_two_way_confirmation.sql
-- 4. 004_fix_confirmation_rls_policies.sql
-- 5. 005_setup_storage_bucket.sql

-- This will recreate everything with the original schema and policies
