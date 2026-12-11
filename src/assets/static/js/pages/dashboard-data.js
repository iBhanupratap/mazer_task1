// Path to the static JSON file served by Vite from src/assets/static/
const DATA_URL = '/assets/static/data/data.json';
const DEFAULT_USER_AVATAR = 'assets/static/images/faces/1.jpg';

// Keep references to ApexCharts instances so retries and theme changes stay clean
let monthlyRevenueChart = null;
let categoryDonutChart = null;
let themeObserverStarted = false;

// State for searching, filtering, sorting, and paginating the Recent Orders table
const ordersTableState = {
  allOrders: [],
  meta: {},
  searchQuery: '',
  statusFilter: 'all',
  categoryFilter: 'all',
  sortKey: '',
  sortDirection: 'asc',
  currentPage: 1,
  pageSize: 5,
};
let ordersControlsBound = false;

// Map order statuses to Bootstrap / Mazer badge classes
const ORDER_STATUS_BADGES = {
  Completed: 'bg-light-success text-success',
  Pending: 'bg-light-warning text-warning',
  Cancelled: 'bg-light-danger text-danger',
};

// Map notification types to Bootstrap Icons and Mazer subtle badge classes
const NOTIFICATION_STYLES = {
  order: { icon: 'bi-bag-check-fill', badgeClass: 'bg-light-success text-success' },
  stock: { icon: 'bi-exclamation-triangle-fill', badgeClass: 'bg-light-warning text-warning' },
  refund: { icon: 'bi-x-circle-fill', badgeClass: 'bg-light-danger text-danger' },
  system: { icon: 'bi-info-circle-fill', badgeClass: 'bg-light-primary text-primary' },
};

/**
 * Escape special HTML characters before interpolating strings into template literals.
 * @param {string|number} value - Raw text value.
 * @returns {string} HTML-safe text.
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Create a reusable currency formatter for a given ISO currency code.
 * @param {string} [currency='USD'] - ISO 4217 currency code from data.meta.
 * @returns {(value: number) => string} Formatter function.
 */
function createCurrencyFormatter(currency = 'USD') {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return (value) => formatter.format(value);
}

/**
 * Return theme-aware colors for ApexCharts text, grid lines, card borders, and tooltips.
 * @returns {{ isDark: boolean, foreColor: string, gridColor: string, cardBg: string, tooltipTheme: string }}
 */
function getChartThemeColors() {
  const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
  return {
    isDark,
    foreColor: isDark ? '#c2c2d9' : '#607080',
    gridColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e9ecef',
    cardBg: isDark ? '#1e1e2d' : '#ffffff',
    tooltipTheme: isDark ? 'dark' : 'light',
  };
}

/**
 * Keep rendered ApexCharts synced when the user toggles light/dark mode.
 */
function observeThemeForCharts() {
  if (themeObserverStarted) return;
  themeObserverStarted = true;

  const observer = new MutationObserver(() => {
    const { foreColor, gridColor, cardBg, tooltipTheme } = getChartThemeColors();

    if (monthlyRevenueChart) {
      monthlyRevenueChart.updateOptions(
        {
          chart: { foreColor },
          grid: { borderColor: gridColor },
          tooltip: { theme: tooltipTheme },
        },
        false,
        false
      );
    }

    if (categoryDonutChart) {
      categoryDonutChart.updateOptions(
        {
          chart: { foreColor },
          legend: { labels: { colors: foreColor } },
          stroke: { colors: [cardBg] },
          plotOptions: {
            pie: {
              donut: {
                labels: {
                  value: { color: foreColor },
                  total: { color: foreColor },
                },
              },
            },
          },
          tooltip: { theme: tooltipTheme },
        },
        false,
        false
      );
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-bs-theme'],
  });
}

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

  const formatCurrency = createCurrencyFormatter(meta?.currency || 'USD');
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
 * Render the Monthly Revenue & Profit area chart into #chart-monthly-revenue using ApexCharts.
 * @param {Array<{month: string, revenue: number, profit: number}>} monthlySales - Monthly data points.
 * @param {object} [meta={}] - Optional `meta` object containing currency settings.
 */
export function renderMonthlyRevenueChart(monthlySales, meta = {}) {
  const chartEl = document.getElementById('chart-monthly-revenue');
  if (!chartEl || !Array.isArray(monthlySales) || monthlySales.length === 0) return;
  if (typeof window.ApexCharts !== 'function') return;

  // Destroy any existing chart instance before re-rendering (for example on Retry)
  if (monthlyRevenueChart) {
    monthlyRevenueChart.destroy();
    monthlyRevenueChart = null;
  }

  const formatCurrency = createCurrencyFormatter(meta?.currency || 'USD');
  const { foreColor, gridColor, tooltipTheme } = getChartThemeColors();

  // Extract separate arrays for the X-axis categories and the two data series
  const months = monthlySales.map((item) => item.month);
  const revenueData = monthlySales.map((item) => item.revenue);
  const profitData = monthlySales.map((item) => item.profit);

  const options = {
    chart: {
      type: 'area',
      height: 320,
      background: 'transparent',
      fontFamily: 'inherit',
      foreColor,
      toolbar: { show: false },
    },
    colors: ['#0d9488', '#6366f1'],
    series: [
      { name: 'Revenue', data: revenueData },
      { name: 'Profit', data: profitData },
    ],
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: 2.5,
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.35,
        opacityTo: 0.05,
        stops: [0, 90, 100],
      },
    },
    grid: {
      borderColor: gridColor,
      strokeDashArray: 4,
    },
    xaxis: {
      categories: months,
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        formatter: (value) => formatCurrency(value),
      },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
    },
    tooltip: {
      theme: tooltipTheme,
      shared: true,
      intersect: false,
      y: {
        formatter: (value) => formatCurrency(value),
      },
    },
  };

  monthlyRevenueChart = new window.ApexCharts(chartEl, options);
  monthlyRevenueChart.render();
  observeThemeForCharts();
}

