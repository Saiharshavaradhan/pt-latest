# API Integration Documentation

## Overview

This document describes how the frontend (pt-client) connects to the backend API for performance testing. The integration uses a service layer pattern with ES6 modules to properly transform frontend configurations to backend-expected formats.

## Architecture

### Service Layer Structure

```
src/services/
├── api.js                    # Base API configuration and fetch wrapper
├── performanceService.js     # Performance testing operations
├── runService.js            # Test run management
└── index.js                 # Barrel export for all services
```

## API Endpoints

### Base URL
- **Development**: `http://localhost:8004/api`
- **Production**: Dynamically constructed from `window.location`

### Endpoints

#### 1. Performance Testing

**POST `/api/analyze`**
- Executes performance tests with selected tools
- **Request Body**:
```javascript
{
  urls: string[],                    // Array of URLs to test
  test_options: string[],            // ["lighthouse", "jmeter", "k6", "locust"]
  config: {
    // Tool-specific configurations
    lighthouse?: {
      device: "desktop" | "mobile",
      throttling: "4g" | "3g" | "2g" | "none",
      categories: string[],           // ["performance", "accessibility", ...]
      viewport: { width: number, height: number }
    },
    jmeter?: {
      no_of_users: number,
      loop_count: number,
      test_duration: number,          // seconds
      ramp_up: number                 // seconds
    },
    k6?: {
      vus: number,                    // virtual users
      duration: string,               // e.g., "30s", "5m"
      stages: Array<{ duration: string, target: number }>,
      thresholds: object
    },
    locust?: {
      no_of_users: number,
      spawn_rate: number,
      test_duration: number,          // seconds
      host: string
    }
  }
}
```

**POST `/api/stop`**
- Stops running tests and clears logs
- **Response**:
```javascript
{
  status: "stopped",
  message: string,
  runsCancelled: number
}
```

**GET `/api/logs/stream`**
- Server-Sent Events (SSE) endpoint for real-time log streaming
- **Response Format**:
```javascript
{
  timestamp: string,
  level: "info" | "warn" | "error",
  message: string
}
```

#### 2. Test Run Management

**GET `/api/runs`**
- Retrieves all test runs
- **Response**: Array of run objects

**GET `/api/runs/:runId`**
- Retrieves a specific test run
- **Response**: Run object

**POST `/api/runs`**
- Creates a new test run record
- **Request Body**: Run object

**PUT `/api/runs/:runId`**
- Updates an existing test run
- **Request Body**: Updated run object

## Service Layer API

### Performance Service

#### `runPerformanceAnalysis(config)`
Executes performance tests with automatic config transformation.

```javascript
import { runPerformanceAnalysis } from './services/performanceService.js';

const config = {
  selectedTools: ['jmeter', 'lighthouse'],
  generalConfig: {
    targetUrl: 'https://example.com'
  },
  toolSpecificConfig: {
    jmeter: {
      no_of_users: 10,
      test_duration: 60,
      loop_count: 1,
      ramp_up: 10
    },
    lighthouse: {
      device: 'desktop',
      categories: ['performance', 'seo']
    }
  }
};

const result = await runPerformanceAnalysis(config);
```

#### `streamLogs(onLog)`
Streams real-time logs via SSE.

```javascript
import { streamLogs } from './services/performanceService.js';

const eventSource = streamLogs((logData) => {
  console.log(logData.message);
});

// Close when done
eventSource.close();
```

#### `stopTests()`
Stops all running tests.

```javascript
import { stopTests } from './services/performanceService.js';

await stopTests();
```

### Run Service

#### `getAllRuns()`
```javascript
import { getAllRuns } from './services/runService.js';

const runs = await getAllRuns();
```

#### `getRun(runId)`
```javascript
import { getRun } from './services/runService.js';

const run = await getRun('run-123');
```

#### `addRun(run)`
```javascript
import { addRun } from './services/runService.js';

const newRun = await addRun({
  timestamp: new Date().toISOString(),
  status: 'running',
  // ... other fields
});
```

#### `editRun(runId, run)`
```javascript
import { editRun } from './services/runService.js';

await editRun('run-123', {
  status: 'completed',
  // ... updated fields
});
```

#### `getRunByNumber(testRunNumber)`
```javascript
import { getRunByNumber } from './services/runService.js';

const run = await getRunByNumber('TEST-001');
```

## Configuration Transformation

The service layer automatically transforms frontend field names to backend expected formats:

### JMeter
| Frontend | Backend |
|----------|---------|
| `users` or `no_of_users` | `no_of_users` |
| `loopCount` or `loop_count` | `loop_count` |
| `duration` or `test_duration` | `test_duration` |
| `rampUp` or `ramp_up` | `ramp_up` |

### Locust
| Frontend | Backend |
|----------|---------|
| `users` or `no_of_users` | `no_of_users` |
| `spawnRate` or `spawn_rate` | `spawn_rate` |
| `duration` or `test_duration` | `test_duration` |
| `host` | `host` |

### K6
| Frontend | Backend |
|----------|---------|
| `virtualUsers` or `vus` | `vus` |
| `duration` | `duration` (formatted as "Xs") |
| `stages` | `stages` |
| `thresholds` | `thresholds` |

### Lighthouse
| Frontend | Backend |
|----------|---------|
| `device` | `device` |
| `throttling` | `throttling` |
| `categories` | `categories` |
| `viewport` | `viewport` |

## Error Handling

All services include comprehensive error handling:

```javascript
try {
  const result = await runPerformanceAnalysis(config);
  console.log('Success:', result);
} catch (error) {
  // Error includes detailed message from backend
  console.error('Error:', error.message);
  // Example: "HTTP 400: Bad Request - Please select at least one test option"
}
```

## Best Practices

1. **Always use the service layer** - Don't make direct fetch calls to the API
2. **Handle errors gracefully** - All API calls can throw errors
3. **Use proper config structure** - Follow the expected format for tool configs
4. **Close SSE connections** - Remember to close EventSource when component unmounts
5. **Validate inputs** - Check required fields before calling services

## Migration Guide

### Old Pattern (Direct Fetch)
```javascript
// ❌ Don't do this
const response = await fetch('http://127.0.0.1:8004/api/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ /* ... */ })
});
```

### New Pattern (Service Layer)
```javascript
// ✅ Do this instead
import { runPerformanceAnalysis } from './services/performanceService.js';

const result = await runPerformanceAnalysis(config);
```

## Troubleshooting

### Common Issues

1. **Wrong field names**: Use the service layer which handles transformation
2. **Hardcoded URLs**: Always use the service layer's dynamic URL construction
3. **Missing error handling**: Wrap service calls in try-catch blocks
4. **SSE memory leaks**: Always close EventSource in cleanup

### Debug Mode

Enable debug logging:
```javascript
// Check console for detailed request/response logs
const result = await runPerformanceAnalysis(config);
// Logs: "Performance Analysis Request: { ... }"
// Logs: "Performance Analysis Result: { ... }"
```

## Backend API Reference

For complete backend API documentation, refer to:
- `PAIR-main/pt/app/controllers/perf_controller.py`
- Backend expects lowercase tool names in `test_options`
- Backend lowercases all config keys internally
- Tool-specific configs must be under lowercase tool keys

