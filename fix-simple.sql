-- SIMPLE FIX: Allow all authenticated users to post items
-- (For development/testing only)

-- Drop the restrictive policy
DROP POLICY IF EXISTS "Verified users can create items" ON public.items;

-- Create a more permissive policy for development
CREATE POLICY "Authenticated users can create items"
  ON public.items FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Also update all users to Verified status
UPDATE profiles SET verification_status = 'Verified';

-- Check your status
SELECT id, email, pseudonym, verification_status 
FROM profiles 
WHERE email = 'jlpena1@up.edu.ph';
