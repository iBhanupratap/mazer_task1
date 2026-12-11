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