/**
 * Render the Sales by Category donut chart into #chart-sales-category using ApexCharts.
 * @param {Array<{name: string, revenue: number}>} categories - Category breakdown from data.json.
 * @param {object} [meta={}] - Optional `meta` object containing currency settings.
 */
export function renderCategoryDonutChart(categories, meta = {}) {
  const chartEl = document.getElementById('chart-sales-category');
  if (!chartEl || !Array.isArray(categories) || categories.length === 0) return;
  if (typeof window.ApexCharts !== 'function') return;

  // Destroy any existing chart instance before re-rendering (for example on Retry)
  if (categoryDonutChart) {
    categoryDonutChart.destroy();
    categoryDonutChart = null;
  }

  const formatCurrency = createCurrencyFormatter(meta?.currency || 'USD');
  const { foreColor, cardBg, tooltipTheme } = getChartThemeColors();

  // Separate category names and revenue values for ApexCharts donut series
  const labels = categories.map((item) => item.name);
  const series = categories.map((item) => item.revenue);

  const options = {
    chart: {
      type: 'donut',
      width: '100%',
      height: 320,
      background: 'transparent',
      fontFamily: 'inherit',
      foreColor,
    },
    series,
    labels,
    colors: ['#0d9488', '#14b8a6', '#6366f1', '#f59e0b'],
    stroke: {
      width: 2,
      colors: [cardBg],
    },
    dataLabels: {
      enabled: true,
      dropShadow: { enabled: false },
    },
    legend: {
      position: 'bottom',
      horizontalAlign: 'center',
      labels: {
        colors: foreColor,
      },
    },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            value: {
              color: foreColor,
              formatter: (value) => formatCurrency(Number(value)),
            },
            total: {
              show: true,
              label: 'Total',
              color: foreColor,
              formatter: (w) => {
                const total = w.globals.seriesTotals.reduce((sum, val) => sum + val, 0);
                return formatCurrency(total);
              },
            },
          },
        },
      },
    },
    tooltip: {
      theme: tooltipTheme,
      y: {
        formatter: (value) => formatCurrency(value),
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          chart: { height: 280 },
          legend: { position: 'bottom' },
        },
      },
    ],
  };

  categoryDonutChart = new window.ApexCharts(chartEl, options);
  categoryDonutChart.render();
  observeThemeForCharts();
}

/**
 * Filter orders by search query, status, and category, then sort by the active column.
 * @returns {Array<object>} Filtered and sorted list of orders.
 */
