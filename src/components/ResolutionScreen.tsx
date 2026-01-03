import React, { useState } from 'react';
import { PartyPopper, Star } from 'lucide-react';
import { Button } from './ui/Button';

interface ResolutionScreenProps {
  onDone: () => void;
}

export function ResolutionScreen({ onDone }: ResolutionScreenProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-blue-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Success Animation */}
        <div className="flex justify-center">
          <div className="bg-green-500 p-8 rounded-full animate-bounce shadow-2xl shadow-green-500/40">
            <PartyPopper className="w-16 h-16 text-white" />
          </div>
        </div>

        {/* Message */}
        <div className="space-y-3">
          <h1 className="text-gray-900">Item Successfully Returned!</h1>
          <p className="text-gray-600">
            Great news! We're happy to help reunite people with their belongings.
          </p>
        </div>

        {/* Rating */}
        <div className="bg-white rounded-3xl p-6 space-y-4 shadow-xl">
          <p className="text-gray-900">How was your experience?</p>
          <div className="flex justify-center space-x-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={`w-10 h-10 ${
                    star <= (hoveredRating || rating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="text-green-600">
              Thanks for your feedback!
            </p>
          )}
        </div>

        {/* Done Button */}
        <Button variant="primary" fullWidth onClick={onDone}>
          Back to Home
        </Button>
      </div>
    </div>
  );
}