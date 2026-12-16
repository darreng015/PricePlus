import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';

type Product = {
  name: string;
  store: string;
  currentPrice: number;
  previousPrice: number;
  trend: 'up' | 'down';
  image: string;
  availability: string;
  targetPrice: number;
};

type HistoryPoint = {
  month: string;
  value: number;
  date?: string;
};

type WatchlistItem = {
  id: number;
  name: string;
  store: string;
  price: number;
  target: number;
  trend: string;
  status: string;
  history: HistoryPoint[];
};

type AlertItem = {
  id: number;
  product: string;
  condition: string;
  threshold: number;
  channel: string;
  status: 'Active' | 'Paused';
  lastChecked: string;
};

type CsvProduct = {
  asin: string;
  title: string;
  brand: string;
  category: string;
  productType: string;
  color: string;
  listPrice: number;
  currentPrice: number;
  lowestPrice180d: number;
  highestPrice180d: number;
  avgPrice180d: number;
  rating: number;
  reviewCount: number;
  primeEligible: boolean;
  bestSellerRank: number;
  url: string;
  firstTracked: string;
};

type CsvHistoryPoint = {
  asin: string;
  date: string;
  price: number;
  availability: string;
  seller: string;
  onSale: boolean;
  discountPctVsList: number;
};

const products: Product[] = [
  {
    name: 'Apple AirPods Pro 2',
    store: 'Amazon',
    currentPrice: 199.99,
    previousPrice: 249.0,
    trend: 'down',
    image: '🎧',
    availability: 'In stock',
    targetPrice: 179.99,
  },
  {
    name: 'Sony WH-1000XM5',
    store: 'Best Buy',
    currentPrice: 329.99,
    previousPrice: 349.99,
    trend: 'down',
    image: '🎧',
    availability: 'In stock',
    targetPrice: 299.0,
  },
  {
    name: 'Nintendo Switch OLED',
    store: 'Target',
    currentPrice: 299.0,
    previousPrice: 289.0,
    trend: 'up',
    image: '🎮',
    availability: 'Restocking soon',
    targetPrice: 279.0,
  },
];

const watchlistItems: WatchlistItem[] = [
  {
    id: 1,
    name: 'Apple Watch Series 9',
    store: 'Apple',
    price: 399.0,
    target: 359.0,
    trend: '↓ 18.00',
    status: 'Price drop',
    history: [
      { month: 'Jan', value: 429 },
      { month: 'Feb', value: 419 },
      { month: 'Mar', value: 439 },
      { month: 'Apr', value: 410 },
      { month: 'May', value: 399 },
      { month: 'Jun', value: 385 },
    ],
  },
  {
    id: 2,
    name: 'Nest Thermostat',
    store: 'Google Store',
    price: 179.99,
    target: 149.99,
    trend: '↓ 11.50',
    status: 'Great value',
    history: [
      { month: 'Jan', value: 209 },
      { month: 'Feb', value: 199 },
      { month: 'Mar', value: 189 },
      { month: 'Apr', value: 182 },
      { month: 'May', value: 175 },
      { month: 'Jun', value: 179.99 },
    ],
  },
  {
    id: 3,
    name: 'Samsung 65" QLED TV',
    store: 'Best Buy',
    price: 899.99,
    target: 849.99,
    trend: '↑ 22.00',
    status: 'Watching closely',
    history: [
      { month: 'Jan', value: 1199 },
      { month: 'Feb', value: 1165 },
      { month: 'Mar', value: 1099 },
      { month: 'Apr', value: 1049 },
      { month: 'May', value: 989 },
      { month: 'Jun', value: 899.99 },
    ],
  },
];

