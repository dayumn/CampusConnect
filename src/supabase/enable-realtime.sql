-- ============================================
-- Enable Realtime for Chat Tables
-- ============================================
-- Run this SQL in your Supabase SQL Editor
-- to enable real-time updates for the chat feature
-- ============================================

-- Enable realtime replication for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Enable realtime replication for chats table
ALTER PUBLICATION supabase_realtime ADD TABLE chats;

-- Verify replication is enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename IN ('messages', 'chats');

-- Check that RLS policies exist
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd as operation,
  qual as using_expression
FROM pg_policies 
WHERE tablename IN ('messages', 'chats')
ORDER BY tablename, policyname;
