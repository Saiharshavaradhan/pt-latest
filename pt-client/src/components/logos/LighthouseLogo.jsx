import React from "react";

export default function LighthouseLogo({ className = "w-6 h-6", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Simple, Clean Lighthouse Logo */}
      <defs>
        <linearGradient id="lighthouseBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
      </defs>
      
      {/* Main background */}
      <circle
        cx="12"
        cy="12"
        r="11"
        fill="url(#lighthouseBg)"
        stroke="#1E40AF"
        strokeWidth="1"
      />
      
      {/* Simple lighthouse rays */}
      <g transform="translate(12, 12)">
        {/* Central circle */}
        <circle
          cx="0"
          cy="0"
          r="4"
          fill="#FFFFFF"
          stroke="#1E40AF"
          strokeWidth="0.5"
        />
        
        {/* Lighthouse rays */}
        <g stroke="#FFFFFF" strokeWidth="1.5" opacity="0.8">
          <line x1="0" y1="-4" x2="0" y2="-7" />
          <line x1="4" y1="0" x2="7" y2="0" />
          <line x1="0" y1="4" x2="0" y2="7" />
          <line x1="-4" y1="0" x2="-7" y2="0" />
          <line x1="2.8" y1="-2.8" x2="5" y2="-5" />
          <line x1="2.8" y1="2.8" x2="5" y2="5" />
          <line x1="-2.8" y1="2.8" x2="-5" y2="5" />
          <line x1="-2.8" y1="-2.8" x2="-5" y2="-5" />
        </g>
        
        {/* Central dot */}
        <circle cx="0" cy="0" r="1.5" fill="#1E40AF" />
      </g>
    </svg>
  );
}
