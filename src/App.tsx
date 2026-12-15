import { useMemo, useState } from 'react';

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
    const productCandidate = segments.at(-1) ?? 'featured-product';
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
    const parsedProduct = detectProductFromUrl(urlInput);
    setDetectedItem(parsedProduct);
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

  const historyPoints = selectedProduct.history;
  const chartWidth = 620;
  const chartHeight = 220;
  const padding = 24;
  const values = historyPoints.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = maxValue - minValue || 1;

  const points = historyPoints
    .map((point, index) => {
      const x = padding + (index * (chartWidth - padding * 2)) / (historyPoints.length - 1);
      const y = chartHeight - padding - ((point.value - minValue) / range) * (chartHeight - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `${points} ${chartWidth - padding},${chartHeight - padding} ${padding},${chartHeight - padding}`;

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
              <div className="search-box">Search items...</div>
              <button className="ghost-btn">Filters</button>
            </div>

            <div className="watchlist-list">
              {watchlist.map((item) => (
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
              ))}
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
                  <button className="range-chip active">3M</button>
                  <button className="range-chip">6M</button>
                  <button className="range-chip">1Y</button>
                </div>

                <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="history-chart" role="img" aria-label={`${selectedProduct.name} price history chart`}>
                  <defs>
                    <linearGradient id="lineFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="rgba(110,231,183,0.55)" />
                      <stop offset="100%" stopColor="rgba(110,231,183,0.04)" />
                    </linearGradient>
                  </defs>
                  <polygon points={areaPoints} fill="url(#lineFill)" />
                  <polyline points={points} fill="none" stroke="#6ee7b7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  {historyPoints.map((point, index) => {
                    const x = padding + (index * (chartWidth - padding * 2)) / (historyPoints.length - 1);
                    const y = chartHeight - padding - ((point.value - minValue) / range) * (chartHeight - padding * 2);
                    return <circle key={point.month} cx={x} cy={y} r="5" fill="#7c3aed" />;
                  })}
                </svg>

                <div className="chart-labels">
                  {historyPoints.map((point) => (
                    <span key={point.month}>{point.month}</span>
                  ))}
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

                {products.map((product) => {
                  const delta = product.currentPrice - product.previousPrice;
                  const deltaAmount = delta < 0 ? `${Math.abs(delta).toFixed(2)}` : `+${Math.abs(delta).toFixed(2)}`;

                  return (
                    <article key={product.name} className="product-row">
                      <div className="product-icon">{product.image}</div>
                      <div className="product-copy">
                        <h4>{product.name}</h4>
                        <p>
                          {product.store} • {product.availability}
                        </p>
                      </div>
                      <div className="price-box">
                        <strong>${product.currentPrice.toFixed(2)}</strong>
                        <span className={product.trend === 'down' ? 'positive' : 'negative'}>
                          {product.trend === 'down' ? '↓' : '↑'} ${deltaAmount}
                        </span>
                      </div>
                    </article>
                  );
                })}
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
