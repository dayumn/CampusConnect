import React from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { Chat } from '../App';

interface ChatListScreenProps {
  chats: Chat[];
  currentUserId: string;
  onChatClick: (chat: Chat) => void;
  onBack: () => void;
}

export function ChatListScreen({ chats, currentUserId, onChatClick, onBack }: ChatListScreenProps) {
  return (
    <div className="min-h-full bg-gradient-to-b from-indigo-50/30 to-white">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-gray-900">Messages</h2>
        </div>
      </div>

      {/* Chat List */}
      <div className="px-6 py-4">
        {chats.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No conversations yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {chats.map((chat) => {
              const otherUser = chat.participant1Id === currentUserId
                ? {
                    handle: chat.participant2Handle,
                    pseudonym: chat.participant2Pseudonym,
                    avatar: chat.participant2Avatar,
                  }
                : {
                    handle: chat.participant1Handle,
                    pseudonym: chat.participant1Pseudonym,
                    avatar: chat.participant1Avatar,
                  };

              return (
                <button
                  key={chat.id}
                  onClick={() => onChatClick(chat)}
                  className="w-full bg-white rounded-2xl border border-gray-200 hover:border-indigo-300 hover:shadow-lg transition-all p-4 text-left"
                >
                  <div className="flex items-start space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                      <span className="text-2xl">{otherUser.avatar}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-gray-900">{otherUser.pseudonym}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          chat.status === 'Active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {chat.status}
                        </span>
                      </div>
                      <p className="text-gray-500 mb-1">{chat.itemTitle}</p>
                      {chat.lastMessageSnippet && (
                        <p className="text-gray-400 truncate">{chat.lastMessageSnippet}</p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
