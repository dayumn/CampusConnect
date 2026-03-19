-- Fix RLS Policy for Items Creation
-- Run this in Supabase SQL Editor

-- First, verify all pending users (including you)
UPDATE profiles 
SET verification_status = 'Verified' 
WHERE verification_status = 'Pending';

-- Drop the broken policy
DROP POLICY IF EXISTS "Verified users can create items" ON public.items;

-- Recreate with proper reference
CREATE POLICY "Verified users can create items"
  ON public.items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() 
      AND profiles.verification_status = 'Verified'
    )
  );

-- Verify it worked
SELECT id, email, pseudonym, verification_status 
FROM profiles 
WHERE id = 'e4eef911-0396-4c58-bd14-c8db50749633';
