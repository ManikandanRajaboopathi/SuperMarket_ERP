import { useMemo, useState } from 'react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { Product, ProductCategory } from '../../types/product';
import { StockTransaction } from '../../types/purchase';

interface StockHistoryValuationTabProps {
  mode: 'history' | 'valuation';
  products: Product[];
  categories: ProductCategory[];
  stockMap: Record<string, number>;
  transactions: StockTransaction[];
}

export function StockHistoryValuationTab({
  mode,
  products,
  categories,
  stockMap,
  transactions,
}: StockHistoryValuationTabProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const filteredTx = useMemo(() => {
    const q = search.toLowerCase().trim();
    return transactions.filter((tx) => {
      if (
        q &&
        !tx.productName.toLowerCase().includes(q) &&
        !tx.referenceNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (typeFilter && tx.type !== typeFilter) return false;
      return true;
    });
  }, [transactions, search, typeFilter]);

  if (mode === 'valuation') {
    const totalValue = products.reduce(
      (sum, p) => sum + (stockMap[p.id] || 0) * p.purchasePrice,
      0
    );

    return (
      <div className="row g-3">
        <div className="col-12 col-lg-5">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Category-wise Stock Valuation
            </h6>
            <div className="table-responsive">
              <table className="table table-sm table-hover small mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Category</th>
                    <th className="text-end">Value (Purchase Cost)</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => {
                    const val = products
                      .filter((p) => p.categoryId === cat.id)
                      .reduce((s, p) => s + (stockMap[p.id] || 0) * p.purchasePrice, 0);
                    return (
                      <tr key={cat.id}>
                        <td className="fw-semibold">{cat.name}</td>
                        <td className="text-end fw-bold">₹{val.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="d-flex justify-content-between pt-3 mt-2 border-top fw-bold">
              <span>Total Inventory Value</span>
              <span style={{ color: '#02311F' }}>₹{totalValue.toFixed(2)}</span>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-7">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Product-wise Stock Valuation
            </h6>
            <div className="table-responsive">
              <table className="table table-sm table-hover small mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Purchase Price</th>
                    <th className="text-end">Stock Value</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const qty = stockMap[p.id] || 0;
                    return (
                      <tr key={p.id}>
                        <td className="fw-semibold">{p.name}</td>
                        <td>{qty}</td>
                        <td>₹{p.purchasePrice.toFixed(2)}</td>
                        <td className="text-end fw-bold">₹{(qty * p.purchasePrice).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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
            placeholder="Search product or reference #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-12 col-md-4">
          <CustomSelect
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: '', label: 'All Transaction Types' },
              { value: 'PURCHASE_IN', label: 'Purchase In' },
              { value: 'PURCHASE_RETURN_OUT', label: 'Purchase Return Out' },
              { value: 'SALE_OUT', label: 'Sale Out' },
              { value: 'SALE_RETURN_IN', label: 'Sale Return In' },
              { value: 'SALE_RETURN_DAMAGED', label: 'Sale Return (Not Resalable)' },
              { value: 'ADJUSTMENT_IN', label: 'Adjustment In' },
              { value: 'ADJUSTMENT_OUT', label: 'Adjustment Out' },
            ]}
          />
        </div>
      </div>

      {filteredTx.length === 0 ? (
        <div className="text-center py-4 text-secondary small">No stock movements recorded yet.</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>Date</th>
                <th>Product Name</th>
                <th>Type</th>
                <th>Reference #</th>
                <th>Qty Change</th>
              </tr>
            </thead>
            <tbody>
              {filteredTx.map((tx) => (
                <tr key={tx.id}>
                  <td>{tx.date}</td>
                  <td className="fw-semibold">{tx.productName}</td>
                  <td>{tx.type}</td>
                  <td className="font-monospace">{tx.referenceNumber}</td>
                  <td className={`fw-bold ${tx.quantityChange >= 0 ? 'text-success' : 'text-danger'}`}>
                    {tx.quantityChange >= 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
