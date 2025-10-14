import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import { TAB_OPTIONS } from "./Config";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";

function AppContent() {
  console.log('TAB_OPTIONS:', TAB_OPTIONS);
  
  const [currentTab, setCurrentTab] = useState(TAB_OPTIONS[0]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  
  // Shared workflow state
  const [selectedTools, setSelectedTools] = useState([]);
  const [monitorData, setMonitorData] = useState([]);
  const [logs, setLogs] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currResults, setCurrResults] = useState({});
  const [activeRunNumber, setActiveRunNumber] = useState("");
  
  // Test Execution Monitor state (persistent across navigation)
  const [showExecutionMonitor, setShowExecutionMonitor] = useState(false);
  const [currentTestRunId, setCurrentTestRunId] = useState(null);
  const [testResults, setTestResults] = useState(null);
  
  // Test execution logs state (persistent across navigation)
  const [testExecutionLogs, setTestExecutionLogs] = useState([]);
  const [testStatus, setTestStatus] = useState('idle'); // idle, running, completed, failed
  const [testMetrics, setTestMetrics] = useState({
    totalRequests: 0,
    successRate: 0,
    avgResponseTime: 0,
    errorCount: 0
  });
  const [isLogStreamConnected, setIsLogStreamConnected] = useState(false);

  const goToMonitor = () => {
    const monitorTab = TAB_OPTIONS.find(t => t.option === "Dashboard") || TAB_OPTIONS[0];
    setCurrentTab(monitorTab);
  };

  // Shared state object to pass around
  const workflowProps = {
    selectedTools,
    setSelectedTools,
    monitorData,
    setMonitorData,
    logs,
    setLogs,
    aiInsights,
    setAiInsights,
    loading,
    setLoading,
    currResults,
    setCurrResults,
    goToMonitor,
    activeRunNumber,
    setActiveRunNumber,
    // Test Execution Monitor state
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
  };

  return (
    <div className={`flex h-screen ${isDark ? 'bg-[#1A1A2E] text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Left Sidebar */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className={`${isDark ? 'bg-[#1A1A2E] border-[#2A2A4A]' : 'bg-white border-gray-200'} border-b px-6 py-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className={`p-2 rounded-lg ${isDark ? 'hover:bg-[#2A2A4A] text-white' : 'hover:bg-gray-100 text-gray-700'} transition-colors`}
                title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                <span className="text-lg">{isSidebarCollapsed ? "☰" : "✕"}</span>
              </button>
              <h2 className={`text-2xl font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {currentTab?.option || "Loading..."}
              </h2>
            </div>
            <div className="flex items-center space-x-4">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-lg ${isDark ? 'hover:bg-[#2A2A4A] text-white' : 'hover:bg-gray-100 text-gray-700'} transition-colors`}
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDark ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>
              <button className={`p-2 rounded-lg ${isDark ? 'hover:bg-[#2A2A4A] text-white' : 'hover:bg-gray-100 text-gray-700'} transition-colors`}>
                <div className={`w-8 h-8 ${isDark ? 'bg-[#66B2FF]' : 'bg-blue-600'} rounded-full flex items-center justify-center`}>
                  <span className="text-white font-semibold text-sm">U</span>
                </div>
              </button>
            </div>
          </div>
        </div>
        
        {/* Content Area */}
        <div className={`flex-1 overflow-auto content-area ${isDark ? 'bg-[#1A1A2E]' : 'bg-gray-50'}`}>
          <div className="p-6">
            {/* Render the current tab component */}
            {currentTab && currentTab.component ? (
              (() => {
                console.log('Rendering component for tab:', currentTab.option);
                console.log('Component type:', typeof currentTab.component);
                console.log('Component:', currentTab.component);
                console.log('Workflow props:', workflowProps);
                
                // Check if it's a component reference or an element
                if (typeof currentTab.component === 'function') {
                  // It's a component reference, render it with props
                  const Component = currentTab.component;
                  return <Component {...workflowProps} />;
                } else {
                  // It's an element, clone it with props
                  return React.cloneElement(currentTab.component, workflowProps);
                }
              })()
            ) : (
              <div className={`p-6 ${isDark ? 'bg-[#2A2A4A] border-red-500' : 'bg-red-50 border-red-200'} border rounded-lg`}>
                <h2 className={`text-xl font-bold ${isDark ? 'text-red-400' : 'text-red-800'} mb-2`}>Error Loading Tab</h2>
                <p className={isDark ? 'text-red-300' : 'text-red-600'}>The selected tab could not be loaded.</p>
                <p className={`text-sm ${isDark ? 'text-red-200' : 'text-red-500'} mt-2`}>Current tab: {JSON.stringify(currentTab)}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}