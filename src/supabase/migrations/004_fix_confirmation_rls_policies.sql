-- Fix RLS policies to allow confirmation updates for both owner and claimant

-- Drop existing policies that might be too restrictive
DROP POLICY IF EXISTS "Users can update own claims" ON claims;
DROP POLICY IF EXISTS "Claims updatable by owner and claimant" ON claims;
DROP POLICY IF EXISTS "Allow confirmation updates by involved parties" ON claims;

-- Create a comprehensive policy that allows:
-- 1. Owner (item poster) to update their confirmation and approve/reject
-- 2. Claimant to update their confirmation
CREATE POLICY "Allow confirmation updates by involved parties"
ON claims
FOR UPDATE
TO authenticated
USING (
  -- User is the claimant of this claim
  auth.uid() = claimant_id
  OR
  -- User is the owner of the item being claimed
  EXISTS (
    SELECT 1 FROM items
    WHERE items.id = claims.item_id
    AND items.posted_by = auth.uid()
  )
)
WITH CHECK (
  -- User is the claimant of this claim
  auth.uid() = claimant_id
  OR
  -- User is the owner of the item being claimed
  EXISTS (
    SELECT 1 FROM items
    WHERE items.id = claims.item_id
    AND items.posted_by = auth.uid()
  )
);

-- Ensure items can be updated by their owner OR by claimants when both parties confirmed
DROP POLICY IF EXISTS "Users can update own items" ON items;

CREATE POLICY "Users can update own items"
ON items
FOR UPDATE
TO authenticated
USING (
  -- User is the owner of the item
  auth.uid() = posted_by
  OR
  -- User has a claim where both parties confirmed (for resolving)
  EXISTS (
    SELECT 1 FROM claims
    WHERE claims.item_id = items.id
    AND claims.claimant_id = auth.uid()
    AND claims.owner_confirmed = true
    AND claims.claimant_confirmed = true
  )
)
WITH CHECK (
  -- User is the owner of the item
  auth.uid() = posted_by
  OR
  -- User has a claim where both parties confirmed (for resolving)
  EXISTS (
    SELECT 1 FROM claims
    WHERE claims.item_id = items.id
    AND claims.claimant_id = auth.uid()
    AND claims.owner_confirmed = true
    AND claims.claimant_confirmed = true
  )
);
