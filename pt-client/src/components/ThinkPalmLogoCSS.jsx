import React from "react";

export default function ThinkPalmLogoCSS({ size = "medium", className = "" }) {
  const sizes = {
    small: { container: "w-5 h-5", wave1: "w-3 h-2", wave2: "w-2 h-1.5", circle: "w-1 h-1" },
    medium: { container: "w-8 h-8", wave1: "w-5 h-3", wave2: "w-3 h-2", circle: "w-1.5 h-1.5" },
    large: { container: "w-10 h-10", wave1: "w-6 h-4", wave2: "w-4 h-3", circle: "w-2 h-2" }
  };

  const sizeClasses = sizes[size] || sizes.medium;

  return (
    <div className={`relative ${className} ${sizeClasses.container}`}>
      {/* Blue wave shape */}
      <div className={`absolute left-1 top-2 ${sizeClasses.wave1} bg-gradient-to-br from-blue-400 to-blue-600 rounded-tl-lg rounded-br-lg transform rotate-12`}></div>
      
      {/* Yellow/orange wave shape */}
      <div className={`absolute right-1 top-1 ${sizeClasses.wave2} bg-gradient-to-br from-yellow-400 to-orange-500 rounded-tr-lg rounded-bl-lg transform -rotate-12`}></div>
      
      {/* Three yellow circles */}
      <div className={`absolute top-0 right-2 ${sizeClasses.circle} bg-yellow-400 rounded-full`}></div>
      <div className={`absolute top-0 right-3 w-1 h-1 bg-yellow-400 rounded-full`}></div>
      <div className={`absolute top-0 right-4 w-0.5 h-0.5 bg-yellow-400 rounded-full`}></div>
    </div>
  );
}

