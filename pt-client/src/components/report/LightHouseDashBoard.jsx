import React from 'react';

// Utility functions
const formatScore = (score) => (score * 100).toFixed(0);

const getFillColor = (score) => {
  if (score < 0.5) return '#ff4e42'; // Red
  if (score < 0.9) return '#ffa400'; // Orange
  return '#00b067'; // Green
};

const getStatusColor = (metric, value) => {
  if (value === null) return 'gray';
  
  switch (metric) {
    case 'lcp':
      return value > 4000 ? 'red' : value > 2500 ? 'orange' : 'green';
    case 'fcp':
      return value > 3000 ? 'red' : value > 1800 ? 'orange' : 'green';
    case 'cls':
      return value > 0.25 ? 'red' : value > 0.1 ? 'orange' : 'green';
    case 'tbt':
      return value > 600 ? 'red' : value > 200 ? 'orange' : 'green';
    case 'speed_index':
      return value > 5800 ? 'red' : value > 3400 ? 'orange' : 'green';
    case 'tti':
      return value > 7300 ? 'red' : value > 3900 ? 'orange' : 'green';
    default:
      return 'gray';
  }
};

const getStatusLabel = (metric, value) => {
  if (value === null) return 'N/A';
  
  const color = getStatusColor(metric, value);
  return color === 'green' ? 'Good' : color === 'orange' ? 'Needs Improvement' : 'Poor';
};

const getUnit = (metric) => {
  switch (metric) {
    case 'cls':
      return '';
    default:
      return 'ms';
  }
};

const metricTitles = {
  lcp: 'Largest Contentful Paint',
  fcp: 'First Contentful Paint',
  cls: 'Cumulative Layout Shift',
  tbt: 'Total Blocking Time',
  speed_index: 'Speed Index',
  tti: 'Time to Interactive'
};

export default function LightHouseDashboard({ currResults }) {
  if (!currResults || !currResults.lighthouse) {
    return <div className="p-4 text-center text-gray-500">No Lighthouse results available.</div>;
  }

  const { scores, core_web_vitals } = currResults.lighthouse;
  const performanceScore = scores.performance !== null ? scores.performance : 0;
  const scorePercentage = formatScore(performanceScore);
  const ringColor = getFillColor(performanceScore);

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
      <h3 className="text-xl font-bold mb-2 text-gray-800">Performance Report</h3>
      <p className="text-gray-600 mb-6 text-sm">
        Lighthouse analysis of core web performance metrics
      </p>

      {/* Lighthouse Performance Score Section */}
      <div className="mb-8 flex flex-col items-center">
        <h4 className="text-md font-medium mb-3 text-gray-700">Overall Performance Score</h4>
        <div className="relative w-40 h-40 mb-3">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              className="text-gray-100"
              strokeWidth="10"
              stroke="currentColor"
              fill="transparent"
              r="45"
              cx="50"
              cy="50"
            />
            {/* Progress circle */}
            <circle
              strokeWidth="10"
              strokeDasharray={2 * Math.PI * 45}
              strokeDashoffset={(2 * Math.PI * 45) - (2 * Math.PI * 45) * (performanceScore)}
              strokeLinecap="round"
              stroke={ringColor}
              fill="transparent"
              r="45"
              cx="50"
              cy="50"
              style={{ transition: 'stroke-dashoffset 0.35s' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className="text-3xl font-bold" style={{ color: ringColor }}>
              {scorePercentage}
            </span>
            <span className="text-xs text-gray-500">out of 100</span>
          </div>
        </div>
        <div className={`text-sm font-medium px-3 py-1 rounded-full ${performanceScore >= 0.9 ? 'bg-green-100 text-green-800' : performanceScore >= 0.5 ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'}`}>
          {performanceScore >= 0.9 ? 'Good' : performanceScore >= 0.5 ? 'Needs Improvement' : 'Poor'}
        </div>
      </div>

      <hr className="my-6 border-gray-200" />

      {/* Core Web Vitals Section */}
      <div>
        <h4 className="text-lg font-semibold mb-4 text-gray-800">Core Web Vitals</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {Object.entries(core_web_vitals).map(([key, value]) => {
            const statusColor = getStatusColor(key, value);
            const statusClass = statusColor === 'green' ? 'bg-green-100 text-green-800' : 
                              statusColor === 'orange' ? 'bg-orange-100 text-orange-800' : 
                              statusColor === 'red' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800';
            
            return (
              <div key={key} className="p-3 border border-gray-200 rounded-md bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex justify-between items-start mb-1">
                  <span className="text-sm font-medium text-gray-700 capitalize">
                    {key.replace(/_/g, ' ')}
                  </span>
                  <div className="flex flex-col items-end">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusClass}`}>
                      {getStatusLabel(key, value)}
                    </span>
                    <span className="text-xs text-gray-500 mt-1">
                      {value !== null ? `${value.toFixed(2)}${getUnit(key)}` : 'N/A'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {metricTitles[key]}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}