// Path to the static JSON file served by Vite from src/assets/static/
const DATA_URL = '/assets/static/data/data.json';

/**
 * Show or hide the loading spinner banner.
 * @param {boolean} isLoading - True while the fetch request is in progress.
 */
function setLoadingState(isLoading) {
  const loadingEl = document.getElementById('dashboard-loading');
  if (!loadingEl) return;

  // Toggle Bootstrap display utilities so the banner takes zero space when hidden
  loadingEl.classList.toggle('d-none', !isLoading);
  loadingEl.classList.toggle('d-flex', isLoading);
}

/**
 * Show or hide the Bootstrap error alert banner.
 * @param {string} [message=''] - Error message to display; empty string hides the alert.
 */
function setErrorState(message = '') {
  const errorEl = document.getElementById('dashboard-error');
  const errorMessageEl = document.getElementById('dashboard-error-message');
  if (!errorEl) return;

  const hasError = Boolean(message);
  if (errorMessageEl && hasError) {
    errorMessageEl.textContent = message;
  }

  errorEl.classList.toggle('d-none', !hasError);
  errorEl.classList.toggle('d-flex', hasError);
}

/**
 * Main coordinator function called after dashboard JSON data finishes loading.
 * Subsequent steps will populate KPI cards, charts, and tables from this data object.
 * @param {object} data - Parsed JSON data from data.json.
 */
export function initDashboard(data) {
  console.info('NovaCart dashboard data loaded successfully:', data);
}

/**
 * Fetch dashboard data from /assets/static/data/data.json with loading and error handling.
 * @returns {Promise<object|null>} Parsed dashboard data object, or null if loading failed.
 */
export async function loadDashboardData() {
  // Reset any previous error and display the loading indicator before fetching
  setErrorState('');
  setLoadingState(true);

  try {
    const response = await fetch(DATA_URL);

    // fetch() only rejects on network failures, so check HTTP status codes manually
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (${response.statusText || 'Request failed'})`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to load dashboard data:', error);
    setErrorState(`Could not load dashboard data: ${error.message}`);
    return null;
  } finally {
    // Always hide the loading indicator whether the fetch succeeded or failed
    setLoadingState(false);
  }
}

/**
 * Load data and pass it to the dashboard initializer.
 */
async function runDashboardLoader() {
  const data = await loadDashboardData();
  if (data) {
    initDashboard(data);
  }
}

/**
 * Wire up the Retry button and start the initial data load.
 */
function setupDashboardLoader() {
  const retryBtn = document.getElementById('dashboard-retry-btn');
  if (retryBtn) {
    retryBtn.addEventListener('click', runDashboardLoader);
  }

  runDashboardLoader();
}

// Initialize once the HTML document has finished parsing
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupDashboardLoader);
} else {
  setupDashboardLoader();
}
