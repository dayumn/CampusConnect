// Simple event emitter for React Native (no dependencies)
type EventListener = (data?: any) => void;

class ChatEventEmitter {
  private events: Map<string, EventListener[]> = new Map();

  on(event: string, listener: EventListener) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(listener);
  }

  off(event: string, listener: EventListener) {
    const listeners = this.events.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  emit(event: string, data?: any) {
    const listeners = this.events.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(data));
    }
  }
}

export const chatEvents = new ChatEventEmitter();

// Event types
export const CHAT_EVENTS = {
  MESSAGES_MARKED_READ: 'messages_marked_read',
  NEW_MESSAGE: 'new_message',
  CHAT_UPDATED: 'chat_updated',
};
