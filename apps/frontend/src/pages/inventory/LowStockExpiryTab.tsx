import { FormEvent, useMemo, useState } from 'react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { ExpiryBatch } from '../../services/inventoryService';
import { Product, ProductCategory } from '../../types/product';

interface LowStockExpiryTabProps {
  mode: 'low' | 'expiry';
  products: Product[];
  categories: ProductCategory[];
  stockMap: Record<string, number>;
  batches: ExpiryBatch[];
  onAddBatch: (batch: ExpiryBatch) => void;
}

export function LowStockExpiryTab({
  mode,
  products,
  categories,
  stockMap,
  batches,
  onAddBatch,
}: LowStockExpiryTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Batch form
  const [batchProdId, setBatchProdId] = useState(products[0]?.id || '');
  const [batchNum, setBatchNum] = useState('');
  const [mfgDate, setMfgDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [batchQty, setBatchQty] = useState('10');

  const lowStockItems = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter((p) => {
      const qty = stockMap[p.id] || 0;
      if (qty > p.minStockLevel) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      if (categoryFilter && p.categoryId !== categoryFilter) return false;
      return true;
    });
  }, [products, stockMap, search, categoryFilter]);

  const getExpiryStatus = (exp: string): 'Expired' | 'Expiring Soon' | 'Safe' => {
    const today = new Date();
    const d = new Date(exp);
    const diffDays = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'Expired';
    if (diffDays <= 30) return 'Expiring Soon';
    return 'Safe';
  };

  if (mode === 'expiry') {
    const handleAddBatch = (e: FormEvent) => {
      e.preventDefault();
      const prod = products.find((p) => p.id === batchProdId);
      if (!prod || !batchNum.trim() || !expiryDate) return;
      onAddBatch({
        id: `bat-${Date.now()}`,
        productId: prod.id,
        productName: prod.name,
        batchNumber: batchNum.trim().toUpperCase(),
        purchaseInvoiceNumber: '-',
        supplierName: '-',
        mfgDate,
        expiryDate,
        quantity: Number(batchQty) || 0,
      });
      setBatchNum('');
      setMfgDate('');
      setExpiryDate('');
    };

    return (
      <div className="row g-3">
        <div className="col-12 col-lg-4">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Add Product Batch (Optional)
            </h6>
            <form onSubmit={handleAddBatch}>
              <div className="mb-2">
                <label className="form-label small text-secondary mb-1">Product</label>
                <CustomSelect
                  value={batchProdId}
                  onChange={setBatchProdId}
                  options={[
                    { value: '', label: 'Select Product' },
                    ...products.map((p) => ({ value: p.id, label: p.name })),
                  ]}
                />
              </div>
              <div className="mb-2">
                <label className="form-label small text-secondary mb-1">Batch Number</label>
                <input
                  type="text"
                  className="form-control form-control-sm font-monospace"
                  placeholder="e.g., B-2026-01"
                  value={batchNum}
                  onChange={(e) => setBatchNum(e.target.value)}
                  required
                />
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small text-secondary mb-1">Mfg Date</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={mfgDate}
                    onChange={(e) => setMfgDate(e.target.value)}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small text-secondary mb-1">Expiry Date</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label small text-secondary mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  className="form-control form-control-sm"
                  value={batchQty}
                  onChange={(e) => setBatchQty(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-sm btn-primary bis-ai-btn w-100">
                Save Batch
              </button>
            </form>
          </div>
        </div>
        <div className="col-12 col-lg-8">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Expiry &amp; Batch Tracking
            </h6>
            {batches.length === 0 ? (
              <div className="text-center py-4 text-secondary small">
                No expiry batches recorded yet.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-hover align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Product</th>
                      <th>Batch #</th>
                      <th>Mfg Date</th>
                      <th>Expiry Date</th>
                      <th>Qty</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map((b) => {
                      const st = getExpiryStatus(b.expiryDate);
                      return (
                        <tr key={b.id}>
                          <td className="fw-semibold">{b.productName}</td>
                          <td className="font-monospace">{b.batchNumber}</td>
                          <td>{b.mfgDate || '-'}</td>
                          <td>{b.expiryDate}</td>
                          <td className="fw-bold">{b.quantity}</td>
                          <td>
                            <span
                              className="badge fw-medium"
                              style={{
                                borderRadius: 2,
                                color: '#ffffff',
                                background:
                                  st === 'Safe'
                                    ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                                    : st === 'Expiring Soon'
                                      ? 'radial-gradient(ellipse at center, #f8aa25 0%, #c78005 100%)'
                                      : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                              }}
                            >
                              {st}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bis-card p-3">
      <div className="row g-2 mb-3">
        <div className="col-12 col-md-5">
          <input
            type="search"
            className="form-control form-control-sm"
            placeholder="Search low stock products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-12 col-md-4">
          <CustomSelect
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>
      </div>

      {lowStockItems.length === 0 ? (
        <div className="text-center py-4 text-secondary small">
          All products are above minimum stock levels.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Available</th>
                <th>Min Level</th>
                <th>Shortage</th>
                <th>Reorder Suggestion</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map((p) => {
                const qty = stockMap[p.id] || 0;
                const shortage = Math.max(0, p.minStockLevel - qty);
                const cat = categories.find((c) => c.id === p.categoryId)?.name || '-';
                return (
                  <tr key={p.id}>
                    <td className="fw-semibold">{p.name}</td>
                    <td className="font-monospace">{p.sku}</td>
                    <td>{cat}</td>
                    <td className="fw-bold text-danger">{qty}</td>
                    <td>{p.minStockLevel}</td>
                    <td className="fw-bold text-warning">{shortage}</td>
                    <td>Order +{shortage + 10} {p.unit}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
