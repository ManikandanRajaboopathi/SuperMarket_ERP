import { FormEvent, useMemo, useState } from 'react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { PurchaseInvoice, PurchaseReturn, PurchaseReturnItem } from '../../types/purchase';

interface PurchaseReturnTabProps {
  purchases: PurchaseInvoice[];
  returns: PurchaseReturn[];
  onSaveReturn: (ret: PurchaseReturn) => void;
}

export function PurchaseReturnTab({ purchases, returns, onSaveReturn }: PurchaseReturnTabProps) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(purchases[0]?.id || '');
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('Damaged / Expired Stock');
  const [error, setError] = useState<string | null>(null);

  const selectedInvoice = useMemo(
    () => purchases.find((p) => p.id === selectedInvoiceId) || null,
    [purchases, selectedInvoiceId]
  );

  const getPreviouslyReturned = (productId: string): number => {
    if (!selectedInvoice) return 0;
    return returns
      .filter((r) => r.purchaseInvoiceId === selectedInvoice.id)
      .flatMap((r) => r.items)
      .filter((i) => i.productId === productId)
      .reduce((sum, i) => sum + i.returnQty, 0);
  };

  const returnItems: PurchaseReturnItem[] = useMemo(() => {
    if (!selectedInvoice) return [];
    return selectedInvoice.items
      .map((item) => {
        const qty = returnQtys[item.productId] || 0;
        const base = qty * item.purchasePrice;
        const tax = (base * item.gstRate) / 100;
        return {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          returnQty: qty,
          purchasePrice: item.purchasePrice,
          gstRate: item.gstRate,
          returnAmount: Number((base + tax).toFixed(2)),
        };
      })
      .filter((i) => i.returnQty > 0);
  }, [selectedInvoice, returnQtys]);

  const totalReturnAmount = returnItems.reduce((s, i) => s + i.returnAmount, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) {
      setError('Select a purchase invoice first.');
      return;
    }
    if (returnItems.length === 0) {
      setError('Enter return quantity for at least one item.');
      return;
    }
    for (const rItem of returnItems) {
      const orig = selectedInvoice.items.find((i) => i.productId === rItem.productId);
      const maxAllowed = (orig?.quantity || 0) - getPreviouslyReturned(rItem.productId);
      if (rItem.returnQty > maxAllowed) {
        setError(`Return qty for ${rItem.productName} exceeds remaining purchased qty (${maxAllowed}).`);
        return;
      }
    }

    setError(null);
    onSaveReturn({
      id: `ret-${Date.now()}`,
      returnNumber: `RET-${returns.length + 101}`,
      purchaseInvoiceId: selectedInvoice.id,
      purchaseInvoiceNumber: selectedInvoice.invoiceNumber,
      supplierId: selectedInvoice.supplierId,
      supplierName: selectedInvoice.supplierName,
      returnDate: new Date().toISOString().slice(0, 10),
      reason: reason.trim() || 'Stock Return',
      items: returnItems,
      totalReturnAmount: Number(totalReturnAmount.toFixed(2)),
      createdAt: new Date().toISOString(),
    });
    setReturnQtys({});
  };

  return (
    <div className="row g-3">
      <div className="col-12 col-lg-7">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            Create Purchase Return
          </h6>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="row g-2 mb-3">
              <div className="col-12 col-md-6">
                <label className="form-label small text-secondary mb-1">
                  Original Purchase Invoice
                </label>
                <CustomSelect
                  value={selectedInvoiceId}
                  onChange={(val) => {
                    setSelectedInvoiceId(val);
                    setReturnQtys({});
                  }}
                  options={[
                    { value: '', label: 'Select Invoice' },
                    ...purchases.map((p) => ({
                      value: p.id,
                      label: `${p.invoiceNumber} — ${p.supplierName}`,
                    })),
                  ]}
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label small text-secondary mb-1">Return Reason</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
            </div>

            {selectedInvoice && (
              <div className="table-responsive mb-3">
                <table className="table table-sm table-bordered align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Product</th>
                      <th>Purchased</th>
                      <th>Prev Returned</th>
                      <th style={{ width: 95 }}>Return Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items.map((it) => {
                      const prevRet = getPreviouslyReturned(it.productId);
                      const maxRet = Math.max(0, it.quantity - prevRet);
                      return (
                        <tr key={it.productId}>
                          <td>{it.productName}</td>
                          <td>{it.quantity}</td>
                          <td>{prevRet}</td>
                          <td>
                            <input
                              type="number"
                              min={0}
                              max={maxRet}
                              className="form-control form-control-sm"
                              value={returnQtys[it.productId] || 0}
                              onChange={(e) =>
                                setReturnQtys((prev) => ({
                                  ...prev,
                                  [it.productId]: Math.min(maxRet, Math.max(0, Number(e.target.value) || 0)),
                                }))
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center">
              <div className="fw-bold">
                Return Amount: <span className="text-danger">₹{totalReturnAmount.toFixed(2)}</span>
              </div>
              <button type="submit" className="btn btn-sm btn-primary bis-ai-btn">
                Save Purchase Return
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-5">
        <div className="bis-card p-3">
          <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
            Return History
          </h6>
          {returns.length === 0 ? (
            <div className="text-center py-4 text-secondary small">No purchase returns yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm table-hover small mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Return #</th>
                    <th>Invoice #</th>
                    <th>Supplier</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {returns.map((r) => (
                    <tr key={r.id}>
                      <td className="font-monospace fw-semibold">{r.returnNumber}</td>
                      <td className="font-monospace">{r.purchaseInvoiceNumber}</td>
                      <td>{r.supplierName}</td>
                      <td className="fw-bold text-danger">₹{r.totalReturnAmount.toFixed(2)}</td>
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
