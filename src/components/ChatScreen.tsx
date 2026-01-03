import React, { useState } from 'react';
import { ArrowLeft, Send, AlertTriangle, Clock } from 'lucide-react';
import { Chat, Message } from '../App';

interface ChatScreenProps {
  chat: Chat;
  messages: Message[];
  currentUserId: string;
  onBack: () => void;
  onSendMessage: (text: string) => void;
}

export function ChatScreen({ chat, messages, currentUserId, onBack, onSendMessage }: ChatScreenProps) {
  const [messageText, setMessageText] = useState('');
  const [showWarning, setShowWarning] = useState(false);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageText.trim()) {
      const hasPhoneOrEmail = /\d{3}[-.]?\d{3}[-.]?\d{4}|[\w.-]+@[\w.-]+\.\w+/.test(messageText);
      if (hasPhoneOrEmail) {
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 3000);
      }
      onSendMessage(messageText);
      setMessageText('');
    }
  };

  const getExpirationTime = () => {
    const now = new Date();
    const expires = new Date(chat.expiresAt);
    const diffInHours = Math.floor((expires.getTime() - now.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 0) return 'Expired';
    if (diffInHours < 1) return 'Expires in less than 1 hour';
    return `Expires in ${diffInHours}h`;
  };

  return (
    <div className="min-h-full bg-gradient-to-b from-indigo-50/30 to-white flex flex-col">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center space-x-4 mb-3">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex-1">
            <h2 className="text-gray-900">Chat</h2>
            <p className="text-gray-500">{chat.itemTitle}</p>
          </div>
        </div>

        {/* Expiration Notice */}
        {chat.status === 'Active' && (
          <div className="flex items-center space-x-2 text-amber-600 bg-amber-50 px-3 py-2 rounded-xl">
            <Clock className="w-4 h-4" />
            <span>{getExpirationTime()}</span>
          </div>
        )}
      </div>

      {/* Safety Banner */}
      <div className="bg-amber-50/80 backdrop-blur-sm border-b border-amber-100 px-6 py-3 flex items-start space-x-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-amber-800">
          Chats may be reviewed if reported. Meet only in visible campus locations.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 px-6 py-6 space-y-4 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Start the conversation</p>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id}>
              <div
                className={`flex ${message.senderId === currentUserId ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] ${
                    message.senderId === currentUserId
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                      : 'bg-white text-gray-900 border border-gray-100 shadow-sm'
                  } rounded-3xl px-4 py-3`}
                >
                  <p>{message.text}</p>
                  <p
                    className={`mt-1 ${
                      message.senderId === currentUserId ? 'text-indigo-100' : 'text-gray-400'
                    }`}
                  >
                    {message.timestamp}
                  </p>
                </div>
              </div>
              {message.containsWarning && (
                <div className="text-center mt-2">
                  <p className="text-amber-600">
                    ⚠️ Reminder: Avoid sharing personal contact info
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Warning Toast */}
      {showWarning && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-amber-500 text-white px-6 py-3 rounded-full shadow-lg z-50 animate-bounce">
          ⚠️ Avoid sharing phone numbers or emails
        </div>
      )}

      {/* Message Input */}
      {chat.status === 'Active' ? (
        <form onSubmit={handleSend} className="bg-white/80 backdrop-blur-sm border-t border-gray-200 px-6 py-4">
          <div className="flex items-center space-x-3">
            <input
              type="text"
              placeholder="Type a message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="flex-1 px-4 py-3 bg-gray-100 rounded-full border-0 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!messageText.trim()}
              className="bg-indigo-500 text-white p-3 rounded-full hover:bg-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/30"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 text-center">
          <p className="text-gray-600">This chat has expired</p>
        </div>
      )}
    </div>
  );
}
