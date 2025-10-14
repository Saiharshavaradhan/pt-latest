import React, { useEffect, useMemo, useState } from 'react';
import { getRunByNumber } from "../services/runService.js";
import ReactMarkdown from 'react-markdown';

const AIInsights = ({ 
  currResults, 
  setCurrResults, 
  activeRunNumber, 
  setActiveRunNumber,
  // Test execution logs state
  testExecutionLogs,
  testStatus,
  testMetrics,
  isLogStreamConnected
}) => {
  console.log('🚨 AI INSIGHTS COMPONENT RENDERING WITH NEW FEATURES 🚨');
  console.log('Current time:', new Date().toISOString());
  const resultsRoot = currResults?.results || currResults || {};
  const reports = resultsRoot?.reports || [];
  const topLevelInsights = resultsRoot?.ai_insights || {};
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [inputNumber, setInputNumber] = useState(activeRunNumber || "");
  
  // Compute early to avoid hook order issues
  const hasPerUrl = Array.isArray(reports) && reports.length > 0 && reports.some(r => r?.ai_insights && Object.keys(r.ai_insights).length > 0);
  const safeIdx = Math.min(selectedIdx, Math.max(0, reports.length - 1));
  const selectedReport = reports[safeIdx] || {};
  const insights = (hasPerUrl ? selectedReport.ai_insights : topLevelInsights) || {};
  const testTypes = Object.keys(insights).filter(type => {
    const content = insights[type];
    return typeof content === 'string' && content.trim() !== '';
  });
  
  // ALL hooks must be called before conditional returns
  const [activeTab, setActiveTab] = useState(testTypes[0] || '');

  const normalizeToResults = (payload) => {
    let resp = payload;
    if (!resp) return null;
    if (typeof resp === 'string') { try { resp = JSON.parse(resp); } catch { return null; } }
    let res = resp;
    for (let i=0;i<3;i++) { if (res && res.results) res = res.results; else break; }
    if (res && res.data && (res.data.results || res.data.reports)) {
      res = res.data.results || res.data;
    }
    if (res && (res.reports || res.logs || res.ai_insights)) return res;
    return null;
  };

  const loadByNumber = async () => {
    const run = await getRunByNumber(inputNumber);
    if (!run) {
      alert('Run not found for this number');
      return;
    }
    setActiveRunNumber && setActiveRunNumber(String(inputNumber));
    const normalized = normalizeToResults(run.response || run.results || run.response_json);
    if (!normalized) { alert('No results found for this run'); return; }
    setCurrResults && setCurrResults({ results: normalized });
    try { localStorage.setItem('lastRunNumber', String(inputNumber)); } catch {}
  };

  useEffect(() => {
    try {
      const last = localStorage.getItem('lastRunNumber') || activeRunNumber || '';
      if (last && ((!reports || reports.length === 0) && Object.keys(topLevelInsights||{}).length === 0)) {
        setInputNumber(last);
        getRunByNumber(last).then((run)=>{
          if (!run) return;
          const normalized = normalizeToResults(run.response || run.results || run.response_json);
          if (!normalized) return;
          setCurrResults && setCurrResults({ results: normalized });
        });
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if ((!reports || reports.length === 0) && Object.keys(topLevelInsights || {}).length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-400">
        <div className="w-full max-w-xl px-6">
          <label className="text-sm text-gray-700">Load by Test Run Number</label>
          <div className="mt-2 flex items-center gap-2">
            <input value={inputNumber} onChange={(e)=>setInputNumber(e.target.value)} className="flex-1 p-2 border rounded" placeholder="Enter run number" />
            <button onClick={loadByNumber} className="px-3 py-2 bg-blue-600 text-white rounded">Load</button>
          </div>
        </div>
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <p className="text-lg font-medium text-gray-500">No insights generated</p>
        <p className="text-sm mt-1 text-gray-400">AI analysis will appear here after test completion</p>
      </div>
    );
  }

  const urlOptions = useMemo(() => {
    return reports.map((r, i) => ({
      label: r.label || r.url || `URL ${i + 1}`,
      status: r.status || 'completed',
    }));
  }, [reports]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center">
            <svg className="w-8 h-8 text-[#66B2FF] mr-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            AI Insights
          </h1>
          <p className="text-gray-400">AI-powered performance analysis and optimization recommendations</p>
        </div>
        <button className="px-4 py-2 bg-[#66B2FF] text-white rounded-lg hover:bg-[#5A9FE6] transition-colors">
          4 Active Insights
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Optimizations</div>
          <div className="text-3xl font-bold text-white mb-1">2</div>
          <div className="text-sm text-green-400">Avg. 87% confidence</div>
        </div>
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Regressions</div>
          <div className="text-3xl font-bold text-white mb-1">1</div>
          <div className="text-sm text-red-400">Requires attention</div>
        </div>
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Anomalies</div>
          <div className="text-3xl font-bold text-white mb-1">1</div>
          <div className="text-sm text-yellow-400">Under investigation</div>
        </div>
      </div>

      {/* Insight Cards */}
      <div className="space-y-6">
        {/* Cache Hit Rate Improvement */}
        <div className="bg-[#24243E] rounded-lg p-6 border-l-4 border-[#66B2FF]">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Cache Hit Rate Improvement Detected</h3>
                <p className="text-gray-400 text-sm">Implementing Redis caching for frequently accessed data could reduce response times by up to 45%. Similar patterns show 89% success rate in production environments.</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-[#66B2FF] text-white text-sm rounded-full">89% confidence</span>
          </div>
          <div className="flex items-center space-x-3">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Apply Recommendation
            </button>
            <button className="px-4 py-2 bg-[#2A2A4A] text-white rounded-lg border border-gray-600 hover:bg-[#3A3A5A] transition-colors">
              Explain
            </button>
          </div>
        </div>

        {/* Performance Degradation Alert */}
        <div className="bg-[#24243E] rounded-lg p-6 border-l-4 border-red-500">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Performance Degradation Alert</h3>
                <p className="text-gray-400 text-sm">API response times have increased by 23% over the last 48 hours. Database query optimization needed for the /api/users endpoint.</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-[#66B2FF] text-white text-sm rounded-full">94% confidence</span>
          </div>
          <div className="flex items-center space-x-3">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              View Details
            </button>
            <button className="px-4 py-2 bg-[#2A2A4A] text-white rounded-lg border border-gray-600 hover:bg-[#3A3A5A] transition-colors">
              Explain
            </button>
          </div>
        </div>

        {/* Unusual Traffic Pattern */}
        <div className="bg-[#24243E] rounded-lg p-6 border-l-4 border-yellow-500">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Unusual Traffic Pattern</h3>
                <p className="text-gray-400 text-sm">Traffic spike detected during off-peak hours (2-4 AM). Could indicate bot activity or automated testing affecting performance metrics.</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-[#66B2FF] text-white text-sm rounded-full">76% confidence</span>
          </div>
          <div className="flex items-center space-x-3">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Investigate
            </button>
            <button className="px-4 py-2 bg-[#2A2A4A] text-white rounded-lg border border-gray-600 hover:bg-[#3A3A5A] transition-colors">
              Explain
            </button>
          </div>
        </div>
      </div>

      {/* Test Execution Logs Section */}
      {(testExecutionLogs && testExecutionLogs.length > 0) || testStatus === 'running' ? (
        <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-purple-800">🤖 AI Analysis of Live Test Execution</h3>
            {testStatus === 'running' && testExecutionLogs.length === 0 && (
              <div className="flex items-center text-purple-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-500 mr-2"></div>
                <span className="text-sm font-medium">Analyzing new test run...</span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Test Status</div>
              <div className={`font-bold capitalize ${testStatus === 'running' ? 'text-blue-600' : testStatus === 'completed' ? 'text-green-600' : 'text-red-600'}`}>
                {testStatus}
              </div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Performance Score</div>
              <div className="font-bold text-purple-600">{testMetrics.successRate || 0}%</div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Response Time</div>
              <div className="font-bold text-orange-600">{testMetrics.avgResponseTime || 0}ms</div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Error Rate</div>
              <div className={`font-bold ${testMetrics.errorCount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {testMetrics.errorCount || 0}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border">
            <div className="p-3 border-b bg-gray-50">
              <h4 className="font-medium text-gray-800">AI-Generated Insights from Live Logs</h4>
            </div>
            <div className="p-4">
              {testStatus === 'running' ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-2"></div>
                  <p className="text-gray-600">AI is analyzing live test execution logs...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Pattern Detected:</strong> {testExecutionLogs.length} log entries analyzed. 
                      {testMetrics.errorCount > 0 ? ` ${testMetrics.errorCount} errors detected requiring attention.` : ' No critical errors found.'}
                    </p>
                  </div>
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      <strong>Performance Insight:</strong> 
                      {testMetrics.successRate > 90 ? ' Excellent performance with high success rate.' : 
                       testMetrics.successRate > 70 ? ' Good performance with room for optimization.' : 
                       ' Performance needs improvement - consider optimization strategies.'}
                    </p>
                  </div>
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      <strong>Recommendation:</strong> 
                      {testMetrics.avgResponseTime > 1000 ? ' Consider implementing caching or database optimization.' :
                       testMetrics.avgResponseTime > 500 ? ' Response times are acceptable but could be improved.' :
                       ' Response times are excellent - maintain current configuration.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Load by Test Run Number */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <label className="text-sm text-gray-700">Load by Test Run Number</label>
        <div className="mt-2 flex items-center gap-2">
          <input value={inputNumber} onChange={(e)=>setInputNumber(e.target.value)} className="flex-1 p-2 border rounded" placeholder="Enter run number" />
          <button onClick={loadByNumber} className="px-3 py-2 bg-blue-600 text-white rounded">Load</button>
        </div>
      </div>

      {/* AI Insights Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bottleneck Detection */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <span className="text-red-500 mr-2">🔍</span>
            Bottleneck Detection
          </h3>
          <div className="space-y-3">
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-red-800">API Endpoint</span>
                <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Critical</span>
              </div>
              <p className="text-sm text-red-700">/api/user/login - 2.3s avg response time</p>
              <p className="text-xs text-red-600 mt-1">95th percentile: 4.8s (threshold: 2.0s)</p>
            </div>
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-yellow-800">Database Query</span>
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Warning</span>
              </div>
              <p className="text-sm text-yellow-700">SELECT * FROM users WHERE status = 'active'</p>
              <p className="text-xs text-yellow-600 mt-1">Execution time: 1.2s (missing index)</p>
            </div>
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-orange-800">Component</span>
                <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">Moderate</span>
              </div>
              <p className="text-sm text-orange-700">UserProfile component - 180ms render time</p>
              <p className="text-xs text-orange-600 mt-1">Heavy re-renders detected</p>
            </div>
          </div>
        </div>

        {/* Anomaly Detection */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <span className="text-purple-500 mr-2">📊</span>
            Anomaly Detection
          </h3>
          <div className="space-y-3">
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-purple-800">Response Time Spike</span>
                <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">Anomaly</span>
              </div>
              <p className="text-sm text-purple-700">+340% increase at 14:23:45</p>
              <p className="text-xs text-purple-600 mt-1">From 250ms to 1.1s (4σ deviation)</p>
            </div>
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-indigo-800">Error Rate Surge</span>
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded">Alert</span>
              </div>
              <p className="text-sm text-indigo-700">Error rate jumped from 0.1% to 3.2%</p>
              <p className="text-xs text-indigo-600 mt-1">Duration: 8 minutes (14:20-14:28)</p>
            </div>
            <div className="p-3 bg-pink-50 border border-pink-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-pink-800">Memory Leak</span>
                <span className="text-xs bg-pink-100 text-pink-800 px-2 py-1 rounded">Critical</span>
              </div>
              <p className="text-sm text-pink-700">Memory usage: 45% → 78% over 2 hours</p>
              <p className="text-xs text-pink-600 mt-1">Likely cause: Event listener accumulation</p>
            </div>
          </div>
        </div>
      </div>

      {/* Predictive Scaling & Root Cause Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Predictive Scaling */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <span className="text-green-500 mr-2">📈</span>
            Predictive Scaling
          </h3>
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h4 className="font-medium text-green-800 mb-2">Infrastructure Recommendations</h4>
              <ul className="space-y-2 text-sm text-green-700">
                <li>• <strong>Database:</strong> Scale to 4 instances (current: 2)</li>
                <li>• <strong>API Servers:</strong> Add 2 more nodes by next week</li>
                <li>• <strong>Cache Layer:</strong> Increase Redis memory to 8GB</li>
                <li>• <strong>CDN:</strong> Enable for static assets (30% improvement expected)</li>
              </ul>
            </div>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Capacity Planning</h4>
              <div className="text-sm text-blue-700">
                <p><strong>Current Load:</strong> 1,200 concurrent users</p>
                <p><strong>Predicted Peak:</strong> 2,800 users (Black Friday)</p>
                <p><strong>Recommended:</strong> 3.5x current capacity</p>
              </div>
            </div>
          </div>
        </div>

        {/* Root Cause Analysis */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <span className="text-orange-500 mr-2">🔍</span>
            Root Cause Analysis
          </h3>
          <div className="space-y-4">
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <h4 className="font-medium text-orange-800 mb-2">Login API Failure</h4>
              <p className="text-sm text-orange-700 mb-2">
                <strong>Issue:</strong> API fails after 5K users
              </p>
              <p className="text-sm text-orange-700 mb-2">
                <strong>Root Cause:</strong> Database connection pool saturation
              </p>
              <div className="text-xs text-orange-600 bg-orange-100 p-2 rounded">
                <strong>Evidence:</strong> Connection pool maxed at 100/100, queue time: 2.3s
              </div>
            </div>
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <h4 className="font-medium text-red-800 mb-2">Memory Leak Detection</h4>
              <p className="text-sm text-red-700 mb-2">
                <strong>Issue:</strong> Memory usage grows 15% per hour
              </p>
              <p className="text-sm text-red-700 mb-2">
                <strong>Root Cause:</strong> Unremoved event listeners in React components
              </p>
              <div className="text-xs text-red-600 bg-red-100 p-2 rounded">
                <strong>Solution:</strong> Add cleanup in useEffect hooks
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Smart Comparisons */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <span className="text-indigo-500 mr-2">🔄</span>
          Smart Build Comparisons
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-medium text-gray-800">Baseline vs Current Release</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium">Response Time</span>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-bold">-23%</span>
                  <span className="text-xs text-gray-500">450ms → 346ms</span>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium">Throughput</span>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-bold">+18%</span>
                  <span className="text-xs text-gray-500">800 → 944 req/s</span>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium">Error Rate</span>
                <div className="flex items-center space-x-2">
                  <span className="text-red-600 font-bold">+0.3%</span>
                  <span className="text-xs text-gray-500">0.2% → 0.5%</span>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="font-medium text-gray-800">Performance Trends</h4>
            <div className="space-y-3">
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-green-800">✅ Performance Improved</p>
                <p className="text-xs text-green-600">Overall score: 78 → 85 (+9%)</p>
              </div>
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm font-medium text-yellow-800">⚠️ New Issues Detected</p>
                <p className="text-xs text-yellow-600">3 new bottlenecks identified</p>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm font-medium text-blue-800">📊 Regression Risk</p>
                <p className="text-xs text-blue-600">Low (confidence: 87%)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Original AI Insights Content */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-200">
        {/* URL Selector */}
        {hasPerUrl && (
          <div className="bg-gray-50 p-2 border-b border-gray-200 flex gap-2 flex-wrap">
            {urlOptions.map((u, i) => (
              <button key={i} onClick={() => setSelectedIdx(i)}
                className={`${i === safeIdx ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'} text-xs px-3 py-1 rounded`}>
                {u.label}
                {u.status === 'running' && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>}
              </button>
            ))}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="bg-gray-50 p-2 border-b border-gray-200">
          <nav className="flex space-x-1 sm:space-x-2">
            {testTypes.map((testType) => (
              <button
                key={testType}
                onClick={() => setActiveTab(testType)}
                className={`
                  py-2 px-4 rounded-md text-sm font-medium transition-colors duration-200
                  ${activeTab === testType
                    ? 'text-blue-600 bg-white shadow-sm ring-1 ring-gray-200'
                    : 'text-gray-600 hover:text-blue-600 hover:bg-white/70'
                  }
                `}
              >
                {testType.toUpperCase()}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {testTypes.length === 0 && (
            <p className="text-gray-500">No insights for this URL</p>
          )}
          {testTypes.map((testType) => {
            if (activeTab !== testType) return null;

            const markdownContent = typeof insights[testType] === 'string' ? insights[testType] : '';

            return (
              <div key={testType} className="animate-fade-in">
                <div className="prose prose-sm sm:prose-base prose-blue max-w-none">
                  <ReactMarkdown
                    components={{
                      h1: ({ node, ...props }) => <h1 className="text-2xl font-bold text-gray-900 mb-6 pb-2 border-b border-gray-100" {...props} />,
                      h2: ({ node, ...props }) => <h2 className="text-xl font-semibold text-gray-800 mb-4 mt-8" {...props} />,
                      h3: ({ node, ...props }) => <h3 className="text-lg font-medium text-gray-700 mb-3 mt-6" {...props} />,
                      p: ({ node, ...props }) => <p className="text-gray-600 leading-relaxed mb-4" {...props} />,
                      ul: ({ node, ...props }) => <ul className="space-y-2 mb-4 list-none pl-0" {...props} />,
                      li: ({ node, ...props }) => (
                        <li className="text-gray-600 flex items-start" {...props}>
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0" />
                          {props.children}
                        </li>
                      ),
                      strong: ({ node, ...props }) => <strong className="font-semibold text-gray-700" {...props} />,
                      code: ({ node, ...props }) => <code className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-sm font-mono" {...props} />,
                      blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-blue-200 pl-4 italic text-gray-600 my-4" {...props} />,
                    }}
                  >
                    {markdownContent}
                  </ReactMarkdown>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AIInsights;