export function getFilteredAndSortedOrders() {
  const query = ordersTableState.searchQuery.trim().toLowerCase();
  const { statusFilter, categoryFilter, sortKey, sortDirection } = ordersTableState;

  // Match search text (Order ID, Customer, Product, Category) plus active dropdown filters
  const filtered = ordersTableState.allOrders.filter((order) => {
    const matchesSearch =
      !query ||
      ['id', 'customer', 'product', 'category'].some((field) =>
        String(order[field] ?? '').toLowerCase().includes(query)
      );
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || order.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  if (!sortKey) return filtered;

  const multiplier = sortDirection === 'asc' ? 1 : -1;

  return filtered.sort((a, b) => {
    const valueA = a[sortKey];
    const valueB = b[sortKey];

    // Sort numeric columns (such as amount) numerically
    if (typeof valueA === 'number' && typeof valueB === 'number') {
      return (valueA - valueB) * multiplier;
    }

    // Sort text and ISO date strings alphabetically
    return String(valueA ?? '').localeCompare(String(valueB ?? '')) * multiplier;
  });
}

/**
 * Update sort indicator arrows (↕, ↑, ↓) in the Recent Orders table header.
 */
function updateSortIndicators() {
  const sortHeaders = document.querySelectorAll('th[data-sort-key]');

  sortHeaders.forEach((header) => {
    const indicatorEl = header.querySelector('.sort-indicator');
    const isActive = header.dataset.sortKey === ordersTableState.sortKey;

    header.setAttribute(
      'aria-sort',
      isActive ? (ordersTableState.sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'
    );

    if (!indicatorEl) return;

    indicatorEl.classList.toggle('text-primary', isActive);
    indicatorEl.classList.toggle('text-muted', !isActive);

    if (!isActive) {
      indicatorEl.textContent = '↕';
    } else {
      indicatorEl.textContent = ordersTableState.sortDirection === 'asc' ? '↑' : '↓';
    }
  });
}

/**
 * Render the item count summary and Bootstrap pagination buttons into #orders-pagination.
 * @param {number} totalItems - Total matching orders after search and filters.
 * @param {number} startIndex - Zero-based index of the first item on the current page.
 * @param {number} visibleCount - Number of items displayed on the current page.
 */
function renderOrdersPagination(totalItems, startIndex, visibleCount) {
  const paginationEl = document.getElementById('orders-pagination');
  if (!paginationEl) return;

  if (totalItems === 0) {
    paginationEl.innerHTML = '<small class="text-muted">Showing 0 orders</small>';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / ordersTableState.pageSize));
  const { currentPage } = ordersTableState;
  const startDisplay = startIndex + 1;
  const endDisplay = startIndex + visibleCount;
  const itemLabel = totalItems === 1 ? 'order' : 'orders';

  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  // Build numeric page buttons for pages 1..totalPages
  const pageButtonsHtml = Array.from({ length: totalPages }, (_, index) => {
    const pageNumber = index + 1;
    const isActive = pageNumber === currentPage;

    return `
      <li class="page-item ${isActive ? 'active' : ''}">
        <button type="button" class="page-link" data-page="${pageNumber}" ${isActive ? 'aria-current="page"' : ''}>
          ${pageNumber}
        </button>
      </li>
    `;
  }).join('');

  paginationEl.innerHTML = `
    <small class="text-muted">Showing ${startDisplay}–${endDisplay} of ${totalItems} ${itemLabel}</small>
    <nav aria-label="Recent orders pagination">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item ${isFirstPage ? 'disabled' : ''}">
          <button type="button" class="page-link" data-page="${currentPage - 1}" ${isFirstPage ? 'disabled' : ''}>
            Previous
          </button>
        </li>
        ${pageButtonsHtml}
        <li class="page-item ${isLastPage ? 'disabled' : ''}">
          <button type="button" class="page-link" data-page="${currentPage + 1}" ${isLastPage ? 'disabled' : ''}>
            Next
          </button>
        </li>
      </ul>
    </nav>
  `;
}

/**
 * Render the current page of filtered and sorted orders into #recent-orders-tbody.
 */
function renderFilteredOrdersRows() {
  const tbodyEl = document.getElementById('recent-orders-tbody');
  if (!tbodyEl) return;

  const visibleOrders = getFilteredAndSortedOrders();
  const totalItems = visibleOrders.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ordersTableState.pageSize));

  // Clamp currentPage so it never goes out of range when filters reduce results
  ordersTableState.currentPage = Math.min(Math.max(1, ordersTableState.currentPage), totalPages);

  if (totalItems === 0) {
    tbodyEl.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-muted py-4">No matching orders found.</td>
      </tr>
    `;
    renderOrdersPagination(0, 0, 0);
    return;
  }

  const startIndex = (ordersTableState.currentPage - 1) * ordersTableState.pageSize;
  const pagedOrders = visibleOrders.slice(startIndex, startIndex + ordersTableState.pageSize);

  const formatCurrency = createCurrencyFormatter(ordersTableState.meta?.currency || 'USD');

  const rowsHtml = pagedOrders
    .map((order) => {
      const badgeClass = ORDER_STATUS_BADGES[order.status] || 'bg-light-secondary text-secondary';
      const formattedAmount = typeof order.amount === 'number' ? formatCurrency(order.amount) : '--';

      return `
        <tr>
          <td class="fw-semibold text-nowrap">${escapeHtml(order.id)}</td>
          <td>${escapeHtml(order.customer)}</td>
          <td>${escapeHtml(order.product)}</td>
          <td>${escapeHtml(order.category)}</td>
          <td class="fw-semibold text-nowrap">${escapeHtml(formattedAmount)}</td>
          <td>
            <span class="badge ${badgeClass}">${escapeHtml(order.status)}</span>
          </td>
          <td class="text-muted text-nowrap">${escapeHtml(order.date)}</td>
        </tr>
      `;
    })
    .join('');

  tbodyEl.innerHTML = rowsHtml;
  renderOrdersPagination(totalItems, startIndex, pagedOrders.length);
}

/**
 * Attach search, filter, sort, and pagination listeners once (safe across retries).
 */
function bindOrdersTableControls() {
  if (ordersControlsBound) return;
  ordersControlsBound = true;

  const searchInput = document.getElementById('orders-search-input');
  if (searchInput) {
    ordersTableState.searchQuery = searchInput.value || '';
    searchInput.addEventListener('input', (event) => {
      ordersTableState.searchQuery = event.target.value;
      ordersTableState.currentPage = 1;
      renderFilteredOrdersRows();
    });
  }

  const statusFilterEl = document.getElementById('orders-status-filter');
  if (statusFilterEl) {
    ordersTableState.statusFilter = statusFilterEl.value || 'all';
    statusFilterEl.addEventListener('change', (event) => {
      ordersTableState.statusFilter = event.target.value;
      ordersTableState.currentPage = 1;
      renderFilteredOrdersRows();
    });
  }

  const categoryFilterEl = document.getElementById('orders-category-filter');
  if (categoryFilterEl) {
    ordersTableState.categoryFilter = categoryFilterEl.value || 'all';
    categoryFilterEl.addEventListener('change', (event) => {
      ordersTableState.categoryFilter = event.target.value;
      ordersTableState.currentPage = 1;
      renderFilteredOrdersRows();
    });
  }

  const sortHeaders = document.querySelectorAll('th[data-sort-key]');
  sortHeaders.forEach((header) => {
    header.addEventListener('click', () => {
      const clickedKey = header.dataset.sortKey;
      if (!clickedKey) return;

      // Toggle asc/desc when clicking the active column; otherwise start ascending
      if (ordersTableState.sortKey === clickedKey) {
        ordersTableState.sortDirection =
          ordersTableState.sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        ordersTableState.sortKey = clickedKey;
        ordersTableState.sortDirection = 'asc';
      }

      ordersTableState.currentPage = 1;
      updateSortIndicators();
      renderFilteredOrdersRows();
    });
  });

  // Use event delegation so pagination clicks stay bound across page re-renders
  const paginationEl = document.getElementById('orders-pagination');
  if (paginationEl) {
    paginationEl.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-page]');
      if (!button || button.disabled) return;

      const targetPage = Number(button.dataset.page);
      if (!Number.isInteger(targetPage) || targetPage === ordersTableState.currentPage) return;

      ordersTableState.currentPage = targetPage;
      renderFilteredOrdersRows();
    });
  }
}

/**
 * Store orders data, bind table controls once, and render rows into #recent-orders-tbody.
 * @param {Array<object>} orders - Array of order objects from data.json.
 * @param {object} [meta={}] - Optional `meta` object containing currency settings.
 */
export function renderRecentOrdersTable(orders, meta = {}) {
  ordersTableState.allOrders = Array.isArray(orders) ? [...orders] : [];
  ordersTableState.meta = meta || {};

  bindOrdersTableControls();
  updateSortIndicators();
  renderFilteredOrdersRows();
}

/**
 * Populate the right-hand profile card with user name, handle, and avatar.
 * Falls back to a local avatar image if user.avatar is missing or fails to load.
 * @param {object} user - The `user` object from data.json.
 */
export function renderUserInfo(user) {
  if (!user) return;

  const nameEl = document.getElementById('user-name');
  const handleEl = document.getElementById('user-handle');
  const avatarEl = document.getElementById('user-avatar');

  if (nameEl && user.name) {
    nameEl.textContent = user.name;
  }

  if (handleEl && user.handle) {
    handleEl.textContent = user.handle;
  }

  if (avatarEl) {
    // Set an error fallback before updating src so broken image URLs fall back cleanly
    avatarEl.onerror = () => {
      avatarEl.onerror = null;
      avatarEl.src = DEFAULT_USER_AVATAR;
    };

    avatarEl.src =
      typeof user.avatar === 'string' && user.avatar.trim()
        ? user.avatar
        : DEFAULT_USER_AVATAR;

    if (user.name) {
      avatarEl.alt = `${user.name} avatar`;
    }
  }
}

/**
 * Render the Top Products list into #top-products-list with units sold and revenue.
 * @param {Array<{name: string, unitsSold: number, revenue: number}>} topProducts - Top products list.
 * @param {object} [meta={}] - Optional `meta` object containing currency settings.
 */
export function renderTopProducts(topProducts, meta = {}) {
  const listEl = document.getElementById('top-products-list');
  if (!listEl) return;

  if (!Array.isArray(topProducts) || topProducts.length === 0) {
    listEl.innerHTML = '<p class="text-muted mb-0">No top products available.</p>';
    return;
  }

  const formatCurrency = createCurrencyFormatter(meta?.currency || 'USD');
  const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value);

  listEl.innerHTML = topProducts
    .map((product, index) => {
      const isLast = index === topProducts.length - 1;
      const borderClass = isLast ? '' : 'pb-3 border-bottom border-secondary border-opacity-25';
      const unitsText =
        typeof product.unitsSold === 'number' ? `${formatNumber(product.unitsSold)} sold` : '--';
      const revenueText =
        typeof product.revenue === 'number' ? formatCurrency(product.revenue) : '--';

      return `
        <div class="d-flex justify-content-between align-items-center gap-2 ${borderClass}">
          <div class="min-w-0">
            <h6 class="mb-1 text-truncate">${escapeHtml(product.name)}</h6>
            <small class="text-muted">${escapeHtml(unitsText)}</small>
          </div>
          <span class="fw-bold text-primary text-nowrap">${escapeHtml(revenueText)}</span>
        </div>
      `;
    })
    .join('');
}

/**
 * Render store notifications into #notifications-list with type-based icons and timestamps.
 * @param {Array<{id: number, type: string, message: string, time: string}>} notifications - Alerts list.
 */
export function renderNotifications(notifications) {
  const listEl = document.getElementById('notifications-list');
  if (!listEl) return;

  if (!Array.isArray(notifications) || notifications.length === 0) {
    listEl.innerHTML = '<p class="text-muted mb-0">No notifications right now.</p>';
    return;
  }

  listEl.innerHTML = notifications
    .map((item, index) => {
      const style = NOTIFICATION_STYLES[item.type] || {
        icon: 'bi-bell-fill',
        badgeClass: 'bg-light-secondary text-secondary',
      };
      const isLast = index === notifications.length - 1;
      const borderClass = isLast ? '' : 'pb-3 border-bottom border-secondary border-opacity-25';

      return `
        <div class="d-flex align-items-start gap-3 ${borderClass}">
          <span class="badge ${style.badgeClass} d-inline-flex align-items-center justify-content-center p-2 flex-shrink-0" aria-hidden="true">
            <i class="bi ${style.icon} fs-6"></i>
          </span>
          <div class="min-w-0">
            <p class="mb-1 small fw-semibold">${escapeHtml(item.message)}</p>
            <small class="text-muted">${escapeHtml(item.time)}</small>
          </div>
        </div>
      `;
    })
    .join('');
}

/**
 * Main coordinator function called after dashboard JSON data finishes loading.
 * @param {object} data - Parsed JSON data from data.json.
 */
export function initDashboard(data) {
  console.info('NovaCart dashboard data loaded successfully:', data);
  renderStatCards(data.stats, data.meta);
  renderMonthlyRevenueChart(data.monthlySales, data.meta);
  renderCategoryDonutChart(data.categories, data.meta);
  renderRecentOrdersTable(data.orders, data.meta);
  renderUserInfo(data.user);
  renderTopProducts(data.topProducts, data.meta);
  renderNotifications(data.notifications);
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
