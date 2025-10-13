import React, { useState } from 'react';

export default function LocustDashboard({ data }) {
  const [activeTab, setActiveTab] = useState('overview');
  
  if (!data || !data.locust) {
    return (
      <div className="p-6 text-center bg-white rounded-lg shadow-md">
        <div className="text-gray-500 text-lg mb-2">No Locust results available</div>
        <p className="text-gray-400">Run a test to see performance metrics</p>
      </div>
    );
  }

  // Find the 'Aggregated' report for overall metrics
  const aggregatedReport = data.locust.find(report => report.Name === 'Aggregated');
  if (!aggregatedReport) {
    return (
      <div className="p-6 text-center bg-white rounded-lg shadow-md">
        <div className="text-gray-500 text-lg mb-2">No aggregated report found</div>
        <p className="text-gray-400">The test data doesn't contain aggregated results</p>
      </div>
    );
  }

  const {
    "Request Count": requestCount,
    "Failure Count": failureCount,
    "Median Response Time": medianResponseTime,
    "Average Response Time": averageResponseTime,
    "Requests/s": requestsPerSecond,
    "Failures/s": failuresPerSecond,
    "Min Response Time": minResponseTime,
    "Max Response Time": maxResponseTime,
  } = aggregatedReport;

  // Calculate success rate
  const successRate = requestCount > 0 
    ? ((requestCount - failureCount) / requestCount * 100).toFixed(2) 
    : 0;

  // Extract percentile data
  const percentiles = Object.entries(aggregatedReport)
    .filter(([key]) => key.endsWith('%'))
    .sort(([a], [b]) => parseFloat(a) - parseFloat(b));

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Load Test Performance Dashboard</h1>
        <p className="opacity-90">Comprehensive overview of your Locust load test results</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200">
        <button
          className={`px-6 py-3 font-medium text-sm ${activeTab === 'overview' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`px-6 py-3 font-medium text-sm ${activeTab === 'percentiles' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('percentiles')}
        >
          Percentiles
        </button>
        <button
          className={`px-6 py-3 font-medium text-sm ${activeTab === 'details' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('details')}
        >
          Details
        </button>
      </div>

      <div className="p-6">
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-blue-700">Total Requests</p>
                <h3 className="text-2xl font-bold text-blue-900 mt-1">{requestCount.toLocaleString()}</h3>
              </div>
              <div className="bg-blue-100 p-2 rounded-md">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center">
              <svg className="w-4 h-4 text-green-500 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span className="text-sm text-green-500">{requestsPerSecond.toFixed(2)} req/s</span>
            </div>
          </div>

          <div className="bg-red-50 p-4 rounded-lg border border-red-100">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-red-700">Failures</p>
                <h3 className="text-2xl font-bold text-red-900 mt-1">{failureCount.toLocaleString()}</h3>
              </div>
              <div className="bg-red-100 p-2 rounded-md">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
            <div className="mt-2">
              <span className="text-sm text-red-500">{failuresPerSecond.toFixed(2)} failures/s</span>
            </div>
          </div>

          <div className="bg-green-50 p-4 rounded-lg border border-green-100">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-green-700">Success Rate</p>
                <h3 className="text-2xl font-bold text-green-900 mt-1">{successRate}%</h3>
              </div>
              <div className="bg-green-100 p-2 rounded-md">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center">
              <span className="text-sm text-green-500">{requestCount - failureCount} successful requests</span>
            </div>
          </div>

          <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-purple-700">Avg Response Time</p>
                <h3 className="text-2xl font-bold text-purple-900 mt-1">{averageResponseTime.toFixed(2)} ms</h3>
              </div>
              <div className="bg-purple-100 p-2 rounded-md">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-2 flex items-center">
              <span className="text-sm text-purple-500">Median: {medianResponseTime} ms</span>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Performance Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-700 mb-3">Response Time Distribution</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Min</span>
                    <span className="text-sm font-medium">{minResponseTime} ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Max</span>
                    <span className="text-sm font-medium">{maxResponseTime} ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Median</span>
                    <span className="text-sm font-medium">{medianResponseTime} ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Average</span>
                    <span className="text-sm font-medium">{averageResponseTime.toFixed(2)} ms</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-700 mb-3">Key Percentiles</h4>
                <div className="space-y-2">
                  {percentiles.filter(([key]) => ['50%', '90%', '95%', '99%'].includes(key))
                    .map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="text-sm text-gray-600">{key}</span>
                        <span className="text-sm font-medium">{value} ms</span>
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'percentiles' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Response Time Percentiles</h3>
            <div className="bg-gray-50 rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Percentile</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Response Time (ms)</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Interpretation</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {percentiles.map(([key, value]) => (
                    <tr key={key} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{key}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{value} ms</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                        {key === '50%' ? 'Median response time' :
                         key === '90%' ? '90% of requests were faster' :
                         key === '95%' ? '95% of requests were faster' :
                         key === '99%' ? '99% of requests were faster' :
                         `${key} of requests were faster`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'details' && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Detailed Metrics</h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <pre className="text-sm text-gray-700 overflow-auto">
                {JSON.stringify(aggregatedReport, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}