import React from "react";

export default function LocustLogo({ className = "w-6 h-6", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Simple, Clean Locust Logo */}
      <defs>
        <linearGradient id="locustBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      
      {/* Main background */}
      <circle
        cx="12"
        cy="12"
        r="11"
        fill="url(#locustBg)"
        stroke="#047857"
        strokeWidth="1"
      />
      
      {/* Simple network nodes */}
      <g transform="translate(12, 12)">
        {/* Central hub */}
        <circle
          cx="0"
          cy="0"
          r="3"
          fill="#FFFFFF"
          stroke="#047857"
          strokeWidth="0.5"
        />
        
        {/* Network nodes */}
        <circle cx="0" cy="-5" r="1.5" fill="#FFFFFF" stroke="#047857" strokeWidth="0.5" />
        <circle cx="4.3" cy="-2.5" r="1.5" fill="#FFFFFF" stroke="#047857" strokeWidth="0.5" />
        <circle cx="4.3" cy="2.5" r="1.5" fill="#FFFFFF" stroke="#047857" strokeWidth="0.5" />
        <circle cx="0" cy="5" r="1.5" fill="#FFFFFF" stroke="#047857" strokeWidth="0.5" />
        <circle cx="-4.3" cy="2.5" r="1.5" fill="#FFFFFF" stroke="#047857" strokeWidth="0.5" />
        <circle cx="-4.3" cy="-2.5" r="1.5" fill="#FFFFFF" stroke="#047857" strokeWidth="0.5" />
        
        {/* Connection lines */}
        <path
          d="M0 0 L0 -5 M0 0 L4.3 -2.5 M0 0 L4.3 2.5 M0 0 L0 5 M0 0 L-4.3 2.5 M0 0 L-4.3 -2.5"
          stroke="#FFFFFF"
          strokeWidth="1"
          opacity="0.8"
        />
      </g>
    </svg>
  );
}
