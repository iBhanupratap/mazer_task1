# NovaCart — E-Commerce Sales & Admin Dashboard
**Live Demo:** [https://novacart-dashboard.onrender.com](https://novacart-dashboard.onrender.com)

A customized, data-driven e-commerce sales and store administration dashboard built on **Mazer UI**, **Bootstrap 5**, **Vite**, and **ApexCharts**. All KPI metrics, charts, orders, products, user profile details, and notifications are loaded dynamically from a central JSON data source (`src/assets/static/data/data.json`) using vanilla ES6 JavaScript modules, with full Light and Dark mode support.



<img width="1872" height="871" alt="dashboard1" src="https://github.com/user-attachments/assets/157052bb-c847-4b35-ad1c-79e304f75d44" />
<img width="1892" height="857" alt="dashboard2" src="https://github.com/user-attachments/assets/0066db30-cced-4218-996a-9834968e196b" />
<img width="416" height="472" alt="dash board 3" src="https://github.com/user-attachments/assets/e28204f2-439c-47cf-b1d8-6a5e986e9dcc" />
<img width="1870" height="870" alt="dash board4" src="https://github.com/user-attachments/assets/ce444de0-0d77-4d91-bcce-915917ee778c" />


## Key Features

- **Dynamic KPI Summary Cards:** Displays **Total Revenue**, **Total Orders**, **Active Customers**, and **Monthly Growth** with currency/number formatting and color-coded percentage trend badges.
- **Interactive ApexCharts Visualizations:**
  - **Monthly Revenue & Profit** area chart (`#0d9488` Emerald Teal and `#6366f1` Indigo) with currency-formatted axes and tooltips.
  - **Sales by Category** donut chart with responsive legends and total revenue readout.
  - **Automatic Light/Dark Theme Sync:** Charts listen for `data-bs-theme` changes and update text, grid, border, and tooltip themes in real time.
- **Recent Orders & Orders Management (`index.html` & `orders.html`):**
  - Live search across Order ID, Customer, Product, and Category.
  - Status (`Completed`, `Pending`, `Cancelled`) and Category (`Electronics`, `Apparel`, `Home & Living`, `Accessories`) dropdown filters.
  - Clickable multi-column sorting (`↕`, `↑`, `↓`) and client-side pagination with item range counts.
  - Compact order summary cards (**Total Orders**, **Completed Orders**, **Pending Orders**) on `orders.html`.
- **Product Catalog (`products.html`):**
  - Responsive Bootstrap 5 card grid displaying category badges, stock status badges (`In Stock`, `Low Stock`, `Out of Stock`), currency-formatted prices, stock counts, and units sold.
  - Live product search plus Category and Stock Status filters.
- **Store Manager & Insights Sidebar:**
  - Dynamic **Store Manager** profile card (with automatic avatar fallback), **Top Products** leaderboard, and type-coded **Notifications** feed.
- **Loading & Error Handling:**
  - Non-blocking loading spinner banners and Bootstrap `alert-danger` error alerts with one-click **Retry** buttons across all data-driven pages.

---

## Changes Made from Base Mazer Template

- **Rebranding & Navigation:** Replaced the generic Mazer admin shell with **NovaCart**, streamlined `src/sidebar-items.json` to three focused e-commerce views (**Dashboard**, **Orders**, **Products**), and updated `src/layouts/master.html`, `src/layouts/sidebar.html`, and `src/partials/footer.html`.
- **Visual Theme & Typography:** Customized `src/assets/scss/_variables.scss` and dark-mode overrides (`src/assets/scss/themes/dark/`) with an **Emerald Teal (`#0d9488`)** primary accent palette and **Plus Jakarta Sans** typography across cards, badges, tables, and charts.
- **Static Demo Replacement with Dynamic Data:** Replaced hardcoded Mazer placeholder widgets on `src/index.html` and added two dedicated pages (`src/orders.html` and `src/products.html`) powered by a unified JSON dataset (`src/assets/static/data/data.json`).
- **Modular ES6 JavaScript Layer:** Added `store-helpers.js`, `dashboard-data.js`, `orders-page.js`, and `products-page.js` to handle data fetching, filtering, sorting, pagination, chart rendering, and UI resilience.

---

## Application Logic & Data Flow

1. **Centralized Data Fetching (`store-helpers.js`):**
   - Each page calls `loadStoreData()`, which fetches `assets/static/data/data.json` asynchronously via `fetch` + `async/await` while showing a non-blocking loading spinner banner.
   - If the request fails or returns invalid data, `showErrorAlert()` renders a Bootstrap `alert-danger` banner with a one-click **Retry** button that re-triggers the load pipeline without reloading the page.
   - All dynamic text values are passed through `escapeHtml()` before DOM insertion, and monetary figures are formatted via `Intl.NumberFormat` (`en-US`, USD).

2. **Interactive Filtering, Sorting & Pagination (`dashboard-data.js`, `orders-page.js`, `products-page.js`):**
   - **State Pipeline:** Raw arrays (`orders` and `products`) are held in module state and processed through a deterministic pipeline: **Search Query Match** → **Dropdown Filters** (Status, Category, Stock Status) → **Column Sort** (`asc` / `desc` on ID, customer, amount, or date) → **Client-Side Pagination** (slicing the filtered array by page size and updating range counts).
   - **Orders Summary Metrics:** `orders-page.js` dynamically computes total, completed, and pending order counts directly from the loaded `orders` array.

3. **Real-Time Chart & Theme Synchronization (`dashboard-data.js`):**
   - `Monthly Revenue & Profit` (area chart) and `Sales by Category` (donut chart) initialize with series and labels from `data.json`.
   - A `MutationObserver` watches the `data-bs-theme` attribute on `<html>` (`light` vs. `dark`) and dynamically calls ApexCharts `updateOptions()` to keep axis labels, grid lines, legends, and tooltips readable in both themes.

---
## Tech Stack

- **Templating & Markup:** HTML5, [Nunjucks](https://mozilla.github.io/nunjucks/) (`vite-plugin-nunjucks`)
- **Styling & Theme:** SCSS (Sass), [Bootstrap 5.3](https://getbootstrap.com/), Bootstrap Icons, Iconly, Plus Jakarta Sans & Nunito typography, Light/Dark mode (`data-bs-theme`)
- **JavaScript:** Vanilla ES6 Modules (`fetch`, `async/await`, `Intl.NumberFormat`, `MutationObserver`)
- **Charts:** [ApexCharts](https://apexcharts.com/)
- **Build Tooling:** [Vite 5](https://vitejs.dev/)

---

## Project Structure

```text
├── package.json
├── vite.config.js
└── src/
    ├── index.html                                  # Main NovaCart Sales Overview dashboard
    ├── orders.html                                 # Dedicated Orders Management page
    ├── products.html                               # Dedicated Product Catalog page
    ├── sidebar-items.json                          # Sidebar navigation items (Dashboard, Orders, Products)
    ├── layouts/
    │   ├── master.html                             # Base HTML shell, Plus Jakarta Sans font, dark-mode scripts
    │   └── sidebar.html                            # NovaCart sidebar header & light/dark toggle
    ├── partials/
    │   └── footer.html                             # Shared NovaCart footer
    └── assets/
        ├── scss/
        │   ├── _variables.scss                     # Emerald Teal (#0d9488) primary theme & font variables
        │   └── themes/dark/                        # Dark mode SCSS overrides
        └── static/
            ├── data/
            │   └── data.json                       # Central store dataset (stats, sales, categories, orders, products)
            └── js/
                ├── helper/
                │   └── store-helpers.js            # Shared fetch, status banners, currency & HTML-escape helpers
                └── pages/
                    ├── dashboard-data.js           # Dashboard KPI, chart, table, and widget renderers
                    ├── orders-page.js              # Orders Management page logic
                    └── products-page.js            # Product Catalog page logic
```

---

## Getting Started (Local Setup & Build)

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended) and npm

### 1. Install dependencies

```sh
npm install
```

### 2. Start the development server

```sh
npm run dev
```

Open `http://localhost:5173` in your browser to view the dashboard (`index.html`), **Orders** (`orders.html`), and **Products** (`products.html`).

### 3. Build for production

```sh
npm run build
```

This compiles assets and outputs the production-ready static site into `dist/`. To preview the production build locally:

```sh
npm run preview
```

---

## Credits

- Built on the open-source [Mazer Admin Dashboard](https://github.com/zuramai/mazer) template created by [Saugi](https://saugi.me), licensed under the [MIT License](./LICENSE).
