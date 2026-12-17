import { FormEvent, useState } from 'react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { Product } from '../../types/product';
import { PurchaseInvoice, StockTransaction } from '../../types/purchase';

interface StockInOutTabProps {
  mode: 'in' | 'out';
  products: Product[];
  purchases: PurchaseInvoice[];
  transactions: StockTransaction[];
  stockMap: Record<string, number>;
  onManualStockChange: (
    productId: string,
    delta: number,
    reason: string,
    ref: string
  ) => void;
}

export function StockInOutTab({
  mode,
  products,
  purchases,
  transactions,
  stockMap,
  onManualStockChange,
}: StockInOutTabProps) {
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState(mode === 'in' ? 'Additional Stock Receipt' : 'Damaged Products');
  const [refNum, setRefNum] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numQty = Number(qty) || 0;
    if (!productId || numQty <= 0 || !reason.trim()) return;
    onManualStockChange(
      productId,
      mode === 'in' ? numQty : -numQty,
      reason.trim(),
      refNum.trim() || `${mode === 'in' ? 'IN' : 'OUT'}-${Date.now().toString().slice(-4)}`
    );
    setQty('1');
    setRefNum('');
  };

  const outTxs = transactions.filter((t) => t.quantityChange < 0);

  return (
    <div className="row g-3">
      <div className="col-12 col-lg-4">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            {mode === 'in' ? 'Record Additional Stock In' : 'Manual Stock Out'}
          </h6>
          <form onSubmit={handleSubmit}>
            <div className="mb-2">
              <label className="form-label small text-secondary mb-1">Product</label>
              <CustomSelect
                value={productId}
                onChange={setProductId}
                options={[
                  { value: '', label: 'Select Product' },
                  ...products.map((p) => ({
                    value: p.id,
                    label: `${p.name} (Stock: ${stockMap[p.id] || 0})`,
                  })),
                ]}
              />
            </div>
            <div className="mb-2">
              <label className="form-label small text-secondary mb-1">Quantity</label>
              <input
                type="number"
                min={1}
                className="form-control form-control-sm"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                required
              />
            </div>
            <div className="mb-2">
              <label className="form-label small text-secondary mb-1">
                Reason <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label small text-secondary mb-1">Reference #</label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Optional reference"
                value={refNum}
                onChange={(e) => setRefNum(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-sm btn-primary bis-ai-btn w-100">
              {mode === 'in' ? 'Record Stock In' : 'Record Stock Out'}
            </button>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-8">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            {mode === 'in' ? 'Confirmed Purchase Stock In' : 'Stock Out Records'}
          </h6>
          {mode === 'in' ? (
            purchases.length === 0 ? (
              <div className="text-center py-4 text-secondary small">
                No confirmed purchase invoices yet.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-hover align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Invoice #</th>
                      <th>Supplier</th>
                      <th>Date</th>
                      <th>Product</th>
                      <th>Purchased Qty</th>
                      <th>Current Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchases.flatMap((inv) =>
                      inv.items.map((it) => (
                        <tr key={`${inv.id}-${it.productId}`}>
                          <td className="font-monospace fw-semibold">{inv.invoiceNumber}</td>
                          <td>{inv.supplierName}</td>
                          <td>{inv.purchaseDate}</td>
                          <td className="fw-semibold">{it.productName}</td>
                          <td className="text-success fw-bold">+{it.quantity}</td>
                          <td>{stockMap[it.productId] || 0}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )
          ) : outTxs.length === 0 ? (
            <div className="text-center py-4 text-secondary small">No stock out records yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle small mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Product</th>
                    <th>Qty Out</th>
                    <th>Type</th>
                    <th>Reference #</th>
                  </tr>
                </thead>
                <tbody>
                  {outTxs.map((tx) => (
                    <tr key={tx.id}>
                      <td>{tx.date}</td>
                      <td className="fw-semibold">{tx.productName}</td>
                      <td className="text-danger fw-bold">{tx.quantityChange}</td>
                      <td>{tx.type}</td>
                      <td className="font-monospace">{tx.referenceNumber}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
