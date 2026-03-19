-- EMERGENCY REVERT: Restore to working state
-- This script was broken by an unnecessary migration that:
-- 1. Changed verification_status to 'Pending'
-- 2. Overwrote pseudonyms to '@user_[uuid]'

-- Step 1: Set all users back to Verified
UPDATE profiles 
SET verification_status = 'Verified';

-- Step 2: Check for profiles that need pseudonym restoration
-- (These will show '@user_' prefix which means they were overwritten)
SELECT 
  id,
  email, 
  pseudonym,
  verification_status,
  created_at,
  updated_at,
  CASE 
    WHEN pseudonym LIKE '@user_%' THEN '⚠️ Pseudonym was overwritten - needs manual fix'
    ELSE '✅ Pseudonym intact'
  END as pseudonym_status
FROM profiles
ORDER BY 
  CASE WHEN pseudonym LIKE '@user_%' THEN 0 ELSE 1 END,
  created_at DESC;

-- Step 3: If you have a backup, restore pseudonyms here
-- Otherwise, affected users will need to update their pseudonyms in the app
-- Example restore (if you know the original values):
-- UPDATE profiles SET pseudonym = '@original_name' WHERE id = 'user_id_here';
