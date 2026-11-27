import React from 'react';

interface MooseLogoProps {
  className?: string;
  accent?: string;
}

export const MooseLogo: React.FC<MooseLogoProps> = ({
  className = 'w-7 h-7',
  accent = '#D95D41',
}) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left & Right Stylized Moose Antlers forming a boutique crown */}
      <path
        d="M14 14C10.5 13 7.5 10.2 7 6.5C8.5 8.5 10.8 9.2 12.2 8.2C11.2 6.8 11.4 4.8 12.6 3.5C13.1 6.2 14.8 8.8 17 10.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M26 14C29.5 13 32.5 10.2 33 6.5C31.5 8.5 29.2 9.2 27.8 8.2C28.8 6.8 28.6 4.8 27.4 3.5C26.9 6.2 25.2 8.8 23 10.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Vanity Bag Handle Arch */}
      <path
        d="M15.5 16V13.5C15.5 11.2909 17.2909 9.5 19.5 9.5H20.5C22.7091 9.5 24.5 11.2909 24.5 13.5V16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Structured Vanity Bag Silhouette */}
      <rect
        x="8"
        y="16"
        width="24"
        height="18"
        rx="4"
        stroke="currentColor"
        strokeWidth="2"
      />
      {/* Terracotta Boutique Clasp & M Monogram Accent */}
      <path d="M8 21.5H32" stroke="currentColor" strokeWidth="1.5" />
      <rect x="17.5" y="19" width="5" height="5" rx="1.2" fill={accent} />
    </svg>
  );
};
