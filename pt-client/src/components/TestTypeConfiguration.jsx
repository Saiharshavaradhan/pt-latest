import React, { useState, useEffect } from "react";

export default function TestTypeConfiguration({ selectedTools, onTestTypeChange }) {
  // State to track tool-specific test type selections
  // Structure: { toolName: { testType: boolean } }
  const [toolTestSelections, setToolTestSelections] = useState({});

  // Define which test types are available for each tool
  const toolTestTypeMapping = {
    "JMeter": ["API", "Web"],
    "Locust": ["API", "Web"],
    "K6": ["API", "Web"],
    "Lighthouse": ["Web"]
  };

  // All possible test types
  const allTestTypes = ["API", "Web"];

  // Initialize tool-specific selections when selected tools change
  useEffect(() => {
    const newSelections = {};
    selectedTools.forEach(tool => {
      if (!newSelections[tool]) {
        newSelections[tool] = {};
      }
      allTestTypes.forEach(testType => {
        newSelections[tool][testType] = toolTestSelections[tool]?.[testType] || false;
      });
    });
    setToolTestSelections(newSelections);
    
    // Call parent callback with aggregated data
    onTestTypeChange(newSelections);
  }, [selectedTools]);

  const handleToolTestTypeChange = (tool, testType) => {
    setToolTestSelections(prev => {
      const newSelections = {
        ...prev,
        [tool]: {
          ...prev[tool],
          [testType]: !prev[tool]?.[testType]
        }
      };
      onTestTypeChange(newSelections);
      return newSelections;
    });
  };

  const isTestTypeApplicable = (tool, testType) => {
    return toolTestTypeMapping[tool]?.includes(testType) || false;
  };

  const getSelectedCount = () => {
    let count = 0;
    Object.values(toolTestSelections).forEach(toolSelections => {
      Object.values(toolSelections).forEach(isSelected => {
        if (isSelected) count++;
      });
    });
    return count;
  };

  if (selectedTools.length === 0) {
    return (
      <div className="mt-8 p-6 bg-gray-50 rounded-lg border">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Test Type Configuration</h3>
        <p className="text-gray-600">Please select at least one testing tool to configure test types.</p>
      </div>
    );
  }

  return (
    <div className="mt-8 p-6 bg-gray-50 rounded-lg border">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Test Type Configuration</h3>
      
      {/* Tabular Form */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse bg-white rounded-lg border border-gray-200">
          <thead>
            <tr className="bg-gray-50">
              <th className="border border-gray-200 px-4 py-3 text-left text-sm font-medium text-gray-700">
                Test Type
              </th>
              {selectedTools.map(tool => (
                <th key={tool} className="border border-gray-200 px-4 py-3 text-center text-sm font-medium text-gray-700">
                  {tool}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allTestTypes.map(testType => (
              <tr key={testType} className="hover:bg-gray-50">
                <td className="border border-gray-200 px-4 py-3 text-sm font-medium text-gray-800">
                  {testType}
                </td>
                {selectedTools.map(tool => {
                  const isApplicable = isTestTypeApplicable(tool, testType);
                  const isSelected = toolTestSelections[tool]?.[testType] || false;
                  
                  return (
                    <td key={`${tool}-${testType}`} className="border border-gray-200 px-4 py-3 text-center">
                      <div className="flex justify-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!isApplicable}
                          onChange={() => isApplicable && handleToolTestTypeChange(tool, testType)}
                          className={`w-4 h-4 rounded border-2 transition-colors ${
                            isApplicable
                              ? isSelected
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-gray-300 text-blue-600 hover:border-blue-400"
                              : "border-gray-200 bg-gray-100 cursor-not-allowed"
                          }`}
                        />
                      </div>
                      {!isApplicable && (
                        <div className="text-xs text-gray-400 mt-1">N/A</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-600 border border-blue-600 rounded"></div>
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border border-gray-300 rounded"></div>
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border border-gray-200 bg-gray-100 rounded"></div>
          <span>Not Applicable</span>
        </div>
      </div>

      {/* Summary */}
      {getSelectedCount() > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="text-sm font-medium text-blue-800 mb-2">Selected Configurations:</h4>
          <div className="space-y-2">
            {Object.entries(toolTestSelections).map(([tool, selections]) => {
              const selectedTypes = Object.entries(selections)
                .filter(([_, isSelected]) => isSelected)
                .map(([testType, _]) => testType);
              
              if (selectedTypes.length === 0) return null;
              
              return (
                <div key={tool} className="flex items-center gap-2">
                  <span className="font-medium text-blue-800">{tool}:</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedTypes.map(testType => (
                      <span
                        key={testType}
                        className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                      >
                        {testType}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
