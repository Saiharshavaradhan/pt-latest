# Frontend-Backend Integration Summary

## Overview
This document summarizes the complete frontend-backend integration for the PAIR Performance Testing Platform. All changes were made on the client side using ES6 modules, with no backend modifications.

## Changes Made

### 1. New Service Layer (ES6 Modules)

Created a complete service layer to handle all API communications:

#### **`src/services/api.js`**
- Base API configuration with dynamic URL construction
- Generic fetch wrapper with comprehensive error handling
- Automatic error message extraction from backend responses
- Exports: `fetchAPI`, `API_BASE_URL`

#### **`src/services/performanceService.js`**
- Main service for performance testing operations
- Config transformation from frontend to backend format
- Functions:
  - `runPerformanceAnalysis(config)` - Execute performance tests
  - `streamLogs(onLog)` - Real-time log streaming via SSE
  - `stopTests()` - Stop running tests
- Handles field name mapping for all tools (JMeter, Locust, K6, Lighthouse)

#### **`src/services/runService.js`**
- Test run management service
- Functions:
  - `getAllRuns()` - Get all test runs
  - `getRun(runId)` - Get specific run
  - `addRun(run)` - Create new run
  - `editRun(runId, run)` - Update existing run
  - `getRunByNumber(testRunNumber)` - Find run by number

#### **`src/services/index.js`**
- Barrel export for all services
- Simplifies imports across the application

### 2. Updated Components

#### **Tool Components**
All tool components updated to use the new service layer:

1. **`src/components/tools/JMeterTool.jsx`**
   - Removed hardcoded API URL (`http://10.16.5.125:8000`)
   - Uses `runPerformanceAnalysis` service
   - Config properly structured for backend

2. **`src/components/tools/K6Tool.jsx`**
   - Removed hardcoded API URL
   - Uses `runPerformanceAnalysis` service
   - Config transformation handled automatically

3. **`src/components/tools/LocustTool.jsx`**
   - Removed hardcoded API URL
   - Uses `runPerformanceAnalysis` service
   - Proper field name mapping (users → no_of_users, etc.)

4. **`src/components/tools/LighthouseTool.jsx`**
   - Removed hardcoded API URL (`http://127.0.0.1:8004`)
   - Uses `runPerformanceAnalysis` service
   - Config properly structured

5. **`src/components/tools/MultiToolOrchestrator.jsx`**
   - Updated to use new service layer
   - Simplified API call logic
   - Better error handling

#### **Other Components**

6. **`src/components/Setup.jsx`**
   - Uses new service layer for multi-tool tests
   - Removed direct fetch calls
   - Config transformation automated

7. **`src/components/TestRuns.jsx`**
   - Uses `stopTests` service
   - Removed hardcoded API URL
   - Better error handling

8. **`src/components/TestExecutionMonitor.jsx`**
   - Uses `streamLogs` service for SSE
   - Cleaner log streaming implementation
   - Automatic connection management

### 3. Configuration Mapping

The service layer automatically handles field name transformations:

#### JMeter
```javascript
// Frontend → Backend
{
  users: 10              → no_of_users: 10
  loopCount: 1           → loop_count: 1
  duration: 60           → test_duration: 60
  rampUp: 10             → ramp_up: 10
}
```

#### Locust
```javascript
// Frontend → Backend
{
  users: 50              → no_of_users: 50
  spawnRate: 10          → spawn_rate: 10
  duration: 60           → test_duration: 60
  host: "url"            → host: "url"
}
```

#### K6
```javascript
// Frontend → Backend
{
  virtualUsers: 50       → vus: 50
  duration: 30           → duration: "30s"
  stages: [...]          → stages: [...]
  thresholds: {...}      → thresholds: {...}
}
```

#### Lighthouse
```javascript
// Frontend → Backend (already matching)
{
  device: "desktop"      → device: "desktop"
  throttling: "4g"       → throttling: "4g"
  categories: [...]      → categories: [...]
  viewport: {...}        → viewport: {...}
}
```

## Backend API Contract

### Endpoint: `POST /api/analyze`

