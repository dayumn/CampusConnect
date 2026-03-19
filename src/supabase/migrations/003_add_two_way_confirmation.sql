-- Add two-way confirmation fields to claims table (if they don't exist)
ALTER TABLE public.claims
ADD COLUMN IF NOT EXISTS owner_confirmed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS claimant_confirmed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS owner_confirmed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS claimant_confirmed_at TIMESTAMP WITH TIME ZONE;

-- Update existing approved claims to have both confirmations set to true
UPDATE public.claims
SET owner_confirmed = TRUE,
    claimant_confirmed = TRUE,
    owner_confirmed_at = updated_at,
    claimant_confirmed_at = updated_at
WHERE status = 'Approved' AND (owner_confirmed = FALSE OR claimant_confirmed = FALSE);
