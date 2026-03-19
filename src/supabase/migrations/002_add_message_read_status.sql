-- Add is_read column to messages table to track read status
ALTER TABLE public.messages 
ADD COLUMN is_read BOOLEAN DEFAULT FALSE NOT NULL;

-- Add index for efficient querying of unread messages
CREATE INDEX idx_messages_chat_read ON public.messages(chat_id, is_read);

-- Add recipient_id column to easily identify who should mark messages as read
-- For a chat between user1 and user2, if user1 sends a message, recipient_id = user2
ALTER TABLE public.messages
ADD COLUMN recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Create function to automatically set recipient_id based on sender
CREATE OR REPLACE FUNCTION set_message_recipient()
RETURNS TRIGGER AS $$
BEGIN
  -- Get the chat participants
  SELECT 
    CASE 
      WHEN chats.user1_id = NEW.sender_id THEN chats.user2_id
      ELSE chats.user1_id
    END INTO NEW.recipient_id
  FROM chats
  WHERE chats.id = NEW.chat_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to set recipient_id automatically
DROP TRIGGER IF EXISTS set_message_recipient_trigger ON public.messages;
CREATE TRIGGER set_message_recipient_trigger
  BEFORE INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION set_message_recipient();

-- Update existing messages to set recipient_id (for existing data)
UPDATE public.messages m
SET recipient_id = (
  SELECT 
    CASE 
      WHEN c.user1_id = m.sender_id THEN c.user2_id
      ELSE c.user1_id
    END
  FROM chats c
  WHERE c.id = m.chat_id
)
WHERE m.recipient_id IS NULL;