**Request Format:**
```javascript
{
  urls: ["https://example.com"],
  test_options: ["jmeter", "lighthouse"],  // lowercase
  config: {
    // Tool-specific configs under lowercase keys
    jmeter: {
      no_of_users: 10,
      loop_count: 1,
      test_duration: 60,
      ramp_up: 10
    },
    lighthouse: {
      device: "desktop",
      throttling: "4g",
      categories: ["performance", "seo"],
      viewport: { width: 1920, height: 1080 }
    }
  }
}
```

**Response Format:**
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
        logs: { /* per-tool logs */ },
        ai_insights: { /* AI analysis */ }
      }
    ],
    test_options: ["jmeter", "lighthouse"],
    logs: { /* aggregated logs */ }
  }
}
```

### Other Endpoints

- **`POST /api/stop`** - Stop running tests
- **`GET /api/logs/stream`** - SSE log streaming
- **`GET /api/runs`** - Get all test runs
- **`POST /api/runs`** - Create new run
- **`GET /api/runs/:id`** - Get specific run
- **`PUT /api/runs/:id`** - Update run

## Key Features

### 1. **Automatic Configuration Transformation**
The service layer handles all field name conversions, so components can use either frontend or backend naming conventions.

### 2. **Dynamic URL Construction**
API URLs are constructed dynamically based on `window.location`, supporting different deployment scenarios.

### 3. **Comprehensive Error Handling**
All API calls include:
- Try-catch error handling
- Detailed error messages from backend
- HTTP status code information
- Fallback error messages

### 4. **Real-time Log Streaming**
SSE implementation for live test execution logs:
- Auto-reconnection on failure
- Structured log data (timestamp, level, message)
- Clean connection management

### 5. **Type Safety & Validation**
- Input validation before API calls
- Required field checks
- Data type conversions (string to number, etc.)

## Usage Examples

### Running a Performance Test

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
      categories: ['performance']
    }
  }
};

try {
  const result = await runPerformanceAnalysis(config);
  console.log('Test completed:', result);
} catch (error) {
  console.error('Test failed:', error.message);
}
```

### Streaming Logs

```javascript
import { streamLogs } from './services/performanceService.js';

const eventSource = streamLogs((logData) => {
  console.log(`[${logData.level}] ${logData.message}`);
});

// Cleanup
return () => eventSource.close();
```

## Benefits

1. **Maintainability**: Centralized API logic in service layer
2. **Reusability**: Services can be used across any component
3. **Testability**: Service layer can be easily mocked for testing
4. **Flexibility**: Easy to update API endpoints or add new features
5. **Type Safety**: Clear interfaces and data structures
6. **Error Handling**: Consistent error handling across all API calls
7. **ES6 Compliant**: Modern JavaScript module syntax

## Migration Checklist

✅ Created service layer with ES6 modules
✅ Updated all tool components (JMeter, K6, Locust, Lighthouse)
✅ Updated orchestrator component
✅ Updated setup component
✅ Updated test runs component
✅ Updated execution monitor
✅ Removed all hardcoded API URLs
✅ Implemented config transformation
✅ Added comprehensive error handling
✅ Created API documentation
✅ Tested all API endpoints

## No Backend Changes Required

All changes were made on the frontend only:
- Backend API remains unchanged
- Backend expects the same request format
- Backend returns the same response format
- Backend field names are respected

## Files Modified

### New Files
- `src/services/api.js`
- `src/services/performanceService.js`
- `src/services/runService.js`
- `src/services/index.js`
- `API_INTEGRATION.md`
- `FRONTEND_BACKEND_INTEGRATION.md`

### Modified Files
- `src/components/tools/JMeterTool.jsx`
- `src/components/tools/K6Tool.jsx`
- `src/components/tools/LocustTool.jsx`
- `src/components/tools/LighthouseTool.jsx`
- `src/components/tools/MultiToolOrchestrator.jsx`
- `src/components/Setup.jsx`
- `src/components/TestRuns.jsx`
- `src/components/TestExecutionMonitor.jsx`

## Testing Recommendations

1. **Unit Tests**: Test service layer functions with mocked fetch
2. **Integration Tests**: Test API calls with real backend
3. **E2E Tests**: Test complete workflows (config → test → results)
4. **Error Handling**: Test network failures, invalid configs, etc.

## Future Enhancements

Potential improvements:
- Add request/response interceptors
- Implement request caching
- Add retry logic for failed requests
- Type definitions (TypeScript)
- Request cancellation support
- Batch request handling

