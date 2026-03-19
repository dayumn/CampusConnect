-- FIX: Allow users to mark messages as read
-- The issue is RLS policy blocking UPDATE operations on messages table

-- Step 1: Check current policies on messages table
SELECT tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'messages';

-- Step 2: Drop any conflicting UPDATE policies (if needed)
-- Uncomment if you see an existing UPDATE policy that's too restrictive
-- DROP POLICY IF EXISTS "existing_policy_name" ON messages;

-- Step 3: Create policy to allow users to UPDATE is_read on their messages
DROP POLICY IF EXISTS "Users can mark messages as read" ON messages;

CREATE POLICY "Users can mark messages as read"
ON messages
FOR UPDATE
TO authenticated
USING (
  -- User can only update messages where they are the recipient
  auth.uid() = recipient_id
)
WITH CHECK (
  -- Only allow updating is_read field (enforced at application level)
  -- User must be the recipient
  auth.uid() = recipient_id
);

-- Step 4: Verify the policy was created
SELECT tablename, policyname, cmd, permissive
FROM pg_policies
WHERE tablename = 'messages' AND cmd = 'UPDATE';
