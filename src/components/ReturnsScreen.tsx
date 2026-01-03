import React, { useState } from 'react';
import { ArrowLeft, Package, CheckCircle, Calendar, User, MapPin, Clock } from 'lucide-react';
import { Item, Claim } from '../App';

interface ReturnsScreenProps {
  currentUserId: string;
  items: Item[];
  claims: Claim[];
  onBack: () => void;
  onMarkAsReturned: (itemId: string, claimId: string, returnData: ReturnData) => Promise<void>;
}

export interface ReturnData {
  returnedAt: string;
  returnMethod: 'in-person' | 'office' | 'other';
  returnLocation?: string;
  returnNotes?: string;
  verificationMethod?: string;
}

export function ReturnsScreen({
  currentUserId,
  items,
  claims,
  onBack,
  onMarkAsReturned,
}: ReturnsScreenProps) {
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Return form data
  const [returnMethod, setReturnMethod] = useState<'in-person' | 'office' | 'other'>('in-person');
  const [returnLocation, setReturnLocation] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [verificationMethod, setVerificationMethod] = useState('');

  // Get user's found items that have accepted claims
  const foundItemsWithClaims = items.filter(item => 
    item.creatorId === currentUserId && 
    item.type === 'found' && 
    item.status === 'Open'
  ).map(item => {
    const acceptedClaim = claims.find(claim => 
      claim.itemId === item.id && 
      claim.status === 'Accepted'
    );
    return { item, claim: acceptedClaim };
  }).filter(({ claim }) => claim !== undefined);

  const handleSelectItem = (item: Item, claim: Claim) => {
    setSelectedItem(item);
    setSelectedClaim(claim);
    // Reset form
    setReturnMethod('in-person');
    setReturnLocation('');
    setReturnNotes('');
    setVerificationMethod('');
  };

  const handleSubmitReturn = async () => {
    if (!selectedItem || !selectedClaim) return;

    setIsSubmitting(true);
    try {
      await onMarkAsReturned(selectedItem.id, selectedClaim.id, {
        returnedAt: new Date().toISOString(),
        returnMethod,
        returnLocation: returnLocation || undefined,
        returnNotes: returnNotes || undefined,
        verificationMethod: verificationMethod || undefined,
      });
      
      // Reset and go back to list
      setSelectedItem(null);
      setSelectedClaim(null);
    } catch (error) {
      console.error('Error marking item as returned:', error);
      alert('Failed to mark item as returned. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Detail view for confirming return
  if (selectedItem && selectedClaim) {
    return (
      <div className="h-full bg-white flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex-shrink-0 px-6 pt-8 pb-4 bg-white sticky top-0 z-10 border-b border-gray-100">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => setSelectedItem(null)}
              className="text-gray-600 hover:text-gray-900 transition-colors"
              aria-label="Back to returns list"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h2 className="text-navy-900">Confirm Return</h2>
          </div>
        </div>

        {/* Item Summary */}
        <div className="flex-1 px-6 py-6">
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="flex gap-4">
              <img
                src={selectedItem.photos[0]}
                alt={selectedItem.title}
                className="w-20 h-20 rounded-lg object-cover"
              />
              <div className="flex-1">
                <h3 className="text-navy-900 mb-1">{selectedItem.title}</h3>
                <p className="text-gray-600 text-sm mb-2">{selectedItem.category}</p>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  <span>{selectedItem.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Claimant Info */}
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-2">Returning to:</p>
            <div className="flex items-center gap-3 bg-blue-50 rounded-xl p-3">
              <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-lg">
                {selectedClaim.claimantAvatar}
              </div>
              <div>
                <p className="text-navy-900">{selectedClaim.claimantPseudonym}</p>
                <p className="text-xs text-gray-500">@{selectedClaim.claimantHandle}</p>
              </div>
            </div>
          </div>

          {/* Return Details Form */}
          <div className="space-y-5">
            <h3 className="text-navy-900">Return Details</h3>

            {/* Return Method */}
            <div>
              <label className="block text-navy-900 text-sm mb-2">
                How was the item returned? *
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="radio"
                    name="returnMethod"
                    value="in-person"
                    checked={returnMethod === 'in-person'}
                    onChange={(e) => setReturnMethod(e.target.value as any)}
                    className="w-4 h-4 text-navy-900"
                  />
                  <span className="text-navy-900 text-sm">In-person meetup</span>
                </label>
                <label className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="radio"
                    name="returnMethod"
                    value="office"
                    checked={returnMethod === 'office'}
                    onChange={(e) => setReturnMethod(e.target.value as any)}
                    className="w-4 h-4 text-navy-900"
                  />
                  <span className="text-navy-900 text-sm">Picked up from security office</span>
                </label>
                <label className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="radio"
                    name="returnMethod"
                    value="other"
                    checked={returnMethod === 'other'}
                    onChange={(e) => setReturnMethod(e.target.value as any)}
                    className="w-4 h-4 text-navy-900"
                  />
                  <span className="text-navy-900 text-sm">Other method</span>
                </label>
              </div>
            </div>

            {/* Return Location */}
            <div>
              <label htmlFor="returnLocation" className="block text-navy-900 text-sm mb-2">
                Return Location
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  id="returnLocation"
                  type="text"
                  value={returnLocation}
                  onChange={(e) => setReturnLocation(e.target.value)}
                  placeholder="e.g., Main Building Lobby"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-navy-900 focus:outline-none text-navy-900"
                />
              </div>
            </div>

            {/* Verification Method */}
            <div>
              <label htmlFor="verificationMethod" className="block text-navy-900 text-sm mb-2">
                How did you verify ownership?
              </label>
              <input
                id="verificationMethod"
                type="text"
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value)}
                placeholder="e.g., Checked student ID, asked security questions"
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-navy-900 focus:outline-none text-navy-900"
              />
            </div>

            {/* Additional Notes */}
            <div>
              <label htmlFor="returnNotes" className="block text-navy-900 text-sm mb-2">
                Additional Notes (Optional)
              </label>
              <textarea
                id="returnNotes"
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                placeholder="Any additional details about the return process..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-navy-900 focus:outline-none text-navy-900 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex-shrink-0 px-6 pb-8 pt-4 border-t border-gray-100">
          <button
            onClick={handleSubmitReturn}
            disabled={isSubmitting}
            className={`w-full bg-green-600 text-white py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
              isSubmitting
                ? 'opacity-60 cursor-not-allowed'
                : 'hover:bg-green-700 active:scale-[0.98]'
            }`}
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                Confirm Return
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // List view - show items ready to be returned
  return (
    <div className="h-full bg-white flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 px-6 pt-8 pb-4 bg-white sticky top-0 z-10 border-b border-gray-100">
        <div className="flex items-center gap-4 mb-2">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-navy-900">Returns</h2>
        </div>
        <p className="text-gray-600 text-sm">Mark items as returned to their owners</p>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 py-6 overflow-y-auto">
        {foundItemsWithClaims.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-navy-900 mb-2">No Items to Return</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto">
              When someone's claim is accepted for a found item, you can mark it as returned here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {foundItemsWithClaims.map(({ item, claim }) => (
              <button
                key={item.id}
                onClick={() => handleSelectItem(item, claim!)}
                className="w-full bg-white rounded-xl border-2 border-gray-200 hover:border-navy-900 hover:shadow-lg transition-all p-4 text-left"
              >
                <div className="flex gap-4">
                  {/* Item Photo */}
                  <img
                    src={item.photos[0]}
                    alt={item.title}
                    className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                  />
                  
                  {/* Item Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-navy-900 truncate">{item.title}</h3>
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-lg whitespace-nowrap">
                        Ready to Return
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mb-3">{item.category}</p>
                    
                    {/* Claimant */}
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        Return to: <span className="text-navy-900">{claim!.claimantPseudonym}</span>
                      </span>
                    </div>
                    
                    {/* Location & Date */}
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{item.location}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(claim!.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
