-- Create storage bucket for campus-connect uploads if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('campus-connect-uploads', 'campus-connect-uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for storage bucket
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Authenticated users can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Public can view files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own files" ON storage.objects;

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'campus-connect-uploads');

-- Allow public read access to all files
CREATE POLICY "Public can view files"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'campus-connect-uploads');

-- Allow users to update their own files
CREATE POLICY "Users can update own files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'campus-connect-uploads');

-- Allow users to delete their own files
CREATE POLICY "Users can delete own files"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'campus-connect-uploads');
