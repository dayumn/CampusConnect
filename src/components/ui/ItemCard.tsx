import React from 'react';
import { MapPin, Calendar, CheckCircle } from 'lucide-react';
import { Item } from '../../App';

interface ItemCardProps {
  item: Item;
  onClick: () => void;
}

export function ItemCard({ item, onClick }: ItemCardProps) {
  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return '1 day ago';
    return `${diffInDays} days ago`;
  };

  return (
    <button
      onClick={onClick}
      className="w-full bg-white rounded-2xl border border-gray-200 hover:border-indigo-300 hover:shadow-lg transition-all p-4 text-left"
    >
      <div className="flex space-x-4">
        {/* Image */}
        <div className="flex-shrink-0">
          <div className="w-20 h-20 bg-gray-100 rounded-xl overflow-hidden">
            <img
              src={item.photos[0]}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title and Status */}
          <div className="flex items-start justify-between mb-1">
            <h3 className="text-gray-900 truncate flex-1">{item.title}</h3>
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

          {/* Category */}
          <p className="text-gray-500 mb-2">{item.category}</p>

          {/* Location and Time */}
          <div className="space-y-1">
            <div className="flex items-center text-gray-600">
              <MapPin className="w-4 h-4 mr-1 flex-shrink-0" />
              <span className="truncate">{item.location}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">
                {getTimeAgo(item.createdAt)}
              </span>
              {item.creatorVerified && (
                <div className="flex items-center text-blue-900">
                  <CheckCircle className="w-4 h-4 mr-1" />
                  <span>Verified</span>
                </div>
              )}
            </div>
          </div>

          {/* Status Badge if Resolved */}
          {item.status === 'Resolved' && (
            <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600">
              <CheckCircle className="w-3.5 h-3.5 mr-1" />
              <span>Resolved</span>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}