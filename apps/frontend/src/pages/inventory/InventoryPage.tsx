import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Download, History, SlidersHorizontal } from 'lucide-react';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';
import {
  ExpiryBatch,
  StockTransferRecord,
  loadExpiryBatches,
  loadStockTransfers,
  recordManualStockChange,
  saveExpiryBatches,
  saveStockTransfers,
} from '../../services/inventoryService';
import { loadCategories, loadProducts } from '../../services/productService';
import {
  loadPurchases,
  loadStockMap,
  loadStockTransactions,
} from '../../services/purchaseService';
import { CurrentStockTab } from './CurrentStockTab';
import { LowStockExpiryTab } from './LowStockExpiryTab';
import { StockAdjustmentTransferTab } from './StockAdjustmentTransferTab';
import { StockHistoryValuationTab } from './StockHistoryValuationTab';
import { StockInOutTab } from './StockInOutTab';

type InvTab =
  | 'current'
  | 'in'
  | 'out'
  | 'adjustment'
  | 'transfer'
  | 'low'
  | 'expiry'
  | 'history'
  | 'valuation';

export function InventoryPage() {
  const products = loadProducts();
  const categories = loadCategories();
  const purchases = loadPurchases();

  const [stockMap, setStockMap] = useState<Record<string, number>>(() => loadStockMap());
  const [transactions, setTransactions] = useState(() => loadStockTransactions());
  const [batches, setBatches] = useState<ExpiryBatch[]>(() => loadExpiryBatches());
  const [transfers, setTransfers] = useState<StockTransferRecord[]>(() => loadStockTransfers());
  const [activeTab, setActiveTab] = useState<InvTab>('current');
  const [notice, setNotice] = useState<{ type: 'success' | 'danger'; text: string } | null>(null);

  const tabRefs = useRef<Record<InvTab, HTMLButtonElement | null>>({
    current: null,
    in: null,
    out: null,
    adjustment: null,
    transfer: null,
    low: null,
    expiry: null,
    history: null,
    valuation: null,
  });
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el) {
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeTab]);

  useEffect(() => saveExpiryBatches(batches), [batches]);
  useEffect(() => saveStockTransfers(transfers), [transfers]);

  const showToast = (text: string, type: 'success' | 'danger' = 'success') => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 3500);
  };

  const totalStockQty = products.reduce((s, p) => s + (stockMap[p.id] || 0), 0);
  const lowStockCount = products.filter((p) => {
    const q = stockMap[p.id] || 0;
    return q > 0 && q <= p.minStockLevel;
  }).length;
  const outOfStockCount = products.filter((p) => (stockMap[p.id] || 0) <= 0).length;
  const totalStockValue = products.reduce(
    (s, p) => s + (stockMap[p.id] || 0) * p.purchasePrice,
    0
  );
  const nearExpiryCount = batches.filter((b) => {
    const diff = Math.ceil(
      (new Date(b.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return diff <= 30;
  }).length;

  const handleManualStockChange = (
    productId: string,
    delta: number,
    _reason: string,
    ref: string
  ) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const res = recordManualStockChange({
      productId,
      productName: prod.name,
      delta,
      type: delta >= 0 ? 'PURCHASE_IN' : 'PURCHASE_RETURN_OUT',
      referenceNumber: ref,
    });
    if (!res.success) {
      showToast(res.message || 'Stock update failed.', 'danger');
      return;
    }
    setStockMap(loadStockMap());
    setTransactions(loadStockTransactions());
    showToast(`Updated stock for ${prod.name}.`);
  };

  const exportReport = () => {
    const header = 'Product,SKU,Available Stock,Min Stock,Purchase Price,Stock Value';
    const lines = products.map((p) => {
      const q = stockMap[p.id] || 0;
      return `"${p.name}","${p.sku}",${q},${p.minStockLevel},${p.purchasePrice},${(q * p.purchasePrice).toFixed(2)}`;
    });
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yaazhi-inventory-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported stock report to CSV.');
  };

  return (
    <div className="container-fluid px-0">
      {notice && (
        <div className={`alert alert-${notice.type} py-2 small mb-3`} role="alert">
          {notice.text}
        </div>
      )}

      {/* Top Header */}
      <div className="bis-card p-3 p-md-4 mb-3">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
          <div>
            <h1 className="h4 fw-bold mb-1" style={{ color: '#02311F' }}>
              Inventory &amp; Stock Management
            </h1>
            <p className="text-secondary small mb-0">
              Monitor live stock, adjustments, expiry batches, and valuation.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <ActionTriggerButton
              label="Stock History"
              icon={<History size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={() => setActiveTab('history')}
            />
            <ActionTriggerButton
              label="Stock Transfer"
              icon={<ArrowLeftRight size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={() => setActiveTab('transfer')}
            />
            <ActionTriggerButton
              label="Export Stock Report"
              icon={<Download size={15} strokeWidth={1.8} />}
              variant="outline"
              onTrigger={exportReport}
            />
            <ActionTriggerButton
              label="Stock Adjustment"
              icon={<SlidersHorizontal size={15} strokeWidth={1.8} />}
              variant="primary"
              onTrigger={() => setActiveTab('adjustment')}
            />
          </div>
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="row g-3 mb-3">
        <div className="col-6 col-md-4 col-xl-2">
          <div
            className="bis-card p-3 text-white border-0"
            style={{ background: 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)' }}
          >
            <div className="text-white-50 small">Total Products</div>
            <div className="h5 fw-bold mb-0">{products.length}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="bis-card p-3">
            <div className="text-secondary small">Total Stock Qty</div>
            <div className="h5 fw-bold mb-0">{totalStockQty}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="bis-card p-3">
            <div className="text-secondary small">Low Stock</div>
            <div className="h5 fw-bold mb-0 text-warning">{lowStockCount}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="bis-card p-3">
            <div className="text-secondary small">Out of Stock</div>
            <div className="h5 fw-bold mb-0 text-danger">{outOfStockCount}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="bis-card p-3">
            <div className="text-secondary small">Stock Value</div>
            <div className="h5 fw-bold mb-0">₹{totalStockValue.toFixed(0)}</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="bis-card p-3">
            <div className="text-secondary small">Near Expiry</div>
            <div className="h5 fw-bold mb-0 text-danger">{nearExpiryCount}</div>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mb-2">
        <div className="bis-segmented-tabs" role="tablist">
          <span
            className="bis-pill-indicator"
            style={{ width: pillStyle.width, transform: `translateX(${pillStyle.left}px)` }}
          />
          {(
            [
              { id: 'current', label: 'Current Stock' },
              { id: 'in', label: 'Stock In' },
              { id: 'out', label: 'Stock Out' },
              { id: 'adjustment', label: 'Adjustment' },
              { id: 'transfer', label: 'Transfer' },
              { id: 'low', label: 'Low Stock' },
              { id: 'expiry', label: 'Expiry' },
              { id: 'history', label: 'History' },
              { id: 'valuation', label: 'Valuation' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`bis-segmented-tab ${activeTab === t.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div key={activeTab} className="bis-tab-panel">
        {activeTab === 'current' && (
          <CurrentStockTab products={products} categories={categories} stockMap={stockMap} />
        )}
        {(activeTab === 'in' || activeTab === 'out') && (
          <StockInOutTab
            mode={activeTab}
            products={products}
            purchases={purchases}
            transactions={transactions}
            stockMap={stockMap}
            onManualStockChange={handleManualStockChange}
          />
        )}
        {(activeTab === 'adjustment' || activeTab === 'transfer') && (
          <StockAdjustmentTransferTab
            mode={activeTab}
            products={products}
            stockMap={stockMap}
            transfers={transfers}
            onAdjustStock={(pid, delta, reason) =>
              handleManualStockChange(pid, delta, reason, `ADJ-${Date.now().toString().slice(-4)}`)
            }
            onTransferStock={(tr) => {
              handleManualStockChange(tr.productId, -tr.quantity, 'Stock Transfer', tr.referenceNumber);
              setTransfers((prev) => [tr, ...prev]);
            }}
          />
        )}
        {(activeTab === 'low' || activeTab === 'expiry') && (
          <LowStockExpiryTab
            mode={activeTab}
            products={products}
            categories={categories}
            stockMap={stockMap}
            batches={batches}
            onAddBatch={(b) => {
              setBatches((prev) => [b, ...prev]);
              showToast(`Added batch ${b.batchNumber}.`);
            }}
          />
        )}
        {(activeTab === 'history' || activeTab === 'valuation') && (
          <StockHistoryValuationTab
            mode={activeTab}
            products={products}
            categories={categories}
            stockMap={stockMap}
            transactions={transactions}
          />
        )}
      </div>
    </div>
  );
}
