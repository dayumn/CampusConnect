import React from 'react';

interface StatusBadgeProps {
  status: 'lost' | 'found';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = {
    lost: 'bg-red-100 text-red-700',
    found: 'bg-green-100 text-green-700',
  };

  const icons = {
    lost: '🔴',
    found: '🟢',
  };

  return (
    <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full ${styles[status]}`}>
      <span>{icons[status]}</span>
      <span className="capitalize">{status}</span>
    </span>
  );
}
