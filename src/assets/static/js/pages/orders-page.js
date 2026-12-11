import {
  createCurrencyFormatter,
  escapeHtml,
  loadStoreData,
  startPageOnReady,
} from '../helper/store-helpers.js';

// Map order statuses to Mazer / Bootstrap subtle badge classes
const ORDER_STATUS_BADGES = {
  Completed: 'bg-light-success text-success',
  Pending: 'bg-light-warning text-warning',
  Cancelled: 'bg-light-danger text-danger',
};

// Module-level state for searching, filtering, sorting, and pagination
const ordersState = {
  allOrders: [],
  meta: {},
  searchQuery: '',
  statusFilter: 'all',
  categoryFilter: 'all',
  sortKey: '',
  sortDirection: 'asc',
  currentPage: 1,
  pageSize: 6,
};
let controlsBound = false;

/**
 * Populate the 3 top summary cards (Total, Completed, Pending) from orders.
 * @param {Array<object>} orders - Array of order objects from data.json.
 */
function renderOrderSummaryCards(orders) {
  const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value);
  const totalCount = orders.length;
  const completedCount = orders.filter((order) => order.status === 'Completed').length;
  const pendingCount = orders.filter((order) => order.status === 'Pending').length;

  const summaryMap = [
    ['orders-summary-total', totalCount],
    ['orders-summary-completed', completedCount],
    ['orders-summary-pending', pendingCount],
  ];

  summaryMap.forEach(([elementId, count]) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.textContent = formatNumber(count);
    }
  });
}

/**
 * Filter orders by search query, status, and category, then sort by the active column.
 * @returns {Array<object>} Filtered and sorted copy of ordersState.allOrders.
 */
function getFilteredAndSortedOrders() {
  const query = ordersState.searchQuery.trim().toLowerCase();
  const { statusFilter, categoryFilter, sortKey, sortDirection } = ordersState;

  const filtered = ordersState.allOrders.filter((order) => {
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

    if (typeof valueA === 'number' && typeof valueB === 'number') {
      return (valueA - valueB) * multiplier;
    }

    return String(valueA ?? '').localeCompare(String(valueB ?? '')) * multiplier;
  });
}

/**
 * Update the sort arrow indicators (↕, ↑, ↓) in the table header.
 */
function updateSortIndicators() {
  const sortHeaders = document.querySelectorAll('th[data-sort-key]');

  sortHeaders.forEach((header) => {
    const indicatorEl = header.querySelector('.sort-indicator');
    const isActive = header.dataset.sortKey === ordersState.sortKey;

    header.setAttribute(
      'aria-sort',
      isActive ? (ordersState.sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'
    );

    if (!indicatorEl) return;

    indicatorEl.classList.toggle('text-primary', isActive);
    indicatorEl.classList.toggle('text-muted', !isActive);
    indicatorEl.textContent = !isActive
      ? '↕'
      : ordersState.sortDirection === 'asc'
        ? '↑'
        : '↓';
  });
}

/**
 * Render the item range summary and Bootstrap pagination buttons.
 * @param {number} totalItems - Total matching orders.
 * @param {number} startIndex - Zero-based starting index on the current page.
 * @param {number} visibleCount - Number of rows shown on the current page.
 */
function renderPagination(totalItems, startIndex, visibleCount) {
  const paginationEl = document.getElementById('orders-pagination');
  if (!paginationEl) return;

  if (totalItems === 0) {
    paginationEl.innerHTML = '<small class="text-muted">Showing 0 orders</small>';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / ordersState.pageSize));
  const { currentPage } = ordersState;
  const startDisplay = startIndex + 1;
  const endDisplay = startIndex + visibleCount;
  const itemLabel = totalItems === 1 ? 'order' : 'orders';
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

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
    <nav aria-label="All orders pagination">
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
 * Slice and render the current page of filtered and sorted orders into #orders-table-tbody.
 */
function renderOrdersRows() {
  const tbodyEl = document.getElementById('orders-table-tbody');
  if (!tbodyEl) return;

  const visibleOrders = getFilteredAndSortedOrders();
  const totalItems = visibleOrders.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ordersState.pageSize));

  ordersState.currentPage = Math.min(Math.max(1, ordersState.currentPage), totalPages);

  if (totalItems === 0) {
    tbodyEl.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-muted py-4">No matching orders found.</td>
      </tr>
    `;
    renderPagination(0, 0, 0);
    return;
  }

  const startIndex = (ordersState.currentPage - 1) * ordersState.pageSize;
  const pagedOrders = visibleOrders.slice(startIndex, startIndex + ordersState.pageSize);
  const formatCurrency = createCurrencyFormatter(ordersState.meta?.currency || 'USD');

  tbodyEl.innerHTML = pagedOrders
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

  renderPagination(totalItems, startIndex, pagedOrders.length);
}

/**
 * Attach search, filter, sort, and pagination listeners once.
 */
function bindOrdersControls() {
  if (controlsBound) return;
  controlsBound = true;

  const searchInput = document.getElementById('orders-search-input');
  if (searchInput) {
    ordersState.searchQuery = searchInput.value || '';
    searchInput.addEventListener('input', (event) => {
      ordersState.searchQuery = event.target.value;
      ordersState.currentPage = 1;
      renderOrdersRows();
    });
  }

  const statusFilterEl = document.getElementById('orders-status-filter');
  if (statusFilterEl) {
    ordersState.statusFilter = statusFilterEl.value || 'all';
    statusFilterEl.addEventListener('change', (event) => {
      ordersState.statusFilter = event.target.value;
      ordersState.currentPage = 1;
      renderOrdersRows();
    });
  }

  const categoryFilterEl = document.getElementById('orders-category-filter');
  if (categoryFilterEl) {
    ordersState.categoryFilter = categoryFilterEl.value || 'all';
    categoryFilterEl.addEventListener('change', (event) => {
      ordersState.categoryFilter = event.target.value;
      ordersState.currentPage = 1;
      renderOrdersRows();
    });
  }

  document.querySelectorAll('th[data-sort-key]').forEach((header) => {
    header.addEventListener('click', () => {
      const clickedKey = header.dataset.sortKey;
      if (!clickedKey) return;

      if (ordersState.sortKey === clickedKey) {
        ordersState.sortDirection = ordersState.sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        ordersState.sortKey = clickedKey;
        ordersState.sortDirection = 'asc';
      }

      ordersState.currentPage = 1;
      updateSortIndicators();
      renderOrdersRows();
    });
  });

  const paginationEl = document.getElementById('orders-pagination');
  if (paginationEl) {
    paginationEl.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-page]');
      if (!button || button.disabled) return;

      const targetPage = Number(button.dataset.page);
      if (!Number.isInteger(targetPage) || targetPage === ordersState.currentPage) return;

      ordersState.currentPage = targetPage;
      renderOrdersRows();
    });
  }
}

/**
 * Fetch store data and render the Orders Management page.
 */
export async function initOrdersPage() {
  const data = await loadStoreData({
    loadingId: 'orders-loading',
    errorId: 'orders-error',
    errorMessageId: 'orders-error-message',
  });

  if (!data) return;

  ordersState.allOrders = Array.isArray(data.orders) ? [...data.orders] : [];
  ordersState.meta = data.meta || {};

  renderOrderSummaryCards(ordersState.allOrders);
  bindOrdersControls();
  updateSortIndicators();
  renderOrdersRows();
}

startPageOnReady('orders-retry-btn', initOrdersPage);
