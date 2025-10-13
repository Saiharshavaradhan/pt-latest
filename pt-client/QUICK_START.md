# Quick Start Guide - Frontend-Backend Integration

## 🚀 Quick Reference

### Import Services (ES6)

```javascript
// Performance testing
import { runPerformanceAnalysis, streamLogs, stopTests } from './services/performanceService.js';

// Test run management  
import { getAllRuns, getRun, addRun, editRun, getRunByNumber } from './services/runService.js';

// Or import everything
import * as services from './services/index.js';
```

### Run a Performance Test

```javascript
const config = {
  selectedTools: ['jmeter'],  // or ['lighthouse', 'k6', 'locust']
  generalConfig: {
    targetUrl: 'https://example.com'
  },
  toolSpecificConfig: {
    jmeter: {
      no_of_users: 10,
      test_duration: 60,
      loop_count: 1,
      ramp_up: 10
    }
  }
};

const result = await runPerformanceAnalysis(config);
```

### Stream Real-time Logs

```javascript
const eventSource = streamLogs((logData) => {
  console.log(`${logData.timestamp} [${logData.level}] ${logData.message}`);
});

// Don't forget to close when done
eventSource.close();
```

### Stop Running Tests

```javascript
await stopTests();
```

## 📋 Config Cheatsheet

### JMeter
```javascript
{
  no_of_users: 10,        // Number of virtual users
  loop_count: 1,          // Number of iterations
  test_duration: 60,      // Duration in seconds
  ramp_up: 10            // Ramp-up time in seconds
}
```

### Locust
```javascript
{
  no_of_users: 50,        // Number of users
  spawn_rate: 10,         // Users spawned per second
  test_duration: 60,      // Duration in seconds
  host: ''               // Target host (optional)
}
```

### K6
```javascript
{
  vus: 50,                           // Virtual users
  duration: '30s',                   // Duration (e.g., '30s', '5m')
  stages: [                          // Load stages
    { duration: '10s', target: 10 }
  ],
  thresholds: {                      // Performance thresholds
    'http_req_duration': ['p(95)<500'],
    'http_req_failed': ['rate<0.1']
  }
}
```

### Lighthouse
```javascript
{
  device: 'desktop',                 // 'desktop' or 'mobile'
  throttling: '4g',                  // '4g', '3g', '2g', or 'none'
  categories: [                      // Audit categories
    'performance', 
    'accessibility', 
    'best-practices', 
    'seo'
  ],
  viewport: {                        // Viewport size
    width: 1920, 
    height: 1080
  }
}
```

## ⚠️ Important Notes

1. **Always use lowercase for tool names** in `selectedTools` array
2. **Tool configs must match backend field names** (service handles conversion)
3. **All durations in seconds** unless specified otherwise
4. **Always handle errors** with try-catch blocks
5. **Close SSE connections** in component cleanup

## 🔧 Common Patterns

### Multi-Tool Test
```javascript
const config = {
  selectedTools: ['jmeter', 'lighthouse', 'k6'],
  generalConfig: {
    targetUrl: 'https://example.com'
  },
  toolSpecificConfig: {
    jmeter: { /* config */ },
    lighthouse: { /* config */ },
    k6: { /* config */ }
  }
};
```

### Error Handling
```javascript
try {
  const result = await runPerformanceAnalysis(config);
  // Success
} catch (error) {
  // Error message includes HTTP status and backend details
  console.error(error.message);
}
```

### Managing Test Runs
```javascript
// Create run
const newRun = await addRun({
  timestamp: new Date().toISOString(),
  status: 'running',
  testRunNumber: 'TEST-001'
});

// Update run
await editRun(newRun.run_id, {
  status: 'completed',
  completedAt: new Date().toISOString()
});

// Get run by number
const run = await getRunByNumber('TEST-001');
```

## 📦 API Response Format

```javascript
{
  message: "Tests completed successfully",
  results: {
    reports: [
      {
        url: "https://example.com",
        lighthouse: { /* metrics */ },
        jmeter: { /* metrics */ },
        k6: { /* metrics */ },
        locust: { /* metrics */ },
        logs: { 
          lighthouse: "...",
          jmeter: "...",
          k6: "...",
          locust: "..."
        },
        ai_insights: {
          lighthouse: "...",
          jmeter: "...",
          overall_summary: "..."
        }
      }
    ],
    test_options: ["jmeter", "lighthouse"]
  }
}
```

## 🐛 Troubleshooting

### Issue: "Please select at least one test option"
- Ensure `selectedTools` array is not empty
- Check that tool names are lowercase

### Issue: "Target URL is required"  
- Ensure `generalConfig.targetUrl` is set

### Issue: Network errors
- Check backend is running on port 8004
- Verify API endpoints are accessible

### Issue: Config not working
- Use service layer (don't make direct fetch calls)
- Check field names match backend expectations
- Service handles transformation automatically

## 📚 Documentation

- **Full API Docs**: See `API_INTEGRATION.md`
- **Integration Details**: See `FRONTEND_BACKEND_INTEGRATION.md`
- **Backend Reference**: See `PAIR-main/pt/app/controllers/perf_controller.py`

## ✅ Checklist for New Features

When adding new API integrations:

- [ ] Use service layer (`import from './services/...'`)
- [ ] Add proper error handling (try-catch)
- [ ] Validate inputs before API calls
- [ ] Use lowercase tool names
- [ ] Clean up resources (close SSE connections)
- [ ] Follow ES6 module syntax
- [ ] Test with real backend

