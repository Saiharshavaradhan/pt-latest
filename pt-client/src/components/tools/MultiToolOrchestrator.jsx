import React, { useState } from "react";
import TestExecutionMonitor from "../TestExecutionMonitor";
import { runPerformanceAnalysis } from "../../services/performanceService.js";
import JMeterLogo from "../logos/JMeterLogo";
import LocustLogo from "../logos/LocustLogo";
import K6Logo from "../logos/K6Logo";
import LighthouseLogo from "../logos/LighthouseLogo";

export default function MultiToolOrchestrator({
  loading,
  setLoading,
  setCurrResults,
  goToMonitor,
  activeRunNumber,
  setActiveRunNumber,
  // Test Execution Monitor state (persistent across navigation)
  showExecutionMonitor,
  setShowExecutionMonitor,
  currentTestRunId,
  setCurrentTestRunId,
  testResults,
  setTestResults,
  // Test execution logs state (persistent across navigation)
  testExecutionLogs,
  setTestExecutionLogs,
  testStatus,
  setTestStatus,
  testMetrics,
  setTestMetrics,
  isLogStreamConnected,
  setIsLogStreamConnected,
}) {
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [showRunConfirmationDialog, setShowRunConfirmationDialog] = useState(false);
  const [activeTab, setActiveTab] = useState("context");
  const [selectedTools, setSelectedTools] = useState([]);
  const [savedConfig, setSavedConfig] = useState(null);
  const [isTestRunning, setIsTestRunning] = useState(false);
  
  // Handle test completion
  const handleTestComplete = (result) => {
    console.log("Test completed:", result);
    // You can add logic here to handle test completion
    // For example, update results, show summary, etc.
  };

  // Handle going back to orchestrator
  const handleBackToOrchestrator = () => {
    console.log("Back to Orchestrator clicked - hiding execution monitor");
    setShowExecutionMonitor(false);
    setCurrentTestRunId(null);
    setIsTestRunning(false);
    // Clear logs and reset state when going back
    setTestExecutionLogs([]);
    setTestStatus('idle');
    setTestMetrics({
      totalRequests: 0,
      successRate: 0,
      avgResponseTime: 0,
      errorCount: 0
    });
    setIsLogStreamConnected(false);
  };
  
  // Available tools
  const availableTools = [
    { id: "jmeter", name: "JMeter", icon: JMeterLogo, description: "Load Testing" },
    { id: "locust", name: "Locust", icon: LocustLogo, description: "Distributed Testing" },
    { id: "lighthouse", name: "Lighthouse", icon: LighthouseLogo, description: "Web Performance" },
    { id: "k6", name: "K6", icon: K6Logo, description: "Advanced Testing" }
  ];

  // Handle tool selection
  const handleToolSelection = (toolId) => {
    setSelectedTools(prev => {
      if (prev.includes(toolId)) {
        return prev.filter(id => id !== toolId);
      } else {
        return [...prev, toolId];
      }
    });
  };

  // Run test execution
  const runTest = async () => {
    if (!savedConfig) {
      alert("Please configure the test first!");
      return;
    }

    if (!savedConfig.generalConfig.targetUrl || savedConfig.generalConfig.targetUrl.trim() === '') {
      alert("Please set a target URL in the configuration!");
      return;
    }

    if (savedConfig.selectedTools.length === 0) {
      alert("Please select at least one testing tool!");
      return;
    }

    setIsTestRunning(true);
    
    try {
      // Clear previous logs and reset state for new test run
      setTestExecutionLogs([]);
      setTestStatus('running');
      setTestMetrics({
        totalRequests: 0,
        successRate: 0,
        avgResponseTime: 0,
        errorCount: 0
      });
      setIsLogStreamConnected(false);
      
      // Generate unique test run ID
      const testRunId = `RUN_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      
      // Set current test run ID and show execution monitor
      setCurrentTestRunId(testRunId);
      setShowExecutionMonitor(true);
      
      // Create test execution payload (client-side only)
      const testPayload = {
        runId: testRunId,
        timestamp: new Date().toISOString(),
        config: savedConfig,
        status: "running"
      };

      console.log("Starting test execution with payload:", testPayload);

      // Use the performance service to run analysis
      const result = await runPerformanceAnalysis(savedConfig);
      
      console.log("Test execution result:", result);
      
      // Store test results for the monitor
      setTestResults(result.results || {});
      
      // Update current results
      if (setCurrResults) {
        setCurrResults(result.results || {});
      }
      
      // Set active run number
      if (setActiveRunNumber) {
        setActiveRunNumber(testRunId);
      }
      
      // Test execution started successfully - monitor is already showing
      console.log(`Test execution started successfully! Run ID: ${testRunId}`);
      
    } catch (error) {
      console.error("Test execution failed:", error);
      alert(`Test execution failed: ${error.message}`);
      // Hide execution monitor on error
      setShowExecutionMonitor(false);
      setCurrentTestRunId(null);
    } finally {
      setIsTestRunning(false);
    }
  };
  
  // Test Configuration State
  const [testConfig, setTestConfig] = useState({
    // Context Tab
    testTypes: ["API"], // Changed to array to support multiple selections
    toolTestSelections: {}, // New: tool-specific test type selections
    targetUrl: "",
    environment: "Development",
    // Metadata
    applicationName: "",
    buildId: "",
    versionTag: "",
    gitRef: "",
    protocol: "HTTPS",
    authentication: "None",
    requestMethod: "GET",
    requestPayload: "",
    
    // Load Profile Tab
    numUsers: 10,
    rampUpTime: 60,
    testDuration: 300,
    iterationsPerUser: 1,
    pacing: 0,
    thinkTime: 1,
    
    // Validation Tab
    expectedStatusCodes: [200],
    responseTimeThreshold: 2000,
    errorTolerance: 1,
    responseValidation: "",
    
    // Reporting Tab
    reportFormat: "HTML",
    exportDestination: "Local",
    baselineComparison: false,
    realtimeDashboard: true,
    
    // Advanced Tab
    jmeter: {
      // Load Profile
      no_of_users: 10,
      loop_count: 1,
      test_duration: 60,
      ramp_up: 10,
      // Advanced
      csvDataPath: "",
      propertiesFile: ""
    },
    locust: {
      // Load Profile
      users: 10,
      spawnRate: 2,
      duration: 60,
      // Advanced
      pythonScriptPath: "",
      host: ""
    },
    k6: {
      // Load Profile
      virtualUsers: 20,
      duration: 120,
      // Advanced
      jsScriptPath: "",
      thresholds: "http_req_duration: avg < 2000"
    },
    lighthouse: {
      device: "desktop",
      throttling: "4g",
      categories: ["performance", "accessibility", "best-practices", "seo"],
      viewport: { width: 1920, height: 1080 },
      runsPerPage: 3
    }
  });

  // Configuration Dialog Tabs
  const tabs = [
    { id: "context", name: "Context", icon: "🎯" },
    { id: "loadprofile", name: "Load Profile", icon: "👥" }
  ];

  // Update config helper
  const updateConfig = (section, field, value) => {
    if (section) {
      setTestConfig(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      }));
    } else {
      setTestConfig(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  // Render tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case "context":
        return (
          <div className="space-y-4">
            {/* Metadata section */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-base font-semibold text-gray-900 flex items-center">
                  <span className="mr-2 text-blue-600">📋</span>
                  Test Metadata
                </h3>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">Application Name</label>
                <input
                  type="text"
                  value={testConfig.applicationName}
                  onChange={(e) => updateConfig(null, "applicationName", e.target.value)}
                      placeholder="e.g., TalentLens Web Portal"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                />
              </div>
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">Build Number / ID</label>
                <input
                  type="text"
                  value={testConfig.buildId}
                  onChange={(e) => updateConfig(null, "buildId", e.target.value)}
                      placeholder="e.g., Build_2025.01.15_#1023"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                />
              </div>
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">Version / Release Tag</label>
                <input
                  type="text"
                  value={testConfig.versionTag}
                  onChange={(e) => updateConfig(null, "versionTag", e.target.value)}
                      placeholder="e.g., v3.5.2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                />
              </div>
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">Branch / Commit Hash</label>
                <input
                  type="text"
                  value={testConfig.gitRef}
                  onChange={(e) => updateConfig(null, "gitRef", e.target.value)}
                      placeholder="e.g., feature/perf-optimization, abc1234"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-sm"
                    />
                  </div>
                </div>
                <div className="mt-4 max-w-md">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Target Environment</label>
                  <select 
                    value={testConfig.environment}
                    onChange={(e) => updateConfig(null, "environment", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-sm"
                  >
                    <option value="Development">🔧 Development</option>
                    <option value="QA">🧪 QA Testing</option>
                    <option value="Staging">🚀 Staging</option>
                    <option value="Production">🏭 Production</option>
                  </select>
                </div>
              </div>
            </div>


            {/* Test Type Configuration */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-base font-semibold text-gray-900 flex items-center">
                  <span className="mr-2 text-purple-600">⚙️</span>
                  Test Type Configuration
                </h3>
              </div>
              <div className="p-4">
                {selectedTools.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-gray-400 text-4xl mb-3">🔧</div>
                    <h4 className="text-base font-medium text-gray-900 mb-2">No Tools Selected</h4>
                    <p className="text-sm text-gray-600 mb-3">Please select at least one testing tool to configure test types.</p>
                    <button
                      onClick={() => setShowConfigDialog(false)}
                      className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
                    >
                      Go Back to Tool Selection
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse bg-white rounded-lg border border-gray-200">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="border border-gray-200 px-4 py-3 text-left text-sm font-medium text-gray-700">
                              Test Type
                            </th>
                            {selectedTools.map(tool => (
                              <th key={tool} className="border border-gray-200 px-4 py-3 text-center text-sm font-medium text-gray-700">
                                <div className="flex items-center justify-center">
                                  <span className="mr-1">
                                    {tool === 'jmeter' && '🔧'}
                                    {tool === 'locust' && '🐍'}
                                    {tool === 'k6' && '⚡'}
                                    {tool === 'lighthouse' && '🌐'}
                                  </span>
                                  {availableTools.find(t => t.id === tool)?.name}
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                  {(() => {
                            // Define tool-test type mappings
                            const toolTestTypeMapping = {
                              jmeter: ["API", "Web"],
                              locust: ["API", "Web"],
                              k6: ["API", "Web"],
                              lighthouse: ["Web"]
                            };
                            
                            // Get all unique test types
                            const allTestTypes = ["API", "Web"];
                            
                            return allTestTypes.map((testType, index) => (
                              <tr key={testType} className="hover:bg-blue-50 transition-colors">
                                <td className="border border-gray-200 px-4 py-3 text-sm font-medium text-gray-800">
                                  <div className="flex items-center">
                                    <span className="mr-2">
                                      {testType === 'API' ? '🔌' : '🌐'}
                                    </span>
                                    {testType} Testing
                                  </div>
                                </td>
                                {selectedTools.map(tool => {
                                  const isApplicable = toolTestTypeMapping[tool]?.includes(testType) || false;
                                  const isSelected = testConfig.toolTestSelections[tool]?.[testType] || false;
                                  
                                  return (
                                    <td key={`${tool}-${testType}`} className="border border-gray-200 px-4 py-3 text-center">
                                      <div className="flex justify-center">
                                        <label className="cursor-pointer">
                        <input 
                          type="checkbox"
                                            checked={isSelected}
                                            disabled={!isApplicable}
                                            onChange={() => {
                                              const newSelections = {
                                                ...testConfig.toolTestSelections,
                                                [tool]: {
                                                  ...testConfig.toolTestSelections[tool],
                                                  [testType]: !isSelected
                                                }
                                              };
                                              updateConfig(null, "toolTestSelections", newSelections);
                                              
                                              // Also update the legacy testTypes array for backward compatibility
                                              const allSelectedTypes = Object.values(newSelections)
                                                .flatMap(toolSelections => 
                                                  Object.entries(toolSelections)
                                                    .filter(([_, selected]) => selected)
                                                    .map(([type, _]) => type)
                                                );
                                              const uniqueTypes = [...new Set(allSelectedTypes)];
                                              updateConfig(null, "testTypes", uniqueTypes);
                                            }}
                                            className={`w-4 h-4 rounded border-2 transition-all duration-200 ${
                                              isApplicable
                                                ? isSelected
                                                  ? "bg-blue-600 border-blue-600 text-white"
                                                  : "border-gray-300 text-blue-600 hover:border-blue-400"
                                                : "border-gray-200 bg-gray-100 cursor-not-allowed"
                                            }`}
                                          />
                      </label>
                                      </div>
                                      {!isApplicable && (
                                        <div className="text-xs text-gray-400 mt-1">N/A</div>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                    ));
                  })()}
                        </tbody>
                      </table>
                </div>
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Tool-Specific Configuration Fields */}
            {(() => {
              const selectedCombinations = [];
              
              // Collect all selected tool-test type combinations
              Object.entries(testConfig.toolTestSelections || {}).forEach(([tool, testTypes]) => {
                Object.entries(testTypes).forEach(([testType, isSelected]) => {
                  if (isSelected) {
                    selectedCombinations.push({ tool, testType });
                  }
                });
              });

              if (selectedCombinations.length === 0) {
                return null;
              }

              return (
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                  <div className="p-3 border-b border-gray-100">
                    <h3 className="text-sm font-semibold text-gray-900 flex items-center">
                      <span className="mr-2 text-orange-600">🛠️</span>
                      Tool Configuration
                    </h3>
                  </div>
                  <div className="p-3">
                    <div className="space-y-2">
                      {selectedCombinations.map(({ tool, testType }, index) => (
                        <div key={`${tool}-${testType}`} className="border border-gray-200 rounded-md p-3 bg-gray-50">
                          <div className="flex items-center mb-2">
                            <span className="text-sm mr-2">
                              {tool === 'jmeter' && '🔧'}
                              {tool === 'locust' && '🐍'}
                              {tool === 'k6' && '⚡'}
                              {tool === 'lighthouse' && '🌐'}
                            </span>
                            <h5 className="text-sm font-semibold text-gray-900">
                              {availableTools.find(t => t.id === tool)?.name} - {testType}
                            </h5>
                          </div>
            
                        {/* JMeter API Test Configuration */}
                        {tool === 'jmeter' && testType === 'API' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Base URL</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_baseUrl`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_baseUrl`, e.target.value)}
                                  placeholder="https://api.example.com/v1/users"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Method</label>
                <select 
                                  value={testConfig[`${tool}_${testType}_method`] || 'GET'}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_method`, e.target.value)}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                >
                                  <option value="GET">GET</option>
                                  <option value="POST">POST</option>
                                  <option value="PUT">PUT</option>
                                  <option value="PATCH">PATCH</option>
                                  <option value="DELETE">DELETE</option>
                </select>
              </div>
            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Headers</label>
                              <textarea 
                                value={testConfig[`${tool}_${testType}_headers`] || ''}
                                onChange={(e) => updateConfig(null, `${tool}_${testType}_headers`, e.target.value)}
                                placeholder="Authorization: Bearer token&#10;Content-Type: application/json"
                                rows={2}
                                className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                              />
                            </div>
                            {testConfig[`${tool}_${testType}_method`] === 'GET' && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Query Params</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_queryParams`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_queryParams`, e.target.value)}
                                  placeholder="?page=2&limit=10"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                            )}
                            {(testConfig[`${tool}_${testType}_method`] === 'POST' || 
                              testConfig[`${tool}_${testType}_method`] === 'PUT' || 
                              testConfig[`${tool}_${testType}_method`] === 'PATCH') && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Request Body</label>
                                <textarea 
                                  value={testConfig[`${tool}_${testType}_body`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_body`, e.target.value)}
                                  placeholder='{"key": "value"}'
                                  rows={2}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {/* JMeter Web Test Configuration */}
                        {tool === 'jmeter' && testType === 'Web' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Target URL</label>
              <input 
                type="text"
                                  value={testConfig[`${tool}_${testType}_targetUrl`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_targetUrl`, e.target.value)}
                                  placeholder="https://example.com"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
              />
            </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Headers</label>
                                <textarea 
                                  value={testConfig[`${tool}_${testType}_headers`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_headers`, e.target.value)}
                                  placeholder="User-Agent: Mozilla/5.0&#10;Cache-Control: no-cache"
                                  rows={2}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Locust API Test Configuration */}
                        {tool === 'locust' && testType === 'API' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Base URL</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_baseUrl`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_baseUrl`, e.target.value)}
                                  placeholder="https://api.example.com/v1/users"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Method</label>
                <select 
                                  value={testConfig[`${tool}_${testType}_method`] || 'GET'}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_method`, e.target.value)}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                >
                                  <option value="GET">GET</option>
                                  <option value="POST">POST</option>
                                  <option value="PUT">PUT</option>
                                  <option value="PATCH">PATCH</option>
                                  <option value="DELETE">DELETE</option>
                </select>
                              </div>
              </div>
              <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Headers</label>
                              <textarea 
                                value={testConfig[`${tool}_${testType}_headers`] || ''}
                                onChange={(e) => updateConfig(null, `${tool}_${testType}_headers`, e.target.value)}
                                placeholder="Content-Type: application/json&#10;Authorization: Bearer token"
                                rows={2}
                                className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                              />
                            </div>
                            {testConfig[`${tool}_${testType}_method`] === 'GET' && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Query Params</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_queryParams`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_queryParams`, e.target.value)}
                                  placeholder="?page=2&limit=10"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                            )}
                            {(testConfig[`${tool}_${testType}_method`] === 'POST' || 
                              testConfig[`${tool}_${testType}_method`] === 'PUT' || 
                              testConfig[`${tool}_${testType}_method`] === 'PATCH') && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Request Body</label>
                                <textarea 
                                  value={testConfig[`${tool}_${testType}_body`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_body`, e.target.value)}
                                  placeholder='{"key": "value"}'
                                  rows={2}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {/* Locust Web Test Configuration */}
                        {tool === 'locust' && testType === 'Web' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Target URL</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_targetUrl`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_targetUrl`, e.target.value)}
                                  placeholder="https://example.com"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Headers</label>
                                <textarea 
                                  value={testConfig[`${tool}_${testType}_headers`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_headers`, e.target.value)}
                                  placeholder="User-Agent: Mozilla/5.0&#10;Cache-Control: no-cache"
                                  rows={2}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* K6 API Test Configuration */}
                        {tool === 'k6' && testType === 'API' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Base URL</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_baseUrl`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_baseUrl`, e.target.value)}
                                  placeholder="https://api.example.com/v1/users"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
              </div>
              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Method</label>
                <select 
                                  value={testConfig[`${tool}_${testType}_method`] || 'GET'}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_method`, e.target.value)}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                                  <option value="DELETE">DELETE</option>
                </select>
              </div>
            </div>
            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Headers</label>
              <textarea 
                                value={testConfig[`${tool}_${testType}_headers`] || ''}
                                onChange={(e) => updateConfig(null, `${tool}_${testType}_headers`, e.target.value)}
                                placeholder="Content-Type: application/json&#10;Authorization: Bearer token"
                                rows={2}
                                className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                              />
                            </div>
                            {testConfig[`${tool}_${testType}_method`] === 'GET' && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Query Params</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_queryParams`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_queryParams`, e.target.value)}
                                  placeholder="?category=electronics&limit=10"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                            )}
                            {(testConfig[`${tool}_${testType}_method`] === 'POST' || 
                              testConfig[`${tool}_${testType}_method`] === 'PUT' || 
                              testConfig[`${tool}_${testType}_method`] === 'PATCH') && (
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Request Body</label>
                                <textarea 
                                  value={testConfig[`${tool}_${testType}_body`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_body`, e.target.value)}
                placeholder='{"key": "value"}'
                                  rows={2}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
                            )}
                          </div>
                        )}

                        {/* K6 Web Test Configuration */}
                        {tool === 'k6' && testType === 'Web' && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Target URL</label>
                                <input 
                                  type="text"
                                  value={testConfig[`${tool}_${testType}_targetUrl`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_targetUrl`, e.target.value)}
                                  placeholder="https://example.com"
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Headers</label>
                                <textarea 
                                  value={testConfig[`${tool}_${testType}_headers`] || ''}
                                  onChange={(e) => updateConfig(null, `${tool}_${testType}_headers`, e.target.value)}
                                  placeholder="User-Agent: Mozilla/5.0&#10;Cache-Control: no-cache"
                                  rows={2}
                                  className="w-full px-2 py-1 border border-gray-300 rounded bg-white font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Lighthouse Web Test Configuration */}
                        {tool === 'lighthouse' && testType === 'Web' && (
                          <div className="space-y-2">
                            <div className="max-w-md">
                              <label className="block text-xs font-medium text-gray-600 mb-1">Target URL</label>
                              <input 
                                type="text"
                                value={testConfig[`${tool}_${testType}_targetUrl`] || ''}
                                onChange={(e) => updateConfig(null, `${tool}_${testType}_targetUrl`, e.target.value)}
                                placeholder="https://example.com"
                                className="w-full px-2 py-1 border border-gray-300 rounded bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-xs"
                              />
                            </div>
                          </div>
                        )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        );

      case "loadprofile":
        return (
          <div className="space-y-6">
            {selectedTools.length === 0 && (
              <div className="text-sm text-gray-500">Select at least one tool to configure its load profile.</div>
            )}

            {selectedTools.includes("jmeter") && (
              <div className="border rounded-lg p-4 bg-white">
                <h4 className="font-semibold mb-3">JMeter Load Profile</h4>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Users</label>
                    <input type="number" min="1" value={testConfig.jmeter.no_of_users}
                      onChange={(e)=>updateConfig("jmeter","no_of_users", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Loop Count</label>
                    <input type="number" min="1" value={testConfig.jmeter.loop_count}
                      onChange={(e)=>updateConfig("jmeter","loop_count", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Duration (s)</label>
                    <input type="number" min="1" value={testConfig.jmeter.test_duration}
                      onChange={(e)=>updateConfig("jmeter","test_duration", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Ramp Up (s)</label>
                    <input type="number" min="0" value={testConfig.jmeter.ramp_up}
                      onChange={(e)=>updateConfig("jmeter","ramp_up", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                </div>
              </div>
            )}

            {selectedTools.includes("locust") && (
              <div className="border rounded-lg p-4 bg-white">
                <h4 className="font-semibold mb-3">Locust Load Profile</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Users</label>
                    <input type="number" min="1" value={testConfig.locust.users}
                      onChange={(e)=>updateConfig("locust","users", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Spawn Rate</label>
                    <input type="number" min="1" value={testConfig.locust.spawnRate}
                      onChange={(e)=>updateConfig("locust","spawnRate", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Duration (s)</label>
                    <input type="number" min="1" value={testConfig.locust.duration}
                      onChange={(e)=>updateConfig("locust","duration", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                </div>
              </div>
            )}

            {selectedTools.includes("k6") && (
              <div className="border rounded-lg p-4 bg-white">
                <h4 className="font-semibold mb-3">K6 Load Profile</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Virtual Users</label>
                    <input type="number" min="1" value={testConfig.k6.virtualUsers}
                      onChange={(e)=>updateConfig("k6","virtualUsers", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Duration (s)</label>
                    <input type="number" min="1" value={testConfig.k6.duration}
                      onChange={(e)=>updateConfig("k6","duration", parseInt(e.target.value)||0)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                </div>
              </div>
            )}

            {selectedTools.includes("lighthouse") && (
              <div className="border rounded-lg p-4 bg-white">
                <h4 className="font-semibold mb-3">Lighthouse Load Profile</h4>

                {/* Device Type */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Device Type</label>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="lh-device"
                        value="desktop"
                        checked={testConfig.lighthouse.device === "desktop"}
                        onChange={(e)=>updateConfig("lighthouse","device", e.target.value)}
                      />
                      Desktop
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="lh-device"
                        value="mobile"
                        checked={testConfig.lighthouse.device === "mobile"}
                        onChange={(e)=>updateConfig("lighthouse","device", e.target.value)}
                      />
                      Mobile
                    </label>
                  </div>
                </div>

                {/* Network Throttling */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Network Throttling</label>
                  <select
                    value={testConfig.lighthouse.throttling}
                    onChange={(e)=>updateConfig("lighthouse","throttling", e.target.value)}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="4g">4G</option>
                    <option value="3g">3G</option>
                    <option value="2g">2G</option>
                    <option value="none">No Throttling</option>
                  </select>
                </div>

                {/* Audit Categories */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Audit Categories</label>
                  <div className="grid grid-cols-2 gap-3">
                    {["performance","accessibility","best-practices","seo"].map((cat)=> (
                      <label key={cat} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={testConfig.lighthouse.categories.includes(cat)}
                          onChange={(e)=>{
                            const checked = e.target.checked;
                            const prev = testConfig.lighthouse.categories;
                            const next = checked ? Array.from(new Set([...prev, cat])) : prev.filter(c=>c!==cat);
                            updateConfig("lighthouse","categories", next);
                          }}
                        />
                        <span className="capitalize">{cat.replace("-"," ")}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Viewport */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Viewport Width</label>
                    <input
                      type="number"
                      min="320"
                      value={testConfig.lighthouse.viewport.width}
                      onChange={(e)=>updateConfig("lighthouse","viewport", { ...testConfig.lighthouse.viewport, width: parseInt(e.target.value)||1920 })}
                      className="w-full p-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Viewport Height</label>
                    <input
                      type="number"
                      min="240"
                      value={testConfig.lighthouse.viewport.height}
                      onChange={(e)=>updateConfig("lighthouse","viewport", { ...testConfig.lighthouse.viewport, height: parseInt(e.target.value)||1080 })}
                      className="w-full p-2 border rounded-lg"
                    />
                  </div>
                </div>

                {/* Runs per page (optional) */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Runs per Page</label>
                    <input type="number" min="1" max="10" value={testConfig.lighthouse.runsPerPage}
                      onChange={(e)=>updateConfig("lighthouse","runsPerPage", parseInt(e.target.value)||1)}
                      className="w-full p-2 border rounded-lg bg-white" />
                  </div>
                </div>
              </div>
            )}
          </div>
        );


      default:
        return null;
    }
  };

  // Show execution monitor if test is running
  if (showExecutionMonitor && currentTestRunId) {
    console.log("Showing Test Execution Monitor for run:", currentTestRunId);
    return (
      <TestExecutionMonitor
        testRunId={currentTestRunId}
        config={savedConfig}
        testResults={testResults}
        onTestComplete={handleTestComplete}
        onBackToOrchestrator={handleBackToOrchestrator}
        // Pass shared state props
        testExecutionLogs={testExecutionLogs}
        setTestExecutionLogs={setTestExecutionLogs}
        testStatus={testStatus}
        setTestStatus={setTestStatus}
        testMetrics={testMetrics}
        setTestMetrics={setTestMetrics}
        isLogStreamConnected={isLogStreamConnected}
        setIsLogStreamConnected={setIsLogStreamConnected}
      />
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Performance Orchestrator</h2>
        <p className="text-gray-600">Unified dashboard to run comprehensive performance tests across multiple tools and protocols</p>
      </div>

      {/* Tool Selection */}
      <div className="w-full mb-6 p-4 border rounded-md bg-gradient-to-r from-purple-50 to-blue-50 shadow-sm">
        <h3 className="font-semibold mb-4 text-purple-800">Select Testing Tools</h3>
        <div className="grid grid-cols-4 gap-4">
          {availableTools.map((tool) => {
            const IconComponent = tool.icon;
            return (
            <div
              key={tool.id}
              onClick={() => handleToolSelection(tool.id)}
              className={`text-center p-3 rounded-lg shadow-sm cursor-pointer transition-all ${
                selectedTools.includes(tool.id)
                  ? 'bg-blue-100 border-2 border-blue-500'
                  : 'bg-white hover:bg-gray-50 border-2 border-transparent'
              }`}
            >
                <div className="flex justify-center mb-2">
                  <IconComponent className="w-8 h-8" />
                </div>
              <div className="font-medium text-gray-800">{tool.name}</div>
              <div className="text-sm text-gray-600">{tool.description}</div>
              {selectedTools.includes(tool.id) && (
                <div className="mt-2">
                  <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">Selected</span>
                </div>
              )}
            </div>
            );
          })}
        </div>
        
        {/* Configuration Button */}
        <div className="mt-6 text-center">
          <button
            onClick={() => setShowConfigDialog(true)}
            disabled={selectedTools.length === 0}
            className={`px-6 py-3 rounded-lg transition-colors font-medium ${
              selectedTools.length === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            Configure Test ({selectedTools.length} tool{selectedTools.length !== 1 ? 's' : ''} selected)
          </button>
          {selectedTools.length === 0 && (
            <p className="text-sm text-gray-500 mt-2">Please select at least one testing tool</p>
          )}
        </div>
      </div>

      {/* Test Execution Section */}
      {savedConfig && (
        <div className="w-full mb-6 p-4 border rounded-md bg-gradient-to-r from-green-50 to-blue-50 shadow-sm">
          <h3 className="font-semibold mb-4 text-green-800">Test Ready to Execute</h3>
          <div className="grid grid-cols-2 gap-6">
            {/* Configuration Summary */}
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-gray-800 mb-3">Configuration Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Test Type:</span>
                  <span className="font-medium">{savedConfig.generalConfig.testTypes ? savedConfig.generalConfig.testTypes.join(', ') : 'Not selected'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Target URL:</span>
                  <span className="font-medium truncate max-w-xs">{savedConfig.generalConfig.targetUrl || 'Not set'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Environment:</span>
                  <span className="font-medium">{savedConfig.generalConfig.environment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Users:</span>
                  <span className="font-medium">{savedConfig.generalConfig.numUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration:</span>
                  <span className="font-medium">{savedConfig.generalConfig.testDuration}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Selected Tools:</span>
                  <span className="font-medium">{savedConfig.selectedTools.map(id => availableTools.find(t => t.id === id)?.name).join(', ')}</span>
                </div>
              </div>
            </div>

            {/* Run Test Button */}
            <div className="bg-white rounded-lg p-4 shadow-sm flex flex-col justify-center items-center">
              <div className="text-center">
                <h4 className="font-medium text-gray-800 mb-4">Execute Performance Test</h4>
                <button
                  onClick={runTest}
                  disabled={isTestRunning || !savedConfig.generalConfig.targetUrl}
                  className={`px-8 py-4 rounded-lg font-medium text-white transition-colors ${
                    isTestRunning || !savedConfig.generalConfig.targetUrl
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-green-600 hover:bg-green-700 shadow-lg hover:shadow-xl'
                  }`}
                >
                  {isTestRunning ? (
                    <div className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Running Tests...
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h1m4 0h1m6-6a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      🚀 Run Test
                    </div>
                  )}
                </button>
                {!savedConfig.generalConfig.targetUrl && (
                  <p className="text-sm text-red-500 mt-2">Please set a target URL in configuration</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Configuration Dialog */}
      {showConfigDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-11/12 max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Dialog Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Configure Test</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Set parameters for your performance test
                  {selectedTools.length > 0 && (
                    <span className="ml-2 text-blue-600 font-medium">
                      ({selectedTools.map(id => availableTools.find(t => t.id === id)?.name).join(', ')})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => {
                    // TODO: Implement save template functionality
                    console.log("Save Template clicked - functionality to be implemented");
                  }}
                  className="px-3 py-1.5 text-sm font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                >
                  Save Template
                </button>
              <button
                onClick={() => setShowConfigDialog(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-blue-600 text-blue-600 bg-blue-50"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  <span className="mr-2">{tab.icon}</span>
                  {tab.name}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {renderTabContent()}
            </div>

            {/* Dialog Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setShowConfigDialog(false)}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const configForSelectedTools = {
                    selectedTools,
                    generalConfig: {
                      testTypes: testConfig.testTypes,
                      targetUrl: testConfig.targetUrl,
                      environment: testConfig.environment,
                      // Metadata
                      applicationName: testConfig.applicationName,
                      buildId: testConfig.buildId,
                      versionTag: testConfig.versionTag,
                      gitRef: testConfig.gitRef,
                      protocol: testConfig.protocol,
                      authentication: testConfig.authentication,
                      requestMethod: testConfig.requestMethod,
                      requestPayload: testConfig.requestPayload,
                      numUsers: testConfig.numUsers,
                      rampUpTime: testConfig.rampUpTime,
                      testDuration: testConfig.testDuration,
                      iterationsPerUser: testConfig.iterationsPerUser,
                      pacing: testConfig.pacing,
                      thinkTime: testConfig.thinkTime,
                      expectedStatusCodes: testConfig.expectedStatusCodes,
                      responseTimeThreshold: testConfig.responseTimeThreshold,
                      errorTolerance: testConfig.errorTolerance,
                      responseValidation: testConfig.responseValidation,
                      reportFormat: testConfig.reportFormat,
                      exportDestination: testConfig.exportDestination,
                      baselineComparison: testConfig.baselineComparison,
                      realtimeDashboard: testConfig.realtimeDashboard
                    },
                    toolSpecificConfig: {}
                  };

                  // Add tool-specific configurations only for selected tools
                  selectedTools.forEach(toolId => {
                    if (testConfig[toolId]) {
                      configForSelectedTools.toolSpecificConfig[toolId] = testConfig[toolId];
                    }
                  });

                  console.log("Complete Test Configuration:", configForSelectedTools);
                  setSavedConfig(configForSelectedTools);
                  setShowConfigDialog(false);
                  setShowRunConfirmationDialog(true);
                }}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                🚀 Run Test ({selectedTools.length} tool{selectedTools.length !== 1 ? 's' : ''})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Run Test Confirmation Dialog */}
      {showRunConfirmationDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-11/12 max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Dialog Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">🚀 Confirm Test Run</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Please review your test configuration before proceeding
                </p>
              </div>
              <button
                onClick={() => setShowRunConfirmationDialog(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Configuration Summary */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="space-y-6">
                {/* Test Metadata */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
                    <span className="mr-2">📋</span>
                    Test Metadata
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div><strong>Application:</strong> {testConfig.applicationName || 'Not specified'}</div>
                    <div><strong>Build ID:</strong> {testConfig.buildId || 'Not specified'}</div>
                    <div><strong>Version:</strong> {testConfig.versionTag || 'Not specified'}</div>
                    <div><strong>Branch:</strong> {testConfig.gitRef || 'Not specified'}</div>
                    <div><strong>Environment:</strong> {testConfig.environment}</div>
                  </div>
                </div>

                {/* Selected Tools & Test Types */}
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-green-900 mb-3 flex items-center">
                    <span className="mr-2">⚙️</span>
                    Selected Tools & Test Types
                  </h4>
                  <div className="space-y-2">
                    {Object.entries(testConfig.toolTestSelections || {}).map(([tool, testTypes]) => {
                      const selectedTypes = Object.entries(testTypes).filter(([_, selected]) => selected);
                      if (selectedTypes.length === 0) return null;
                      
                      return (
                        <div key={tool} className="flex items-center text-sm">
                          <span className="mr-2">
                            {tool === 'jmeter' && '🔧'}
                            {tool === 'locust' && '🐍'}
                            {tool === 'k6' && '⚡'}
                            {tool === 'lighthouse' && '🌐'}
                          </span>
                          <strong>{availableTools.find(t => t.id === tool)?.name}:</strong>
                          <span className="ml-2">{selectedTypes.map(([type, _]) => type).join(', ')}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tool-Specific Configurations */}
                <div className="bg-orange-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-orange-900 mb-3 flex items-center">
                    <span className="mr-2">🛠️</span>
                    Tool-Specific Configurations
                  </h4>
                  <div className="space-y-4">
                    {Object.entries(testConfig.toolTestSelections || {}).map(([tool, testTypes]) => {
                      const selectedTypes = Object.entries(testTypes).filter(([_, selected]) => selected);
                      if (selectedTypes.length === 0) return null;
                      
                      return (
                        <div key={tool} className="border border-orange-200 rounded-md p-3 bg-white">
                          <h5 className="font-semibold text-orange-800 mb-2 flex items-center">
                            <span className="mr-2">
                              {tool === 'jmeter' && '🔧'}
                              {tool === 'locust' && '🐍'}
                              {tool === 'k6' && '⚡'}
                              {tool === 'lighthouse' && '🌐'}
                            </span>
                            {availableTools.find(t => t.id === tool)?.name}
                          </h5>
                          {selectedTypes.map(([testType, _]) => {
                            const baseUrlKey = `${tool}_${testType}_baseUrl`;
                            const targetUrlKey = `${tool}_${testType}_targetUrl`;
                            const methodKey = `${tool}_${testType}_method`;
                            const headersKey = `${tool}_${testType}_headers`;
                            const queryParamsKey = `${tool}_${testType}_queryParams`;
                            const bodyKey = `${tool}_${testType}_body`;
                            
                            return (
                              <div key={`${tool}-${testType}`} className="mb-3 last:mb-0">
                                <div className="text-sm font-medium text-gray-700 mb-1">{testType} Test:</div>
                                <div className="text-xs text-gray-600 space-y-1 ml-4">
                                  {testConfig[baseUrlKey] && (
                                    <div><strong>Base URL:</strong> {testConfig[baseUrlKey]}</div>
                                  )}
                                  {testConfig[targetUrlKey] && (
                                    <div><strong>Target URL:</strong> {testConfig[targetUrlKey]}</div>
                                  )}
                                  {testConfig[methodKey] && (
                                    <div><strong>Method:</strong> {testConfig[methodKey]}</div>
                                  )}
                                  {testConfig[headersKey] && (
                                    <div><strong>Headers:</strong> <code className="bg-gray-100 px-1 rounded">{testConfig[headersKey]}</code></div>
                                  )}
                                  {testConfig[queryParamsKey] && (
                                    <div><strong>Query Params:</strong> {testConfig[queryParamsKey]}</div>
                                  )}
                                  {testConfig[bodyKey] && (
                                    <div><strong>Request Body:</strong> <code className="bg-gray-100 px-1 rounded">{testConfig[bodyKey]}</code></div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Load Profile */}
                <div className="bg-purple-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-purple-900 mb-3 flex items-center">
                    <span className="mr-2">👥</span>
                    Load Profile
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {selectedTools.includes("jmeter") && (
                      <div>
                        <strong>JMeter:</strong>
                        <div className="ml-4 text-xs">
                          <div>Users: {testConfig.jmeter?.no_of_users || 'Not set'}</div>
                          <div>Duration: {testConfig.jmeter?.test_duration || 'Not set'}s</div>
                          <div>Ramp Up: {testConfig.jmeter?.ramp_up || 'Not set'}s</div>
                        </div>
                      </div>
                    )}
                    {selectedTools.includes("locust") && (
                      <div>
                        <strong>Locust:</strong>
                        <div className="ml-4 text-xs">
                          <div>Users: {testConfig.locust?.users || 'Not set'}</div>
                          <div>Duration: {testConfig.locust?.duration || 'Not set'}s</div>
                          <div>Spawn Rate: {testConfig.locust?.spawnRate || 'Not set'}</div>
                        </div>
                      </div>
                    )}
                    {selectedTools.includes("k6") && (
                      <div>
                        <strong>K6:</strong>
                        <div className="ml-4 text-xs">
                          <div>Virtual Users: {testConfig.k6?.virtualUsers || 'Not set'}</div>
                          <div>Duration: {testConfig.k6?.duration || 'Not set'}s</div>
                        </div>
                      </div>
                    )}
                    {selectedTools.includes("lighthouse") && (
                      <div>
                        <strong>Lighthouse:</strong>
                        <div className="ml-4 text-xs">
                          <div>Device: {testConfig.lighthouse?.device || 'Not set'}</div>
                          <div>Throttling: {testConfig.lighthouse?.throttling || 'Not set'}</div>
                          <div>Runs: {testConfig.lighthouse?.runsPerPage || 'Not set'}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Dialog Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setShowRunConfirmationDialog(false)}
                className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setShowRunConfirmationDialog(false);
                  await runTest();
                }}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
              >
                <span className="mr-2">🚀</span>
                Continue Test Run
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}