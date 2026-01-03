import React, { useState } from 'react';
import { ArrowLeft, Upload } from 'lucide-react';
import { Item } from '../App';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface ReportFoundScreenProps {
  onCancel: () => void;
  onSubmit: (item: Omit<Item, 'id' | 'postedBy'>) => void;
}

export function ReportFoundScreen({ onCancel, onSubmit }: ReportFoundScreenProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [imagePreview, setImagePreview] = useState<string>('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview) {
      alert('Please upload an image of the found item');
      return;
    }
    onSubmit({
      name,
      category,
      description,
      location,
      date,
      status: 'found',
      image: imagePreview,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/30 to-white">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm px-6 py-4 flex items-center space-x-4 sticky top-0 z-10">
        <button
          onClick={onCancel}
          className="text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-gray-900">Report Found Item</h2>
      </div>

      <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
        {/* Image Upload - Required */}
        <div>
          <label className="block text-gray-900 mb-2">
            Upload Image <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            {imagePreview ? (
              <div className="relative aspect-video bg-gray-100 rounded-3xl overflow-hidden">
                <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImagePreview('')}
                  className="absolute top-3 right-3 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors"
                >
                  ✕
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center aspect-video bg-gray-100 border-2 border-dashed border-gray-300 rounded-3xl cursor-pointer hover:bg-gray-50 transition-colors">
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-gray-600">Click to upload</span>
                <span className="text-gray-500 mt-1">Required for found items</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Item Name */}
        <Input
          label="Item Name"
          placeholder="e.g., Black Leather Wallet"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        {/* Category */}
        <div>
          <label className="block text-gray-900 mb-2">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-4 py-3.5 bg-gray-100 border-0 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Select a category</option>
            <option value="ID">ID / Documents</option>
            <option value="Wallet">Wallet</option>
            <option value="Phone">Phone</option>
            <option value="Keys">Keys</option>
            <option value="Bag">Bag / Backpack</option>
            <option value="Electronics">Electronics</option>
            <option value="Clothing">Clothing</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-gray-900 mb-2">Description</label>
          <textarea
            placeholder="Describe the item in detail..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="w-full px-4 py-3.5 bg-gray-100 border-0 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            required
          />
        </div>

        {/* Found Location */}
        <Input
          label="Found Location"
          placeholder="e.g., Library - 2nd Floor"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
        />

        {/* Date Found */}
        <Input
          label="Date Found"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        {/* Submit Button */}
        <div className="pt-4">
          <Button type="submit" variant="primary" fullWidth>
            Post Found Item
          </Button>
        </div>
      </form>
    </div>
  );
}