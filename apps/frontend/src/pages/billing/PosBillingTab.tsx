import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import parcelImg from '../../assets/images/parcel.png';
import { CustomSelect } from '../../components/common/CustomSelect';
import { Product, ProductCategory } from '../../types/product';
import { CartItem, Customer } from '../../types/billing';

interface PosBillingTabProps {
  products: Product[];
  categories: ProductCategory[];
  stockMap: Record<string, number>;
  customers: Customer[];
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  selectedCustomerId: string;
  setSelectedCustomerId: (id: string) => void;
  billDiscount: number;
  setBillDiscount: (val: number) => void;
  onAddCustomer: (c: Customer) => void;
  onHoldBill: (reason: string) => void;
  onProceedPayment: (totals: {
    subtotal: number;
    itemDiscount: number;
    billDiscountAmt: number;
    gstAmount: number;
    roundOff: number;
    grandTotal: number;
    totalItems: number;
    totalQuantity: number;
  }) => void;
}

export function PosBillingTab({
  products,
  categories,
  stockMap,
  customers,
  cart,
  setCart,
  selectedCustomerId,
  setSelectedCustomerId,
  billDiscount,
  setBillDiscount,
  onAddCustomer,
  onHoldBill,
  onProceedPayment,
}: PosBillingTabProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');

  const showAlert = (msg: string) => {
    setAlertMsg(msg);
    setTimeout(() => setAlertMsg(null), 3000);
  };

  const calcItem = (item: Omit<CartItem, 'taxAmount' | 'itemTotal'>): CartItem => {
    const gross = item.quantity * item.sellingPrice;
    const netAfterDisc = Math.max(0, gross - item.discount);
    let taxAmount = 0;
    let itemTotal = netAfterDisc;
    if (item.gstRate > 0) {
      if (item.taxType === 'Inclusive') {
        taxAmount = Number((netAfterDisc - netAfterDisc / (1 + item.gstRate / 100)).toFixed(2));
        itemTotal = Number(netAfterDisc.toFixed(2));
      } else {
        taxAmount = Number(((netAfterDisc * item.gstRate) / 100).toFixed(2));
        itemTotal = Number((netAfterDisc + taxAmount).toFixed(2));
      }
    }
    return { ...item, taxAmount, itemTotal };
  };

  const addToCart = (prod: Product) => {
    const avail = stockMap[prod.id] || 0;
    const existing = cart.find((c) => c.productId === prod.id);
    const nextQty = (existing?.quantity || 0) + 1;

    if (avail <= 0 || nextQty > avail) {
      showAlert(`Insufficient stock for "${prod.name}" (Available: ${avail}).`);
      return;
    }

    setCart((prev) => {
      if (existing) {
        return prev.map((c) =>
          c.productId === prod.id ? calcItem({ ...c, quantity: nextQty }) : c
        );
      }
      return [
        ...prev,
        calcItem({
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          barcode: prod.barcode,
          unit: prod.unit,
          quantity: 1,
          sellingPrice: prod.sellingPrice,
          discount: 0,
          gstRate: prod.gstRate,
          taxType: prod.taxType,
        }),
      ];
    });
  };

  const handleBarcodeScan = () => {
    const code = barcodeInput.trim();
    if (!code) return;
    const found = products.find((p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase());
    if (!found) {
      showAlert(`Unknown barcode or SKU: "${code}"`);
    } else {
      addToCart(found);
    }
    setBarcodeInput('');
    barcodeRef.current?.focus();
  };

  const updateCartQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      return;
    }
    const avail = stockMap[productId] || 0;
    if (nextQty > avail) {
      showAlert(`Cannot exceed available stock (${avail}).`);
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.productId === productId ? calcItem({ ...c, quantity: nextQty }) : c))
    );
  };

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter((p) => {
      if (!p.active) return false;
      if (categoryFilter && p.categoryId !== categoryFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.barcode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter]);

  const subtotal = cart.reduce((s, c) => s + c.quantity * c.sellingPrice, 0);
  const itemDiscount = cart.reduce((s, c) => s + c.discount, 0);
  const gstAmount = cart.reduce((s, c) => s + c.taxAmount, 0);
  const preBillDisc = cart.reduce((s, c) => s + c.itemTotal, 0);
  const billDiscountAmt =
    discountType === 'percent'
      ? Number(((preBillDisc * billDiscount) / 100).toFixed(2))
      : Math.min(preBillDisc, billDiscount);
  const rawGrand = Math.max(0, preBillDisc - billDiscountAmt);
  const grandTotal = Math.round(rawGrand);
  const roundOff = Number((grandTotal - rawGrand).toFixed(2));
  const totalItems = cart.length;
  const totalQuantity = Number(cart.reduce((s, c) => s + c.quantity, 0).toFixed(2));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'F4' && cart.length > 0) {
        e.preventDefault();
        onHoldBill('Counter Hold');
      } else if (e.key === 'F6' && cart.length > 0) {
        e.preventDefault();
        onProceedPayment({
          subtotal,
          itemDiscount,
          billDiscountAmt,
          gstAmount,
          roundOff,
          grandTotal,
          totalItems,
          totalQuantity,
        });
      } else if (e.key === 'F8' && cart.length > 0) {
        e.preventDefault();
        setShowClearConfirm(true);
      } else if (e.key === 'Escape') {
        setShowClearConfirm(false);
        setShowCustomerModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cart, subtotal, itemDiscount, billDiscountAmt, gstAmount, roundOff, grandTotal]);

  return (
    <div>
      {alertMsg && (
        <div className="alert alert-warning py-2 small mb-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {alertMsg}
        </div>
      )}

      <div className="row g-3">
        {/* LEFT SECTION: Product Selection */}
        <div className="col-12 col-lg-7">
          <div className="bis-card p-3">
            <div className="row g-2 mb-2">
              <div className="col-12 col-sm-6">
                <input
                  ref={searchRef}
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="Search product, SKU... (F2)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="col-12 col-sm-6">
                <div className="input-group input-group-sm">
                  <input
                    ref={barcodeRef}
                    type="text"
                    className="form-control font-monospace"
                    placeholder="Scan Barcode & Enter..."
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleBarcodeScan();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleBarcodeScan}
                  >
                    <i className="bi bi-upc-scan" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="d-flex flex-wrap gap-1 mb-3">
              <button
                type="button"
                className={`btn btn-sm ${!categoryFilter ? 'btn-primary' : 'bis-table-action-btn'}`}
                onClick={() => setCategoryFilter('')}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`btn btn-sm ${
                    categoryFilter === c.id ? 'btn-primary' : 'bis-table-action-btn'
                  }`}
                  onClick={() => setCategoryFilter(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-5 text-secondary small">
                No products available. Add products in Product Management first.
              </div>
            ) : (
              <div className="row g-2" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                {filteredProducts.map((p) => {
                  const avail = stockMap[p.id] || 0;
                  return (
                    <div key={p.id} className="col-6 col-md-4">
                      <div className="border rounded-3 p-2 h-100 d-flex flex-column justify-content-between bg-white">
                        <div>
                          <div className="d-flex justify-content-between align-items-start mb-1">
                            <img
                              src={p.image || parcelImg}
                              alt={p.name}
                              style={{
                                width: 38,
                                height: 38,
                                objectFit: 'contain',
                                backgroundColor: '#f5f6f8',
                                padding: 4,
                                borderRadius: 5,
                              }}
                            />
                            <span
                              className={`badge ${
                                avail > p.minStockLevel
                                  ? 'text-bg-success'
                                  : avail > 0
                                    ? 'text-bg-warning'
                                    : 'text-bg-danger'
                              }`}
                              style={{ borderRadius: 2, fontSize: '0.68rem' }}
                            >
                              Stock: {avail}
                            </span>
                          </div>
                          <div className="fw-semibold small text-dark text-truncate" title={p.name}>
                            {p.name}
                          </div>
                          <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                            {p.sku} &bull; {p.unit}
                          </div>
                        </div>
                        <div className="d-flex align-items-center justify-content-between mt-2 pt-2 border-top">
                          <span className="fw-bold small" style={{ color: '#02311F' }}>
                            ₹{p.sellingPrice.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary bis-ai-btn py-0 px-2"
                            disabled={avail <= 0}
                            onClick={() => addToCart(p)}
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SECTION: Shopping Cart + Summary */}
        <div className="col-12 col-lg-5">
          <div className="bis-card p-3">
            {/* Customer Bar */}
            <div className="d-flex gap-2 align-items-center mb-3">
              <div className="flex-grow-1">
                <CustomSelect
                  value={selectedCustomerId}
                  onChange={setSelectedCustomerId}
                  options={customers.map((c) => ({
                    value: c.id,
                    label: `${c.name}${c.mobile !== '-' ? ` (${c.mobile})` : ''}`,
                  }))}
                />
              </div>
              <button
                type="button"
                className="btn btn-sm bis-ai-btn-outline"
                title="Add Customer"
                onClick={() => setShowCustomerModal(true)}
              >
                <i className="bi bi-person-plus" />
              </button>
            </div>

            {/* Cart Items */}
            <div className="table-responsive mb-3" style={{ maxHeight: 260, overflowY: 'auto' }}>
              {cart.length === 0 ? (
                <div className="text-center py-4 text-secondary small border rounded bg-light">
                  Cart is empty. Scan or click a product to start billing.
                </div>
              ) : (
                <table className="table table-sm align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Item</th>
                      <th style={{ width: 105 }}>Qty</th>
                      <th>Total</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((c) => {
                      const step = c.unit === 'Kg' || c.unit === 'Gram' || c.unit === 'Litre' ? 0.5 : 1;
                      return (
                        <tr key={c.productId}>
                          <td>
                            <div className="fw-semibold text-truncate" style={{ maxWidth: 130 }}>
                              {c.productName}
                            </div>
                            <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                              ₹{c.sellingPrice} &bull; GST {c.gstRate}%
                            </div>
                          </td>
                          <td>
                            <div className="d-flex align-items-center gap-1">
                              <button
                                type="button"
                                className="btn btn-sm bis-table-action-btn p-1"
                                onClick={() => updateCartQty(c.productId, c.quantity - step)}
                              >
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                step={step}
                                min={0.1}
                                className="form-control form-control-sm text-center px-1"
                                style={{ width: 46 }}
                                value={c.quantity}
                                onChange={(e) =>
                                  updateCartQty(c.productId, Number(e.target.value) || 0)
                                }
                              />
                              <button
                                type="button"
                                className="btn btn-sm bis-table-action-btn p-1"
                                onClick={() => updateCartQty(c.productId, c.quantity + step)}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </td>
                          <td className="fw-bold">₹{c.itemTotal.toFixed(2)}</td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-sm bis-table-action-btn bis-table-action-danger p-1"
                              onClick={() => updateCartQty(c.productId, 0)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Summary */}
            <div className="p-2 bg-light rounded border small mb-3">
              <div className="d-flex justify-content-between mb-1">
                <span className="text-secondary">
                  Subtotal ({totalItems} items, {totalQuantity} qty)
                </span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-secondary">Bill Discount</span>
                <div className="d-flex gap-1">
                  <button
                    type="button"
                    className="btn btn-sm bis-table-action-btn py-0 px-2"
                    onClick={() =>
                      setDiscountType((prev) => (prev === 'fixed' ? 'percent' : 'fixed'))
                    }
                  >
                    {discountType === 'fixed' ? '₹' : '%'}
                  </button>
                  <input
                    type="number"
                    min={0}
                    className="form-control form-control-sm text-end"
                    style={{ width: 70 }}
                    value={billDiscount}
                    onChange={(e) => setBillDiscount(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-secondary">GST Amount</span>
                <span>₹{gstAmount.toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-secondary">Round Off</span>
                <span>₹{roundOff.toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between fw-bold fs-5 pt-2 mt-1 border-top">
                <span>Grand Total</span>
                <span style={{ color: '#02311F' }}>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="d-flex gap-2 mb-2">
              <button
                type="button"
                className="btn btn-sm bis-ai-btn-outline flex-grow-1"
                disabled={cart.length === 0}
                onClick={() => onHoldBill('Counter Hold')}
              >
                Hold (F4)
              </button>
              <button
                type="button"
                className="btn btn-sm bis-table-action-btn bis-table-action-danger"
                disabled={cart.length === 0}
                onClick={() => setShowClearConfirm(true)}
              >
                Clear (F8)
              </button>
            </div>
            <button
              type="button"
              className="btn btn-primary bis-ai-btn w-100 fw-bold"
              disabled={cart.length === 0}
              onClick={() =>
                onProceedPayment({
                  subtotal,
                  itemDiscount,
                  billDiscountAmt,
                  gstAmount,
                  roundOff,
                  grandTotal,
                  totalItems,
                  totalQuantity,
                })
              }
            >
              Proceed to Payment (F6)
            </button>
            <div className="text-center text-secondary mt-2" style={{ fontSize: '0.72rem' }}>
              Shortcuts: F2 Search &bull; F4 Hold &bull; F6 Pay &bull; F8 Clear
            </div>
          </div>
        </div>
      </div>

      {/* Clear Cart Confirmation */}
      {showClearConfirm && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header">
                <h6 className="modal-title fw-bold">Clear Cart?</h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowClearConfirm(false)}
                />
              </div>
              <div className="modal-body small">Remove all items from the current bill?</div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm bis-ai-btn-outline"
                  onClick={() => setShowClearConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    setCart([]);
                    setBillDiscount(0);
                    setShowClearConfirm(false);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Customer Modal */}
      {showCustomerModal && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
              <div className="modal-header">
                <h6 className="modal-title fw-bold">Add Customer</h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowCustomerModal(false)}
                />
              </div>
              <div className="modal-body small">
                <div className="mb-2">
                  <label className="form-label text-secondary mb-1">Customer Name *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label text-secondary mb-1">Mobile *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={newCustMobile}
                    onChange={(e) => setNewCustMobile(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm bis-ai-btn-outline"
                  onClick={() => setShowCustomerModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary bis-ai-btn"
                  onClick={() => {
                    if (!newCustName.trim()) return;
                    const c: Customer = {
                      id: `cust-${Date.now()}`,
                      name: newCustName.trim(),
                      mobile: newCustMobile.trim() || '-',
                    };
                    onAddCustomer(c);
                    setSelectedCustomerId(c.id);
                    setNewCustName('');
                    setNewCustMobile('');
                    setShowCustomerModal(false);
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
