import React from "react";

export default function ThinkPalmLogo({ size = "medium", className = "" }) {
  const sizes = {
    small: { width: 20, height: 20 },
    medium: { width: 32, height: 32 },
    large: { width: 40, height: 40 }
  };

  const { width, height } = sizes[size] || sizes.medium;

  // Fallback to CSS-based logo if SVG doesn't work
  if (size === "small") {
    return (
      <div className={`relative ${className}`} style={{ width, height }}>
        {/* CSS-based ThinkPalm logo for small size */}
        <div className="absolute inset-0 flex items-center justify-center">
          {/* Blue wave shape */}
          <div className="absolute left-1 top-2 w-3 h-2 bg-gradient-to-br from-blue-400 to-blue-600 rounded-tl-lg rounded-br-lg transform rotate-12"></div>
          {/* Yellow wave shape */}
          <div className="absolute right-1 top-1 w-2 h-1.5 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-tr-lg rounded-bl-lg transform -rotate-12"></div>
          {/* Small yellow circle */}
          <div className="absolute top-0 right-1 w-1 h-1 bg-yellow-400 rounded-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`} style={{ width, height }}>
      <svg
        width={width}
        height={height}
        viewBox="0 0 32 32"
        className="absolute inset-0"
      >
        <defs>
          <linearGradient id={`blueGradient-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>
          <linearGradient id={`yellowGradient-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FCD34D" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        
        {/* Blue wave shape - simplified */}
        <path
          d="M6 20 Q10 12 16 16 Q20 18 24 14 Q26 16 24 20 Q22 22 20 20 Q18 18 16 20 Q14 22 12 20 Q10 18 8 20 Z"
          fill={`url(#blueGradient-${size})`}
        />
        
        {/* Yellow/orange wave shape - simplified */}
        <path
          d="M16 16 Q20 10 26 14 Q28 16 26 18 Q24 20 22 18 Q20 16 18 18 Q16 20 16 16 Z"
          fill={`url(#yellowGradient-${size})`}
        />
        
        {/* Three yellow circles */}
        <circle cx="22" cy="6" r="1.5" fill="#FCD34D" />
        <circle cx="25" cy="5" r="1" fill="#FCD34D" />
        <circle cx="27" cy="4" r="0.5" fill="#FCD34D" />
      </svg>
    </div>
  );
}
