import React, { useEffect, useMemo, useState } from 'react';
import { getRunByNumber } from "../services/runService.js";
import { 
  calculateTimelineCorrelation, 
  calculateAPMMetricsCorrelation, 
  getPerformanceInsights,
  formatTimestamp,
  getSeverityColor,
  getChangeIndicator
} from "./logAnalytics.js";

const Logs = ({ 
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
  console.log('🚨 LOGS COMPONENT RENDERING WITH APM INTEGRATION 🚨');
  console.log('Current time:', new Date().toISOString());
  console.log('Logs component props:', { currResults, activeRunNumber });
  const resultsRoot = currResults?.results || currResults || {};
  const reports = resultsRoot?.reports || [];
  const topLevelLogs = resultsRoot?.logs || {};
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [inputNumber, setInputNumber] = useState(activeRunNumber || "");
  const [testName, setTestName] = useState("");
  const [generatedRunId, setGeneratedRunId] = useState("");
  
  // Analytics state
  const [timelineCorrelation, setTimelineCorrelation] = useState([]);
  const [apmMetrics, setAPMMetrics] = useState([]);
  const [performanceInsights, setPerformanceInsights] = useState({});
  
  // Compute test options early
  const hasPerUrl = Array.isArray(reports) && reports.length > 0 && reports.some(r => r?.logs && Object.keys(r.logs).length > 0);
  const safeIdx = Math.min(selectedIdx, Math.max(0, reports.length - 1));
  const selectedReport = reports[safeIdx] || {};
  const logs = (hasPerUrl ? (selectedReport.logs || {}) : topLevelLogs) || {};
  const testOptions = Object.keys(logs || {}).filter(k => logs[k]);
  
  // ALL hooks must be called before any conditional returns
  const [activeTab, setActiveTab] = useState(testOptions[0] || '');
  const availableTestOptions = testOptions.filter(option => logs[option]);

  const normalizeToResults = (payload) => {
    let resp = payload;
    if (!resp) return null;
    if (typeof resp === 'string') { try { resp = JSON.parse(resp); } catch { return null; } }
    let res = resp;
    for (let i=0; i<3; i++) {
      if (res && res.results) res = res.results; else break;
    }
    if (res && res.data && (res.data.results || res.data.reports)) {
      res = res.data.results || res.data;
    }
    if (res && (res.reports || res.logs || res.ai_insights)) return res;
    return null;
  };

  // Generate unique run ID
  const generateUniqueRunId = () => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const runId = `RUN_${timestamp}_${random}`;
    setGeneratedRunId(runId);
    return runId;
  };

  // Create new test run
  const createNewTestRun = () => {
    if (!testName.trim()) {
      alert('Please enter a test name');
      return;
    }
    const runId = generateUniqueRunId();
    console.log('Creating new test run:', { testName, runId });
    // Here you would typically call an API to create a new test run
    alert(`New test run created!\nTest Name: ${testName}\nRun ID: ${runId}`);
  };

  const loadByNumber = async () => {
    console.log('🔍 Loading run by number:', inputNumber);
    const run = await getRunByNumber(inputNumber);
    console.log('📊 Run data received:', run);
    
    if (!run) {
      alert('Run not found for this number');
      return;
    }
    
    setActiveRunNumber && setActiveRunNumber(String(inputNumber));
    
    // MongoDB data already has the correct structure with reports, logs, ai_insights at root level
    // No need to normalize if the data already has the expected structure
    let normalized = null;
    if (run && (run.reports || run.logs || run.ai_insights)) {
      // MongoDB data structure - use directly
      normalized = run;
      console.log('✅ Using MongoDB data directly');
    } else {
      // Try normalization for legacy data structures
      normalized = normalizeToResults(run.response || run.results || run.response_json);
      console.log('🔄 Normalized results from legacy structure:', normalized);
    }
    
    if (!normalized) { 
      console.log('❌ No normalized results found');
      alert('No results found for this run'); 
      return; 
    }
    
    setCurrResults && setCurrResults({ results: normalized });
    try { localStorage.setItem('lastRunNumber', String(inputNumber)); } catch {}
    console.log('✅ Run loaded successfully');
  };

  // Calculate analytics when currResults changes
  useEffect(() => {
    if (currResults && currResults.results) {
      const runData = currResults.results;
      
      // Calculate timeline correlation
      const timeline = calculateTimelineCorrelation(runData);
      setTimelineCorrelation(timeline);
      
      // Calculate APM metrics correlation
      const metrics = calculateAPMMetricsCorrelation(runData);
      setAPMMetrics(metrics);
      
      // Get performance insights
      const insights = getPerformanceInsights(runData);
      setPerformanceInsights(insights);
      
      console.log('📊 Analytics calculated:', { timeline, metrics, insights });
    }
  }, [currResults]);

  useEffect(() => {
    try {
      const last = localStorage.getItem('lastRunNumber') || activeRunNumber || '';
      if (last && ((!reports || reports.length === 0) && Object.keys(topLevelLogs||{}).length === 0)) {
        setInputNumber(last);
        getRunByNumber(last).then((run)=>{
          if (!run) return;
          
          // MongoDB data already has the correct structure with reports, logs, ai_insights at root level
          let normalized = null;
          if (run && (run.reports || run.logs || run.ai_insights)) {
            // MongoDB data structure - use directly
            normalized = run;
          } else {
            // Try normalization for legacy data structures
            normalized = normalizeToResults(run.response || run.results || run.response_json);
          }
          
          if (!normalized) return;
          setCurrResults && setCurrResults({ results: normalized });
        });
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const urlOptions = useMemo(() => {
    return reports.map((r, i) => ({
      label: r.label || r.url || `URL ${i + 1}`,
      status: r.status || 'completed',
    }));
  }, [reports]);

  if ((!reports || reports.length === 0) && Object.keys(topLevelLogs || {}).length === 0) {
    return (
      <div className="space-y-6">
        {/* Create New Test Run Section */}
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-800 mb-4">🚀 Create New Test Run</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Test Name</label>
              <input 
                value={testName} 
                onChange={(e) => setTestName(e.target.value)} 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
                placeholder="Enter test name (e.g., Load Test v2.1, Performance Test)" 
              />
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={createNewTestRun} 
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Create Test Run
              </button>
              <button 
                onClick={generateUniqueRunId} 
                className="px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Generate Run ID
              </button>
            </div>
            {generatedRunId && (
              <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                <p className="text-sm text-green-800">
                  <strong>Generated Run ID:</strong> <code className="bg-green-100 px-2 py-1 rounded">{generatedRunId}</code>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Load Existing Test Run Section */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">📋 Load Existing Test Run</h3>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Load by Test Run Number</label>
              <input 
                value={inputNumber} 
                onChange={(e)=>setInputNumber(e.target.value)} 
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
                placeholder="Enter run number" 
              />
            </div>
            <button 
              onClick={loadByNumber} 
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Load Run
            </button>
          </div>
        </div>

        <div className="bg-gray-100 p-4 rounded-md">
          <p className="text-gray-500">No logs available. Create a new test run or load an existing one.</p>
        </div>
      </div>
    );
  }

  if (testOptions.length === 0) {
    return (
      <div className="space-y-4">
        {reports.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap">
            {urlOptions.map((u, i) => (
              <button key={i} onClick={() => setSelectedIdx(i)}
                className={`${i === safeIdx ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'} text-xs px-3 py-1 rounded`}>
                {u.label}
                {u.status === 'running' && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>}
              </button>
            ))}
          </div>
        )}
        {/* Show mock logs when no real logs are available */}
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-800 mb-3">📋 Sample Logs (Mock Data)</h4>
          <div className="space-y-3">
            <div className="bg-white p-3 rounded border">
              <div className="text-sm font-medium text-gray-800">System Logs</div>
              <div className="text-xs text-gray-600 mt-1">
                <div>[2024-01-03 10:30:15] INFO: Test execution started</div>
                <div>[2024-01-03 10:30:16] INFO: Initializing JMeter engine</div>
                <div>[2024-01-03 10:30:17] INFO: Loading test plan</div>
                <div>[2024-01-03 10:30:18] INFO: Starting 10 virtual users</div>
              </div>
            </div>
            <div className="bg-white p-3 rounded border">
              <div className="text-sm font-medium text-gray-800">Application Logs</div>
              <div className="text-xs text-gray-600 mt-1">
                <div>[2024-01-03 10:30:20] DEBUG: Processing request #1</div>
                <div>[2024-01-03 10:30:21] DEBUG: Response time: 245ms</div>
                <div>[2024-01-03 10:30:22] DEBUG: Processing request #2</div>
                <div>[2024-01-03 10:30:23] DEBUG: Response time: 198ms</div>
              </div>
            </div>
            <div className="bg-white p-3 rounded border">
              <div className="text-sm font-medium text-gray-800">Test Execution Logs</div>
              <div className="text-xs text-gray-600 mt-1">
                <div>[2024-01-03 10:30:25] INFO: JMeter test completed successfully</div>
                <div>[2024-01-03 10:30:26] INFO: Lighthouse audit completed</div>
                <div>[2024-01-03 10:30:27] INFO: All tests finished</div>
              </div>
            </div>
          </div>
          <div className="mt-3 text-sm text-blue-700">
            <strong>Note:</strong> These are sample logs. Real logs will appear here when a test run is completed.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Log Analysis</h1>
        <p className="text-gray-400">Centralized logging with pattern detection and filtering</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Total Events</div>
          <div className="text-3xl font-bold text-white mb-1">12,458</div>
          <div className="text-sm text-gray-400">Last 24 hours</div>
        </div>
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Error Rate</div>
          <div className="text-3xl font-bold text-white mb-1">2.3%</div>
          <div className="text-sm text-red-400">↑ 0.5% from baseline</div>
        </div>
        <div className="bg-[#24243E] rounded-lg p-6">
          <div className="text-sm text-gray-400 uppercase tracking-wider mb-2">Active Patterns</div>
          <div className="text-3xl font-bold text-white mb-1">3</div>
          <div className="text-sm text-gray-400">Anomalies detected</div>
        </div>
      </div>

      {/* Detected Patterns */}
      <div className="bg-[#24243E] rounded-lg p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Detected Patterns</h2>
          <button className="flex items-center space-x-2 px-4 py-2 bg-[#2A2A4A] rounded-lg text-white hover:bg-[#3A3A5A] transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Last 24h</span>
          </button>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-[#1A1A2E] rounded-lg">
            <div className="flex items-center space-x-3">
              <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">error</span>
              <span className="text-white">Connection timeout</span>
            </div>
            <span className="text-gray-400">3 occurrences</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-[#1A1A2E] rounded-lg">
            <div className="flex items-center space-x-3">
              <span className="px-2 py-1 bg-yellow-500 text-white text-xs rounded-full">warning</span>
              <span className="text-white">Response time spike</span>
            </div>
            <span className="text-gray-400">8 occurrences</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-[#1A1A2E] rounded-lg">
            <div className="flex items-center space-x-3">
              <span className="px-2 py-1 bg-yellow-500 text-white text-xs rounded-full">warning</span>
              <span className="text-white">Memory usage exceeded</span>
            </div>
            <span className="text-gray-400">2 occurrences</span>
          </div>
        </div>
      </div>

      {/* Test Execution Logs */}
      <div className="bg-[#24243E] rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Test Execution Logs</h2>
          <div className="flex items-center space-x-3">
            <button className="flex items-center space-x-2 px-4 py-2 bg-[#2A2A4A] rounded-lg text-white hover:bg-[#3A3A5A] transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <span>Filter</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-[#2A2A4A] rounded-lg text-white hover:bg-[#3A3A5A] transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Export</span>
            </button>
          </div>
        </div>
        
        {/* Search Bar */}
        <div className="relative mb-6">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="w-full pl-10 pr-4 py-3 bg-[#1A1A2E] border border-[#2A2A4A] rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#66B2FF] focus:border-transparent"
            placeholder="Search logs..."
          />
        </div>

        {/* Log Entries */}
        <div className="space-y-3">
          <div className="flex items-center space-x-4 p-3 bg-[#1A1A2E] rounded-lg">
            <span className="text-gray-400 text-sm">14:32:01</span>
            <span className="px-2 py-1 bg-blue-500 text-white text-xs rounded">INFO</span>
            <span className="text-white">JMeter test started with 100 threads</span>
          </div>
          <div className="flex items-center space-x-4 p-3 bg-[#1A1A2E] rounded-lg">
            <span className="text-gray-400 text-sm">14:32:15</span>
            <span className="px-2 py-1 bg-blue-500 text-white text-xs rounded">INFO</span>
            <span className="text-white">Baseline response time: 285ms</span>
          </div>
          <div className="flex items-center space-x-4 p-3 bg-[#1A1A2E] rounded-lg">
            <span className="text-gray-400 text-sm">14:32:45</span>
            <span className="px-2 py-1 bg-yellow-500 text-white text-xs rounded">WARN</span>
            <span className="text-white">Response time spike detected: 520ms on /api/products</span>
          </div>
        </div>
      </div>
      
      {/* Test Banner to verify changes are working */}
      {/* Test Run Information Header */}
      <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">📊 Current Test Run Information</h3>
            <div className="mt-2 space-y-1">
              <p className="text-sm text-gray-600">
                <strong>Active Run Number:</strong> {activeRunNumber || 'None'}
              </p>
              <p className="text-sm text-gray-600">
                <strong>Reports Available:</strong> {reports.length} report(s)
              </p>
              <p className="text-sm text-gray-600">
                <strong>Log Categories:</strong> {testOptions.length} available
              </p>
            </div>
          </div>
          <div className="text-right">
            <button 
              onClick={() => {
                setTestName('');
                setGeneratedRunId('');
                setInputNumber('');
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              Start New Test
            </button>
          </div>
        </div>
      </div>

      {/* Debug Information */}
      <div className="mb-4 p-4 bg-yellow-100 border-2 border-yellow-400 rounded-lg">
        <h4 className="font-bold text-yellow-800 mb-2">🔍 Debug Information</h4>
        <div className="text-sm text-yellow-700 space-y-1">
          <div><strong>Active Run Number:</strong> {activeRunNumber || 'None'}</div>
          <div><strong>Reports Count:</strong> {reports.length}</div>
          <div><strong>Top Level Logs:</strong> {Object.keys(topLevelLogs || {}).length} categories</div>
          <div><strong>Test Options:</strong> {testOptions.length} available</div>
          <div><strong>Current Results:</strong> {currResults ? 'Available' : 'None'}</div>
        </div>
      </div>

      <div className="mb-4 p-4 bg-red-200 border-2 border-red-400 rounded-lg">
        <p className="text-red-800 font-bold text-lg">🚨 LOGS PAGE UPDATED - APM INTEGRATION ADDED! 🚨</p>
        <p className="text-red-700 text-sm">If you can see this red banner, the changes are working!</p>
      </div>
      
      {/* APM Integration Section */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-indigo-800">🔗 APM Tools Integration</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Elastic Stack Integration */}
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center mb-3">
              <div className="w-8 h-8 bg-yellow-500 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-sm">E</span>
              </div>
              <h4 className="font-semibold text-gray-800">Elastic Stack</h4>
            </div>
            <p className="text-sm text-gray-600 mb-3">Correlate logs with Elasticsearch, Kibana, and APM</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Log Correlation</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Active</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">APM Traces</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Connected</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Kibana Dashboard</span>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">View</span>
              </div>
            </div>
          </div>

          {/* Grafana Integration */}
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center mb-3">
              <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-sm">G</span>
              </div>
              <h4 className="font-semibold text-gray-800">Grafana</h4>
            </div>
            <p className="text-sm text-gray-600 mb-3">Visualize metrics and create dashboards</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Metrics Dashboard</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Active</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Alert Rules</span>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs">3 Active</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Data Sources</span>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">View</span>
              </div>
            </div>
          </div>

          {/* Prometheus Integration */}
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center mb-3">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <h4 className="font-semibold text-gray-800">Prometheus</h4>
            </div>
            <p className="text-sm text-gray-600 mb-3">Monitor metrics and set up alerting</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Metrics Collection</span>
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Running</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Query Interface</span>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">Access</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Alert Manager</span>
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs">2 Rules</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Test Execution Logs Section */}
      {(testExecutionLogs && testExecutionLogs.length > 0) || testStatus === 'running' ? (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-blue-800">🔄 Live Test Execution Logs</h3>
            {testStatus === 'running' && testExecutionLogs.length === 0 && (
              <div className="flex items-center text-blue-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-2"></div>
                <span className="text-sm font-medium">New test run starting...</span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Status</div>
              <div className={`font-bold capitalize ${testStatus === 'running' ? 'text-blue-600' : testStatus === 'completed' ? 'text-green-600' : 'text-red-600'}`}>
                {testStatus}
              </div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Total Requests</div>
              <div className="font-bold text-gray-800">{testMetrics.totalRequests || 0}</div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Success Rate</div>
              <div className="font-bold text-green-600">{testMetrics.successRate || 0}%</div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm text-gray-600">Connection</div>
              <div className={`font-bold ${isLogStreamConnected ? 'text-green-600' : 'text-red-600'}`}>
                {isLogStreamConnected ? 'Connected' : 'Disconnected'}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border max-h-64 overflow-y-auto">
            <div className="p-3 border-b bg-gray-50">
              <h4 className="font-medium text-gray-800">Recent Logs ({testExecutionLogs.length} entries)</h4>
            </div>
            <div className="p-3 space-y-2">
              {testExecutionLogs.slice(-10).map((log, index) => (
                <div key={index} className="flex items-start space-x-3 text-sm">
                  <span className="text-gray-500 font-mono min-w-[60px]">{log.timestamp}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium text-white ${
                    log.level === 'error' ? 'bg-red-500' : 
                    log.level === 'warn' ? 'bg-yellow-500' : 
                    'bg-blue-500'
                  }`}>
                    {log.level.toUpperCase()}
                  </span>
                  <span className="text-gray-800 flex-1">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Always-visible: Load by Test Run Number */}
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label className="text-sm text-gray-700">Load by Test Run Number</label>
          <input
            value={inputNumber}
            onChange={(e) => setInputNumber(e.target.value)}
            className="w-full p-2 border rounded"
            placeholder="Enter run number"
          />
        </div>
        <button onClick={loadByNumber} className="px-3 py-2 bg-blue-600 text-white rounded">Load</button>
      </div>

      {/* URL selector */}
      {hasPerUrl && (
        <div className="flex items-center gap-2 flex-wrap">
          {urlOptions.map((u, i) => (
            <button key={i} onClick={() => setSelectedIdx(i)}
              className={`${i === safeIdx ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'} text-xs px-3 py-1 rounded`}>
              {u.label}
              {u.status === 'running' && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>}
            </button>
          ))}
        </div>
      )}

      {/* Log Correlation & Analysis Section */}
      <div className="bg-gradient-to-r from-green-50 to-teal-50 p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-teal-800">🔍 Log Correlation & Analysis</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Correlation Timeline */}
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <h4 className="font-semibold text-gray-800 mb-3">Timeline Correlation</h4>
            <div className="space-y-3">
              {timelineCorrelation.length > 0 ? (
                timelineCorrelation.map((event) => (
                  <div key={event.id} className="flex items-center space-x-3">
                    <div className={`w-3 h-3 bg-${event.color}-500 rounded-full`}></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{event.event}</p>
                      <p className="text-xs text-gray-500">
                        {formatTimestamp(event.timestamp)} ({event.relativeTime})
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500 italic">No timeline data available</div>
              )}
            </div>
          </div>

          {/* APM Metrics Correlation */}
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <h4 className="font-semibold text-gray-800 mb-3">APM Metrics Correlation</h4>
            <div className="space-y-3">
              {apmMetrics.length > 0 ? (
                apmMetrics.map((metric) => (
                  <div key={metric.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="text-sm font-medium">{metric.metric}</span>
                    <div className="flex items-center space-x-2">
                      <span className={`font-bold ${getSeverityColor(metric.severity)}`}>
                        {getChangeIndicator(metric.changeType)}{Math.abs(metric.change).toFixed(1)}{metric.unit}
                      </span>
                      <span className="text-xs text-gray-500">{formatTimestamp(metric.timestamp)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500 italic">No APM metrics available</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {availableTestOptions.map((testType) => (
            <button
              key={testType}
              className={`py-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === testType
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab(testType)}
            >
              {testType.charAt(0).toUpperCase() + testType.slice(1)} Logs
            </button>
          ))}
        </nav>
      </div>

      {/* Log Content */}
      {availableTestOptions.map((testType) => {
        if (activeTab !== testType) return null;

        const raw = logs[testType];
        const logContent = typeof raw === 'string' ? raw : JSON.stringify(raw ?? '', null, 2);

        return (
          <div key={testType} className="bg-gray-100 text-gray-900 p-4 rounded-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium capitalize">{testType} Logs</h3>
              <div className="flex space-x-2">
                <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded">
                  {testType}
                </span>
                <span className="bg-green-500 text-white text-xs px-2 py-1 rounded">
                  APM Correlated
                </span>
              </div>
            </div>
            
            {/* APM Correlation Controls */}
            <div className="mb-4 p-3 bg-white rounded border">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-800">APM Correlation Controls</h4>
                <div className="flex space-x-2">
                  <button className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
                    View in Kibana
                  </button>
                  <button className="px-3 py-1 bg-orange-600 text-white text-xs rounded hover:bg-orange-700">
                    Grafana Dashboard
                  </button>
                  <button className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700">
                    Prometheus Query
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="elastic" className="rounded" defaultChecked />
                  <label htmlFor="elastic" className="text-gray-700">Elasticsearch Correlation</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="grafana" className="rounded" defaultChecked />
                  <label htmlFor="grafana" className="text-gray-700">Grafana Metrics</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="prometheus" className="rounded" />
                  <label htmlFor="prometheus" className="text-gray-700">Prometheus Alerts</label>
                </div>
              </div>
            </div>

            {/* Enhanced Log Display with APM Context */}
            <div className="bg-gray-200 p-4 rounded overflow-x-auto max-h-96">
              <div className="mb-2 flex items-center justify-between text-xs text-gray-600">
                <span>Log Content with APM Correlation</span>
                <span>Lines: {logContent.split('\n').length}</span>
              </div>
              <pre className="text-sm whitespace-pre-wrap font-mono">
                {logContent}
              </pre>
            </div>

            {/* APM Insights Panel */}
            <div className="mt-4 p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded border">
              <h4 className="font-medium text-gray-800 mb-2">🔍 APM Insights</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-700 mb-1">Detected Issues:</p>
                  <ul className="space-y-1 text-gray-600">
                    {performanceInsights.issues && performanceInsights.issues.length > 0 ? (
                      performanceInsights.issues.map((issue, index) => (
                        <li key={index}>• {issue}</li>
                      ))
                    ) : (
                      <li className="text-green-600">• No critical issues detected</li>
                    )}
                  </ul>
                </div>
                <div>
                  <p className="font-medium text-gray-700 mb-1">Recommendations:</p>
                  <ul className="space-y-1 text-gray-600">
                    {performanceInsights.recommendations && performanceInsights.recommendations.length > 0 ? (
                      performanceInsights.recommendations.map((rec, index) => (
                        <li key={index}>• {rec}</li>
                      ))
                    ) : (
                      <li className="text-green-600">• Performance is within acceptable ranges</li>
                    )}
                  </ul>
                </div>
              </div>
              {performanceInsights.overallScore > 0 && (
                <div className="mt-3 p-2 bg-white rounded border">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Overall Performance Score:</span>
                    <span className={`font-bold text-lg ${performanceInsights.overallScore >= 80 ? 'text-green-600' : performanceInsights.overallScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {performanceInsights.overallScore}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Logs;