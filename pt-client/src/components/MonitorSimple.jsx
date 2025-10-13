import React, { useState, useEffect } from "react";

export default function MonitorSimple({ selectedTools = [], monitorData = [], setMonitorData, loading = false, currResults = {}, setCurrResults, activeRunNumber = "", setActiveRunNumber }) {
  console.log('Dashboard component rendering with props:', { selectedTools, monitorData, loading, currResults, activeRunNumber });
  
  // Early return for debugging
  if (!selectedTools && !monitorData && !currResults) {
    return (
      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">🚀 Performance Dashboard</h2>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800">Dashboard component is loading...</p>
          <p className="text-sm text-blue-600 mt-2">Props received: {JSON.stringify({ selectedTools, monitorData, loading, currResults, activeRunNumber })}</p>
        </div>
      </div>
    );
  }

  // Filter states
  const [testRunNumber, setTestRunNumber] = useState(activeRunNumber || "");
  const [selectedEndpoint, setSelectedEndpoint] = useState("all");
  const [dateRange, setDateRange] = useState("last24h");
  const [selectedToolsFilter, setSelectedToolsFilter] = useState([]);
  const [filteredData, setFilteredData] = useState(null);

  // Mock data for different test runs and endpoints
  const mockTestRuns = [
    { id: "1", timestamp: "2024-01-15T10:30:00Z", endpoints: ["https://www.youtube.com", "https://www.google.com"] },
    { id: "2", timestamp: "2024-01-15T14:20:00Z", endpoints: ["https://www.youtube.com", "https://www.github.com"] },
    { id: "3", timestamp: "2024-01-15T16:45:00Z", endpoints: ["https://www.stackoverflow.com"] }
  ];

  const mockEndpoints = [
    "https://www.youtube.com",
    "https://www.google.com", 
    "https://www.github.com",
    "https://www.stackoverflow.com"
  ];

  // Apply filters
  useEffect(() => {
    // Simulate filtering based on selected criteria
    const filtered = {
      testRunNumber,
      selectedEndpoint,
      dateRange,
      selectedTools: selectedToolsFilter,
      data: {
        systemMetrics: { cpu: 45, memory: 60, network: 25, disk: 15 },
        appMetrics: { responseTime: 250, throughput: 800, errorRate: 0.5 },
        lighthouse: { lcp: 2940, fid: 50, cls: 0.028, tti: 6069, speedIndex: 2418 }
      }
    };
    setFilteredData(filtered);
  }, [testRunNumber, selectedEndpoint, dateRange, selectedToolsFilter]);

  const handleLoadTestRun = () => {
    if (!testRunNumber) {
      alert("Please enter a test run number");
      return;
    }
    // Simulate loading test run data
    console.log(`Loading test run: ${testRunNumber}`);
    setActiveRunNumber && setActiveRunNumber(testRunNumber);
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">🚀 Performance Monitoring Dashboard</h2>
      
      {/* Test Banner */}
      <div className="mb-4 p-4 bg-red-200 border-2 border-red-400 rounded-lg">
        <p className="text-red-800 font-bold text-lg">🚨 MONITOR UPDATED - NEW METRICS SECTION ADDED! 🚨</p>
        <p className="text-red-700 text-sm">If you can see this red banner, the changes are working!</p>
      </div>

      {/* Filter Controls Section */}
      <div className="mb-6 p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">🔍 Filter & Search Controls</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Test Run Number Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Test Run Number</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={testRunNumber}
                onChange={(e) => setTestRunNumber(e.target.value)}
                placeholder="Enter run number"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleLoadTestRun}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Load
              </button>
            </div>
          </div>

          {/* Endpoint Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Endpoint/URL</label>
            <select
              value={selectedEndpoint}
              onChange={(e) => setSelectedEndpoint(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Endpoints</option>
              {mockEndpoints.map((endpoint, index) => (
                <option key={index} value={endpoint}>{endpoint}</option>
              ))}
            </select>
          </div>

          {/* Date Range Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="last1h">Last 1 Hour</option>
              <option value="last24h">Last 24 Hours</option>
              <option value="last7d">Last 7 Days</option>
              <option value="last30d">Last 30 Days</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {/* Tools Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Testing Tools</label>
            <div className="flex flex-wrap gap-2">
              {['Lighthouse', 'K6', 'Locust', 'JMeter'].map((tool) => (
                <button
                  key={tool}
                  onClick={() => {
                    setSelectedToolsFilter(prev => 
                      prev.includes(tool) 
                        ? prev.filter(t => t !== tool)
                        : [...prev, tool]
                    );
                  }}
                  className={`px-3 py-1 text-xs rounded-full border ${
                    selectedToolsFilter.includes(tool)
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  {tool}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Active Filters Display */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-gray-600">Active Filters:</span>
          {testRunNumber && (
            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
              Run #{testRunNumber}
            </span>
          )}
          {selectedEndpoint !== "all" && (
            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
              {selectedEndpoint}
            </span>
          )}
          <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
            {dateRange.replace('last', '').replace('d', ' days').replace('h', ' hours')}
          </span>
          {selectedToolsFilter.length > 0 && (
            <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
              {selectedToolsFilter.join(', ')}
            </span>
          )}
        </div>
      </div>
      
      {/* Monitoring Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">🚀 Performance Monitoring Dashboard (UPDATED)</h2>
        <p className="text-gray-600">Comprehensive monitoring of system, application, and frontend performance metrics</p>
        <div className="mt-2 flex items-center gap-4">
          <span className="text-sm text-gray-500">
            Tracking: {selectedToolsFilter.length > 0 ? selectedToolsFilter.join(', ') : 'Lighthouse, K6, Locust, JMeter'}
          </span>
          <span className="text-sm text-blue-600">
            {testRunNumber ? `Run #${testRunNumber}` : 'Run #1'}
          </span>
          <span className="text-sm text-gray-500">
            {selectedEndpoint !== "all" ? `Endpoint: ${selectedEndpoint}` : 'All Endpoints'}
          </span>
        </div>
      </div>

      {/* Metrics Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">System Health</p>
              <p className="text-2xl font-bold">Good</p>
            </div>
            <div className="text-3xl">🖥️</div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Application Performance</p>
              <p className="text-2xl font-bold">Optimal</p>
            </div>
            <div className="text-3xl">📊</div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">Frontend Score</p>
              <p className="text-2xl font-bold">85/100</p>
            </div>
            <div className="text-3xl">🎯</div>
          </div>
        </div>
      </div>

      {/* System Metrics Section */}
      <div className="mt-8 p-6 bg-gray-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">🖥️ System Metrics (NEW)</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">CPU Usage</p>
                <p className="text-2xl font-bold text-blue-600">45%</p>
              </div>
              <div className="text-2xl">🖥️</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Memory Usage</p>
                <p className="text-2xl font-bold text-green-600">60%</p>
              </div>
              <div className="text-2xl">💾</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Network I/O</p>
                <p className="text-2xl font-bold text-purple-600">25 MB/s</p>
              </div>
              <div className="text-2xl">🌐</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Disk I/O</p>
                <p className="text-2xl font-bold text-orange-600">15 MB/s</p>
              </div>
              <div className="text-2xl">💿</div>
            </div>
          </div>
        </div>
      </div>

      {/* Application Metrics Section */}
      <div className="mt-8 p-6 bg-blue-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-blue-800">Application Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Response Time</p>
                <p className="text-2xl font-bold text-blue-600">250ms</p>
              </div>
              <div className="text-2xl">⏱️</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Throughput</p>
                <p className="text-2xl font-bold text-green-600">800 req/s</p>
              </div>
              <div className="text-2xl">📊</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Error Rate</p>
                <p className="text-2xl font-bold text-red-600">0.5%</p>
              </div>
              <div className="text-2xl">❌</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">P95 Latency</p>
                <p className="text-2xl font-bold text-purple-600">600ms</p>
              </div>
              <div className="text-2xl">📈</div>
            </div>
          </div>
        </div>
      </div>

      {/* Frontend Metrics Section */}
      <div className="mt-8 p-6 bg-green-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-green-800">Frontend Performance Metrics (Lighthouse)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">LCP</p>
                <p className="text-2xl font-bold text-blue-600">2940ms</p>
                <p className="text-xs text-gray-500">Largest Contentful Paint</p>
              </div>
              <div className="text-2xl">🎯</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">FID</p>
                <p className="text-2xl font-bold text-green-600">50ms</p>
                <p className="text-xs text-gray-500">First Input Delay</p>
              </div>
              <div className="text-2xl">⚡</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">CLS</p>
                <p className="text-2xl font-bold text-purple-600">0.028</p>
                <p className="text-xs text-gray-500">Cumulative Layout Shift</p>
              </div>
              <div className="text-2xl">📐</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">TTI</p>
                <p className="text-2xl font-bold text-orange-600">6069ms</p>
                <p className="text-xs text-gray-500">Time to Interactive</p>
              </div>
              <div className="text-2xl">🔄</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Speed Index</p>
                <p className="text-2xl font-bold text-red-600">2418ms</p>
                <p className="text-xs text-gray-500">Speed Index</p>
              </div>
              <div className="text-2xl">🏃</div>
            </div>
          </div>
        </div>
      </div>

      {/* Available Test Runs Section */}
      <div className="mt-8 p-6 bg-gray-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">📊 Available Test Runs</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mockTestRuns.map((run) => (
            <div key={run.id} className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-gray-800">Run #{run.id}</h4>
                <button
                  onClick={() => setTestRunNumber(run.id)}
                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                >
                  Load
                </button>
              </div>
              <p className="text-sm text-gray-600 mb-2">{new Date(run.timestamp).toLocaleString()}</p>
              <div className="text-xs text-gray-500">
                <p>Endpoints: {run.endpoints.length}</p>
                <div className="mt-1">
                  {run.endpoints.map((endpoint, idx) => (
                    <span key={idx} className="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded mr-1 mb-1">
                      {endpoint.split('//')[1].split('/')[0]}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Results Display */}
      <div className="mt-8 p-6 bg-blue-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-blue-800">🎯 Filter Results</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-lg">
            <h4 className="font-semibold text-gray-800 mb-2">Current Filters</h4>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Test Run:</span> {testRunNumber || 'None selected'}</p>
              <p><span className="font-medium">Endpoint:</span> {selectedEndpoint === 'all' ? 'All endpoints' : selectedEndpoint}</p>
              <p><span className="font-medium">Date Range:</span> {dateRange}</p>
              <p><span className="font-medium">Tools:</span> {selectedToolsFilter.length > 0 ? selectedToolsFilter.join(', ') : 'All tools'}</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg">
            <h4 className="font-semibold text-gray-800 mb-2">Filtered Metrics</h4>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">CPU Usage:</span> {filteredData?.data?.systemMetrics?.cpu || 45}%</p>
              <p><span className="font-medium">Memory:</span> {filteredData?.data?.systemMetrics?.memory || 60}%</p>
              <p><span className="font-medium">Response Time:</span> {filteredData?.data?.appMetrics?.responseTime || 250}ms</p>
              <p><span className="font-medium">Throughput:</span> {filteredData?.data?.appMetrics?.throughput || 800} req/s</p>
            </div>
          </div>
        </div>
      </div>

      {/* Monitor Data Display */}
      <div className="mt-8 p-6 bg-yellow-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-yellow-800">Monitor Data</h3>
        <div className="text-sm text-gray-700">
          <p>Selected Tools: {selectedTools.length > 0 ? selectedTools.join(', ') : 'None'}</p>
          <p>Monitor Data: {monitorData.length} entries</p>
          <p>Loading: {loading ? 'Yes' : 'No'}</p>
          <p>Active Run Number: {activeRunNumber || 'None'}</p>
        </div>
      </div>
    </div>
  );
}
