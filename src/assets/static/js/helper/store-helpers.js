// Shared ES6 utilities for NovaCart's Orders Management and Product Catalog pages
const DATA_URL = '/assets/static/data/data.json';

/**
 * Escape special HTML characters before inserting values into template literals.
 * @param {string|number} value - Raw text value.
 * @returns {string} HTML-safe string.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Create a reusable currency formatter for an ISO 4217 currency code.
 * @param {string} [currency='USD'] - Currency code from data.meta.
 * @returns {(value: number) => string} Formatter function.
 */
export function createCurrencyFormatter(currency = 'USD') {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return (value) => formatter.format(value);
}

/**
 * Toggle a Bootstrap loading spinner banner on or off.
 * @param {string} loadingId - Element ID of the loading banner.
 * @param {boolean} isLoading - True while fetch is running.
 */
export function setLoadingBanner(loadingId, isLoading) {
  const loadingEl = document.getElementById(loadingId);
  if (!loadingEl) return;

  loadingEl.classList.toggle('d-none', !isLoading);
  loadingEl.classList.toggle('d-flex', isLoading);
}

/**
 * Show or hide a Bootstrap alert-danger banner with a message.
 * @param {string} errorId - Element ID of the alert container.
 * @param {string} messageId - Element ID of the message text span.
 * @param {string} [message=''] - Error text; empty string hides the alert.
 */
export function setErrorBanner(errorId, messageId, message = '') {
  const errorEl = document.getElementById(errorId);
  const messageEl = document.getElementById(messageId);
  if (!errorEl) return;

  const hasError = Boolean(message);
  if (messageEl && hasError) {
    messageEl.textContent = message;
  }

  errorEl.classList.toggle('d-none', !hasError);
  errorEl.classList.toggle('d-flex', hasError);
}

/**
 * Fetch /assets/static/data/data.json with loading and error banner handling.
 * @param {{ loadingId: string, errorId: string, errorMessageId: string }} ids - Status element IDs.
 * @returns {Promise<object|null>} Parsed JSON object or null if loading failed.
 */
export async function loadStoreData({ loadingId, errorId, errorMessageId }) {
  setErrorBanner(errorId, errorMessageId, '');
  setLoadingBanner(loadingId, true);

  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (${response.statusText || 'Request failed'})`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to load NovaCart data:', error);
    setErrorBanner(errorId, errorMessageId, `Could not load store data: ${error.message}`);
    return null;
  } finally {
    setLoadingBanner(loadingId, false);
  }
}

/**
 * Run a page initializer once the DOM is ready and wire up its Retry button.
 * @param {string} retryBtnId - Element ID of the Retry button.
 * @param {() => void} onLoad - Callback executed on load and on Retry clicks.
 */
export function startPageOnReady(retryBtnId, onLoad) {
  const setup = () => {
    const retryBtn = document.getElementById(retryBtnId);
    if (retryBtn) {
      retryBtn.addEventListener('click', onLoad);
    }
    onLoad();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
}
