import React, { useEffect, useMemo, useState } from "react";
import LighthouseDashboard from "./report/LightHouseDashBoard";
import K6Dashboard from "./report/K6Dashboard";
import LocustDashboard from "./report/LocustDashboard";
import JMeterDashboard from "./report/JMeterDashboard"; 

import { getRunByNumber } from "../services/runService.js";

export default function Monitor({ selectedTools = [], monitorData = [], setMonitorData, loading = false, currResults = {}, setCurrResults, activeRunNumber = "", setActiveRunNumber }) {
  console.log('Monitor component rendering with props:', { selectedTools, monitorData, loading, currResults, activeRunNumber });

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">🚀 Performance Monitoring Dashboard</h2>
      
      {/* Test Run Comparison Section */}
      <div className="mb-8 p-6 bg-purple-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-purple-800">🔄 Test Run Comparison</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Run Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Test Runs to Compare</label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="run1" className="rounded" defaultChecked />
                  <label htmlFor="run1" className="text-sm">Run #1234 - Build v2.1.0 (Latest)</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="run2" className="rounded" />
                  <label htmlFor="run2" className="text-sm">Run #1233 - Build v2.0.9</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="run3" className="rounded" />
                  <label htmlFor="run3" className="text-sm">Run #1232 - Build v2.0.8</label>
                </div>
              </div>
            </div>
            <button className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors">
              Compare Selected Runs
            </button>
          </div>
          
          {/* Comparison Results */}
          <div className="bg-white rounded-lg p-4 border">
            <h4 className="font-semibold text-gray-800 mb-3">Performance Comparison</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm font-medium">Response Time</span>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-bold">-15%</span>
                  <span className="text-xs text-gray-500">250ms → 212ms</span>
                </div>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm font-medium">Throughput</span>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-bold">+8%</span>
                  <span className="text-xs text-gray-500">800 → 864 req/s</span>
                </div>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm font-medium">Error Rate</span>
                <div className="flex items-center space-x-2">
                  <span className="text-red-600 font-bold">+0.2%</span>
                  <span className="text-xs text-gray-500">0.5% → 0.7%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Build-based Comparison Section */}
      <div className="mb-8 p-6 bg-orange-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-orange-800">🏗️ Build-based Comparison</h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Build Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Builds to Compare</label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input type="radio" id="build1" name="build" className="rounded" defaultChecked />
                  <label htmlFor="build1" className="text-sm">v2.1.0 (Current)</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="radio" id="build2" name="build" className="rounded" />
                  <label htmlFor="build2" className="text-sm">v2.0.9 (Previous)</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="radio" id="build3" name="build" className="rounded" />
                  <label htmlFor="build3" className="text-sm">v2.0.8 (Baseline)</label>
                </div>
              </div>
            </div>
            <button className="w-full bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors">
              Compare Builds
            </button>
          </div>
          
          {/* Build Metrics Comparison */}
          <div className="bg-white rounded-lg p-4 border">
            <h4 className="font-semibold text-gray-800 mb-3">Build Performance</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm font-medium">LCP</span>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-bold">-12%</span>
                  <span className="text-xs text-gray-500">2940ms → 2587ms</span>
                </div>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm font-medium">CLS</span>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-bold">-25%</span>
                  <span className="text-xs text-gray-500">0.028 → 0.021</span>
                </div>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm font-medium">TTI</span>
                <div className="flex items-center space-x-2">
                  <span className="text-red-600 font-bold">+5%</span>
                  <span className="text-xs text-gray-500">6069ms → 6372ms</span>
                </div>
              </div>
            </div>
          </div>

          {/* Trend Analysis */}
          <div className="bg-white rounded-lg p-4 border">
            <h4 className="font-semibold text-gray-800 mb-3">Trend Analysis</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Performance Score</span>
                <div className="flex items-center space-x-1">
                  <span className="text-green-500">↗</span>
                  <span className="text-sm font-medium">Improving</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Stability</span>
                <div className="flex items-center space-x-1">
                  <span className="text-yellow-500">→</span>
                  <span className="text-sm font-medium">Stable</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Regression Risk</span>
                <div className="flex items-center space-x-1">
                  <span className="text-green-500">↓</span>
                  <span className="text-sm font-medium text-green-600">Low</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* System Metrics Section */}
      <div className="mt-8 p-6 bg-gray-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">🖥️ System Metrics</h3>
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
        <h3 className="text-lg font-semibold mb-4 text-blue-800">📊 Application Metrics</h3>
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
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">P99 Latency</p>
                <p className="text-xl font-bold text-indigo-600">1200ms</p>
              </div>
              <div className="text-xl">📊</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">P50 Latency</p>
                <p className="text-xl font-bold text-teal-600">180ms</p>
              </div>
              <div className="text-xl">📊</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Users</p>
                <p className="text-xl font-bold text-cyan-600">150</p>
              </div>
              <div className="text-xl">👥</div>
            </div>
          </div>
        </div>
      </div>

      {/* Frontend Metrics Section (Lighthouse) */}
      <div className="mt-8 p-6 bg-green-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-green-800">🎯 Frontend Performance Metrics (Lighthouse)</h3>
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
                <p className="text-2xl font-bold text-green-600">10ms</p>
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

      {/* Comprehensive Comparison Table */}
      <div className="mt-8 p-6 bg-indigo-50 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4 text-indigo-800">📊 Comprehensive Metrics Comparison</h3>
        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded-lg border">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Metric</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">Current Run</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">Previous Run</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">Baseline</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">Change</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Response Time</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">250ms</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">294ms</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">312ms</td>
                <td className="px-4 py-3 text-center text-sm font-bold text-green-600">-15%</td>
                <td className="px-4 py-3 text-center"><span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Improved</span></td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Throughput</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">800 req/s</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">741 req/s</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">698 req/s</td>
                <td className="px-4 py-3 text-center text-sm font-bold text-green-600">+8%</td>
                <td className="px-4 py-3 text-center"><span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Improved</span></td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Error Rate</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">0.5%</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">0.3%</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">0.2%</td>
                <td className="px-4 py-3 text-center text-sm font-bold text-red-600">+0.2%</td>
                <td className="px-4 py-3 text-center"><span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">Degraded</span></td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">LCP</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">2940ms</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">3120ms</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">3280ms</td>
                <td className="px-4 py-3 text-center text-sm font-bold text-green-600">-6%</td>
                <td className="px-4 py-3 text-center"><span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Improved</span></td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">CLS</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">0.028</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">0.035</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">0.041</td>
                <td className="px-4 py-3 text-center text-sm font-bold text-green-600">-20%</td>
                <td className="px-4 py-3 text-center"><span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Improved</span></td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">CPU Usage</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">45%</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">52%</td>
                <td className="px-4 py-3 text-center text-sm text-gray-600">48%</td>
                <td className="px-4 py-3 text-center text-sm font-bold text-green-600">-7%</td>
                <td className="px-4 py-3 text-center"><span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Improved</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}