import React, { useState } from 'react';
import { ArrowLeft, Upload, Plus, X } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { StepIndicator } from './ui/StepIndicator';

interface CreateFoundScreenProps {
  onCancel: () => void;
  onSubmit: (item: any) => void;
}

const categories = ['Phone', 'Wallet', 'ID', 'Keys', 'Bag', 'Notebook', 'Clothing', 'Others'];
const locations = ['Library', 'Cafeteria', 'Building A', 'Building B', 'Gym', 'Parking Lot', 'Other'];

export function CreateFoundScreen({ onCancel, onSubmit }: CreateFoundScreenProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    photos: [] as string[],
    category: '',
    title: '',
    description: '',
    location: '',
    locationNote: '',
    dateTime: '',
    handedToOffice: false,
    customQuestions: [''] as string[],
  });

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const urls = files.map(file => URL.createObjectURL(file));
    setFormData({ ...formData, photos: [...formData.photos, ...urls].slice(0, 5) });
  };

  const removePhoto = (index: number) => {
    setFormData({
      ...formData,
      photos: formData.photos.filter((_, i) => i !== index),
    });
  };

  const addCustomQuestion = () => {
    if (formData.customQuestions.length < 3) {
      setFormData({
        ...formData,
        customQuestions: [...formData.customQuestions, ''],
      });
    }
  };

  const updateCustomQuestion = (index: number, value: string) => {
    const updated = [...formData.customQuestions];
    updated[index] = value;
    setFormData({ ...formData, customQuestions: updated });
  };

  const removeCustomQuestion = (index: number) => {
    setFormData({
      ...formData,
      customQuestions: formData.customQuestions.filter((_, i) => i !== index),
    });
  };

  const canProceedStep1 = formData.photos.length > 0 && formData.category && formData.title && formData.description;
  const canProceedStep2 = formData.dateTime && formData.location;

  const handleSubmit = () => {
    onSubmit({
      type: 'found',
      status: 'Open',
      ...formData,
      customQuestions: formData.customQuestions.filter(q => q.trim()),
    });
  };

  return (
    <div className="min-h-full bg-gradient-to-b from-green-50/30 to-white flex flex-col">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onCancel}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-gray-900">Report Found Item</h2>
          <div className="w-6" />
        </div>
        <div className="w-full">
          <StepIndicator currentStep={step} totalSteps={3} />
        </div>
      </div>

      <div className="flex-1 px-6 py-6 overflow-y-auto">
        {/* Step 1: Details */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Item Details</h3>
              <p className="text-gray-600">
                Add photos and describe what you found
              </p>
            </div>

            {/* Photos */}
            <div>
              <label className="block text-gray-700 mb-3">
                Photos (up to 5)
              </label>
              <div className="grid grid-cols-3 gap-3">
                {formData.photos.map((photo, index) => (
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
                {formData.photos.length < 5 && (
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

            {/* Category */}
            <div>
              <label className="block text-gray-700 mb-2">Category</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFormData({ ...formData, category: cat })}
                    className={`px-4 py-2 rounded-full transition-all ${
                      formData.category === cat
                        ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <Input
              label="Item Name"
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Black Leather Wallet"
            />

            {/* Description */}
            <div>
              <label className="block text-gray-700 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the item in detail..."
                rows={4}
                className="w-full px-4 py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
        )}

        {/* Step 2: When and Where */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">When & Where</h3>
              <p className="text-gray-600">Tell us when and where you found it</p>
            </div>

            {/* Date and Time */}
            <Input
              label="Date & Time Found"
              type="datetime-local"
              value={formData.dateTime}
              onChange={(e) => setFormData({ ...formData, dateTime: e.target.value })}
            />

            {/* Location */}
            <div>
              <label className="block text-gray-700 mb-2">Location</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {locations.map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setFormData({ ...formData, location: loc })}
                    className={`px-4 py-2 rounded-full transition-all ${
                      formData.location === loc
                        ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
              <Input
                type="text"
                value={formData.locationNote}
                onChange={(e) => setFormData({ ...formData, locationNote: e.target.value })}
                placeholder="Additional location details (optional)"
              />
            </div>
          </div>
        )}

        {/* Step 3: Handover & Verification */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Handover & Verification</h3>
              <p className="text-gray-600">Help verify the rightful owner</p>
            </div>

            {/* Handed to office */}
            <div className="bg-green-50/50 border border-green-200 rounded-2xl p-4">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.handedToOffice}
                  onChange={(e) => setFormData({ ...formData, handedToOffice: e.target.checked })}
                  className="mt-1 w-5 h-5 text-green-600 rounded border-gray-300 focus:ring-green-500"
                />
                <div>
                  <p className="text-gray-900">Item handed to office</p>
                  <p className="text-gray-600">
                    Check this if you've already given the item to the campus office
                  </p>
                </div>
              </label>
            </div>

            {/* Custom Verification Questions */}
            <div>
              <label className="block text-gray-700 mb-2">
                Custom Verification Questions (Optional)
              </label>
              <p className="text-gray-600 mb-4">
                Add questions to help verify the true owner (e.g., "What color is the keychain?")
              </p>
              <div className="space-y-3">
                {formData.customQuestions.map((question, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => updateCustomQuestion(index, e.target.value)}
                      placeholder={`Question ${index + 1}`}
                      className="flex-1 px-4 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <button
                      onClick={() => removeCustomQuestion(index)}
                      className="w-10 h-10 text-red-600 hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                {formData.customQuestions.length < 3 && (
                  <button
                    onClick={addCustomQuestion}
                    className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-600 hover:border-green-500 hover:text-green-600 transition-colors flex items-center justify-center space-x-2"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add Question</span>
                  </button>
                )}
              </div>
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
        {step < 3 ? (
          <Button
            variant="primary"
            fullWidth
            onClick={() => setStep(step + 1)}
            disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
          >
            Next
          </Button>
        ) : (
          <Button variant="primary" fullWidth onClick={handleSubmit}>
            Publish Found Item
          </Button>
        )}
      </div>
    </div>
  );
}