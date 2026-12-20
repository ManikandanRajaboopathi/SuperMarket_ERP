import React, { useMemo, useState } from 'react';
import { SalesInvoice } from '../../types/billing';
import {
  ProductCondition,
  RefundMethod,
  RefundStatus,
  ReturnReason,
  SalesReturnItem,
  SalesReturnRecord,
} from '../../types/salesReturn';
import {
  generateReturnNumber,
  getPreviouslyReturnedQty,
} from '../../services/salesReturnService';
import { CustomSelect } from '../../components/common/CustomSelect';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface CreateReturnTabProps {
  sales: SalesInvoice[];
  returns: SalesReturnRecord[];
  onConfirmReturn: (record: SalesReturnRecord) => void;
}

const REASONS: ReturnReason[] = [
  'Damaged Product',
  'Expired Product',
  'Wrong Product',
  'Quality Issue',
  'Customer Changed Mind',
  'Other',
];

const CONDITIONS: ProductCondition[] = [
  'Good / Resalable',
  'Damaged',
  'Expired',
  'Opened / Used',
];

// Store Credit is hidden in 00B; historical records keep their stored refund method.
const REFUND_METHODS: RefundMethod[] = [
  'Cash Refund',
  'UPI Refund',
  'Card Refund',
  'Bank Transfer',
];

