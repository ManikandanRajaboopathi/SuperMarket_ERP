import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { CustomSelect } from '../../components/common/CustomSelect';
import { loadProducts } from '../../services/productService';
import { generatePurchaseInvoiceNumber, loadStockMap } from '../../services/purchaseService';
import { PaymentMethod, PaymentStatus, PurchaseInvoice, PurchaseItem, Supplier } from '../../types/purchase';

interface NewPurchaseTabProps {
  suppliers: Supplier[];
  existingPurchases: PurchaseInvoice[];
  editingInvoice: PurchaseInvoice | null;
  onCancelEdit: () => void;
  onConfirmPurchase: (invoice: PurchaseInvoice, isEdit: boolean) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Credit'];

export function NewPurchaseTab({
  suppliers,
  existingPurchases,
  editingInvoice,
  onCancelEdit,
  onConfirmPurchase,
}: NewPurchaseTabProps) {
  const products = useMemo(() => loadProducts().filter((p) => p.active), []);
  const stockMap = useMemo(() => loadStockMap(), []);

  const today = new Date().toISOString().slice(0, 10);

  const [invoiceNumber, setInvoiceNumber] = useState(() =>
    generatePurchaseInvoiceNumber(existingPurchases)
  );
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [productQuery, setProductQuery] = useState('');
  const [items, setItems] = useState<PurchaseItem[]>([]);

  const [additionalDiscount, setAdditionalDiscount] = useState('0');
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingInvoice) {
      setInvoiceNumber(editingInvoice.invoiceNumber);
      setSupplierId(editingInvoice.supplierId);
      setSupplierInvoiceNumber(editingInvoice.supplierInvoiceNumber);
      setPurchaseDate(editingInvoice.purchaseDate);
      setDueDate(editingInvoice.dueDate);
      setItems(editingInvoice.items);
      setAdditionalDiscount(String(editingInvoice.additionalDiscount));
      setAdditionalCharges(String(editingInvoice.additionalCharges));
      setPaidAmount(String(editingInvoice.paidAmount));
      setPaymentMethod(editingInvoice.paymentMethod);
    } else {
      setInvoiceNumber(generatePurchaseInvoiceNumber(existingPurchases));
      setSupplierId(suppliers.find((s) => s.active)?.id || '');
      setSupplierInvoiceNumber('');
      setPurchaseDate(today);
      setDueDate(today);
      setItems([]);
      setAdditionalDiscount('0');
      setAdditionalCharges('0');
      setPaidAmount('0');
      setPaymentMethod('Cash');
    }
    setError(null);
  }, [editingInvoice, existingPurchases.length]);

  const matchingProducts = useMemo(() => {
    const q = productQuery.toLowerCase().trim();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, productQuery]);

  const addProductToPurchase = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    setItems((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) => {
          if (i.productId !== prod.id) return i;
          const qty = i.quantity + 1;
          const base = qty * i.purchasePrice - i.discount;
          const taxAmount = Number(((base * i.gstRate) / 100).toFixed(2));
          return { ...i, quantity: qty, taxAmount, totalAmount: Number((base + taxAmount).toFixed(2)) };
        });
      }
      const base = prod.purchasePrice;
      const taxAmount = Number(((base * prod.gstRate) / 100).toFixed(2));
      return [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          barcode: prod.barcode,
          unit: prod.unit,
          quantity: 1,
          purchasePrice: prod.purchasePrice,
          discount: 0,
          gstRate: prod.gstRate,
          taxAmount,
          totalAmount: Number((base + taxAmount).toFixed(2)),
        },
      ];
    });
    setProductQuery('');
  };

  const updateItemField = (
    productId: string,
    field: 'quantity' | 'purchasePrice' | 'discount',
    val: number
  ) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        const next = { ...i, [field]: Math.max(0, val) };
        const base = Math.max(0, next.quantity * next.purchasePrice - next.discount);
        const taxAmount = Number(((base * next.gstRate) / 100).toFixed(2));
        return { ...next, taxAmount, totalAmount: Number((base + taxAmount).toFixed(2)) };
      })
    );
  };

  const subtotal = items.reduce((s, i) => s + i.quantity * i.purchasePrice, 0);
  const itemDiscount = items.reduce((s, i) => s + i.discount, 0);
  const gstAmount = items.reduce((s, i) => s + i.taxAmount, 0);
  const addDisc = Number(additionalDiscount) || 0;
  const addChg = Number(additionalCharges) || 0;
  const rawTotal = Math.max(0, subtotal - itemDiscount - addDisc + gstAmount + addChg);
  const grandTotal = Math.round(rawTotal);
  const roundOff = Number((grandTotal - rawTotal).toFixed(2));
  const paid = Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0));
  const balanceAmount = Number((grandTotal - paid).toFixed(2));

  const paymentStatus: PaymentStatus =
    paid >= grandTotal && grandTotal > 0 ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      setError('Please select a supplier.');
      return;
    }
    if (items.length === 0) {
      setError('Please add at least one product to the purchase.');
      return;
    }
    if (
      !editingInvoice &&
      existingPurchases.some((p) => p.invoiceNumber.toLowerCase() === invoiceNumber.toLowerCase())
    ) {
      setError('Duplicate Purchase Invoice Number.');
      return;
    }

    const supplier = suppliers.find((s) => s.id === supplierId);
    onConfirmPurchase(
      {
        id: editingInvoice ? editingInvoice.id : `pur-${Date.now()}`,
        invoiceNumber,
        supplierId,
        supplierName: supplier?.name || 'Unknown Supplier',
        supplierInvoiceNumber: supplierInvoiceNumber.trim(),
        purchaseDate,
        dueDate,
        items,
        subtotal: Number(subtotal.toFixed(2)),
        itemDiscount: Number(itemDiscount.toFixed(2)),
        additionalDiscount: addDisc,
        gstAmount: Number(gstAmount.toFixed(2)),
        additionalCharges: addChg,
        roundOff,
        grandTotal,
        paidAmount: paid,
        balanceAmount,
        paymentMethod,
        paymentStatus,
        createdAt: editingInvoice ? editingInvoice.createdAt : new Date().toISOString(),
      },
      Boolean(editingInvoice)
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="alert alert-danger py-2 small mb-3" role="alert">
          <i className="bi bi-exclamation-circle me-2" />
          {error}
        </div>
      )}

      <div className="row g-3">
        {/* Left: Purchase Info + Product Selection + Items Table */}
        <div className="col-12 col-xl-8">
          <div className="bis-card p-3 mb-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0" style={{ color: '#02311F' }}>
                {editingInvoice ? `Edit Purchase (${editingInvoice.invoiceNumber})` : 'Purchase Information'}
              </h6>
              {editingInvoice && (
                <button
                  type="button"
                  className="btn btn-sm bis-ai-btn-outline"
                  onClick={onCancelEdit}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="row g-2">
              <div className="col-6 col-md-4">
                <label className="form-label small text-secondary mb-1">Purchase Invoice #</label>
                <input
                  type="text"
                  className="form-control form-control-sm font-monospace fw-semibold"
                  value={invoiceNumber}
                  readOnly
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-secondary mb-1">
                  Supplier <span className="text-danger">*</span>
                </label>
                <CustomSelect
                  value={supplierId}
                  onChange={setSupplierId}
                  options={[
                    { value: '', label: 'Select Supplier' },
                    ...suppliers.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-secondary mb-1">Supplier Invoice #</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g., INV-8842"
                  value={supplierInvoiceNumber}
                  onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-secondary mb-1">Purchase Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-secondary mb-1">Due Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-4">
                <label className="form-label small text-secondary mb-1">Payment Status</label>
                <input
                  type="text"
                  className="form-control form-control-sm fw-semibold"
                  value={paymentStatus}
                  readOnly
                />
              </div>
            </div>
          </div>

          {/* Product Search & Items Table */}
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-2" style={{ color: '#02311F' }}>
              Add Products from Inventory
            </h6>
            <div className="position-relative mb-3">
              <input
                type="search"
                className="form-control form-control-sm"
                placeholder="Search by Product Name, SKU or scan Barcode..."
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchingProducts.length > 0) {
                    e.preventDefault();
                    addProductToPurchase(matchingProducts[0].id);
                  }
                }}
              />
              {matchingProducts.length > 0 && (
                <div
                  className="list-group position-absolute w-100 shadow-sm mt-1"
                  style={{ zIndex: 1040, maxHeight: 220, overflowY: 'auto' }}
                >
                  {matchingProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="list-group-item list-group-item-action d-flex justify-content-between align-items-center small"
                      onClick={() => addProductToPurchase(p.id)}
                    >
                      <span>
                        <strong>{p.name}</strong>{' '}
                        <span className="text-secondary font-monospace">({p.sku})</span>
                      </span>
                      <span className="text-secondary">
                        Stock: {stockMap[p.id] || 0} &bull; ₹{p.purchasePrice}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {items.length === 0 ? (
              <div className="text-center py-4 text-secondary small border rounded bg-light">
                Search or scan a product above to add items to this purchase.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Product</th>
                      <th>Stock</th>
                      <th style={{ width: 80 }}>Qty</th>
                      <th style={{ width: 95 }}>Price (₹)</th>
                      <th style={{ width: 85 }}>Disc (₹)</th>
                      <th>GST</th>
                      <th>Total</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.productId}>
                        <td>
                          <div className="fw-semibold">{item.productName}</div>
                          <div className="text-secondary font-monospace">{item.sku}</div>
                        </td>
                        <td>{stockMap[item.productId] || 0}</td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            className="form-control form-control-sm"
                            value={item.quantity}
                            onChange={(e) =>
                              updateItemField(item.productId, 'quantity', Number(e.target.value))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            className="form-control form-control-sm"
                            value={item.purchasePrice}
                            onChange={(e) =>
                              updateItemField(item.productId, 'purchasePrice', Number(e.target.value))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            className="form-control form-control-sm"
                            value={item.discount}
                            onChange={(e) =>
                              updateItemField(item.productId, 'discount', Number(e.target.value))
                            }
                          />
                        </td>
                        <td>
                          {item.gstRate}% (₹{item.taxAmount.toFixed(2)})
                        </td>
                        <td className="fw-bold">₹{item.totalAmount.toFixed(2)}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-sm bis-table-action-btn bis-table-action-danger"
                            onClick={() =>
                              setItems((prev) => prev.filter((i) => i.productId !== item.productId))
                            }
                          >
                            <Trash2 size={14} strokeWidth={1.8} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Purchase Summary Panel */}
        <div className="col-12 col-xl-4">
          <div className="bis-card p-3">
            <h6 className="fw-bold mb-3" style={{ color: '#02311F' }}>
              Purchase Summary
            </h6>

            <div className="d-flex justify-content-between small mb-2">
              <span className="text-secondary">Subtotal</span>
              <span className="fw-semibold">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="d-flex justify-content-between small mb-2">
              <span className="text-secondary">Item Discount</span>
              <span>- ₹{itemDiscount.toFixed(2)}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center small mb-2">
              <span className="text-secondary">Additional Discount (₹)</span>
              <input
                type="number"
                min={0}
                className="form-control form-control-sm text-end"
                style={{ width: 95 }}
                value={additionalDiscount}
                onChange={(e) => setAdditionalDiscount(e.target.value)}
              />
            </div>
            <div className="d-flex justify-content-between small mb-2">
              <span className="text-secondary">GST Amount</span>
              <span>+ ₹{gstAmount.toFixed(2)}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center small mb-2">
              <span className="text-secondary">Additional Charges (₹)</span>
              <input
                type="number"
                min={0}
                className="form-control form-control-sm text-end"
                style={{ width: 95 }}
                value={additionalCharges}
                onChange={(e) => setAdditionalCharges(e.target.value)}
              />
            </div>
            <div className="d-flex justify-content-between small mb-2 pb-2 border-bottom">
              <span className="text-secondary">Round Off</span>
              <span>₹{roundOff.toFixed(2)}</span>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-bold">Grand Total</span>
              <span className="h5 fw-bold mb-0" style={{ color: '#02311F' }}>
                ₹{grandTotal.toFixed(2)}
              </span>
            </div>

            <div className="mb-2">
              <label className="form-label small text-secondary mb-1">Payment Method</label>
              <CustomSelect
                value={paymentMethod}
                onChange={(val) => setPaymentMethod(val as PaymentMethod)}
                options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              />
            </div>

            <div className="mb-2">
              <label className="form-label small text-secondary mb-1">Paid Amount (₹)</label>
              <input
                type="number"
                min={0}
                max={grandTotal}
                className="form-control form-control-sm"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
              />
            </div>

            <div className="d-flex justify-content-between small mb-3 pt-2 border-top">
              <span className="text-secondary">Balance Amount</span>
              <span className="fw-bold text-danger">₹{balanceAmount.toFixed(2)}</span>
            </div>

            <button type="submit" className="btn btn-primary btn-sm bis-ai-btn w-100">
              <i className="bi bi-check-circle me-1" />
              {editingInvoice ? 'Update Purchase Invoice' : 'Confirm & Save Purchase'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
