# Project Requirements & Design Specification

## 1. Overview & Domain
- **Project Name:** NovaCart Analytics (E-Commerce & Sales Dashboard)
- **Base Template:** Mazer v2.3.1 (Bootstrap 5 Admin Dashboard)
- **Objective:** Transform the static Mazer template into a customized, responsive, data-driven sales and e-commerce analytics dashboard powered entirely by an external `data.json` file.

## 2. Visual Identity & Theme
- **Brand Name:** NovaCart
- **Primary Theme Color:** Emerald Teal (`#0d9488`) with Slate/Indigo accents, replacing Mazer's default blue (`#435ebe`).
- **Typography:** Plus Jakarta Sans (with clean fallback to Nunito / system sans-serif).
- **Theme Support:** Full compatibility with Mazer's built-in Light and Dark mode toggles.

## 3. Pages & Navigation
Sidebar navigation simplified to focus on core e-commerce workflows:
1. **Dashboard (`index.html`):** Executive overview with KPI cards, sales charts, recent orders, top products, and alerts.
2. **Orders (`orders.html`):** Full searchable, sortable, filterable, and paginated order management table.
3. **Products (`products.html`):** Product catalog grid displaying pricing, stock status, category badges, and units sold.

## 4. Dashboard Components & Data Binding
All metrics, charts, and lists load dynamically from `assets/static/data/data.json` via ES6 `fetch` (`async/await`):
- **User Profile Widget:** Displays active store manager's name, role, handle, and avatar.
- **4 KPI Stat Cards:** Total Revenue, Total Orders, Active Customers, and Monthly Growth (with period-over-period percentage trends).
- **Monthly Revenue Chart (ApexCharts Line/Area):** 12-month revenue and profit trend.
- **Sales by Category Chart (ApexCharts Donut):** Revenue share across product categories (Electronics, Apparel, Home & Living, Accessories).
- **Recent Orders Table:** Interactive table with search, column sorting, status filter (`Completed`, `Pending`, `Cancelled`), and pagination.
- **Top Products List:** Best-selling items with units sold and revenue contribution.
- **Notifications Feed:** Recent store alerts and order updates.

## 5. Technical Constraints
- No hardcoded metrics or dummy chart values left in HTML or JS.
- Graceful loading indicators and error alert banner if `data.json` fails to load.
- Fully responsive across desktop, tablet, and mobile viewports.