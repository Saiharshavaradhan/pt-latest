import React from 'react';

const Dashboard = ({ 
  // Test execution logs state
  testExecutionLogs,
  testStatus,
  testMetrics,
  isLogStreamConnected
}) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-black mb-2">Dashboard</h1>
        <p className="text-gray-400">Performance monitoring and analytics overview</p>
      </div>

      {/* Test Execution Status */}
      {(testExecutionLogs && testExecutionLogs.length > 0) || testStatus === 'running' ? (
        <div className="bg-[#24243E] rounded-lg p-6 mb-8 border-l-4 border-[#66B2FF]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <svg className="w-6 h-6 text-[#66B2FF] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Live Test Execution
              {testStatus === 'running' && testExecutionLogs.length === 0 && (
                <span className="ml-3 text-sm text-blue-400 flex items-center">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-400 mr-2"></div>
                  Starting new run...
                </span>
              )}
            </h2>
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${isLogStreamConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
              <span className="text-sm text-gray-400">{isLogStreamConnected ? 'Live' : 'Disconnected'}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#1A1A2E] rounded-lg p-4">
              <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Status</div>
              <div className={`text-2xl font-bold capitalize ${
                testStatus === 'running' ? 'text-blue-400' : 
                testStatus === 'completed' ? 'text-green-400' : 
                'text-red-400'
              }`}>
                {testStatus}
              </div>
            </div>
            <div className="bg-[#1A1A2E] rounded-lg p-4">
              <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Requests</div>
              <div className="text-2xl font-bold text-white">{testMetrics.totalRequests || 0}</div>
            </div>
            <div className="bg-[#1A1A2E] rounded-lg p-4">
              <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Success Rate</div>
              <div className={`text-2xl font-bold ${
                testMetrics.successRate > 90 ? 'text-green-400' : 
                testMetrics.successRate > 70 ? 'text-yellow-400' : 
                'text-red-400'
              }`}>
                {testMetrics.successRate || 0}%
              </div>
            </div>
            <div className="bg-[#1A1A2E] rounded-lg p-4">
              <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Avg Response</div>
              <div className="text-2xl font-bold text-white">{testMetrics.avgResponseTime || 0}ms</div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-[#1A1A2E] rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Recent Log Entries</span>
              <span className="text-xs text-gray-500">{testExecutionLogs.length} total</span>
            </div>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {testExecutionLogs.slice(-5).map((log, index) => (
                <div key={index} className="flex items-center space-x-3 text-xs">
                  <span className="text-gray-500 font-mono min-w-[50px]">{log.timestamp}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    log.level === 'error' ? 'bg-red-600 text-white' : 
                    log.level === 'warn' ? 'bg-yellow-600 text-white' : 
                    'bg-blue-600 text-white'
                  }`}>
                    {log.level.toUpperCase()}
                  </span>
                  <span className="text-gray-300 flex-1 truncate">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-400 uppercase tracking-wider">Response Time</div>
            <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full">healthy</span>
          </div>
          <div className="text-3xl font-bold text-white mb-1">342 ms</div>
          <div className="text-sm text-red-400">↓ 12%</div>
          <div className="mt-4 flex space-x-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="w-2 h-8 bg-[#34568B] rounded-sm"></div>
            ))}
          </div>
        </div>

        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-400 uppercase tracking-wider">Throughput</div>
            <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full">healthy</span>
          </div>
          <div className="text-3xl font-bold text-white mb-1">1.2K req/s</div>
          <div className="text-sm text-green-400">↑ 8%</div>
          <div className="mt-4 flex space-x-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="w-2 h-8 bg-[#34568B] rounded-sm"></div>
            ))}
          </div>
        </div>

        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-400 uppercase tracking-wider">Error Rate</div>
            <span className="px-2 py-1 bg-yellow-500 text-white text-xs rounded-full">warning</span>
          </div>
          <div className="text-3xl font-bold text-white mb-1">0.3%</div>
          <div className="text-sm text-green-400">↑ 2%</div>
          <div className="mt-4 flex space-x-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="w-2 h-8 bg-[#34568B] rounded-sm"></div>
            ))}
          </div>
        </div>

        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-400 uppercase tracking-wider">Uptime</div>
            <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full">healthy</span>
          </div>
          <div className="text-3xl font-bold text-white mb-1">99.9%</div>
          <div className="text-sm text-gray-400">- 0%</div>
          <div className="mt-4 flex space-x-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="w-2 h-8 bg-[#34568B] rounded-sm"></div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Response Time Trend */}
        <div className="bg-[#24243E] rounded-lg p-6">
          <h3 className="text-lg font-bold text-white mb-4">Response Time Trend</h3>
          <div className="h-64 flex items-end justify-between">
            <div className="flex flex-col items-center space-y-2">
              <div className="text-xs text-gray-400">600ms</div>
              <div className="text-xs text-gray-400">450ms</div>
              <div className="text-xs text-gray-400">300ms</div>
              <div className="text-xs text-gray-400">150ms</div>
              <div className="text-xs text-gray-400">0ms</div>
            </div>
            <div className="flex-1 ml-4 relative">
              <div className="absolute top-0 left-0 right-0 h-px bg-[#8A2BE2] opacity-50" style={{top: '60%'}}></div>
              <div className="h-full flex items-end justify-between">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="w-8 h-16 bg-[#66B2FF] rounded-t"></div>
                    <div className="text-xs text-gray-400 mt-2">
                      {i === 0 ? '00:00' : i === 1 ? '04:00' : i === 2 ? '08:00' : i === 3 ? '12:00' : i === 4 ? '16:00' : i === 5 ? '20:00' : '24:00'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Throughput Analysis */}
        <div className="bg-[#24243E] rounded-lg p-6">
          <h3 className="text-lg font-bold text-white mb-4">Throughput Analysis</h3>
          <div className="h-64 flex items-end justify-between">
            <div className="flex flex-col items-center space-y-2">
              <div className="text-xs text-gray-400">1400 req/s</div>
              <div className="text-xs text-gray-400">1050 req/s</div>
              <div className="text-xs text-gray-400">700 req/s</div>
              <div className="text-xs text-gray-400">350 req/s</div>
              <div className="text-xs text-gray-400">0 req/s</div>
            </div>
            <div className="flex-1 ml-4">
              <div className="h-full flex items-end justify-between">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="w-8 h-20 bg-[#66B2FF] rounded-t"></div>
                    <div className="text-xs text-gray-400 mt-2">
                      {i === 0 ? '00:00' : i === 1 ? '04:00' : i === 2 ? '08:00' : i === 3 ? '12:00' : i === 4 ? '16:00' : i === 5 ? '20:00' : '24:00'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Test Runs */}
      <div className="bg-[#24243E] rounded-lg p-6">
        <h3 className="text-lg font-bold text-white mb-6">Recent Test Runs</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2A2A4A]">
                <th className="text-left text-gray-400 py-3 px-4">Tool</th>
                <th className="text-left text-gray-400 py-3 px-4">Environment</th>
                <th className="text-left text-gray-400 py-3 px-4">Status</th>
                <th className="text-left text-gray-400 py-3 px-4">Duration</th>
                <th className="text-left text-gray-400 py-3 px-4">Timestamp</th>
                <th className="text-left text-gray-400 py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[#2A2A4A]">
                <td className="py-3 px-4 text-white">JMeter</td>
                <td className="py-3 px-4 text-gray-400">Production</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full">Completed</span>
                </td>
                <td className="py-3 px-4 text-gray-400">5m 23s</td>
                <td className="py-3 px-4 text-gray-400">2024-01-15 14:30</td>
                <td className="py-3 px-4">
                  <button className="text-[#66B2FF] hover:text-[#5A9FE6] text-sm">View Details</button>
                </td>
              </tr>
              <tr className="border-b border-[#2A2A4A]">
                <td className="py-3 px-4 text-white">Lighthouse</td>
                <td className="py-3 px-4 text-gray-400">Staging</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-1 bg-yellow-500 text-white text-xs rounded-full">Running</span>
                </td>
                <td className="py-3 px-4 text-gray-400">2m 15s</td>
                <td className="py-3 px-4 text-gray-400">2024-01-15 14:25</td>
                <td className="py-3 px-4">
                  <button className="text-[#66B2FF] hover:text-[#5A9FE6] text-sm">View Details</button>
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 text-white">K6</td>
                <td className="py-3 px-4 text-gray-400">Development</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">Failed</span>
                </td>
                <td className="py-3 px-4 text-gray-400">1m 45s</td>
                <td className="py-3 px-4 text-gray-400">2024-01-15 14:20</td>
                <td className="py-3 px-4">
                  <button className="text-[#66B2FF] hover:text-[#5A9FE6] text-sm">View Details</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
