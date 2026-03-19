-- Fix existing messages that have NULL recipient_id
-- This updates all messages to set recipient_id based on sender_id and chat participants

UPDATE messages m
SET recipient_id = (
  CASE 
    WHEN m.sender_id = c.user1_id THEN c.user2_id
    WHEN m.sender_id = c.user2_id THEN c.user1_id
    ELSE NULL
  END
)
FROM chats c
WHERE m.chat_id = c.id
  AND m.recipient_id IS NULL;

-- Verify the update
SELECT 
  COUNT(*) as total_messages,
  COUNT(recipient_id) as messages_with_recipient,
  COUNT(*) - COUNT(recipient_id) as messages_without_recipient
FROM messages;

-- Show a sample of updated messages
SELECT 
  m.id,
  m.chat_id,
  m.sender_id,
  m.recipient_id,
  m.is_read,
  m.content,
  c.user1_id,
  c.user2_id
FROM messages m
JOIN chats c ON m.chat_id = c.id
ORDER BY m.created_at DESC
LIMIT 10;