const alertItems: AlertItem[] = [
  {
    id: 1,
    product: 'Apple Watch Series 9',
    condition: 'Price drops below',
    threshold: 359,
    channel: 'Email + Push',
    status: 'Active',
    lastChecked: '2 min ago',
  },
  {
    id: 2,
    product: 'Nest Thermostat',
    condition: 'Price drops below',
    threshold: 150,
    channel: 'Push only',
    status: 'Active',
    lastChecked: '18 min ago',
  },
  {
    id: 3,
    product: 'Samsung 65" QLED TV',
    condition: 'Price drops below',
    threshold: 849.99,
    channel: 'Email',
    status: 'Paused',
    lastChecked: '1 hour ago',
  },
  {
    id: 4,
    product: 'Apple AirPods Pro 2',
    condition: 'Price drops below',
    threshold: 180,
    channel: 'Push only',
    status: 'Active',
    lastChecked: '5 min ago',
  },
  {
    id: 5,
    product: 'Nintendo Switch OLED',
    condition: 'Back in stock',
    threshold: 0,
    channel: 'Email + Push',
    status: 'Active',
    lastChecked: '9 min ago',
  },
];

const statCards = [
  { label: 'Tracked items', value: '128', change: '+18 this week' },
  { label: 'Avg. savings', value: '$42.50', change: '+9.2%' },
  { label: 'Alerts active', value: '14', change: '3 expiring soon' },
  { label: 'Best deal', value: '67%', change: 'vs. usual price' },
];

