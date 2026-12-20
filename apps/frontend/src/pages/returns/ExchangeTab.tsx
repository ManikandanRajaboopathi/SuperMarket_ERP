import React, { useState } from 'react';
import { Product } from '../../types/product';
import { SalesInvoice } from '../../types/billing';
import { SalesReturnRecord } from '../../types/salesReturn';
import { generateReturnNumber } from '../../services/salesReturnService';
import {
  completeSaleTransaction,
  generateSalesInvoiceNumber,
} from '../../services/billingService';
import { ActionTriggerButton } from '../../components/common/ActionTriggerButton';

interface ExchangeTabProps {
  sales: SalesInvoice[];
  products: Product[];
  returns: SalesReturnRecord[];
  onExchangeComplete: (record: SalesReturnRecord, newInvoice: SalesInvoice) => void;
}

export const ExchangeTab: React.FC<ExchangeTabProps> = ({
  sales,
  products,
  returns,
  onExchangeComplete,
}) => {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [returnProductId, setReturnProductId] = useState('');
  const [returnQty, setReturnQty] = useState(1);
  const [replacementProductId, setReplacementProductId] = useState('');
  const [replacementQty, setReplacementQty] = useState(1);

  const selectedInvoice = sales.find((s) => s.id === selectedInvoiceId) || null;
  const returnItem =
    selectedInvoice?.items.find((i) => i.productId === returnProductId) || null;
  const replacementProduct =
    products.find((p) => p.id === replacementProductId) || null;

  const returnValue = returnItem ? returnItem.sellingPrice * returnQty : 0;
  const newProductValue = replacementProduct
    ? replacementProduct.sellingPrice * replacementQty
    : 0;
  const netDifference = newProductValue - returnValue;

  // Refund and even-exchange settlement policy is pending Phase 09. Block instead of
  // inventing a tender; only exchanges where the customer pays the difference proceed.
  const settlementBlocked = Boolean(
    selectedInvoice && returnItem && replacementProduct && netDifference <= 0,
  );
  const blockedNotice =
    'Exchange settlement is not available yet: refunds and even exchanges need an approved refund policy (Phase 09). Only exchanges where the customer pays the difference can be completed.';

  const handleCompleteExchange = () => {
    if (!selectedInvoice || !returnItem || !replacementProduct || settlementBlocked) return;

    const newInvNum = generateSalesInvoiceNumber(sales);
    const retRecord: SalesReturnRecord = {
      id: `RET-EX-${Date.now()}`,
      returnNumber: generateReturnNumber(returns),
      returnDate: new Date().toISOString(),
      originalInvoiceId: selectedInvoice.id,
      originalInvoiceNumber: selectedInvoice.invoiceNumber,
      originalInvoiceDate: selectedInvoice.dateTime,
      customerId: selectedInvoice.customerId,
      customerName: selectedInvoice.customerName,
      customerMobile: selectedInvoice.customerMobile,
      cashierName: 'Cashier 1',
      items: [
        {
          productId: returnItem.productId,
          productName: returnItem.productName,
          sku: returnItem.sku,
          barcode: returnItem.barcode,
          unit: returnItem.unit,
          originalQty: returnItem.quantity,
          previouslyReturnedQty: 0,
          returnQty,
          originalSellingPrice: returnItem.sellingPrice,
          originalDiscount: 0,
          gstRate: returnItem.gstRate,
          taxType: returnItem.taxType,
          taxAdjustment: 0,
          returnAmount: returnValue,
          reason: 'Wrong Product',
          condition: 'Good / Resalable',
        },
      ],
      totalReturnValue: returnValue,
      refundAmount: 0,
      refundMethod: 'Cash Refund',
      refundStatus: 'Completed',
      refundDate: new Date().toISOString().slice(0, 10),
      exchangeLinkedInvoiceNumber: newInvNum,
    };

    const newInvoice: SalesInvoice = {
      id: `INV-EX-${Date.now()}`,
      invoiceNumber: newInvNum,
      dateTime: new Date().toISOString(),
      customerId: selectedInvoice.customerId,
      customerName: selectedInvoice.customerName,
      customerMobile: selectedInvoice.customerMobile,
      cashierName: 'Cashier 1',
      items: [
        {
          productId: replacementProduct.id,
          productName: replacementProduct.name,
          sku: replacementProduct.sku,
          barcode: replacementProduct.barcode || '',
          unit: replacementProduct.unit,
          quantity: replacementQty,
          sellingPrice: replacementProduct.sellingPrice,
          discount: 0,
          gstRate: replacementProduct.gstRate,
          taxType: replacementProduct.taxType,
          taxAmount: 0,
          itemTotal: newProductValue,
        },
      ],
      totalItems: 1,
      totalQuantity: replacementQty,
      subtotal: newProductValue,
      itemDiscount: 0,
      billDiscount: 0,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      roundOff: 0,
      grandTotal: newProductValue,
      paymentMethod: 'Cash',
      amountReceived: netDifference,
      changeAmount: 0,
      status: 'Completed',
    };

    completeSaleTransaction(newInvoice);
    onExchangeComplete(retRecord, newInvoice);
    setSelectedInvoiceId('');
    setReturnProductId('');
    setReplacementProductId('');
  };

  return (
    <div className="bis-card p-3">
      <h6 className="fw-semibold mb-3" style={{ color: '#02311F' }}>
        Product Exchange Workflow
      </h6>

      <div className="row g-3">
        <div className="col-12 col-md-4">
          <label className="form-label small text-muted mb-1">1. Original Invoice</label>
          <select
            className="form-select bis-input-31"
            value={selectedInvoiceId}
            onChange={(e) => {
              setSelectedInvoiceId(e.target.value);
              setReturnProductId('');
            }}
          >
            <option value="">Select Completed Invoice...</option>
            {sales.map((s) => (
              <option key={s.id} value={s.id}>
                {s.invoiceNumber} — {s.customerName} (₹{s.grandTotal})
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-md-4">
          <label className="form-label small text-muted mb-1">2. Product to Return</label>
          <select
            className="form-select bis-input-31"
            value={returnProductId}
            disabled={!selectedInvoice}
            onChange={(e) => setReturnProductId(e.target.value)}
          >
            <option value="">Select Item...</option>
            {selectedInvoice?.items.map((i) => (
              <option key={i.productId} value={i.productId}>
                {i.productName} (Qty: {i.quantity}, ₹{i.sellingPrice})
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-md-4">
          <label className="form-label small text-muted mb-1">Return Qty</label>
          <input
            type="number"
            className="form-control bis-input-31"
            min={1}
            max={returnItem?.quantity || 1}
            value={returnQty}
            onChange={(e) => setReturnQty(Math.max(1, Number(e.target.value) || 1))}
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label small text-muted mb-1">3. Replacement Product</label>
          <select
            className="form-select bis-input-31"
            value={replacementProductId}
            onChange={(e) => setReplacementProductId(e.target.value)}
          >
            <option value="">Select Replacement Product...</option>
            {products
              .filter((p) => p.active !== false)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{p.sellingPrice.toFixed(2)}
                </option>
              ))}
          </select>
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label small text-muted mb-1">Replacement Qty</label>
          <input
            type="number"
            className="form-control bis-input-31"
            min={1}
            value={replacementQty}
            onChange={(e) => setReplacementQty(Math.max(1, Number(e.target.value) || 1))}
          />
        </div>
      </div>

      <div className="bg-light rounded p-3 mt-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div className="small">
          <div>
            Return Value: <strong>₹{returnValue.toFixed(2)}</strong> • Replacement Value:{' '}
            <strong>₹{newProductValue.toFixed(2)}</strong>
          </div>
          <div className="fs-6 fw-bold mt-1" style={{ color: '#055c35' }}>
            {netDifference > 0
              ? `Additional Payable by Customer: ₹${netDifference.toFixed(2)}`
              : netDifference < 0
              ? `Refund Due to Customer: ₹${Math.abs(netDifference).toFixed(2)}`
              : 'Even Exchange (₹0.00 difference)'}
          </div>
          {settlementBlocked && (
            <div className="alert alert-warning py-2 small mt-2 mb-0" role="alert">
              <i className="bi bi-exclamation-triangle me-2" />
              {blockedNotice}
            </div>
          )}
        </div>
        <ActionTriggerButton
          label="Complete Exchange"
          icon={<i className="bi bi-arrow-left-right" />}
          variant="primary"
          onTrigger={handleCompleteExchange}
        />
      </div>
    </div>
  );
};
