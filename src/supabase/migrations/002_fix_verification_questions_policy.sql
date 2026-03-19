-- Fix verification_questions RLS policy to allow claimants to see questions
-- The previous policy prevented users from seeing questions until AFTER they created a claim
-- But they need to see questions BEFORE/WHILE creating the claim

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Questions viewable by item owner and claimants" ON public.verification_questions;

-- Create new policy that allows everyone to view questions
-- (Questions don't contain answers, only the question text, so they're safe to be public)
CREATE POLICY "Questions viewable by everyone"
  ON public.verification_questions FOR SELECT
  USING (true);
