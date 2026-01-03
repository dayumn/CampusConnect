import React from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

interface FilterBarProps {
  filters: {
    category: string;
    location: string;
    status: string;
  };
  onFilterChange: (key: string, value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
}

const categories = ['All', 'Phone', 'Wallet', 'ID', 'Keys', 'Bag', 'Notebook', 'Clothing', 'Others'];
const locations = ['All', 'Library', 'Cafeteria', 'Building A', 'Building B', 'Gym', 'Parking Lot'];
const statuses = ['All', 'Open', 'Resolved'];

export function FilterBar({ filters, onFilterChange, showFilters, onToggleFilters }: FilterBarProps) {
  const activeFilterCount = [filters.category, filters.location, filters.status].filter(
    (v, i) => v !== ['All', 'All', 'Open'][i]
  ).length;

  return (
    <div>
      {/* Filter Toggle Button */}
      <button
        onClick={onToggleFilters}
        className="flex items-center space-x-2 text-gray-700 hover:text-indigo-600 transition-colors"
      >
        <SlidersHorizontal className="w-5 h-5" />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className="bg-indigo-500 text-white text-xs px-2 py-0.5 rounded-full">
            {activeFilterCount}
          </span>
        )}
      </button>

      {/* Filter Panel */}
      {showFilters && (
        <div className="mt-4 bg-white rounded-2xl border border-gray-200 p-4 space-y-4">
          {/* Category Filter */}
          <div>
            <label className="block text-gray-700 mb-2">Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => onFilterChange('category', category)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                    filters.category === category
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Location Filter */}
          <div>
            <label className="block text-gray-700 mb-2">Location</label>
            <div className="flex flex-wrap gap-2">
              {locations.map((location) => (
                <button
                  key={location}
                  onClick={() => onFilterChange('location', location)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                    filters.location === location
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {location}
                </button>
              ))}
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-gray-700 mb-2">Status</label>
            <div className="flex flex-wrap gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  onClick={() => onFilterChange('status', status)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                    filters.status === status
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Clear Filters */}
          {activeFilterCount > 0 && (
            <button
              onClick={() => {
                onFilterChange('category', 'All');
                onFilterChange('location', 'All');
                onFilterChange('status', 'Open');
              }}
              className="w-full py-2 text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
