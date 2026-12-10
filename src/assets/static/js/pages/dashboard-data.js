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
 * Populate the 4 top KPI stat cards using stats and currency metadata from data.json.
 * @param {object} stats - The `stats` object from data.json.
 * @param {object} [meta={}] - Optional `meta` object containing currency settings.
 */
export function renderStatCards(stats, meta = {}) {
  if (!stats) return;

  const currency = meta?.currency || 'USD';
  const formatCurrency = (value) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);

  const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value);
  const formatPercent = (value) => `${Number(value).toFixed(1)}%`;

  // Map each JSON stat key to its HTML element IDs and value formatter
  const cards = [
    {
      key: 'totalRevenue',
      valueId: 'stat-total-revenue',
      changeId: 'stat-total-revenue-change',
      format: formatCurrency,
    },
    {
      key: 'totalOrders',
      valueId: 'stat-total-orders',
      changeId: 'stat-total-orders-change',
      format: formatNumber,
    },
    {
      key: 'activeCustomers',
      valueId: 'stat-active-customers',
      changeId: 'stat-active-customers-change',
      format: formatNumber,
    },
    {
      key: 'monthlyGrowth',
      valueId: 'stat-monthly-growth',
      changeId: 'stat-monthly-growth-change',
      format: formatPercent,
    },
  ];

  cards.forEach(({ key, valueId, changeId, format }) => {
    const metric = stats[key];
    if (!metric) return;

    const valueEl = document.getElementById(valueId);
    const changeEl = document.getElementById(changeId);

    if (valueEl && typeof metric.value === 'number') {
      valueEl.textContent = format(metric.value);
    }

    if (changeEl && typeof metric.change === 'number') {
      const isPositive = metric.change >= 0;
      const sign = isPositive ? '+' : '';
      changeEl.textContent = `${sign}${metric.change.toFixed(1)}%`;

      // Use green (success) for positive growth and red (danger) for negative change
      changeEl.classList.remove('bg-light-secondary', 'bg-light-success', 'bg-light-danger');
      changeEl.classList.add(isPositive ? 'bg-light-success' : 'bg-light-danger');
    }
  });
}

/**
 * Main coordinator function called after dashboard JSON data finishes loading.
 * Subsequent steps will populate charts and tables from this data object.
 * @param {object} data - Parsed JSON data from data.json.
 */
export function initDashboard(data) {
  console.info('NovaCart dashboard data loaded successfully:', data);
  renderStatCards(data.stats, data.meta);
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
