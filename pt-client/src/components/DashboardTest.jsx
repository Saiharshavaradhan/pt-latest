import React from "react";

export default function DashboardTest() {
  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">🚀 Dashboard Test Component</h2>
      
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
        <p className="text-green-800 font-bold">✅ Dashboard component is working!</p>
        <p className="text-green-700 text-sm">This is a simple test to verify the component renders.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-500 text-white p-4 rounded-lg">
          <h3 className="font-bold">System Health</h3>
          <p className="text-2xl">Good</p>
        </div>
        <div className="bg-green-500 text-white p-4 rounded-lg">
          <h3 className="font-bold">Performance</h3>
          <p className="text-2xl">Optimal</p>
        </div>
        <div className="bg-purple-500 text-white p-4 rounded-lg">
          <h3 className="font-bold">Frontend Score</h3>
          <p className="text-2xl">85/100</p>
        </div>
      </div>

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h3 className="font-bold text-yellow-800 mb-2">Test Information</h3>
        <p className="text-yellow-700 text-sm">
          If you can see this content, the Dashboard component is rendering correctly.
          The issue might be with the component routing or props passing.
        </p>
      </div>
    </div>
  );
}


