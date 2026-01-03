import React from 'react';
import { ArrowLeft, MapPin, Calendar, AlertCircle, CheckCircle, MessageCircle } from 'lucide-react';
import { Item, User, Claim } from '../App';
import { Button } from './ui/Button';

interface ItemDetailScreenProps {
  item: Item;
  items: Item[];
  claims: Claim[];
  currentUser: User | null;
  onBack: () => void;
  onClaim: () => void;
  onStartChat: (otherUserId: string) => void;
  onAcceptClaim: (claimId: string) => void;
  onRejectClaim: (claimId: string) => void;
  onMarkResolved: () => void;
}

export function ItemDetailScreen({
  item,
  items,
  claims,
  currentUser,
  onBack,
  onClaim,
  onStartChat,
  onAcceptClaim,
  onRejectClaim,
  onMarkResolved,
}: ItemDetailScreenProps) {
  const isOwner = currentUser?.id === item.creatorId;
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  // Get potential matches for lost items
  const potentialMatches = item.type === 'lost'
    ? items.filter(i => 
        i.type === 'found' && 
        i.status === 'Open' &&
        i.category === item.category &&
        i.id !== item.id
      ).slice(0, 3)
    : [];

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
          <h2 className="text-gray-900">Item Details</h2>
        </div>
      </div>

      <div className="pb-32">
        {/* Image */}
        <div className="px-6 pt-4 pb-6">
          <div className="relative bg-gray-100 aspect-square rounded-3xl overflow-hidden">
            <img
              src={item.photos[0]}
              alt={item.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 right-4">
              <span
                className={`px-4 py-2 rounded-full shadow-lg ${
                  item.type === 'lost'
                    ? 'bg-red-500 text-white'
                    : 'bg-green-500 text-white'
                }`}
              >
                {item.type === 'lost' ? 'Lost' : 'Found'}
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 space-y-6 pt-[0px] pr-[24px] pb-[35px] pl-[24px]">
          {/* Title and Category */}
          <div>
            <h1 className="text-gray-900 mb-2">{item.title}</h1>
            <p className="text-gray-500">{item.category}</p>
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200">
            <h3 className="text-gray-900 mb-2">Description</h3>
            <p className="text-gray-600">{item.description}</p>
          </div>

          {/* Distinctive Characteristics (Lost items) */}
          {item.type === 'lost' && item.distinctiveCharacteristics && (
            <div className="bg-red-50/50 border border-red-200 rounded-2xl p-4">
              <h3 className="text-red-900 mb-2">Distinctive Characteristics</h3>
              <p className="text-red-700">{item.distinctiveCharacteristics}</p>
            </div>
          )}

          {/* Location */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200 flex items-start space-x-3">
            <MapPin className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-gray-900">
                {item.type === 'lost' ? 'Last Seen Location' : 'Found Location'}
              </p>
              <p className="text-gray-600">{item.location}</p>
              {item.locationNote && (
                <p className="text-gray-500 mt-1">{item.locationNote}</p>
              )}
            </div>
          </div>

          {/* Date */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200 flex items-start space-x-3">
            <Calendar className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-gray-900">
                {item.type === 'lost' ? 'Last Seen' : 'Found On'}
              </p>
              <p className="text-gray-600">{formatDate(item.dateTime)}</p>
            </div>
          </div>

          {/* Handed to Office (Found items) */}
          {item.type === 'found' && item.handedToOffice && (
            <div className="bg-green-50/50 border border-green-200 rounded-2xl p-4 flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-green-700">Item has been handed over to the campus office</p>
            </div>
          )}

          {/* Posted By */}
          <div className="pt-4 border-t border-gray-200">
            <p className="text-gray-500 mb-3">Posted by</p>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                <span className="text-2xl">{item.creatorAvatar}</span>
              </div>
              <div className="flex-1">
                <p className="text-gray-900">{item.creatorPseudonym}</p>
                <p className="text-gray-500">{item.creatorHandle}</p>
              </div>
              {item.creatorVerified && (
                <div className="flex items-center text-indigo-600">
                  <CheckCircle className="w-5 h-5 mr-1" />
                  <span>Verified</span>
                </div>
              )}
            </div>
          </div>

          {/* Potential Matches (for Lost items) */}
          {potentialMatches.length > 0 && (
            <div className="pt-4">
              <h3 className="text-gray-900 mb-3">Potential Matches</h3>
              <div className="space-y-3">
                {potentialMatches.map((match) => (
                  <button
                    key={match.id}
                    onClick={() => {/* Navigate to match detail */}}
                    className="w-full bg-white rounded-2xl border border-gray-200 hover:border-indigo-300 hover:shadow-lg transition-all p-4 text-left flex items-center space-x-4"
                  >
                    <div className="w-16 h-16 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                      <img src={match.photos[0]} alt={match.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-900 truncate">{match.title}</p>
                      <p className="text-gray-500">{match.location}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Claims List (for item owners viewing Found items) */}
          {isOwner && item.type === 'found' && claims.length > 0 && (
            <div className="pt-4">
              <h3 className="text-gray-900 mb-3">Claims ({claims.length})</h3>
              <div className="space-y-3">
                {claims.map((claim) => (
                  <div key={claim.id} className="bg-white rounded-2xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xl">{claim.claimantAvatar}</span>
                        <div>
                          <p className="text-gray-900">{claim.claimantPseudonym}</p>
                          <p className="text-gray-500">{claim.claimantHandle}</p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs ${
                        claim.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                        claim.status === 'Accepted' ? 'bg-green-100 text-green-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {claim.status}
                      </span>
                    </div>
                    {claim.status === 'Pending' && (
                      <div className="flex space-x-2">
                        <Button variant="primary" onClick={() => onAcceptClaim(claim.id)}>
                          Accept
                        </Button>
                        <Button variant="outline" onClick={() => onRejectClaim(claim.id)}>
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      {!isOwner && item.status === 'Open' && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-sm border-t border-gray-200 px-6 py-4 space-y-3">
          {item.type === 'found' && (
            <Button variant="primary" fullWidth onClick={onClaim}>
              <CheckCircle className="w-5 h-5 mr-2" />
              Claim This Item
            </Button>
          )}
          {item.type === 'lost' && (
            <Button variant="primary" fullWidth onClick={onClaim}>
              <CheckCircle className="w-5 h-5 mr-2" />
              I'll Return This
            </Button>
          )}
          <Button variant="outline" fullWidth onClick={() => onStartChat(item.creatorId)}>
            <MessageCircle className="w-5 h-5 mr-2" />
            Message Poster
          </Button>
        </div>
      )}

      {isOwner && item.status === 'Open' && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-sm border-t border-gray-200 px-6 py-4">
          <Button variant="secondary" fullWidth onClick={onMarkResolved}>
            Mark as Resolved
          </Button>
        </div>
      )}
    </div>
  );
}