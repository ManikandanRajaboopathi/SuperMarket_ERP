import { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import parcelImg from '../../assets/images/parcel.png';
import { CustomSelect } from '../../components/common/CustomSelect';
import { Product, ProductCategory } from '../../types/product';

interface CurrentStockTabProps {
  products: Product[];
  categories: ProductCategory[];
  stockMap: Record<string, number>;
}

export function CurrentStockTab({ products, categories, stockMap }: CurrentStockTabProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [brandFilter, setBrandFilter] = useState('');
  const [sortBy, setSortBy] = useState<'name-asc' | 'qty-asc' | 'qty-desc'>('name-asc');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Product | null>(null);
  const pageSize = 6;

  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand).filter(Boolean) as string[])),
    [products]
  );

  const getStatus = (qty: number, min: number): 'In Stock' | 'Low Stock' | 'Out of Stock' => {
    if (qty <= 0) return 'Out of Stock';
    if (qty <= min) return 'Low Stock';
    return 'In Stock';
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products
      .filter((p) => {
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.barcode.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (categoryFilter && p.categoryId !== categoryFilter) return false;
        if (brandFilter && p.brand !== brandFilter) return false;
        const qty = stockMap[p.id] || 0;
        const st = getStatus(qty, p.minStockLevel);
        if (statusFilter === 'in' && st !== 'In Stock') return false;
        if (statusFilter === 'low' && st !== 'Low Stock') return false;
        if (statusFilter === 'out' && st !== 'Out of Stock') return false;
        return true;
      })
      .sort((a, b) => {
        const qa = stockMap[a.id] || 0;
        const qb = stockMap[b.id] || 0;
        if (sortBy === 'qty-asc') return qa - qb;
        if (sortBy === 'qty-desc') return qb - qa;
        return a.name.localeCompare(b.name);
      });
  }, [products, stockMap, search, categoryFilter, brandFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const exportCsv = () => {
    const header = 'Product,SKU,Barcode,Category,Unit,Available Stock,Min Stock,Purchase Price,Selling Price,Stock Value,Status';
    const lines = filtered.map((p) => {
      const qty = stockMap[p.id] || 0;
      const cat = categories.find((c) => c.id === p.categoryId)?.name || '';
      const val = (qty * p.purchasePrice).toFixed(2);
      return `"${p.name}","${p.sku}","${p.barcode}","${cat}","${p.unit}",${qty},${p.minStockLevel},${p.purchasePrice},${p.sellingPrice},${val},"${getStatus(qty, p.minStockLevel)}"`;
    });
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yaazhi-current-stock.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bis-card p-3">
      <div className="row g-2 mb-3">
        <div className="col-12 col-md-3">
          <input
            type="search"
            className="form-control form-control-sm"
            placeholder="Search name, SKU or barcode..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="col-6 col-md-2">
          <CustomSelect
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>
        <div className="col-6 col-md-2">
          <CustomSelect
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as typeof statusFilter);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Status' },
              { value: 'in', label: 'In Stock' },
              { value: 'low', label: 'Low Stock' },
              { value: 'out', label: 'Out of Stock' },
            ]}
          />
        </div>
        <div className="col-6 col-md-2">
          <CustomSelect
            value={brandFilter}
            onChange={(val) => {
              setBrandFilter(val);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Brands' },
              ...brands.map((b) => ({ value: b, label: b })),
            ]}
          />
        </div>
        <div className="col-6 col-md-2">
          <CustomSelect
            value={sortBy}
            onChange={(val) => setSortBy(val as typeof sortBy)}
            options={[
              { value: 'name-asc', label: 'Sort: Name (A-Z)' },
              { value: 'qty-asc', label: 'Sort: Qty (Low-High)' },
              { value: 'qty-desc', label: 'Sort: Qty (High-Low)' },
            ]}
          />
        </div>
        <div className="col-12 col-md-1 text-end">
          <button
            type="button"
            className="btn btn-sm bis-ai-btn-outline w-100"
            title="Export CSV"
            onClick={exportCsv}
          >
            <i className="bi bi-download" />
          </button>
        </div>
      </div>

      {paginated.length === 0 ? (
        <div className="text-center py-5 text-secondary small">
          No stock records match your filters.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-2">
            <thead className="table-light">
              <tr>
                <th>Image</th>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Unit</th>
                <th>Available</th>
                <th>Min</th>
                <th>Purchase</th>
                <th>Selling</th>
                <th>Stock Value</th>
                <th>Status</th>
                <th className="text-end">View</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((p) => {
                const qty = stockMap[p.id] || 0;
                const st = getStatus(qty, p.minStockLevel);
                const catName = categories.find((c) => c.id === p.categoryId)?.name || '-';
                return (
                  <tr key={p.id}>
                    <td>
                      <img
                        src={p.image || parcelImg}
                        alt={p.name}
                        style={{
                          width: 40,
                          height: 40,
                          objectFit: 'contain',
                          backgroundColor: '#f5f6f8',
                          padding: 5,
                          borderRadius: 5,
                        }}
                      />
                    </td>
                    <td className="fw-semibold">{p.name}</td>
                    <td className="font-monospace">{p.sku}</td>
                    <td>{catName}</td>
                    <td>{p.unit}</td>
                    <td className="fw-bold">{qty}</td>
                    <td>{p.minStockLevel}</td>
                    <td>₹{p.purchasePrice.toFixed(2)}</td>
                    <td>₹{p.sellingPrice.toFixed(2)}</td>
                    <td className="fw-semibold">₹{(qty * p.purchasePrice).toFixed(2)}</td>
                    <td>
                      <span
                        className="badge fw-medium"
                        style={{
                          borderRadius: 2,
                          color: '#ffffff',
                          background:
                            st === 'In Stock'
                              ? 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)'
                              : st === 'Low Stock'
                                ? 'radial-gradient(ellipse at center, #f8aa25 0%, #c78005 100%)'
                                : 'radial-gradient(ellipse at center, #ef4444 0%, #b91c1c 100%)',
                        }}
                      >
                        {st}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm bis-table-action-btn"
                        onClick={() => setViewing(p)}
                      >
                        <Eye size={14} strokeWidth={1.8} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center pt-2">
          <span className="small text-secondary">
            Page {page} of {totalPages}
          </span>
          <div className="btn-group btn-group-sm">
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {viewing && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-md">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
                <h6 className="modal-title fw-bold mb-0" style={{ color: '#02311F' }}>
                  {viewing.name} — Stock Details
                </h6>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
                >
                  <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
                </button>
              </div>
              <div className="modal-body small">
                <div className="row g-2">
                  <div className="col-6">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Available Stock</div>
                      <div className="fw-bold fs-6">{stockMap[viewing.id] || 0} {viewing.unit}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-2 bg-light rounded border">
                      <div className="text-secondary">Stock Value</div>
                      <div className="fw-bold fs-6">
                        ₹{((stockMap[viewing.id] || 0) * viewing.purchasePrice).toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
