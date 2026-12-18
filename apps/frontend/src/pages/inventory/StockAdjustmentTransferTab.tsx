import { FormEvent, useState } from 'react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { StockTransferRecord } from '../../services/inventoryService';
import { Product } from '../../types/product';

interface StockAdjustmentTransferTabProps {
  mode: 'adjustment' | 'transfer';
  products: Product[];
  stockMap: Record<string, number>;
  transfers: StockTransferRecord[];
  onAdjustStock: (productId: string, delta: number, reason: string) => void;
  onTransferStock: (transfer: StockTransferRecord) => void;
}

const ADJUSTMENT_REASONS = [
  'Physical Stock Correction',
  'Damaged Products',
  'Expired Products',
  'Missing Stock',
  'Opening Stock',
  'Other',
];

export function StockAdjustmentTransferTab({
  mode,
  products,
  stockMap,
  transfers,
  onAdjustStock,
  onTransferStock,
}: StockAdjustmentTransferTabProps) {
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [physicalStock, setPhysicalStock] = useState('0');
  const [reason, setReason] = useState(ADJUSTMENT_REASONS[0]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [destination, setDestination] = useState('');
  const [transferQty, setTransferQty] = useState('1');

  const currentStock = stockMap[productId] || 0;
  const diff = (Number(physicalStock) || 0) - currentStock;

  if (mode === 'transfer') {
    const handleTransfer = (e: FormEvent) => {
      e.preventDefault();
      const q = Number(transferQty) || 0;
      if (!productId || !destination.trim() || q <= 0 || q > currentStock) return;
      const prod = products.find((p) => p.id === productId);
      onTransferStock({
        id: `tr-${Date.now()}`,
        referenceNumber: `TRF-${transfers.length + 101}`,
        sourceLocation: 'Yaazhi Main Store',
        destinationLocation: destination.trim(),
        productId,
        productName: prod?.name || 'Product',
        quantity: q,
        date: new Date().toISOString().slice(0, 10),
        status: 'Completed',
      });
      setDestination('');
      setTransferQty('1');
    };

    return (
      <div className="row g-3">
        <div className="col-12">
          <div className="alert alert-info py-2 small mb-0">
            <i className="bi bi-info-circle me-2" />
            Currently only <strong>Yaazhi Main Store</strong> is configured. Add another store
            location when expanding to multiple branches.
          </div>
        </div>
        <div className="col-12 col-lg-5">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Stock Transfer
            </h6>
            <form onSubmit={handleTransfer}>
              <div className="mb-2">
                <label className="form-label small text-secondary mb-1">Source Location</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value="Yaazhi Main Store"
                  readOnly
                />
              </div>
              <div className="mb-2">
                <label className="form-label small text-secondary mb-1">Destination Location</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Enter destination branch"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  required
                />
              </div>
              <div className="mb-2">
                <label className="form-label small text-secondary mb-1">Product</label>
                <CustomSelect
                  value={productId}
                  onChange={setProductId}
                  options={[
                    { value: '', label: 'Select Product' },
                    ...products.map((p) => ({
                      value: p.id,
                      label: `${p.name} (Avail: ${stockMap[p.id] || 0})`,
                    })),
                  ]}
                />
              </div>
              <div className="mb-3">
                <label className="form-label small text-secondary mb-1">
                  Transfer Qty (Max: {currentStock})
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, currentStock)}
                  className="form-control form-control-sm"
                  value={transferQty}
                  onChange={(e) => setTransferQty(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-sm btn-primary bis-ai-btn w-100"
                disabled={currentStock <= 0}
              >
                Confirm Transfer
              </button>
            </form>
          </div>
        </div>
        <div className="col-12 col-lg-7">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Transfer History
            </h6>
            {transfers.length === 0 ? (
              <div className="text-center py-4 text-secondary small">No stock transfers yet.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-hover small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Ref #</th>
                      <th>Date</th>
                      <th>Product</th>
                      <th>Destination</th>
                      <th>Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transfers.map((tr) => (
                      <tr key={tr.id}>
                        <td className="font-monospace fw-semibold">{tr.referenceNumber}</td>
                        <td>{tr.date}</td>
                        <td>{tr.productName}</td>
                        <td>{tr.destinationLocation}</td>
                        <td className="fw-bold">{tr.quantity}</td>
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

  return (
    <div className="bis-card p-3" style={{ maxWidth: 640 }}>
      <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
        Stock Adjustment
      </h6>
      <div className="mb-2">
        <label className="form-label small text-secondary mb-1">Select Product</label>
        <CustomSelect
          value={productId}
          onChange={setProductId}
          options={[
            { value: '', label: 'Select Product' },
            ...products.map((p) => ({
              value: p.id,
              label: `${p.name} (${p.sku})`,
            })),
          ]}
        />
      </div>
      <div className="row g-2 mb-2">
        <div className="col-4">
          <label className="form-label small text-secondary mb-1">Current Stock</label>
          <input type="text" className="form-control form-control-sm" value={currentStock} readOnly />
        </div>
        <div className="col-4">
          <label className="form-label small text-secondary mb-1">Actual Physical</label>
          <input
            type="number"
            min={0}
            className="form-control form-control-sm"
            value={physicalStock}
            onChange={(e) => setPhysicalStock(e.target.value)}
          />
        </div>
        <div className="col-4">
          <label className="form-label small text-secondary mb-1">Difference</label>
          <input
            type="text"
            className={`form-control form-control-sm fw-bold ${
              diff >= 0 ? 'text-success' : 'text-danger'
            }`}
            value={diff >= 0 ? `+${diff}` : diff}
            readOnly
          />
        </div>
      </div>
      <div className="mb-3">
        <label className="form-label small text-secondary mb-1">Adjustment Reason</label>
        <CustomSelect
          value={reason}
          onChange={setReason}
          options={ADJUSTMENT_REASONS.map((r) => ({ value: r, label: r }))}
        />
      </div>
      <button
        type="button"
        className="btn btn-sm btn-primary bis-ai-btn"
        disabled={!productId || diff === 0}
        onClick={() => setConfirmOpen(true)}
      >
        Save Adjustment
      </button>

      {confirmOpen && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header">
                <h6 className="modal-title fw-bold">Confirm Adjustment?</h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setConfirmOpen(false)}
                />
              </div>
              <div className="modal-body small">
                Adjust stock by <strong>{diff >= 0 ? `+${diff}` : diff}</strong> ({reason})?
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm bis-ai-btn-outline"
                  onClick={() => setConfirmOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary bis-ai-btn"
                  onClick={() => {
                    onAdjustStock(productId, diff, reason);
                    setConfirmOpen(false);
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
