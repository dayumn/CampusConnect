-- Add disappearing messages feature
-- Messages can auto-delete after: instant (0), 1 hour (3600), 1 day (86400), 1 week (604800)

-- Add disappear_after column to messages (duration in seconds, NULL means never disappear)
ALTER TABLE messages ADD COLUMN IF NOT EXISTS disappear_after INTEGER DEFAULT NULL;

-- Add is_system_message column for system notifications (timer changes, etc.)
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_system_message BOOLEAN DEFAULT FALSE;

-- Add disappear_timer setting to chats table (applies to all new messages in that chat)
ALTER TABLE chats ADD COLUMN IF NOT EXISTS disappear_timer INTEGER DEFAULT NULL;

-- Create index for efficient cleanup queries
CREATE INDEX IF NOT EXISTS idx_messages_disappear ON messages(created_at, disappear_after) WHERE disappear_after IS NOT NULL;

-- Function to check if a message should be visible based on disappear timer
CREATE OR REPLACE FUNCTION is_message_visible(created_at TIMESTAMPTZ, disappear_after INTEGER)
RETURNS BOOLEAN AS $$
BEGIN
  -- If no timer set, always visible
  IF disappear_after IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- If timer is 0 (instant), never visible after initial send
  IF disappear_after = 0 THEN
    RETURN FALSE;
  END IF;
  
  -- Check if message is still within its visibility window
  RETURN (EXTRACT(EPOCH FROM (NOW() - created_at)) < disappear_after);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create a view for visible messages (filters out expired messages)
CREATE OR REPLACE VIEW visible_messages AS
SELECT *
FROM messages
WHERE is_message_visible(created_at, disappear_after);

-- Optional: Create a function to clean up expired messages (run periodically via cron)
CREATE OR REPLACE FUNCTION cleanup_expired_messages()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM messages
  WHERE disappear_after IS NOT NULL
    AND disappear_after > 0
    AND EXTRACT(EPOCH FROM (NOW() - created_at)) >= disappear_after;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

COMMENT ON COLUMN messages.disappear_after IS 'Duration in seconds after which message disappears (NULL=never, 0=instant, 3600=1hr, 86400=1day, 604800=1week)';
COMMENT ON COLUMN chats.disappear_timer IS 'Default disappear timer for new messages in this chat';
COMMENT ON FUNCTION cleanup_expired_messages() IS 'Deletes messages that have exceeded their disappear_after duration. Should be run periodically.';
