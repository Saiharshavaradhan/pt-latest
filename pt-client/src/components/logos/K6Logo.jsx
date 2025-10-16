import React from "react";

export default function K6Logo({ className = "w-6 h-6", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Simple, Clean K6 Logo */}
      <defs>
        <linearGradient id="k6Bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      
      {/* Main background */}
      <circle
        cx="12"
        cy="12"
        r="11"
        fill="url(#k6Bg)"
        stroke="#D97706"
        strokeWidth="1"
      />
      
      {/* Simple performance arrows */}
      <g transform="translate(12, 12)">
        {/* Central circle */}
        <circle
          cx="0"
          cy="0"
          r="4"
          fill="#FFFFFF"
          stroke="#D97706"
          strokeWidth="0.5"
        />
        
        {/* Performance arrows */}
        <g fill="#D97706">
          <path d="M0 -6 L-1 -4 L1 -4 Z" />
          <path d="M6 0 L4 -1 L4 1 Z" />
          <path d="M0 6 L-1 4 L1 4 Z" />
          <path d="M-6 0 L-4 -1 L-4 1 Z" />
        </g>
        
        {/* Central dot */}
        <circle cx="0" cy="0" r="1.5" fill="#D97706" />
      </g>
    </svg>
  );
}