export const CreateReturnTab: React.FC<CreateReturnTabProps> = ({
  sales,
  returns,
  onConfirmReturn,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);
  const [returnItems, setReturnItems] = useState<SalesReturnItem[]>([]);
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('Cash Refund');
  const [refundAmountOverride, setRefundAmountOverride] = useState<string>('');
  const [transactionReference, setTransactionReference] = useState('');
  const [refundNotes, setRefundNotes] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const matchingInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const completed = sales.filter((s) => s.status === 'Completed');
    if (!q) return completed.slice(0, 5);
    return completed.filter(
      (s) =>
        s.invoiceNumber.toLowerCase().includes(q) ||
        (s.customerMobile || '').toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.items.some((i) => i.barcode.toLowerCase() === q),
    );
  }, [sales, searchQuery]);

  const handleSelectInvoice = (inv: SalesInvoice) => {
    setSelectedInvoice(inv);
    const mapped: SalesReturnItem[] = inv.items.map((item) => {
      const prevRet = getPreviouslyReturnedQty(returns, inv.invoiceNumber, item.productId);
      const perUnitDiscount = item.quantity > 0 ? item.discount / item.quantity : 0;
      return {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        barcode: item.barcode,
        unit: item.unit,
        originalQty: item.quantity,
        previouslyReturnedQty: prevRet,
        returnQty: 0,
        originalSellingPrice: item.sellingPrice,
        originalDiscount: perUnitDiscount,
        gstRate: item.gstRate,
        taxType: item.taxType,
        taxAdjustment: 0,
        returnAmount: 0,
        reason: 'Damaged Product',
        condition: 'Good / Resalable',
        notes: '',
      };
    });
    setReturnItems(mapped);
    setRefundAmountOverride('');
  };

  const updateReturnItem = (
    productId: string,
    patch: Partial<SalesReturnItem>,
  ) => {
    setReturnItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const next = { ...item, ...patch };
        const eligible = Math.max(0, next.originalQty - next.previouslyReturnedQty);
        next.returnQty = Math.min(eligible, Math.max(0, next.returnQty));

        const gross = next.originalSellingPrice * next.returnQty;
        const disc = next.originalDiscount * next.returnQty;
        const net = Math.max(0, gross - disc);
        const taxAdj =
          next.gstRate > 0
            ? next.taxType === 'Inclusive'
              ? net - net / (1 + next.gstRate / 100)
              : (net * next.gstRate) / 100
            : 0;
        next.taxAdjustment = Number(taxAdj.toFixed(2));
        next.returnAmount = Number(
          (next.taxType === 'Exclusive' ? net + taxAdj : net).toFixed(2),
        );
        return next;
      }),
    );
  };

  const activeReturnItems = returnItems.filter((i) => i.returnQty > 0);
  const totalReturnValue = activeReturnItems.reduce((s, i) => s + i.returnAmount, 0);
  const totalTaxAdj = activeReturnItems.reduce((s, i) => s + i.taxAdjustment, 0);
  const finalRefundAmount =
    refundAmountOverride !== ''
      ? Math.min(totalReturnValue, Math.max(0, Number(refundAmountOverride) || 0))
      : totalReturnValue;

  const determinedStatus: RefundStatus =
    refundMethod === 'Cash Refund' || refundMethod === 'Store Credit'
      ? finalRefundAmount < totalReturnValue
        ? 'Partially Refunded'
        : 'Completed'
      : transactionReference.trim()
      ? finalRefundAmount < totalReturnValue
        ? 'Partially Refunded'
        : 'Completed'
      : 'Pending';

  const handleFinalize = () => {
    if (!selectedInvoice || activeReturnItems.length === 0) return;
    const record: SalesReturnRecord = {
      id: `RET-${Date.now()}`,
      returnNumber: generateReturnNumber(returns),
      returnDate: new Date().toISOString(),
      originalInvoiceId: selectedInvoice.id,
      originalInvoiceNumber: selectedInvoice.invoiceNumber,
      originalInvoiceDate: selectedInvoice.dateTime,
      customerId: selectedInvoice.customerId,
      customerName: selectedInvoice.customerName,
      customerMobile: selectedInvoice.customerMobile,
      cashierName: 'Cashier 1',
      items: activeReturnItems,
      totalReturnValue: Number(totalReturnValue.toFixed(2)),
      refundAmount: Number(finalRefundAmount.toFixed(2)),
      refundMethod,
      refundStatus: determinedStatus,
      transactionReference: transactionReference.trim() || undefined,
      refundDate: new Date().toISOString().slice(0, 10),
      refundNotes: refundNotes.trim() || undefined,
    };
    setShowConfirmModal(false);
    onConfirmReturn(record);
    setSelectedInvoice(null);
    setReturnItems([]);
    setTransactionReference('');
    setRefundNotes('');
  };

  return (
    <div className="d-flex flex-column gap-3">
      {/* Invoice Search */}
      <div className="bis-card p-3">
        <h6 className="fw-semibold mb-2" style={{ color: '#02311F' }}>
          1. Search Original Completed Invoice
        </h6>
        <div className="row g-2 align-items-center mb-2">
          <div className="col-12 col-md-6">
            <input
              type="text"
              className="form-control bis-input-31"
              placeholder="Search by Invoice #, Customer Mobile, Name, or Barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0" style={{ fontSize: '0.82rem' }}>
            <thead className="table-light">
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Mobile</th>
                <th>Payment</th>
                <th className="text-end">Bill Amount</th>
                <th className="text-end">Select</th>
              </tr>
            </thead>
            <tbody>
              {matchingInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  className={selectedInvoice?.id === inv.id ? 'table-success' : ''}
                >
                  <td className="fw-semibold">{inv.invoiceNumber}</td>
                  <td>{new Date(inv.dateTime).toLocaleDateString('en-IN')}</td>
                  <td>{inv.customerName}</td>
                  <td>{inv.customerMobile || '—'}</td>
                  <td>{inv.paymentMethod}</td>
                  <td className="text-end fw-semibold">₹{inv.grandTotal.toFixed(2)}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-success"
                      onClick={() => handleSelectInvoice(inv)}
                    >
                      {selectedInvoice?.id === inv.id ? 'Selected' : 'Select'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Invoice Products */}
      {selectedInvoice && (
        <div className="row g-3">
          <div className="col-12 col-xl-8">
            <div className="bis-card p-3">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                <div>
                  <h6 className="fw-semibold mb-0" style={{ color: '#02311F' }}>
                    2. Select Products to Return — {selectedInvoice.invoiceNumber}
                  </h6>
                  <small className="text-muted">
                    Customer: {selectedInvoice.customerName} • Cashier: {selectedInvoice.cashierName}
                  </small>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0" style={{ fontSize: '0.8rem' }}>
                  <thead className="table-light">
                    <tr>
                      <th>Product</th>
                      <th className="text-center">Orig / Prev / Elig</th>
                      <th style={{ width: '90px' }}>Return Qty</th>
                      <th style={{ width: '150px' }}>Reason</th>
                      <th style={{ width: '150px' }}>Condition</th>
                      <th className="text-end">Return Amt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returnItems.map((item) => {
                      const eligible = Math.max(
                        0,
                        item.originalQty - item.previouslyReturnedQty,
                      );
                      return (
                        <tr key={item.productId}>
                          <td>
                            <div className="fw-semibold">{item.productName}</div>
                            <small className="text-muted">
                              {item.sku} • ₹{item.originalSellingPrice.toFixed(2)}/{item.unit}
                            </small>
                          </td>
                          <td className="text-center">
                            <span className="badge bg-light text-dark border">
                              {item.originalQty} / {item.previouslyReturnedQty} /{' '}
                              <strong className="text-success">{eligible}</strong>
                            </span>
                          </td>
                          <td>
                            <input
                              type="number"
                              className="form-control bis-input-31 text-center"
                              min={0}
                              max={eligible}
                              step="any"
                              disabled={eligible <= 0}
                              value={item.returnQty}
                              onChange={(e) =>
                                updateReturnItem(item.productId, {
                                  returnQty: Number(e.target.value) || 0,
                                })
                              }
                            />
                          </td>
                          <td>
                            <CustomSelect
                              value={item.reason}
                              onChange={(val) =>
                                updateReturnItem(item.productId, {
                                  reason: val as ReturnReason,
                                })
                              }
                              options={REASONS.map((r) => ({ value: r, label: r }))}
                            />
                          </td>
                          <td>
                            <CustomSelect
                              value={item.condition}
                              onChange={(val) =>
                                updateReturnItem(item.productId, {
                                  condition: val as ProductCondition,
                                })
                              }
                              options={CONDITIONS.map((c) => ({ value: c, label: c }))}
                            />
                          </td>
                          <td className="text-end fw-bold" style={{ color: '#055c35' }}>
                            ₹{item.returnAmount.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Refund Summary */}
          <div className="col-12 col-xl-4">
            <div className="bis-card p-3">
              <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
                3. Refund Calculation & Method
              </h6>

              <div className="bg-light rounded p-2 mb-3 small">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Items Selected:</span>
                  <span className="fw-semibold">{activeReturnItems.length}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Tax Adjustment (GST):</span>
                  <span>₹{totalTaxAdj.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between fs-6 fw-bold border-top pt-1 mt-1" style={{ color: '#055c35' }}>
                  <span>Total Return Value:</span>
                  <span>₹{totalReturnValue.toFixed(2)}</span>
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label small text-muted mb-1">Refund Method</label>
                <CustomSelect
                  value={refundMethod}
                  onChange={(v) => setRefundMethod(v as RefundMethod)}
                  options={REFUND_METHODS.map((m) => ({ value: m, label: m }))}
                />
              </div>

              <div className="mb-2">
                <label className="form-label small text-muted mb-1">
                  Refund Amount (₹)
                </label>
                <input
                  type="number"
                  className="form-control bis-input-31"
                  placeholder={totalReturnValue.toFixed(2)}
                  value={refundAmountOverride}
                  onChange={(e) => setRefundAmountOverride(e.target.value)}
                />
              </div>

              {refundMethod !== 'Cash Refund' && refundMethod !== 'Store Credit' && (
                <div className="mb-2">
                  <label className="form-label small text-muted mb-1">
                    Transaction Reference # (leave blank if Pending)
                  </label>
                  <input
                    type="text"
                    className="form-control bis-input-31"
                    placeholder="UPI / Card / Bank Ref #"
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                  />
                </div>
              )}

              <div className="mb-3">
                <label className="form-label small text-muted mb-1">Refund Notes</label>
                <input
                  type="text"
                  className="form-control bis-input-31"
                  placeholder="Optional notes..."
                  value={refundNotes}
                  onChange={(e) => setRefundNotes(e.target.value)}
                />
              </div>

              <ActionTriggerButton
                label="Review & Confirm Return"
                icon={<i className="bi bi-check2-circle" />}
                variant="primary"
                onTrigger={() => {
                  if (activeReturnItems.length > 0) setShowConfirmModal(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && selectedInvoice && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1060 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h6 className="modal-title fw-bold" style={{ color: '#02311F' }}>
                  Confirm Sales Return
                </h6>
                <button
                  type="button"
                  className="bis-modal-close-btn"
                  onClick={() => setShowConfirmModal(false)}
                >
                  <i className="bi bi-x-lg" />
                </button>
              </div>
              <div className="modal-body small">
                <p className="mb-2">
                  <strong>Original Invoice:</strong> {selectedInvoice.invoiceNumber} (
                  {selectedInvoice.customerName})
                </p>
                <ul className="list-group mb-3">
                  {activeReturnItems.map((i) => (
                    <li
                      key={i.productId}
                      className="list-group-item d-flex justify-content-between align-items-center"
                    >
                      <div>
                        <div className="fw-semibold">{i.productName}</div>
                        <small className="text-muted">
                          Qty: {i.returnQty} • {i.reason} • {i.condition}
                        </small>
                      </div>
                      <span className="fw-bold">₹{i.returnAmount.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <div className="d-flex justify-content-between fw-bold fs-6" style={{ color: '#055c35' }}>
                  <span>Refund ({refundMethod} — {determinedStatus}):</span>
                  <span>₹{finalRefundAmount.toFixed(2)}</span>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowConfirmModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  onClick={handleFinalize}
                >
                  Confirm Return
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
