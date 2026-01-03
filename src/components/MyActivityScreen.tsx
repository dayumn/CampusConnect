import React, { useState } from 'react';
import { ArrowLeft, FileText, CheckCircle } from 'lucide-react';
import { User, Item, Claim } from '../App';

interface MyActivityScreenProps {
  user: User | null;
  items: Item[];
  claims: Claim[];
  chats: any[];
  onBack: () => void;
  onItemClick: (item: Item) => void;
  onChatClick: (chat: any) => void;
}

export function MyActivityScreen({
  user,
  items,
  claims,
  onBack,
  onItemClick,
}: MyActivityScreenProps) {
  const [activeTab, setActiveTab] = useState<'posts' | 'claims'>('posts');

  return (
    <div className="min-h-full bg-gradient-to-b from-blue-50/30 to-white">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center space-x-4 mb-6">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-gray-900">My Activity</h2>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 py-2.5 rounded-full transition-all ${
              activeTab === 'posts'
                ? 'bg-blue-900 text-white shadow-lg shadow-blue-900/30'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            My Posts ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('claims')}
            className={`flex-1 py-2.5 rounded-full transition-all ${
              activeTab === 'claims'
                ? 'bg-blue-900 text-white shadow-lg shadow-blue-900/30'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            My Claims ({claims.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4">
        {/* My Posts */}
        {activeTab === 'posts' && (
          <div className="space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No posts yet</p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onItemClick(item)}
                  className="w-full bg-white rounded-2xl border border-gray-200 hover:border-blue-900 hover:shadow-lg transition-all p-4 text-left"
                >
                  <div className="flex space-x-4">
                    <div className="w-20 h-20 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                      <img src={item.photos[0]} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-gray-900 truncate">{item.title}</h3>
                        <span
                          className={`ml-2 px-2.5 py-0.5 rounded-full text-xs flex-shrink-0 ${
                            item.type === 'lost'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {item.type === 'lost' ? 'Lost' : 'Found'}
                        </span>
                      </div>
                      <p className="text-gray-500 mb-2">{item.category}</p>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs ${
                          item.status === 'Open'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {/* My Claims */}
        {activeTab === 'claims' && (
          <div className="space-y-4">
            {claims.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No claims yet</p>
              </div>
            ) : (
              claims.map((claim) => (
                <div
                  key={claim.id}
                  className="bg-white rounded-2xl border border-gray-200 p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-gray-900">Claim</h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        claim.status === 'Pending'
                          ? 'bg-amber-100 text-amber-700'
                          : claim.status === 'Accepted'
                          ? 'bg-green-100 text-green-700'
                          : claim.status === 'Rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {claim.status}
                    </span>
                  </div>
                  <p className="text-gray-600 mb-2">
                    Claimed on{' '}
                    {new Date(claim.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
