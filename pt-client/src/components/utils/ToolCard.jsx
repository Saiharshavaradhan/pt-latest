import React from "react";
import { FiActivity } from "react-icons/fi"; 

export default function ToolCard({ title, description, tags, icon: Icon, checked, onToggle }) {
  return (
    <div
      onClick={onToggle}
      className={`p-4 border rounded-xl shadow-sm cursor-pointer transition 
        ${checked ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white hover:shadow-md"}`}
    >
      {/* Header: Icon + Title */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {Icon ? (
            <Icon className="text-gray-600 w-5 h-5" />
          ) : (
            <FiActivity className="text-gray-600 w-5 h-5" />
          )}
          <h2 className="font-semibold text-gray-800">{title}</h2>
        </div>

        {/* Checkbox */}
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          onClick={(e) => e.stopPropagation()} // avoid double trigger
          className="w-4 h-4 cursor-pointer"
        />
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 mb-3">{description}</p>

      {/* Tags */}
      <div className="flex flex-wrap gap-2">
        {tags.map((tag, idx) => (
          <span
            key={idx}
            className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-md"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
