import fetchAPI from './api.js';

/**
 * Transform frontend tool config to backend expected format
 * Backend expects specific field names for each tool
 */
const transformToolConfig = (toolId, frontendConfig) => {
  if (!frontendConfig) return null;

  switch (toolId) {
    case 'jmeter':
      return {
        no_of_users: parseInt(frontendConfig.no_of_users || frontendConfig.users || 10),
        loop_count: parseInt(frontendConfig.loop_count || frontendConfig.loopCount || 1),
        test_duration: parseInt(frontendConfig.test_duration || frontendConfig.duration || 60),
        ramp_up: parseInt(frontendConfig.ramp_up || frontendConfig.rampUp || 10),
      };

    case 'locust':
      return {
        no_of_users: parseInt(frontendConfig.no_of_users || frontendConfig.users || 50),
        spawn_rate: parseInt(frontendConfig.spawn_rate || frontendConfig.spawnRate || 10),
        test_duration: parseInt(frontendConfig.test_duration || frontendConfig.duration || 60),
        host: frontendConfig.host || '',
      };

    case 'k6':
      return {
        vus: parseInt(frontendConfig.vus || frontendConfig.virtualUsers || 50),
        duration: typeof frontendConfig.duration === 'string' 
          ? frontendConfig.duration 
          : `${frontendConfig.duration || 30}s`,
        stages: frontendConfig.stages || [{ duration: "10s", target: 10 }],
        thresholds: frontendConfig.thresholds || {
          "http_req_duration": ["p(95)<500"],
          "http_req_failed": ["rate<0.1"]
        },
      };

    case 'lighthouse':
      return {
        device: frontendConfig.device || 'desktop',
        throttling: frontendConfig.throttling || '4g',
        categories: frontendConfig.categories || ['performance', 'accessibility', 'best-practices', 'seo'],
        viewport: frontendConfig.viewport || { width: 1920, height: 1080 },
      };

    default:
      return frontendConfig;
  }
};

/**
 * Run performance analysis
 * @param {Object} config - Test configuration from frontend
 * @returns {Promise<Object>} - Analysis results
 */
export const runPerformanceAnalysis = async (config) => {
  if (!config) {
    throw new Error('Configuration is required');
  }

  if (!config.generalConfig?.targetUrl) {
    throw new Error('Target URL is required');
  }

  if (!config.selectedTools || config.selectedTools.length === 0) {
    throw new Error('At least one testing tool must be selected');
  }

  // Build tool-specific configs in backend expected format
  const toolConfigs = {};
  config.selectedTools.forEach(toolId => {
    const frontendToolConfig = config.toolSpecificConfig?.[toolId];
    const transformedConfig = transformToolConfig(toolId, frontendToolConfig);
    if (transformedConfig) {
      toolConfigs[toolId.toLowerCase()] = transformedConfig;
    }
  });

  // Build request payload according to backend API
  const requestPayload = {
    urls: [config.generalConfig.targetUrl],
    test_options: config.selectedTools.map(tool => tool.toLowerCase()),
    config: {
      // General config fields (backend will lowercase keys internally)
      ...config.generalConfig,
      // Tool-specific sections under lowercase keys
      ...toolConfigs,
    }
  };

  console.log('Performance Analysis Request:', requestPayload);

  // Clear any previous run first
  try {
    await fetchAPI('/stop', { method: 'POST' });
  } catch (error) {
    console.warn('Failed to stop previous run:', error);
  }

  // Execute the analysis
  const result = await fetchAPI('/analyze', {
    method: 'POST',
    body: JSON.stringify(requestPayload),
  });

  console.log('Performance Analysis Result:', result);
  return result;
};

/**
 * Stream logs via Server-Sent Events
 * @param {Function} onLog - Callback for each log entry
 * @returns {EventSource} - The event source for closing later
 */
export const streamLogs = (onLog) => {
  const eventSource = new EventSource(`http://192.168.3.46:8000/api/logs/stream`);
  
  eventSource.onmessage = (event) => {
    try {
      const logData = JSON.parse(event.data);
      onLog(logData);
    } catch (error) {
      console.error('Failed to parse log data:', error);
    }
  };

  eventSource.onerror = (error) => {
    console.error('SSE Error:', error);
    eventSource.close();
  };

  return eventSource;
};

/**
 * Stop running tests
 * @returns {Promise<Object>} - Stop status
 */
export const stopTests = async () => {
  return await fetchAPI('/stop', {
    method: 'POST',
  });
};

