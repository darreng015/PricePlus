# PricePlus

PricePlus is a price-tracking web application designed to help users monitor products, compare prices, save items to a watchlist, and explore price trends over time. It provides a dashboard-style interface for discovering products and reviewing marketplace pricing data.

## What the app does

- Displays a small selection of hot or noteworthy items on the home page
- Searches a catalog by product name, brand, category, product type, or ASIN
- Adds matching catalog products to a personal watchlist
- Shows current prices, target prices, and watch status
- Displays 180-day price-history data in an interactive chart
- Supports 3-month, 6-month, and 1-year chart views
- Uses tooltips to show the date and price when hovering over chart points
- Includes labeled y-axis price values for easier chart comparison
- Organizes products across Overview, Watchlist, Price History, and Saved Alerts views

## Data

PricePlus currently uses two synthetic CSV datasets:

- `priceplus_products.csv` contains 75 sample products across several categories.
- `priceplus_price_history.csv` contains 180 days of synthetic daily pricing history for each product.

The datasets are linked with the `asin` field. The product and price data are synthetic mock data used for development and testing; they do not represent real Amazon listings or actual marketplace prices.

## Running locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

## Current scope

This version is an interactive prototype with CSV-backed product search and price-history views. Real-time marketplace integration, account persistence, and live alerts are planned for later versions.