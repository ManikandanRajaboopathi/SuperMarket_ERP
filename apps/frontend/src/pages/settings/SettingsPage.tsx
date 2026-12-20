import React, { useEffect, useState } from 'react';
import {
  hasActiveCheckout,
  saveFeatureConfig,
  useFeatureConfig,
} from '../../services/featureConfigService';

type Notice = { type: 'success' | 'warning'; text: string } | null;

export const SettingsPage: React.FC = () => {
  const config = useFeatureConfig();
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleToggle = (key: 'posBillingEnabled' | 'barcodeRequired', value: boolean) => {
    if (key === 'posBillingEnabled' && !value && hasActiveCheckout()) {
      setNotice({
        type: 'warning',
        text:
          'POS billing cannot be disabled while an active checkout exists. ' +
          'Complete, hold or clear the cart first — nothing has been changed.',
      });
      return;
    }
    saveFeatureConfig({ [key]: value });
    const label = key === 'posBillingEnabled' ? 'POS Billing' : 'Require Product Barcode';
    setNotice({
      type: 'success',
      text: `${label} ${value ? 'enabled' : 'disabled'} — saved for this store.`,
    });
  };

  return (
    <div className="container-fluid px-0">
      {notice && (
        <div
          className={`alert alert-${notice.type} alert-dismissible fade show py-2 small`}
          role="alert"
        >
          <i
            className={`bi ${
              notice.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'
            } me-2`}
          />
          {notice.text}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setNotice(null)}
          />
        </div>
      )}

      {/* Top Header */}
      <div className="bis-card p-3 p-md-4 mb-3">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
          <div>
            <h1 className="h4 fw-bold mb-1" style={{ color: '#02311F' }}>
              Settings
            </h1>
            <p className="text-secondary small mb-0">
              Configure store features and preferences.
            </p>
          </div>
        </div>
      </div>

      {/* Feature Configuration */}
      <div className="bis-card p-3 p-md-4 mb-3">
        <div className="d-flex align-items-center gap-2 mb-1">
          <i className="bi bi-sliders fs-5" style={{ color: '#02311F' }} />
          <h2 className="h5 fw-bold mb-0" style={{ color: '#02311F' }}>
            Feature Configuration
          </h2>
        </div>
        <p className="text-secondary small mb-3">
          Toggle optional store capabilities. Settings save immediately and apply across
          navigation without a page refresh. Missing settings always resolve to the defaults
          shown below.
        </p>

        <div className="row g-3">
          <div className="col-12 col-lg-6">
            <div className="border rounded-3 p-3 h-100 bg-light">
              <div className="d-flex align-items-start justify-content-between gap-3">
                <div>
                  <label className="fw-semibold mb-1" htmlFor="posBillingEnabled">
                    Enable POS Billing
                  </label>
                  <div className="form-check form-switch mt-1">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      role="switch"
                      id="posBillingEnabled"
                      checked={config.posBillingEnabled}
                      onChange={(e) => handleToggle('posBillingEnabled', e.target.checked)}
                    />
                    <span className="text-secondary small">
                      {config.posBillingEnabled ? 'Enabled' : 'Disabled (default)'}
                    </span>
                  </div>
                </div>
                <span
                  className={`badge ${config.posBillingEnabled ? 'text-bg-success' : 'text-bg-secondary'}`}
                >
                  {config.posBillingEnabled ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-secondary small mb-0 mt-2">
                Shows the POS Billing checkout, held-bill workflow, and Create Return / Exchange
                actions. When off, sales history, invoices and reports stay available read-only,
                and products, purchases, inventory and suppliers keep working without barcodes.
              </p>
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="border rounded-3 p-3 h-100 bg-light">
              <div className="d-flex align-items-start justify-content-between gap-3">
                <div>
                  <label className="fw-semibold mb-1" htmlFor="barcodeRequired">
                    Require Product Barcode
                  </label>
                  <div className="form-check form-switch mt-1">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      role="switch"
                      id="barcodeRequired"
                      checked={config.barcodeRequired}
                      onChange={(e) => handleToggle('barcodeRequired', e.target.checked)}
                    />
                    <span className="text-secondary small">
                      {config.barcodeRequired ? 'Enabled' : 'Disabled (default)'}
                    </span>
                  </div>
                </div>
                <span
                  className={`badge ${config.barcodeRequired ? 'text-bg-success' : 'text-bg-secondary'}`}
                >
                  {config.barcodeRequired ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-secondary small mb-0 mt-2">
                When off (default), products without barcodes can be created, edited, purchased,
                adjusted and sold by name or SKU. When on, products missing a barcode are clearly
                identified and blocked from POS sales until a barcode is assigned — existing
                products are never modified automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="alert alert-light border small mb-0 mt-3">
          <i className="bi bi-info-circle me-1" />
          Prototype-level configuration only. In production these flags live in{' '}
          <code>StoreSettings</code> (<code>posBillingEnabled</code>,{' '}
          <code>barcodeRequired</code>, both default <code>false</code>) with authorized,
          audited settings management and sync. Feature availability and user permissions are
          enforced independently.
        </div>
      </div>
    </div>
  );
};
