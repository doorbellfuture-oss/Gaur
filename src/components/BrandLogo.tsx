import React from 'react';

interface BrandLogoMarkProps {
  className?: string;
}

export const BrandLogoMark: React.FC<BrandLogoMarkProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="12" fill="#0A1628" />
    <path
      d="M18 48V28C18 20.268 24.268 14 32 14C39.732 14 46 20.268 46 28V48"
      stroke="#D4AF37"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M13 48H51" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
    <path
      d="M25.5 37C25.5 33.41 28.41 30.5 32 30.5C35.59 30.5 38.5 33.41 38.5 37V38.5H25.5V37Z"
      stroke="#E5C76B"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M32 27.5V30.5" stroke="#E5C76B" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="32" cy="41.8" r="2" fill="#E5C76B" />
  </svg>
);
