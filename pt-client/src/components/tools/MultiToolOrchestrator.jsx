import React, { useState } from "react";
import TestExecutionMonitor from "../TestExecutionMonitor";
import { runPerformanceAnalysis } from "../../services/performanceService.js";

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
    { id: "jmeter", name: "JMeter", icon: "🔧", description: "Load Testing" },
    { id: "locust", name: "Locust", icon: "🦗", description: "Distributed Testing" },
    { id: "lighthouse", name: "Lighthouse", icon: "🏠", description: "Web Performance" },
    { id: "k6", name: "K6", icon: "⚡", description: "Advanced Testing" }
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
    { id: "loadprofile", name: "Load Profile", icon: "👥" },
    { id: "validation", name: "Validation", icon: "✅" },
    { id: "reporting", name: "Reporting", icon: "📊" },
    { id: "advanced", name: "Advanced", icon: "⚙️" }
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Application Name</label>
                <input
                  type="text"
                  value={testConfig.applicationName}
                  onChange={(e) => updateConfig(null, "applicationName", e.target.value)}
                  placeholder="TalentLens Web Portal"
                  className="w-full p-2 border rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Build Number / ID</label>
                <input
                  type="text"
                  value={testConfig.buildId}
                  onChange={(e) => updateConfig(null, "buildId", e.target.value)}
                  placeholder="Build_2025.10.10_#1023"
                  className="w-full p-2 border rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Version / Release Tag</label>
                <input
                  type="text"
                  value={testConfig.versionTag}
                  onChange={(e) => updateConfig(null, "versionTag", e.target.value)}
                  placeholder="v3.5.2"
                  className="w-full p-2 border rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Branch / Commit Hash</label>
                <input
                  type="text"
                  value={testConfig.gitRef}
                  onChange={(e) => updateConfig(null, "gitRef", e.target.value)}
                  placeholder="feature/perf-optimization, abc1234"
                  className="w-full p-2 border rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Test Type</label>
                <div className="space-y-2">
                  {(() => {
                    // Dynamic test types based on selected tools
                    const toolTestTypes = {
                      jmeter: ["API", "Web", "Database"],
                      locust: ["API", "Web", "Database"],
                      k6: ["API", "Web", "Database"],
                      lighthouse: ["Frontend", "Web"]
                    };
                    
                    // Get unique test types for selected tools
                    const availableTypes = selectedTools.length > 0 
                      ? [...new Set(selectedTools.flatMap(tool => toolTestTypes[tool] || []))]
                      : ["API", "Web", "Database", "Frontend"];
                    
                    return availableTypes.map(type => (
                      <label key={type} className="flex items-center">
                        <input 
                          type="checkbox"
                          checked={testConfig.testTypes.includes(type)}
                          onChange={(e) => {
                            const testTypes = e.target.checked 
                              ? [...testConfig.testTypes, type]
                              : testConfig.testTypes.filter(t => t !== type);
                            updateConfig(null, "testTypes", testTypes);
                          }}
                          className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-700">{type}</span>
                      </label>
                    ));
                  })()}
                </div>
                {selectedTools.length > 0 && (
                  <p className="text-xs text-gray-500 mt-2">
                    Available for: {selectedTools.map(id => availableTools.find(t => t.id === id)?.name).join(', ')}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Environment</label>
                <select 
                  value={testConfig.environment}
                  onChange={(e) => updateConfig(null, "environment", e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  <option value="Development">Development</option>
                  <option value="QA">QA</option>
                  <option value="Staging">Staging</option>
                  <option value="Production">Production</option>
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Target URL/Endpoint</label>
              <input 
                type="text"
                value={testConfig.targetUrl}
                onChange={(e) => updateConfig(null, "targetUrl", e.target.value)}
                placeholder="https://api.example.com/v1/users"
                className="w-full p-2 border rounded-lg bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Protocol</label>
                <select 
                  value={testConfig.protocol}
                  onChange={(e) => updateConfig(null, "protocol", e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  {(() => {
                    // Dynamic protocols based on selected tools
                    const toolProtocols = {
                      jmeter: ["HTTP", "HTTPS", "TCP"],
                      locust: ["HTTP", "HTTPS"],
                      k6: ["HTTP", "HTTPS", "gRPC"],
                      lighthouse: ["HTTP", "HTTPS"]
                    };
                    
                    const availableProtocols = selectedTools.length > 0 
                      ? [...new Set(selectedTools.flatMap(tool => toolProtocols[tool] || []))]
                      : ["HTTP", "HTTPS", "TCP", "gRPC"];
                    
                    return availableProtocols.map(protocol => (
                      <option key={protocol} value={protocol}>{protocol}</option>
                    ));
                  })()}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Authentication</label>
                <select 
                  value={testConfig.authentication}
                  onChange={(e) => updateConfig(null, "authentication", e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  {(() => {
                    // Dynamic auth based on selected tools
                    const toolAuth = {
                      jmeter: ["None", "Bearer", "Basic", "API Key"],
                      locust: ["None", "Bearer", "Basic"],
                      k6: ["None", "Bearer", "Basic", "API Key"],
                      lighthouse: ["None"] // Lighthouse doesn't support auth
                    };
                    
                    const availableAuth = selectedTools.length > 0 
                      ? [...new Set(selectedTools.flatMap(tool => toolAuth[tool] || []))]
                      : ["None", "Bearer", "Basic", "API Key"];
                    
                    return availableAuth.map(auth => (
                      <option key={auth} value={auth}>{auth}</option>
                    ));
                  })()}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Request Method</label>
                <select 
                  value={testConfig.requestMethod}
                  onChange={(e) => updateConfig(null, "requestMethod", e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                  <option value="PATCH">PATCH</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Request Payload (JSON)</label>
              <textarea 
                value={testConfig.requestPayload}
                onChange={(e) => updateConfig(null, "requestPayload", e.target.value)}
                placeholder='{"key": "value"}'
                rows={4}
                className="w-full p-2 border rounded-lg bg-white font-mono"
              />
            </div>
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

      case "validation":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Expected Status Codes</label>
              <input 
                type="text"
                value={testConfig.expectedStatusCodes.join(",")}
                onChange={(e) => updateConfig(null, "expectedStatusCodes", e.target.value.split(",").map(s => parseInt(s.trim())))}
                placeholder="200,201,202"
                className="w-full p-2 border rounded-lg bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Max Response Time (ms)</label>
                <input 
                  type="number"
                  value={testConfig.responseTimeThreshold}
                  onChange={(e) => updateConfig(null, "responseTimeThreshold", parseInt(e.target.value))}
                  className="w-full p-2 border rounded-lg bg-white"
                  min="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Error Tolerance (%)</label>
                <input 
                  type="number"
                  value={testConfig.errorTolerance}
                  onChange={(e) => updateConfig(null, "errorTolerance", parseFloat(e.target.value))}
                  className="w-full p-2 border rounded-lg bg-white"
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Response Content Validation</label>
              <textarea 
                value={testConfig.responseValidation}
                onChange={(e) => updateConfig(null, "responseValidation", e.target.value)}
                placeholder="JSONPath expressions or regex patterns"
                rows={3}
                className="w-full p-2 border rounded-lg bg-white font-mono"
              />
            </div>
          </div>
        );

      case "reporting":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Report Format</label>
                <select 
                  value={testConfig.reportFormat}
                  onChange={(e) => updateConfig(null, "reportFormat", e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  <option value="HTML">HTML</option>
                  <option value="CSV">CSV</option>
                  <option value="JSON">JSON</option>
                  <option value="XML">XML</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Export Destination</label>
                <select 
                  value={testConfig.exportDestination}
                  onChange={(e) => updateConfig(null, "exportDestination", e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  <option value="Local">Local</option>
                  <option value="S3">Amazon S3</option>
                  <option value="Grafana">Grafana</option>
                  <option value="Datadog">Datadog</option>
                </select>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input 
                  type="checkbox"
                  checked={testConfig.baselineComparison}
                  onChange={(e) => updateConfig(null, "baselineComparison", e.target.checked)}
                  className="mr-2"
                />
                Baseline Comparison
              </label>
              <label className="flex items-center">
                <input 
                  type="checkbox"
                  checked={testConfig.realtimeDashboard}
                  onChange={(e) => updateConfig(null, "realtimeDashboard", e.target.checked)}
                  className="mr-2"
                />
                Real-time Dashboard
              </label>
            </div>
          </div>
        );

      case "advanced":
        return (
          <div className="space-y-6">
            {selectedTools.length === 0 ? (
              <div className="text-center p-8 text-gray-500">
                <p>Please select testing tools to configure their advanced settings.</p>
              </div>
            ) : (
              <>
                {/* JMeter */}
                {selectedTools.includes("jmeter") && (
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold mb-3 flex items-center">
                      <span className="mr-2">🔧</span> JMeter Configuration
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">CSV Data Config Path</label>
                        <input 
                          type="text"
                          value={testConfig.jmeter.csvDataPath}
                          onChange={(e) => updateConfig("jmeter", "csvDataPath", e.target.value)}
                          placeholder="/path/to/data.csv"
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Properties File</label>
                        <input 
                          type="text"
                          value={testConfig.jmeter.propertiesFile}
                          onChange={(e) => updateConfig("jmeter", "propertiesFile", e.target.value)}
                          placeholder="/path/to/jmeter.properties"
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Locust */}
                {selectedTools.includes("locust") && (
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold mb-3 flex items-center">
                      <span className="mr-2">🦗</span> Locust Configuration
                    </h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Python Script Path</label>
                        <input 
                          type="text"
                          value={testConfig.locust.pythonScriptPath}
                          onChange={(e) => updateConfig("locust", "pythonScriptPath", e.target.value)}
                          placeholder="/path/to/locustfile.py"
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Spawn Rate</label>
                        <input 
                          type="number"
                          value={testConfig.locust.spawnRate}
                          onChange={(e) => updateConfig("locust", "spawnRate", parseFloat(e.target.value))}
                          className="w-full p-2 border rounded-lg bg-white"
                          min="0.1"
                          step="0.1"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Host</label>
                        <input 
                          type="text"
                          value={testConfig.locust.host}
                          onChange={(e) => updateConfig("locust", "host", e.target.value)}
                          placeholder="https://example.com"
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* K6 */}
                {selectedTools.includes("k6") && (
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold mb-3 flex items-center">
                      <span className="mr-2">⚡</span> K6 Configuration
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">JS Test Script Path</label>
                        <input 
                          type="text"
                          value={testConfig.k6.jsScriptPath}
                          onChange={(e) => updateConfig("k6", "jsScriptPath", e.target.value)}
                          placeholder="/path/to/test.js"
                          className="w-full p-2 border rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Thresholds</label>
                        <textarea 
                          value={testConfig.k6.thresholds}
                          onChange={(e) => updateConfig("k6", "thresholds", e.target.value)}
                          placeholder="http_req_duration: avg < 2000"
                          rows={2}
                          className="w-full p-2 border rounded-lg bg-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Lighthouse */}
                {selectedTools.includes("lighthouse") && (
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold mb-3 flex items-center">
                      <span className="mr-2">🏠</span> Lighthouse Configuration
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Device Emulation</label>
                        <select 
                          value={testConfig.lighthouse.device}
                          onChange={(e) => updateConfig("lighthouse", "device", e.target.value)}
                          className="w-full p-2 border rounded-lg bg-white"
                        >
                          <option value="desktop">Desktop</option>
                          <option value="mobile">Mobile</option>
                          <option value="tablet">Tablet</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Runs per Page</label>
                        <input 
                          type="number"
                          value={testConfig.lighthouse.runsPerPage}
                          onChange={(e) => updateConfig("lighthouse", "runsPerPage", parseInt(e.target.value))}
                          className="w-full p-2 border rounded-lg bg-white"
                          min="1"
                          max="10"
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium mb-2">Categories</label>
                      <div className="flex flex-wrap gap-2">
                        {["performance", "accessibility", "best-practices", "seo", "pwa"].map(category => (
                          <label key={category} className="flex items-center">
                            <input 
                              type="checkbox"
                              checked={testConfig.lighthouse.categories.includes(category)}
                              onChange={(e) => {
                                const categories = e.target.checked 
                                  ? [...testConfig.lighthouse.categories, category]
                                  : testConfig.lighthouse.categories.filter(c => c !== category);
                                updateConfig("lighthouse", "categories", categories);
                              }}
                              className="mr-1"
                            />
                            <span className="text-sm capitalize">{category}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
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
          {availableTools.map((tool) => (
            <div
              key={tool.id}
              onClick={() => handleToolSelection(tool.id)}
              className={`text-center p-3 rounded-lg shadow-sm cursor-pointer transition-all ${
                selectedTools.includes(tool.id)
                  ? 'bg-blue-100 border-2 border-blue-500'
                  : 'bg-white hover:bg-gray-50 border-2 border-transparent'
              }`}
            >
              <div className="text-2xl mb-2">{tool.icon}</div>
              <div className="font-medium text-gray-800">{tool.name}</div>
              <div className="text-sm text-gray-600">{tool.description}</div>
              {selectedTools.includes(tool.id) && (
                <div className="mt-2">
                  <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">Selected</span>
                </div>
              )}
            </div>
          ))}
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
              <button
                onClick={() => setShowConfigDialog(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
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
                  alert(`Configuration saved for: ${selectedTools.map(id => availableTools.find(t => t.id === id)?.name).join(', ')}`);
                  setShowConfigDialog(false);
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save Configuration ({selectedTools.length} tool{selectedTools.length !== 1 ? 's' : ''})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}