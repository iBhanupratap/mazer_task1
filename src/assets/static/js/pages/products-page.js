import {
  createCurrencyFormatter,
  escapeHtml,
  loadStoreData,
  startPageOnReady,
} from '../helper/store-helpers.js';

// Map product stock statuses to Mazer / Bootstrap subtle badge classes
const STOCK_STATUS_BADGES = {
  'In Stock': 'bg-light-success text-success',
  'Low Stock': 'bg-light-warning text-warning',
  'Out of Stock': 'bg-light-danger text-danger',
};

// Module-level state for live product search and dropdown filtering
const productsState = {
  allProducts: [],
  meta: {},
  searchQuery: '',
  categoryFilter: 'all',
  stockFilter: 'all',
};
let controlsBound = false;

/**
 * Filter products by search query, category, and stock status.
 * @returns {Array<object>} Filtered array of product objects.
 */
function getFilteredProducts() {
  const query = productsState.searchQuery.trim().toLowerCase();
  const { categoryFilter, stockFilter } = productsState;

  return productsState.allProducts.filter((product) => {
    const matchesSearch =
      !query ||
      ['name', 'category'].some((field) =>
        String(product[field] ?? '').toLowerCase().includes(query)
      );
    const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
    const matchesStock = stockFilter === 'all' || product.stockStatus === stockFilter;
    return matchesSearch && matchesCategory && matchesStock;
  });
}

/**
 * Render filtered product cards into the #products-grid container.
 */
function renderProductGrid() {
  const gridEl = document.getElementById('products-grid');
  const countEl = document.getElementById('products-count');
  if (!gridEl) return;

  const visibleProducts = getFilteredProducts();
  const totalCount = productsState.allProducts.length;

  if (countEl) {
    countEl.textContent = `Showing ${visibleProducts.length} of ${totalCount} products`;
  }

  if (visibleProducts.length === 0) {
    gridEl.innerHTML = `
      <div class="col-12">
        <div class="card">
          <div class="card-body text-center text-muted py-5">
            No products match your current filters.
          </div>
        </div>
      </div>
    `;
    return;
  }

  const formatCurrency = createCurrencyFormatter(productsState.meta?.currency || 'USD');
  const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value);

  gridEl.innerHTML = visibleProducts
    .map((product) => {
      const stockBadgeClass =
        STOCK_STATUS_BADGES[product.stockStatus] || 'bg-light-secondary text-secondary';
      const formattedPrice =
        typeof product.price === 'number' ? formatCurrency(product.price) : '--';
      const stockText =
        typeof product.stock === 'number' ? `${formatNumber(product.stock)} in stock` : '--';
      const soldText =
        typeof product.unitsSold === 'number' ? `${formatNumber(product.unitsSold)} sold` : '--';

      return `
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <div class="card h-100 mb-0">
            <div class="card-body d-flex flex-column justify-content-between gap-3">
              <div>
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <span class="badge bg-light-primary text-primary">${escapeHtml(product.category)}</span>
                  <span class="badge ${stockBadgeClass}">${escapeHtml(product.stockStatus)}</span>
                </div>
                <h5 class="card-title mb-2">${escapeHtml(product.name)}</h5>
                <h4 class="text-primary font-extrabold mb-0">${escapeHtml(formattedPrice)}</h4>
              </div>
              <div class="d-flex justify-content-between align-items-center pt-3 border-top border-secondary border-opacity-25 small text-muted">
                <span>${escapeHtml(stockText)}</span>
                <span>${escapeHtml(soldText)}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

/**
 * Attach search and dropdown filter listeners once.
 */
function bindProductsControls() {
  if (controlsBound) return;
  controlsBound = true;

  const searchInput = document.getElementById('products-search-input');
  if (searchInput) {
    productsState.searchQuery = searchInput.value || '';
    searchInput.addEventListener('input', (event) => {
      productsState.searchQuery = event.target.value;
      renderProductGrid();
    });
  }

  const categoryFilterEl = document.getElementById('products-category-filter');
  if (categoryFilterEl) {
    productsState.categoryFilter = categoryFilterEl.value || 'all';
    categoryFilterEl.addEventListener('change', (event) => {
      productsState.categoryFilter = event.target.value;
      renderProductGrid();
    });
  }

  const stockFilterEl = document.getElementById('products-stock-filter');
  if (stockFilterEl) {
    productsState.stockFilter = stockFilterEl.value || 'all';
    stockFilterEl.addEventListener('change', (event) => {
      productsState.stockFilter = event.target.value;
      renderProductGrid();
    });
  }
}

/**
 * Fetch store data and render the Product Catalog page.
 */
export async function initProductsPage() {
  const data = await loadStoreData({
    loadingId: 'products-loading',
    errorId: 'products-error',
    errorMessageId: 'products-error-message',
  });

  if (!data) return;

  productsState.allProducts = Array.isArray(data.products) ? [...data.products] : [];
  productsState.meta = data.meta || {};

  bindProductsControls();
  renderProductGrid();
}

startPageOnReady('products-retry-btn', initProductsPage);
