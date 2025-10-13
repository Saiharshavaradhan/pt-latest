import React from 'react';

const SimpleDashboard = () => {
  return (
    <div style={{ padding: '20px', backgroundColor: '#f0f0f0', minHeight: '400px' }}>
      <h1 style={{ color: 'red', fontSize: '24px', marginBottom: '20px' }}>
        🚨 SIMPLE DASHBOARD TEST 🚨
      </h1>
      
      <div style={{ 
        backgroundColor: 'yellow', 
        padding: '15px', 
        border: '3px solid red',
        marginBottom: '20px'
      }}>
        <p style={{ color: 'black', fontWeight: 'bold', fontSize: '18px' }}>
          ✅ IF YOU SEE THIS, THE COMPONENT IS WORKING!
        </p>
      </div>

      <div style={{ 
        backgroundColor: 'lightblue', 
        padding: '15px', 
        border: '2px solid blue',
        marginBottom: '20px'
      }}>
        <h2>Test Metrics</h2>
        <p>CPU: 45%</p>
        <p>Memory: 60%</p>
        <p>Response Time: 250ms</p>
      </div>

      <div style={{ 
        backgroundColor: 'lightgreen', 
        padding: '15px', 
        border: '2px solid green'
      }}>
        <p style={{ color: 'darkgreen', fontWeight: 'bold' }}>
          This is a simple test component to verify the Dashboard tab works.
          If you can see this content, the routing is working correctly.
        </p>
      </div>
    </div>
  );
};

export default SimpleDashboard;


