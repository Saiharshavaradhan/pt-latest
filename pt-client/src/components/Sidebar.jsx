import React, { useState } from "react";
import { TAB_OPTIONS } from "../Config";
import ThinkPalmLogoCSS from "./ThinkPalmLogoCSS";
import { useTheme } from "../contexts/ThemeContext";

export default function Sidebar({ currentTab, setCurrentTab, isCollapsed, setIsCollapsed }) {
  const { isDark } = useTheme();
  const [expandedSubmenu, setExpandedSubmenu] = useState(null);
  
  // Modern SVG icons for navigation
  const getIcon = (name, isActive = false) => {
    const iconClass = `w-5 h-5 ${isActive ? '' : 'opacity-90'}`;
    
    switch(name) {
      case "Perf Orchestrator":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      case "JMeter":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
          </svg>
        );
      case "Locust":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        );
      case "Lighthouse":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case "K6":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
        );
      case "Dashboard":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        );
      case "Logs":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      case "AI Insights":
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        );
      default:
        return (
          <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        );
    }
  };
  
  const menuItems = [
    { 
      option: "Perf Orchestrator", 
      description: "Configure and run tests",
      submenu: [
        // { option: "JMeter", description: "Load testing with JMeter" },
        // { option: "Locust", description: "Load testing with Locust" },
        // { option: "Lighthouse", description: "Web performance testing" },
        // { option: "K6", description: "Load testing with K6" }
      ]
    },
    { option: "Dashboard", description: "View test results" },
    { option: "Logs", description: "View test logs" },
    { option: "AI Insights", description: "AI-powered analysis" },
  ];

  return (
    <div className={`${isCollapsed ? 'w-16' : 'w-64'} ${isDark ? 'bg-[#1A1A2E] text-white' : 'bg-white text-gray-900 border-r border-gray-200'} h-screen flex flex-col transition-all duration-300 ease-in-out relative`}>
      {/* Expand button when collapsed - always visible */}
      {isCollapsed && (
        <button
          onClick={() => setIsCollapsed(false)}
          className={`absolute top-2 right-2 z-10 w-6 h-6 ${isDark ? 'bg-[#66B2FF] hover:bg-[#5A9FE6]' : 'bg-blue-600 hover:bg-blue-700'} rounded-full flex items-center justify-center text-white text-xs font-bold transition-colors`}
          title="Expand sidebar"
        >
          ▶
        </button>
      )}
      
      {/* Header */}
      <div className={`p-6 border-b ${isDark ? 'border-[#2A2A4A]' : 'border-gray-200'} flex items-center justify-between`}>
        <div className="flex items-center space-x-3">
          {/* PAIR Logo - AI + Performance Theme */}
          <div className="flex-shrink-0">
            {isCollapsed ? (
              <div 
                className={`w-8 h-8 ${isDark ? 'bg-gradient-to-br from-[#66B2FF] to-[#9945FF]' : 'bg-gradient-to-br from-blue-600 to-purple-600'} rounded-lg flex items-center justify-center shadow-lg cursor-pointer`}
                title="PAIR - Performance & AI"
              >
                {/* AI + Performance Icon: Brain with lightning bolt */}
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  <circle cx="12" cy="12" r="2" fill="currentColor" opacity="0.8"/>
                </svg>
                {/* Hidden - Original Dashboard Icon (can be re-enabled) */}
                {/* <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
                </svg> */}
              </div>
            ) : (
              <div className={`w-12 h-12 ${isDark ? 'bg-gradient-to-br from-[#66B2FF] to-[#9945FF]' : 'bg-gradient-to-br from-blue-600 to-purple-600'} rounded-lg flex items-center justify-center shadow-lg relative overflow-hidden`}>
                {/* AI + Performance Icon: Neural network with speed lines */}
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {/* Lightning bolt for performance */}
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  {/* AI brain nodes */}
                  <circle cx="8" cy="8" r="1.5" fill="currentColor" opacity="0.9"/>
                  <circle cx="16" cy="8" r="1.5" fill="currentColor" opacity="0.9"/>
                  <circle cx="12" cy="16" r="1.5" fill="currentColor" opacity="0.9"/>
                </svg>
                {/* Animated glow effect */}
                <div className="absolute inset-0 bg-white opacity-20 blur-xl"></div>
                {/* Hidden - Original Dashboard Icon (can be re-enabled) */}
                {/* <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
                </svg> */}
              </div>
            )}
          </div>
          
          {!isCollapsed && (
            <div className="flex-1">
              <h1 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>PAIR</h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>Performance & AI</p>
            </div>
          )}
        </div>
        
        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className={`p-2 rounded-lg ${isDark ? 'hover:bg-[#2A2A4A]' : 'hover:bg-gray-100'} transition-colors flex-shrink-0`}
            title="Collapse sidebar"
          >
            <span className="text-lg">◀</span>
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 sidebar-scroll">
        <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} uppercase tracking-wider font-medium mb-4`}>Navigation</div>
        <ul className="space-y-1">
          {menuItems.filter(item => item && item.option).map((item, idx) => {
            const isActive = currentTab && currentTab.option === item.option;
            const hasSubmenu = item.submenu && item.submenu.length > 0;
            const isSubmenuExpanded = expandedSubmenu === item.option;
            
            return (
              <li key={idx}>
                <div>
                  <button
                    onClick={() => {
                      if (hasSubmenu && !isCollapsed) {
                        setExpandedSubmenu(isSubmenuExpanded ? null : item.option);
                      } else {
                        setCurrentTab(TAB_OPTIONS.find(t => t.option === item.option));
                      }
                    }}
                    className={`
                      w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-3'} py-3 rounded-lg transition-all duration-200
                      ${isActive 
                        ? isDark 
                          ? "bg-[#2A2A4A] text-white border-l-4 border-[#66B2FF]" 
                          : "bg-blue-50 text-blue-700 border-l-4 border-blue-600"
                        : isDark
                          ? "text-gray-300 hover:bg-[#2A2A4A] hover:text-white"
                          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      }
                    `}
                    title={isCollapsed ? item.option : undefined}
                  >
                    {getIcon(item.option, isActive)}
                    {!isCollapsed && (
                      <div className="flex flex-col ml-3 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{item.option}</span>
                          {hasSubmenu && (
                            <span className={`text-xs transition-transform ${isSubmenuExpanded ? 'rotate-90' : ''}`}>
                              ▶
                            </span>
                          )}
                        </div>
                        <span className={`text-xs ${isDark ? 'opacity-75' : 'text-gray-500'}`}>{item.description}</span>
                      </div>
                    )}
                  </button>
                  
                  {/* Submenu */}
                  {hasSubmenu && !isCollapsed && isSubmenuExpanded && (
                    <ul className="ml-4 mt-2 space-y-1">
                      {item.submenu.map((subItem, subIdx) => (
                        <li key={subIdx}>
                          <button
                            onClick={() => setCurrentTab(TAB_OPTIONS.find(t => t.option === subItem.option))}
                            className={`w-full flex items-center px-3 py-2 rounded-lg transition-all duration-200 ${
                              isDark 
                                ? "text-gray-300 hover:bg-[#2A2A4A] hover:text-white"
                                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                            }`}
                            title={subItem.description}
                          >
                            <span className="mr-2">{getIcon(subItem.option)}</span>
                            <span className="text-sm font-medium">{subItem.option}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </nav>

    </div>
  );
}
