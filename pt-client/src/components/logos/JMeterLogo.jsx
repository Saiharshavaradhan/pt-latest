import React from "react";

export default function JMeterLogo({ className = "w-6 h-6", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Simple, Clean JMeter Logo */}
      <defs>
        <linearGradient id="jmeterBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
      </defs>
      
      {/* Main background */}
      <circle
        cx="12"
        cy="12"
        r="11"
        fill="url(#jmeterBg)"
        stroke="#1E40AF"
        strokeWidth="1"
      />
      
      {/* Simple gear icon */}
      <g transform="translate(12, 12)">
        {/* Outer gear ring */}
        <circle
          cx="0"
          cy="0"
          r="6"
          fill="#FFFFFF"
          stroke="#1E40AF"
          strokeWidth="0.5"
        />
        
        {/* Inner circle */}
        <circle
          cx="0"
          cy="0"
          r="3"
          fill="#1E40AF"
        />
        
        {/* Simple gear teeth */}
        <rect x="-0.5" y="-7" width="1" height="2" fill="#FFFFFF" />
        <rect x="-0.5" y="5" width="1" height="2" fill="#FFFFFF" />
        <rect x="-7" y="-0.5" width="2" height="1" fill="#FFFFFF" />
        <rect x="5" y="-0.5" width="2" height="1" fill="#FFFFFF" />
      </g>
    </svg>
  );
}
