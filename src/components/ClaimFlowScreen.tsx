import React, { useState } from 'react';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { Item } from '../App';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { StepIndicator } from './ui/StepIndicator';

interface ClaimFlowScreenProps {
  item: Item;
  onCancel: () => void;
  onSubmit: (claim: any) => void;
}

export function ClaimFlowScreen({ item, onCancel, onSubmit }: ClaimFlowScreenProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    lastSeenLocation: '',
    lastSeenTime: '',
    distinctiveFeatures: '',
    customAnswers: item.customQuestions?.map(() => '') || [],
    proofPhotos: [] as string[],
  });

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const urls = files.map(file => URL.createObjectURL(file));
    setFormData({ ...formData, proofPhotos: [...formData.proofPhotos, ...urls].slice(0, 3) });
  };

  const removePhoto = (index: number) => {
    setFormData({
      ...formData,
      proofPhotos: formData.proofPhotos.filter((_, i) => i !== index),
    });
  };

  const updateCustomAnswer = (index: number, value: string) => {
    const updated = [...formData.customAnswers];
    updated[index] = value;
    setFormData({ ...formData, customAnswers: updated });
  };

  const canProceedStep2 = formData.lastSeenLocation && formData.lastSeenTime && formData.distinctiveFeatures;
  const canProceedStep3 = !item.customQuestions || formData.customAnswers.every(a => a.trim());

  const handleSubmit = () => {
    onSubmit({
      itemId: item.id,
      status: 'Pending',
      ...formData,
    });
  };

  const totalSteps = item.customQuestions && item.customQuestions.length > 0 ? 5 : 4;

  // Determine if this is a return (for lost items) or claim (for found items)
  const isReturn = item.type === 'lost';

  return (
    <div className="min-h-full bg-gradient-to-b from-indigo-50/30 to-white flex flex-col">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onCancel}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-gray-900">{isReturn ? 'Return Item' : 'Claim Item'}</h2>
          <div className="w-6" />
        </div>
        <div className="w-full">
          <StepIndicator currentStep={step} totalSteps={totalSteps} />
        </div>
      </div>

      <div className="flex-1 px-6 py-6 overflow-y-auto">
        {/* Step 1: Confirm Item */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">
                {isReturn ? 'Confirm You Found This Item' : 'Confirm This Is Your Item'}
              </h3>
              <p className="text-gray-600">Review the item details carefully</p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-4">
              <div className="flex space-x-4">
                <div className="w-24 h-24 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={item.photos[0]} alt={item.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <h4 className="text-gray-900 mb-1">{item.title}</h4>
                  <p className="text-gray-600 mb-2">{item.category}</p>
                  <p className="text-gray-500">{item.location}</p>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <p className="text-amber-800">
                <strong>Important:</strong> {isReturn 
                  ? 'Only proceed if you genuinely found this item. Provide accurate information to help reunite the owner with their belongings.'
                  : 'Only claim items that are truly yours. False claims may result in account suspension.'
                }
              </p>
            </div>
          </div>
        )}

        {/* Step 2: System Questions */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Verification Questions</h3>
              <p className="text-gray-600">
                {isReturn 
                  ? 'Provide details about where and when you found this item'
                  : 'Answer these questions to verify ownership'
                }
              </p>
            </div>

            <Input
              label={isReturn ? "Where did you find this item?" : "Where did you last see this item?"}
              type="text"
              value={formData.lastSeenLocation}
              onChange={(e) => setFormData({ ...formData, lastSeenLocation: e.target.value })}
              placeholder="e.g., Library 2nd floor, near the computers"
            />

            <Input
              label={isReturn ? "When did you find it?" : "When did you last see it?"}
              type="datetime-local"
              value={formData.lastSeenTime}
              onChange={(e) => setFormData({ ...formData, lastSeenTime: e.target.value })}
            />

            <div>
              <label className="block text-gray-700 mb-2">
                Describe distinctive features
              </label>
              <textarea
                value={formData.distinctiveFeatures}
                onChange={(e) => setFormData({ ...formData, distinctiveFeatures: e.target.value })}
                placeholder="e.g., Blue keychain, scratch on the back, etc."
                rows={4}
                className="w-full px-4 py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>
        )}

        {/* Step 3: Custom Questions */}
        {step === 3 && item.customQuestions && item.customQuestions.length > 0 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Additional Questions</h3>
              <p className="text-gray-600">The finder has some specific questions</p>
            </div>

            {item.customQuestions.map((question, index) => (
              <div key={index}>
                <label className="block text-gray-700 mb-2">
                  {question}
                </label>
                <input
                  type="text"
                  value={formData.customAnswers[index]}
                  onChange={(e) => updateCustomAnswer(index, e.target.value)}
                  placeholder="Your answer"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>
        )}

        {/* Step 4/5: Supporting Photos */}
        {step === (item.customQuestions && item.customQuestions.length > 0 ? 4 : 3) && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Supporting Photos (Optional)</h3>
              <p className="text-gray-600">
                Add photos that can help verify ownership (e.g., receipts, similar items)
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {formData.proofPhotos.map((photo, index) => (
                <div key={index} className="relative aspect-square bg-gray-100 rounded-xl overflow-hidden">
                  <img src={photo} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => removePhoto(index)}
                    className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {formData.proofPhotos.length < 3 && (
                <label className="aspect-square bg-gray-100 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors border-2 border-dashed border-gray-300">
                  <Upload className="w-8 h-8 text-gray-400 mb-1" />
                  <span className="text-gray-500">Add</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>
        )}

        {/* Step 5: Review & Submit */}
        {step === totalSteps && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">
                {isReturn ? 'Review Return Details' : 'Review Your Claim'}
              </h3>
              <p className="text-gray-600">Make sure everything is correct</p>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-gray-700 mb-1">
                  {isReturn ? 'Found Location' : 'Last Seen Location'}
                </p>
                <p className="text-gray-900">{formData.lastSeenLocation}</p>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-gray-700 mb-1">Distinctive Features</p>
                <p className="text-gray-900">{formData.distinctiveFeatures}</p>
              </div>

              {item.customQuestions && item.customQuestions.map((question, index) => (
                <div key={index} className="bg-white rounded-2xl border border-gray-200 p-4">
                  <p className="text-gray-700 mb-1">{question}</p>
                  <p className="text-gray-900">{formData.customAnswers[index]}</p>
                </div>
              ))}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
              <p className="text-blue-800">
                {isReturn 
                  ? 'Your information will be shared with the person who lost this item. They will review and contact you to arrange the return.'
                  : 'Your answers will be shared with the finder, who will review and decide whether to accept your claim.'
                }
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="px-6 py-4 bg-white/80 backdrop-blur-sm border-t border-gray-200 space-y-3">
        {step > 1 && (
          <Button variant="outline" fullWidth onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        {step < totalSteps ? (
          <Button
            variant="primary"
            fullWidth
            onClick={() => setStep(step + 1)}
            disabled={step === 2 ? !canProceedStep2 : step === 3 ? !canProceedStep3 : false}
          >
            Next
          </Button>
        ) : (
          <Button variant="primary" fullWidth onClick={handleSubmit}>
            {isReturn ? 'Submit Return Request' : 'Submit Claim'}
          </Button>
        )}
      </div>
    </div>
  );
}