const parseCsv = (csvText: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let insideQuotes = false;

  for (let index = 0; index < csvText.length; index += 1) {
    const character = csvText[index];
    const nextCharacter = csvText[index + 1];

    if (character === '"' && insideQuotes && nextCharacter === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === ',' && !insideQuotes) {
      row.push(field);
      field = '';
    } else if ((character === '\n' || character === '\r') && !insideQuotes) {
      if (character === '\r' && nextCharacter === '\n') {
        index += 1;
      }
      row.push(field);
      if (row.some((value) => value.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  row.push(field);
  if (row.some((value) => value.trim() !== '')) {
    rows.push(row);
  }

  return rows;
};

const rowsToObjects = (rows: string[][]): Record<string, string>[] => {
  if (rows.length < 2) return [];
  const headers = rows[0].map((header) => header.trim());
  return rows.slice(1).map((row) =>
    Object.fromEntries(headers.map((header, index) => [header, (row[index] ?? '').trim()])),
  );
};

const formatProductName = (value: string) =>
  value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

const createHistoryFromPrice = (price: number): HistoryPoint[] => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const multipliers = [0.82, 0.9, 0.96, 1.02, 0.97, 1];

  return months.map((month, index) => ({
    month,
    value: Number((price * multipliers[index]).toFixed(2)),
  }));
};

const historyPointsFromCsv = (points: CsvHistoryPoint[]): HistoryPoint[] =>
  points.map((point) => ({
    month: new Date(`${point.date}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    date: point.date,
    value: point.price,
  }));

const detectProductFromUrl = (rawUrl: string): WatchlistItem | null => {
  const trimmedUrl = rawUrl.trim();

  if (!trimmedUrl) {
    return null;
  }

  try {
    const parsedUrl = new URL(trimmedUrl);
    const hostname = parsedUrl.hostname.replace(/^www\./, '').toLowerCase();
    const segments = parsedUrl.pathname
      .split('/')
      .filter(Boolean)
      .map((segment) => segment.replace(/[-_]+/g, ' '))
      .map((segment) => segment.replace(/[^a-zA-Z0-9\s]/g, ' '))
      .map((segment) => segment.trim())
      .filter(Boolean);

    const storeMap: Record<string, string> = {
      amazon: 'Amazon',
      bestbuy: 'Best Buy',
      target: 'Target',
      apple: 'Apple',
      'store.google': 'Google Store',
      'www.apple': 'Apple',
    };

    const fallbackStore = Object.entries(storeMap).find(([key]) => hostname.includes(key))?.[1] ?? 'Marketplace';
    const productCandidate = segments[segments.length - 1] ?? 'featured-product';
    const generatedName = formatProductName(productCandidate || 'Featured product');
    const priceSeed = hostname.length + (segments.length > 0 ? segments.join('').length : 0);
    const price = Number((Math.max(59, (priceSeed % 320) + 119.99)).toFixed(2));

    return {
      id: Date.now(),
      name: generatedName.length > 2 ? generatedName : 'Featured product',
      store: fallbackStore,
      price,
      target: Number((price * 0.9).toFixed(2)),
      trend: price > 220 ? '↓ 12.00' : '↓ 9.50',
      status: 'Price drop',
      history: createHistoryFromPrice(price),
    };
  } catch {
    return null;
  }
};

function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'watchlist' | 'price-history' | 'saved-alerts'>('overview');
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(watchlistItems);
  const [selectedProductId, setSelectedProductId] = useState<number>(watchlistItems[0].id);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [detectedItem, setDetectedItem] = useState<WatchlistItem | null>(null);
  const [catalog, setCatalog] = useState<CsvProduct[]>([]);
  const [historyByAsin, setHistoryByAsin] = useState<Record<string, CsvHistoryPoint[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [historyRange, setHistoryRange] = useState<'3M' | '6M' | '1Y'>('6M');
  const [hoveredHistoryPoint, setHoveredHistoryPoint] = useState<{ index: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const { data: productRows, error: productsError } = await supabase
          .from('products')
          .select('*')
          .order('asin', { ascending: true });

        if (productsError) throw productsError;

        const parsedProducts = (productRows ?? []).map((row): CsvProduct => ({
          asin: row.asin,
          title: row.title,
          brand: row.brand,
          category: row.category,
          productType: row.product_type,
          color: row.color,
          listPrice: Number(row.list_price),
          currentPrice: Number(row.current_price),
          lowestPrice180d: Number(row.lowest_price_180d),
          highestPrice180d: Number(row.highest_price_180d),
          avgPrice180d: Number(row.avg_price_180d),
          rating: Number(row.rating),
          reviewCount: Number(row.review_count),
          primeEligible: Boolean(row.prime_eligible),
          bestSellerRank: Number(row.best_seller_rank),
          url: row.url,
          firstTracked: row.first_tracked,
        }));

        const parsedHistory: CsvHistoryPoint[] = [];
        const pageSize = 1000;

        for (let from = 0; ; from += pageSize) {
          const { data: historyRows, error: historyError } = await supabase
            .from('price_history')
            .select('*')
            .order('asin', { ascending: true })
            .order('date', { ascending: true })
            .range(from, from + pageSize - 1);

          if (historyError) throw historyError;
          if (!historyRows || historyRows.length === 0) break;

          parsedHistory.push(...historyRows.map((row): CsvHistoryPoint => ({
            asin: row.asin,
            date: row.date,
            price: Number(row.price),
            availability: row.availability,
            seller: row.seller,
            onSale: Boolean(row.on_sale),
            discountPctVsList: Number(row.discount_pct_vs_list),
          })));

          if (historyRows.length < pageSize) break;
        }

        const groupedHistory: Record<string, CsvHistoryPoint[]> = {};
        parsedHistory.forEach((point) => {
          (groupedHistory[point.asin] ??= []).push(point);
        });

        setCatalog(parsedProducts);
        setHistoryByAsin(groupedHistory);

        const hotItems = [...parsedProducts]
          .sort((a, b) => (b.listPrice - b.currentPrice) - (a.listPrice - a.currentPrice))
          .slice(0, 5)
          .map((product): WatchlistItem => {
            const history = historyPointsFromCsv(groupedHistory[product.asin] ?? []);
            const difference = product.currentPrice - product.avgPrice180d;

            return {
              id: Number(product.asin.replace(/[^0-9]/g, '')) || product.bestSellerRank,
              name: product.title,
              store: 'Amazon (synthetic)',
              price: product.currentPrice,
              target: product.lowestPrice180d,
              trend: `${difference <= 0 ? '↓' : '↑'} $${Math.abs(difference).toFixed(2)}`,
              status: product.currentPrice <= product.lowestPrice180d ? 'Lowest price' : 'Watching',
              history: history.length >= 2 ? history : createHistoryFromPrice(product.currentPrice),
            };
          });

        if (hotItems.length > 0) {
          setWatchlist(hotItems);
          setSelectedProductId(hotItems[0].id);
        }
      } catch (error) {
        console.error('Unable to load PricePlus data from Supabase:', error);
      }
    };

    void loadCatalog();
  }, []);

  const openAddModal = () => {
    setUrlInput('');
    setDetectedItem(null);
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setUrlInput('');
    setDetectedItem(null);
  };

  const handleProductDetection = () => {
    const query = urlInput.trim().toLowerCase();
    const match = catalog.find((product) =>
      product.url.toLowerCase() === query
      || product.url.toLowerCase().includes(query)
      || product.asin.toLowerCase() === query
      || product.title.toLowerCase().includes(query),
    );

    if (!match) {
      setDetectedItem(null);
      return;
    }

    const points = historyPointsFromCsv(historyByAsin[match.asin] ?? []);

    setDetectedItem({
      id: match.bestSellerRank,
      name: match.title,
      store: 'Amazon (synthetic)',
      price: match.currentPrice,
      target: match.lowestPrice180d,
      trend: match.currentPrice <= match.avgPrice180d
        ? `↓ $${(match.avgPrice180d - match.currentPrice).toFixed(2)}`
        : `↑ $${(match.currentPrice - match.avgPrice180d).toFixed(2)}`,
      status: match.currentPrice <= match.lowestPrice180d ? 'Lowest price' : 'Watching',
      history: points.length >= 2 ? points : createHistoryFromPrice(match.currentPrice),
    });
  };

  const handleAddCatalogProduct = (product: CsvProduct) => {
    const points = historyPointsFromCsv(historyByAsin[product.asin] ?? []);

    const item: WatchlistItem = {
      id: product.bestSellerRank,
      name: product.title,
      store: 'Amazon (synthetic)',
      price: product.currentPrice,
      target: product.lowestPrice180d,
      trend: product.currentPrice <= product.avgPrice180d
        ? `↓ $${(product.avgPrice180d - product.currentPrice).toFixed(2)}`
        : `↑ $${(product.currentPrice - product.avgPrice180d).toFixed(2)}`,
      status: product.currentPrice <= product.lowestPrice180d ? 'Lowest price' : 'Watching',
      history: points.length >= 2 ? points : createHistoryFromPrice(product.currentPrice),
    };

    setWatchlist((currentItems) => {
      const alreadyAdded = currentItems.some((current) => current.name === item.name);
      return alreadyAdded ? currentItems : [item, ...currentItems];
    });
    setSelectedProductId(item.id);
    setSearchQuery('');
    setActiveTab('price-history');
  };

  const handleSaveDetectedItem = () => {
    if (!detectedItem) {
      return;
    }

    const newItem = {
      ...detectedItem,
      id: Date.now(),
    };

    setWatchlist((currentItems) => [newItem, ...currentItems]);
    setSelectedProductId(newItem.id);
    setActiveTab('price-history');
    closeAddModal();
  };

  const selectedProduct = useMemo(
    () => watchlist.find((item) => item.id === selectedProductId) ?? watchlist[0] ?? watchlistItems[0],
    [selectedProductId, watchlist],
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const searchMatches = normalizedSearch
    ? catalog.filter((product) =>
        [product.title, product.brand, product.category, product.productType, product.asin]
          .some((value) => value.toLowerCase().includes(normalizedSearch)),
      ).slice(0, 12)
    : [];

  const historyPoints = useMemo(() => {
    const requestedDays = historyRange === '3M' ? 90 : historyRange === '6M' ? 180 : Number.POSITIVE_INFINITY;
    return selectedProduct.history.length > requestedDays
      ? selectedProduct.history.slice(-requestedDays)
      : selectedProduct.history;
  }, [historyRange, selectedProduct]);

  const chartWidth = 620;
  const chartHeight = 220;
  const padding = 24;
  const values = historyPoints.map((point) => point.value);
  const minValue = values.length > 0 ? Math.min(...values) : 0;
  const maxValue = values.length > 0 ? Math.max(...values) : 1;
  const range = maxValue - minValue || 1;

  const points = historyPoints
    .map((point, index) => {
      const divisor = Math.max(historyPoints.length - 1, 1);
      const x = padding + (index * (chartWidth - padding * 2)) / divisor;
      const y = chartHeight - padding - ((point.value - minValue) / range) * (chartHeight - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `${points} ${chartWidth - padding},${chartHeight - padding} ${padding},${chartHeight - padding}`;

  useEffect(() => {
    setHoveredHistoryPoint(null);
  }, [historyRange, selectedProductId]);

  return (
    <div className="page-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <button
            type="button"
            className="brand-button"
            onClick={() => setActiveTab('overview')}
            aria-label="Go to home"
          >
            <div className="brand-mark">P+</div>
            <div>
              <p className="eyebrow">Marketplace tracker</p>
              <h1>PricePlus</h1>
            </div>
          </button>
        </div>

        <nav className="nav">
          <button
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`nav-item ${activeTab === 'watchlist' ? 'active' : ''}`}
            onClick={() => setActiveTab('watchlist')}
          >
            Watchlist
          </button>
          <button
            className={`nav-item ${activeTab === 'price-history' ? 'active' : ''}`}
            onClick={() => setActiveTab('price-history')}
          >
            Price history
          </button>
          <button
            className={`nav-item ${activeTab === 'saved-alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('saved-alerts')}
          >
            Saved alerts
          </button>
        </nav>

        <div className="panel accent-panel">
          <p className="eyebrow">This week</p>
          <h3>$1,284 saved</h3>
          <span>Across 26 item drops</span>
        </div>
      </aside>

      <main className="main-panel">
        {activeTab === 'watchlist' ? (
          <div className="watchlist-page">
            <header className="topbar">
              <div>
                <p className="eyebrow">Saved items</p>
                <h2>Your watchlist</h2>
              </div>
              <button className="primary-btn" onClick={openAddModal}>Add item</button>
            </header>

            <div className="watchlist-toolbar">
              <input
                className="search-box"
                type="search"
                placeholder="Search the 75-item catalog..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label="Search catalog"
              />
              <button className="ghost-btn">Filters</button>
            </div>

            <div className="watchlist-list">
              {normalizedSearch ? (
                searchMatches.length > 0 ? (
                  searchMatches.map((product) => (
                    <article
                      key={product.asin}
                      className="watchlist-card catalog-search-card"
                      onClick={() => handleAddCatalogProduct(product)}
                    >
                      <div className="watchlist-image">{product.brand.charAt(0)}</div>
                      <div className="watchlist-meta">
                        <div className="watchlist-header-row">
                          <h3>{product.title}</h3>
                          <span className="status-pill">{product.category}</span>
                        </div>
                        <p>
                          {product.brand} • {product.productType} • {product.asin}
                        </p>
                      </div>
                      <div className="watchlist-pricing">
                        <strong>${product.currentPrice.toFixed(2)}</strong>
                        <span>{product.primeEligible ? 'Prime eligible' : 'Standard shipping'}</span>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="panel empty-search">No matching synthetic catalog items found.</div>
                )
              ) : (
                watchlist.map((item) => (
                  <article
                    key={item.id}
                    className="watchlist-card"
                    onClick={() => {
                      setSelectedProductId(item.id);
                      setActiveTab('price-history');
                    }}
                  >
                    <div className="watchlist-image">{item.name.charAt(0)}</div>
                    <div className="watchlist-meta">
                      <div className="watchlist-header-row">
                        <h3>{item.name}</h3>
                        <span className="status-pill">{item.status}</span>
                      </div>
                      <p>
                        {item.store} • target ${item.target.toFixed(2)}
                      </p>
                    </div>
                    <div className="watchlist-pricing">
                      <strong>${item.price.toFixed(2)}</strong>
                      <span>{item.trend}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        ) : activeTab === 'price-history' ? (
          <div className="history-page">
            <header className="topbar">
              <div>
                <p className="eyebrow">Trend analysis</p>
                <h2>Price history</h2>
              </div>
              <button className="primary-btn">Set alert</button>
            </header>

            <div className="history-layout">
              <aside className="history-list-panel">
                <div className="section-header">
                  <h3>Products</h3>
                </div>
                {watchlist.map((item) => (
                  <button
                    key={item.id}
                    className={`history-item ${selectedProduct.id === item.id ? 'selected' : ''}`}
                    onClick={() => setSelectedProductId(item.id)}
                  >
                    <div className="history-item-icon">{item.name.charAt(0)}</div>
                    <div className="history-item-copy">
                      <strong>{item.name}</strong>
                      <span>{item.store}</span>
                    </div>
                    <span className="history-item-price">${item.price.toFixed(2)}</span>
                  </button>
                ))}
              </aside>

              <section className="history-chart-panel panel">
                <div className="history-header-row">
                  <div>
                    <p className="eyebrow">Selected item</p>
                    <h3>{selectedProduct.name}</h3>
                  </div>
                  <div className="history-header-metrics">
                    <span>Current: ${selectedProduct.price.toFixed(2)}</span>
                    <span className="history-trend">{selectedProduct.trend}</span>
                  </div>
                </div>

                <div className="chart-range">
                  {(['3M', '6M', '1Y'] as const).map((rangeOption) => (
                    <button
                      key={rangeOption}
                      className={`range-chip ${historyRange === rangeOption ? 'active' : ''}`}
                      onClick={() => setHistoryRange(rangeOption)}
                    >
                      {rangeOption}
                    </button>
                  ))}
                  <span className="history-availability">
                    {historyPoints.length} day{historyPoints.length === 1 ? '' : 's'} shown
                  </span>
                </div>

                <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="history-chart" role="img" aria-label={`${selectedProduct.name} price history chart`}>
                  <defs>
                    <linearGradient id="lineFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="rgba(110,231,183,0.55)" />
                      <stop offset="100%" stopColor="rgba(110,231,183,0.04)" />
                    </linearGradient>
                  </defs>
                  {Array.from({ length: 5 }, (_, index) => {
                    const y = padding + (index * (chartHeight - padding * 2)) / 4;
                    const tickValue = maxValue - (index * range) / 4;
                    return (
                      <g key={`y-axis-${index}`}>
                        <line x1={padding} x2={chartWidth - padding} y1={y} y2={y} stroke="rgba(148,163,184,0.10)" strokeWidth="1" />
                        <text x={padding - 8} y={y + 4} textAnchor="end" fill="#9eb4d1" fontSize="10">
                          ${tickValue.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}
                  <polygon points={areaPoints} fill="url(#lineFill)" />
                  <polyline points={points} fill="none" stroke="#6ee7b7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  {historyPoints.map((point, index) => {
                    const divisor = Math.max(historyPoints.length - 1, 1);
                    const x = padding + (index * (chartWidth - padding * 2)) / divisor;
                    const y = chartHeight - padding - ((point.value - minValue) / range) * (chartHeight - padding * 2);
                    const showVisiblePoint = historyPoints.length <= 30 || index % 30 === 0 || index === historyPoints.length - 1;

                    return (
                      <g key={`${point.date ?? point.month}-${index}`}>
                        {showVisiblePoint && <circle cx={x} cy={y} r="5" fill="#7c3aed" pointerEvents="none" />}
                        <circle
                          cx={x}
                          cy={y}
                          r="9"
                          fill="transparent"
                          tabIndex={0}
                          role="button"
                          aria-label={`${point.month}: $${point.value.toFixed(2)}`}
                          onMouseEnter={() => setHoveredHistoryPoint({ index, x, y })}
                          onMouseLeave={() => setHoveredHistoryPoint(null)}
                          onFocus={() => setHoveredHistoryPoint({ index, x, y })}
                          onBlur={() => setHoveredHistoryPoint(null)}
                        />
                      </g>
                    );
                  })}

                  {hoveredHistoryPoint && (() => {
                    const point = historyPoints[hoveredHistoryPoint.index];
                    if (!point) return null;
                    const tooltipWidth = 118;
                    const tooltipHeight = 48;
                    const tooltipX = Math.max(padding, Math.min(chartWidth - padding - tooltipWidth, hoveredHistoryPoint.x - tooltipWidth / 2));
                    const tooltipY = hoveredHistoryPoint.y - tooltipHeight - 12 < 4
                      ? hoveredHistoryPoint.y + 12
                      : hoveredHistoryPoint.y - tooltipHeight - 12;

                    return (
                      <g className="chart-tooltip" pointerEvents="none">
                        <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height={tooltipHeight} rx="8" fill="#101a2b" stroke="rgba(110,231,183,0.45)" />
                        <text x={tooltipX + 10} y={tooltipY + 18} fill="#9eb4d1" fontSize="10">{point.month}</text>
                        <text x={tooltipX + 10} y={tooltipY + 37} fill="#edf6ff" fontSize="13" fontWeight="700">${point.value.toFixed(2)}</text>
                      </g>
                    );
                  })()}
                </svg>

                <div className="chart-labels">
                  {Array.from({ length: Math.min(6, historyPoints.length) }, (_, labelIndex) => {
                    const pointIndex = historyPoints.length === 1
                      ? 0
                      : Math.round((labelIndex * (historyPoints.length - 1)) / (Math.min(6, historyPoints.length) - 1));
                    const point = historyPoints[pointIndex];
                    return <span key={`${point.date ?? point.month}-${pointIndex}`}>{point.month}</span>;
                  })}
                </div>
              </section>
            </div>
          </div>
        ) : activeTab === 'saved-alerts' ? (
          <div className="alerts-page">
            <header className="topbar">
              <div>
                <p className="eyebrow">Notifications</p>
                <h2>Saved alerts</h2>
              </div>
              <button className="primary-btn">New alert</button>
            </header>

            <div className="alerts-summary">
              <div className="summary-card">
                <span>Active</span>
                <strong>4</strong>
              </div>
              <div className="summary-card">
                <span>Paused</span>
                <strong>1</strong>
              </div>
              <div className="summary-card">
                <span>Triggered</span>
                <strong>2</strong>
              </div>
            </div>

            <div className="alerts-list">
              {alertItems.map((alert) => (
                <article key={alert.id} className="alert-card">
                  <div className="alert-header-row">
                    <div>
                      <p className="eyebrow">Alert rule</p>
                      <h3>{alert.product}</h3>
                    </div>
                    <span className={`alert-status ${alert.status === 'Active' ? 'active' : 'paused'}`}>
                      {alert.status}
                    </span>
                  </div>

                  <div className="alert-meta">
                    <span>{alert.condition}</span>
                    <strong>${alert.threshold.toFixed(2)}</strong>
                  </div>

                  <div className="alert-footer">
                    <span>{alert.channel}</span>
                    <span>Last checked: {alert.lastChecked}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <>
            <header className="topbar">
              <div>
                <p className="eyebrow">Dashboard</p>
                <h2>Price tracking overview</h2>
              </div>
              <button className="primary-btn" onClick={openAddModal}>Add watch item</button>
            </header>

            <section className="home-search" aria-label="Search synthetic Amazon catalog">
              <input
                className="search-box"
                type="search"
                placeholder="Search products, brands, categories, or ASIN..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {normalizedSearch && (
                <div className="home-search-results">
                  {searchMatches.length > 0 ? searchMatches.slice(0, 5).map((product) => (
                    <button
                      type="button"
                      key={product.asin}
                      className="home-search-result"
                      onClick={() => handleAddCatalogProduct(product)}
                    >
                      <span>{product.title}</span>
                      <strong>${product.currentPrice.toFixed(2)}</strong>
                    </button>
                  )) : <p>No matching catalog items found.</p>}
                </div>
              )}
            </section>

            <section className="stats-grid">
              {statCards.map((card) => (
                <article key={card.label} className="stat-card">
                  <span>{card.label}</span>
                  <strong>{card.value}</strong>
                  <small>{card.change}</small>
                </article>
              ))}
            </section>

            <section className="main-grid">
              <div className="watchlist">
                <div className="section-header">
                  <h3>Watchlist</h3>
                  <button className="ghost-btn" onClick={() => setActiveTab('watchlist')}>
                    View all
                  </button>
                </div>

                {watchlist.slice(0, 5).map((item) => (
                  <article
                    key={item.id}
                    className="product-row"
                    onClick={() => {
                      setSelectedProductId(item.id);
                      setActiveTab('price-history');
                    }}
                  >
                    <div className="product-icon">{item.name.charAt(0)}</div>
                    <div className="product-copy">
                      <h4>{item.name}</h4>
                      <p>{item.store} • {item.status}</p>
                    </div>
                    <div className="price-box">
                      <strong>${item.price.toFixed(2)}</strong>
                      <span className="positive">{item.trend}</span>
                    </div>
                  </article>
                ))}
              </div>

              <div className="side-stack">
                <div className="panel chart-panel">
                  <div className="section-header">
                    <h3>Price motion</h3>
                    <span className="tag tag-success">Healthy</span>
                  </div>
                  <div className="chart-bars" aria-label="price motion chart">
                    <span style={{ height: '25%' }} />
                    <span style={{ height: '38%' }} />
                    <span style={{ height: '46%' }} />
                    <span style={{ height: '58%' }} />
                    <span style={{ height: '72%' }} />
                    <span style={{ height: '66%' }} />
                    <span style={{ height: '84%' }} />
                  </div>
                </div>

                <div className="panel insights-panel">
                  <div className="section-header">
                    <h3>Insights</h3>
                  </div>
                  <ul>
                    <li>Best savings opportunity: headphones</li>
                    <li>Three products are below your target threshold</li>
                    <li>Amazon has the lowest average price this week</li>
                  </ul>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {isAddModalOpen && (
        <div className="modal-backdrop" onClick={closeAddModal}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Auto-detect item</p>
                <h3>Add product</h3>
              </div>
              <button className="close-btn" onClick={closeAddModal} aria-label="Close add item dialog">
                ×
              </button>
            </div>

            <label className="field-label" htmlFor="product-url">Product URL</label>
            <div className="url-row">
              <input
                id="product-url"
                className="url-input"
                type="url"
                placeholder="https://www.amazon.com/..."
                value={urlInput}
                onChange={(event) => setUrlInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    handleProductDetection();
                  }
                }}
              />
              <button className="primary-btn" onClick={handleProductDetection}>Detect</button>
            </div>

            <div className={`preview-card ${detectedItem ? 'has-data' : 'empty'}`}>
              {detectedItem ? (
                <>
                  <div className="preview-emoji">{detectedItem.name.charAt(0)}</div>
                  <div className="preview-copy">
                    <div className="preview-meta">
                      <span>{detectedItem.store}</span>
                      <span className="status-pill">{detectedItem.status}</span>
                    </div>
                    <h4>{detectedItem.name}</h4>
                    <p>
                      Current price: <strong>${detectedItem.price.toFixed(2)}</strong>
                    </p>
                    <p>Target: ${detectedItem.target.toFixed(2)}</p>
                  </div>
                </>
              ) : (
                <p>Paste a product link to auto-fill the product name and price.</p>
              )}
            </div>

            <div className="modal-actions">
              <button className="ghost-btn" onClick={closeAddModal}>Cancel</button>
              <button className="primary-btn" disabled={!detectedItem} onClick={handleSaveDetectedItem}>
                Save to watchlist
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
