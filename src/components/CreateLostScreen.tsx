import React, { useState } from 'react';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { StepIndicator } from './ui/StepIndicator';

interface CreateLostScreenProps {
  onCancel: () => void;
  onSubmit: (item: any) => void;
}

const categories = ['Phone', 'Wallet', 'ID', 'Keys', 'Bag', 'Notebook', 'Clothing', 'Others'];
const locations = ['Library', 'Cafeteria', 'Building A', 'Building B', 'Gym', 'Parking Lot', 'Other'];

export function CreateLostScreen({ onCancel, onSubmit }: CreateLostScreenProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    photos: [] as string[],
    category: '',
    title: '',
    description: '',
    location: '',
    locationNote: '',
    dateTime: '',
    distinctiveCharacteristics: '',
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

  const canProceedStep1 = formData.category && formData.title && formData.description;
  const canProceedStep2 = formData.dateTime && formData.location;
  const canProceedStep3 = formData.distinctiveCharacteristics.trim().length > 0;

  const handleSubmit = () => {
    onSubmit({
      type: 'lost',
      status: 'Open',
      ...formData,
    });
  };

  return (
    <div className="min-h-full bg-gradient-to-b from-red-50/30 to-white flex flex-col">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onCancel}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-gray-900">Report Lost Item</h2>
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
                Describe what you lost
              </p>
            </div>

            {/* Photos */}
            <div>
              <label className="block text-gray-700 mb-3">
                Photos (optional, up to 5)
              </label>
              <p className="text-gray-600 mb-3">
                If you have photos of the item from before you lost it
              </p>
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
                        ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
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
              placeholder="e.g., iPhone 13 with Purple Case"
            />

            {/* Description */}
            <div>
              <label className="block text-gray-700 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the item in detail..."
                rows={4}
                className="w-full px-4 py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
        )}

        {/* Step 2: Last Seen */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Last Seen</h3>
              <p className="text-gray-600">When and where did you last see it?</p>
            </div>

            {/* Date and Time */}
            <Input
              label="Last Seen Date & Time"
              type="datetime-local"
              value={formData.dateTime}
              onChange={(e) => setFormData({ ...formData, dateTime: e.target.value })}
            />

            {/* Location */}
            <div>
              <label className="block text-gray-700 mb-2">Last Seen Location</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {locations.map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setFormData({ ...formData, location: loc })}
                    className={`px-4 py-2 rounded-full transition-all ${
                      formData.location === loc
                        ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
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

        {/* Step 3: Distinctive Characteristics */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-gray-900 mb-2">Distinctive Characteristics</h3>
              <p className="text-gray-600">
                Provide unique details to help verify ownership
              </p>
            </div>

            <div className="bg-red-50/50 border border-red-200 rounded-2xl p-4 mb-4">
              <p className="text-red-800 mb-2">
                <span className="inline-block mr-1">💡</span>
                <strong>Examples:</strong>
              </p>
              <ul className="text-red-700 space-y-1 ml-6 list-disc">
                <li>Stickers, scratches, or engravings</li>
                <li>Unique accessories (keychain color, phone case design)</li>
                <li>Contents (specific cards, items in bag)</li>
                <li>Brand names or serial numbers</li>
              </ul>
            </div>

            <div>
              <label className="block text-gray-700 mb-2">
                Distinctive Features <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.distinctiveCharacteristics}
                onChange={(e) => setFormData({ ...formData, distinctiveCharacteristics: e.target.value })}
                placeholder="e.g., Purple case with a flower sticker on the back. Small crack on upper right corner of screen protector."
                rows={5}
                className="w-full px-4 py-3 bg-gray-100 rounded-2xl border-0 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <p className="mt-2 text-gray-600">
                These details help verify that someone claiming to have found your item is genuine.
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
          <Button
            variant="primary"
            fullWidth
            onClick={handleSubmit}
            disabled={!canProceedStep3}
          >
            Publish Lost Item
          </Button>
        )}
      </div>
    </div>
  );
}