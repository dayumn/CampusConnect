import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 32, className = '' }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Magnifying Glass Circle */}
      <circle
        cx="40"
        cy="40"
        r="30"
        stroke="currentColor"
        strokeWidth="6"
        fill="none"
      />
      
      {/* School Building Inside */}
      <g transform="translate(25, 28)">
        {/* Main building */}
        <rect x="5" y="8" width="20" height="16" fill="currentColor" />
        
        {/* Roof */}
        <path d="M 3 8 L 15 2 L 27 8 Z" fill="currentColor" />
        
        {/* Door */}
        <rect x="12" y="16" width="6" height="8" fill="white" />
        
        {/* Windows */}
        <rect x="8" y="12" width="4" height="3" fill="white" />
        <rect x="18" y="12" width="4" height="3" fill="white" />
      </g>
      
      {/* Magnifying Glass Handle */}
      <line
        x1="62"
        y1="62"
        x2="85"
        y2="85"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}
