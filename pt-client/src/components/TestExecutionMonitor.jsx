import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { streamLogs } from '../services/performanceService.js';

const TestExecutionMonitor = ({ 
  testRunId, 
  config, 
  testResults, 
  onTestComplete, 
  onBackToOrchestrator,
  // Shared state props
  testExecutionLogs,
  setTestExecutionLogs,
  testStatus,
  setTestStatus,
  testMetrics,
  setTestMetrics,
  isLogStreamConnected,
  setIsLogStreamConnected
}) => {
  const { isDark } = useTheme();
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [logLevel, setLogLevel] = useState('all'); // all, info, warn, error
  const eventSourceRef = useRef(null);
  const logsEndRef = useRef(null);

  // Auto-scroll to bottom of logs
  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [testExecutionLogs]);

  // Set up Server-Sent Events for live log streaming
  useEffect(() => {
    if (!testRunId) return;

    // Connect to log stream
    const connectToLogStream = () => {
      try {
        // Use the streamLogs service
        const eventSource = streamLogs((logData) => {
          // Add timestamp if not present
          if (!logData.timestamp) {
            logData.timestamp = new Date().toLocaleTimeString();
          }
          
          // Add log level if not present
          if (!logData.level) {
            logData.level = 'info';
          }

          setTestExecutionLogs(prevLogs => [...prevLogs, logData]);
          
          // Check for test completion
          if (logData.message && logData.message.includes('Test completed')) {
            setTestStatus('completed');
            if (onTestComplete) {
              onTestComplete(logData);
            }
          }
          
          // Check for test failure
          if (logData.level === 'error' && logData.message.includes('execution failed')) {
            setTestStatus('failed');
          }
        });

        eventSourceRef.current = eventSource;
        setIsLogStreamConnected(true);
        console.log('Connected to log stream');

      } catch (error) {
        console.error('Failed to connect to log stream:', error);
        setIsLogStreamConnected(false);
      }
    };

    connectToLogStream();

    // Cleanup on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [testRunId, onTestComplete]);

  // Process test results when available
  useEffect(() => {
    if (!testResults || !testResults.reports || testResults.reports.length === 0) {
      return;
    }

    const report = testResults.reports[0];
    const metrics = {
      totalRequests: 0,
      successRate: 0,
      avgResponseTime: 0,
      errorCount: 0
    };

    // Extract JMeter metrics
    if (report.jmeter && report.jmeter.summary) {
      const jmeterSummary = report.jmeter.summary;
      metrics.totalRequests = jmeterSummary.total_requests || 0;
      metrics.successRate = 100 - (jmeterSummary['error_rate_%'] || 0);
      metrics.avgResponseTime = Math.round(jmeterSummary.avg_response_time_ms || 0);
      metrics.errorCount = jmeterSummary.failure_count || 0;
    }

    // Extract K6 metrics
    if (report.k6 && report.k6.metrics) {
      const k6Metrics = report.k6.metrics;
      metrics.totalRequests = k6Metrics.http_reqs?.count || 0;
      metrics.avgResponseTime = Math.round(k6Metrics.http_req_duration?.avg || 0);
      metrics.errorCount = k6Metrics.http_req_failed?.count || 0;
      metrics.successRate = metrics.totalRequests > 0 
        ? Math.round(((metrics.totalRequests - metrics.errorCount) / metrics.totalRequests) * 100)
        : 0;
    }

    // Extract Locust metrics
    if (report.locust && typeof report.locust === 'object' && !Array.isArray(report.locust)) {
      // Handle Locust metrics structure
      const locustData = report.locust;
      if (locustData['Total Requests']) {
        metrics.totalRequests = locustData['Total Requests'] || 0;
      }
      if (locustData['Failures']) {
        metrics.errorCount = locustData['Failures'] || 0;
      }
      if (locustData['Average Response Time']) {
        metrics.avgResponseTime = Math.round(locustData['Average Response Time'] || 0);
      }
      metrics.successRate = metrics.totalRequests > 0
        ? Math.round(((metrics.totalRequests - metrics.errorCount) / metrics.totalRequests) * 100)
        : 0;
    }

    setTestMetrics(metrics);
    setTestStatus('completed');
  }, [testResults]);

  // Filter logs based on search term and log level
  useEffect(() => {
    let filtered = testExecutionLogs;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(log => 
        log.message.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by log level
    if (logLevel !== 'all') {
      filtered = filtered.filter(log => log.level === logLevel);
    }

    setFilteredLogs(filtered);
  }, [testExecutionLogs, searchTerm, logLevel]);

  // Also parse metrics from logs as fallback
  useEffect(() => {
    if (testMetrics.totalRequests > 0) return; // Skip if we already have metrics from results

    const metrics = {
      totalRequests: 0,
      successRate: 0,
      avgResponseTime: 0,
      errorCount: 0,
      warnings: 0,
      startTime: testExecutionLogs[0]?.timestamp || new Date().toLocaleTimeString(),
      endTime: testStatus === 'completed' ? testExecutionLogs[testExecutionLogs.length - 1]?.timestamp : null
    };

    testExecutionLogs.forEach(log => {
      if (log.message.includes('requests')) {
        const match = log.message.match(/(\d+)\s+requests?/);
        if (match) metrics.totalRequests = parseInt(match[1]);
      }
      
      if (log.message.includes('success rate')) {
        const match = log.message.match(/(\d+)%\s+success/);
        if (match) metrics.successRate = parseInt(match[1]);
      }
      
      if (log.message.includes('response time')) {
        const match = log.message.match(/(\d+)ms/);
        if (match) metrics.avgResponseTime = parseInt(match[1]);
      }
      
      if (log.level === 'error') metrics.errorCount++;
      if (log.level === 'warn') metrics.warnings++;
    });

    setTestMetrics(metrics);
  }, [testExecutionLogs, testStatus]);

  const getLogLevelColor = (level) => {
    switch (level) {
      case 'error': return isDark ? 'bg-red-600' : 'bg-red-500';
      case 'warn': return isDark ? 'bg-yellow-600' : 'bg-yellow-500';
      case 'info': return isDark ? 'bg-blue-600' : 'bg-blue-500';
      default: return isDark ? 'bg-gray-600' : 'bg-gray-500';
    }
  };

  const getStatusColor = () => {
    switch (testStatus) {
      case 'running': return isDark ? 'text-yellow-400' : 'text-yellow-600';
      case 'completed': return isDark ? 'text-green-400' : 'text-green-600';
      case 'failed': return isDark ? 'text-red-400' : 'text-red-600';
      default: return isDark ? 'text-gray-400' : 'text-gray-600';
    }
  };

  const exportLogs = () => {
    const logText = testExecutionLogs.map(log => 
      `${log.timestamp} [${log.level.toUpperCase()}] ${log.message}`
    ).join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `test-logs-${testRunId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };


  const bgColor = isDark ? 'bg-[#1A1A2E]' : 'bg-gray-50';
  const cardBg = isDark ? 'bg-[#24243E]' : 'bg-white';
  const textColor = isDark ? 'text-white' : 'text-gray-900';
  const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';
  const borderColor = isDark ? 'border-[#2A2A4A]' : 'border-gray-200';

  return (
    <div className={`h-full ${bgColor} flex flex-col`}>
      {/* Header */}
      <div className={`${cardBg} border-b ${borderColor} p-6`}>
        {/* New Test Run Banner */}
        {testStatus === 'running' && testExecutionLogs.length === 0 && (
          <div className={`mb-4 p-3 rounded-lg ${isDark ? 'bg-blue-900 border border-blue-700' : 'bg-blue-50 border border-blue-200'}`}>
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-3"></div>
              <span className={`text-sm font-medium ${isDark ? 'text-blue-300' : 'text-blue-800'}`}>
                🚀 New test run started - Waiting for logs...
              </span>
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className={`text-2xl font-bold ${textColor} mb-2`}>Test Execution Monitor</h1>
            <div className="flex items-center space-x-4">
              <span className={`text-sm ${subTextColor}`}>Run ID: {testRunId}</span>
              <span className={`text-sm ${getStatusColor()} font-medium capitalize`}>
                Status: {testStatus}
              </span>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${isLogStreamConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className={`text-xs ${subTextColor}`}>
                  {isLogStreamConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={exportLogs}
              className={`px-4 py-2 rounded-lg ${isDark ? 'bg-[#66B2FF] hover:bg-[#5A9FE6]' : 'bg-blue-600 hover:bg-blue-700'} text-white text-sm font-medium transition-colors`}
            >
              <svg className="w-4 h-4 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export
            </button>
            <button
              onClick={onBackToOrchestrator}
              className={`px-4 py-2 rounded-lg ${isDark ? 'bg-gray-600 hover:bg-gray-700' : 'bg-gray-300 hover:bg-gray-400'} text-white text-sm font-medium transition-colors`}
            >
              Back to Orchestrator
            </button>
          </div>
        </div>

        {/* Test Configuration Summary */}
        {config && (
          <div className={`${isDark ? 'bg-[#1A1A2E]' : 'bg-gray-100'} rounded-lg p-4 mb-4`}>
            <h3 className={`font-semibold ${textColor} mb-2`}>Test Configuration</h3>
            
            {/* General Configuration */}
            <div className="text-sm mb-4">
              <div>
                <span className={subTextColor}>Target URL:</span>
                <p className={textColor}>{config.generalConfig?.targetUrl}</p>
              </div>
            </div>

            {/* Tool-Specific Configuration */}
            {config.toolSpecificConfig && Object.keys(config.toolSpecificConfig).length > 0 && (
              <div className="mt-4">
                <h4 className={`font-medium ${textColor} mb-3`}>Tool-Specific Configuration</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(config.toolSpecificConfig).map(([toolId, toolConfig]) => (
                    <div key={toolId} className={`${isDark ? 'bg-[#24243E]' : 'bg-white'} rounded-lg p-3`}>
                      <h5 className={`font-medium ${textColor} mb-2 capitalize`}>{toolId} Settings</h5>
                      <div className="space-y-1 text-xs">
                        {Object.entries(toolConfig).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className={subTextColor}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:</span>
                            <span className={textColor}>
                              {Array.isArray(value) ? value.join(', ') : 
                               typeof value === 'object' ? JSON.stringify(value) :
                               value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Additional General Config Details */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className={subTextColor}>Environment:</span>
                <p className={textColor}>{config.generalConfig?.environment || 'N/A'}</p>
              </div>
              <div>
                <span className={subTextColor}>Protocol:</span>
                <p className={textColor}>{config.generalConfig?.protocol || 'N/A'}</p>
              </div>
              <div>
                <span className={subTextColor}>Authentication:</span>
                <p className={textColor}>{config.generalConfig?.authentication || 'N/A'}</p>
              </div>
              <div>
                <span className={subTextColor}>Request Method:</span>
                <p className={textColor}>{config.generalConfig?.requestMethod || 'N/A'}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Metrics Summary */}
      <div className={`${cardBg} border-b ${borderColor} p-6`}>
        <h3 className={`font-semibold ${textColor} mb-4`}>Test Metrics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className={`${isDark ? 'bg-[#1A1A2E]' : 'bg-gray-100'} rounded-lg p-4`}>
            <div className={`text-sm ${subTextColor} uppercase tracking-wider mb-1`}>Total Requests</div>
            <div className={`text-2xl font-bold ${textColor}`}>{testMetrics.totalRequests || 0}</div>
          </div>
          <div className={`${isDark ? 'bg-[#1A1A2E]' : 'bg-gray-100'} rounded-lg p-4`}>
            <div className={`text-sm ${subTextColor} uppercase tracking-wider mb-1`}>Success Rate</div>
            <div className={`text-2xl font-bold ${testMetrics.successRate > 90 ? 'text-green-500' : testMetrics.successRate > 70 ? 'text-yellow-500' : 'text-red-500'}`}>
              {testMetrics.successRate || 0}%
            </div>
          </div>
          <div className={`${isDark ? 'bg-[#1A1A2E]' : 'bg-gray-100'} rounded-lg p-4`}>
            <div className={`text-sm ${subTextColor} uppercase tracking-wider mb-1`}>Avg Response Time</div>
            <div className={`text-2xl font-bold ${textColor}`}>{testMetrics.avgResponseTime || 0}ms</div>
          </div>
          <div className={`${isDark ? 'bg-[#1A1A2E]' : 'bg-gray-100'} rounded-lg p-4`}>
            <div className={`text-sm ${subTextColor} uppercase tracking-wider mb-1`}>Errors</div>
            <div className={`text-2xl font-bold ${testMetrics.errorCount > 0 ? 'text-red-500' : 'text-green-500'}`}>
              {testMetrics.errorCount || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Log Controls */}
      <div className={`${cardBg} border-b ${borderColor} p-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <svg className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`pl-10 pr-4 py-2 border ${borderColor} rounded-lg ${isDark ? 'bg-[#1A1A2E] text-white' : 'bg-white text-gray-900'} focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
            </div>
            <select
              value={logLevel}
              onChange={(e) => setLogLevel(e.target.value)}
              className={`px-3 py-2 border ${borderColor} rounded-lg ${isDark ? 'bg-[#1A1A2E] text-white' : 'bg-white text-gray-900'} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <option value="all">All Levels</option>
              <option value="info">Info</option>
              <option value="warn">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`text-sm ${subTextColor}`}>
              {filteredLogs.length} of {testExecutionLogs.length} logs
            </span>
            {testStatus === 'running' && (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                <span className={`text-sm ${subTextColor}`}>Live streaming</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Logs Display */}
      <div className="flex-1 overflow-hidden">
        <div className={`h-full ${cardBg} overflow-y-auto`}>
          <div className="p-4 space-y-2">
            {filteredLogs.length === 0 ? (
              <div className={`text-center py-8 ${subTextColor}`}>
                {testExecutionLogs.length === 0 ? 'Waiting for test logs...' : 'No logs match your filters'}
              </div>
            ) : (
              filteredLogs.map((log, index) => (
                <div key={index} className={`flex items-start space-x-3 p-3 rounded-lg ${isDark ? 'hover:bg-[#1A1A2E]' : 'hover:bg-gray-50'} transition-colors`}>
                  <span className={`text-sm ${subTextColor} font-mono min-w-[60px]`}>
                    {log.timestamp}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-medium text-white ${getLogLevelColor(log.level)} min-w-[50px] text-center`}>
                    {log.level.toUpperCase()}
                  </span>
                  <span className={`flex-1 text-sm ${textColor} font-mono`}>
                    {log.message}
                  </span>
                </div>
              ))
            )}
            <div ref={logsEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestExecutionMonitor;
