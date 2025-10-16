import fetchAPI from './api.js';

const RUNS_ENDPOINT = '/runs/';

/**
 * Get all test runs
 * @returns {Promise<Array>} - List of test runs
 */
export const getAllRuns = async () => {
  try {
    const response = await fetchAPI(RUNS_ENDPOINT);
    return Array.isArray(response) ? response : response?.runs || [];
  } catch (error) {
    console.error('Failed to fetch runs:', error);
    throw error;
  }
};

/**
 * Get a specific test run by ID
 * @param {string} runId - Test run ID
 * @returns {Promise<Object>} - Test run data
 */
export const getRun = async (runId) => {
  if (!runId) {
    throw new Error('Run ID is required');
  }

  try {
    return await fetchAPI(`${RUNS_ENDPOINT}/${runId}`);
  } catch (error) {
    console.error(`Failed to fetch run ${runId}:`, error);
    throw error;
  }
};

/**
 * Add a new test run
 * @param {Object} run - Test run data
 * @returns {Promise<Object>} - Created test run
 */
export const addRun = async (run) => {
  if (!run) {
    throw new Error('Run data is required');
  }

  try {
    return await fetchAPI(RUNS_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(run),
    });
  } catch (error) {
    console.error('Failed to add run:', error);
    throw error;
  }
};

/**
 * Update an existing test run
 * @param {string} runId - Test run ID
 * @param {Object} run - Updated test run data
 * @returns {Promise<Object>} - Updated test run
 */
export const editRun = async (runId, run) => {
  if (!runId) {
    throw new Error('Run ID is required');
  }
  if (!run) {
    throw new Error('Run data is required');
  }

  try {
    return await fetchAPI(`${RUNS_ENDPOINT}/${runId}`, {
      method: 'PUT',
      body: JSON.stringify(run),
    });
  } catch (error) {
    console.error(`Failed to update run ${runId}:`, error);
    throw error;
  }
};

/**
 * Get a test run by test run number
 * Searches through all runs to find one matching the test run number
 * @param {string|number} testRunNumber - Test run number to search for
 * @returns {Promise<Object|null>} - Test run data or null if not found
 */
export const getRunByNumber = async (testRunNumber) => {
  const num = String(testRunNumber || '').trim();
  if (!num) return null;

  try {
    // Try backend list first
    const all = await getAllRuns();
    const runs = Array.isArray(all) ? all : all?.runs || [];
    
    const match = runs.find((r) => {
      const candidates = [
        r?.testRunNumber,
        r?.test_run_number,
        r?.runNumber,
        r?.run_no,
        r?.testMetadata?.testRunId,
        r?.testRunId,
        r?.run_id,  // MongoDB field name
      ]
        .filter(Boolean)
        .map(String);
      return candidates.includes(num);
    });

    if (match) return match;
  } catch (error) {
    console.warn('Failed to search runs by number:', error);
  }

  // Fallback to localStorage index saved by the client
  try {
    const raw = localStorage.getItem('runNumberIndex');
    const index = raw ? JSON.parse(raw) : {};
    const runId = index[num];
    
    if (runId) {
      const run = await getRun(runId);
      return run || null;
    }
  } catch (error) {
    console.warn('Failed to get run from localStorage:', error);
  }

  return null;
};

