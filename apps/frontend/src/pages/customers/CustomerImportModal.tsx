import React, { useState } from 'react';
import { CustomerProfile } from '../../types/customer';
import { isDuplicateMobile, validateMobileNumber } from '../../services/customerService';

interface CustomerImportModalProps {
  show: boolean;
  existingCustomers: CustomerProfile[];
  onClose: () => void;
  onImport: (newCustomers: CustomerProfile[]) => void;
}

export const CustomerImportModal: React.FC<CustomerImportModalProps> = ({
  show,
  existingCustomers,
  onClose,
  onImport,
}) => {
  const [preview, setPreview] = useState<CustomerProfile[]>([]);
  const [errorCount, setErrorCount] = useState(0);

  if (!show) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).slice(1).filter(Boolean);
      const valid: CustomerProfile[] = [];
      let errs = 0;

      lines.forEach((line, idx) => {
        const [name = '', mobile = '', email = '', city = 'Chennai'] = line
          .split(',')
          .map((s) => s.replace(/^"|"$/g, '').trim());
        if (
          !name ||
          !validateMobileNumber(mobile) ||
          isDuplicateMobile([...existingCustomers, ...valid], mobile)
        ) {
          errs++;
        } else {
          valid.push({
            id: `cust-imp-${Date.now()}-${idx}`,
            name,
            mobile,
            email: email || undefined,
            city: city || 'Chennai',
            status: 'Active',
            createdAt: new Date().toISOString(),
          });
        }
      });

      setPreview(valid);
      setErrorCount(errs);
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1060 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <h6 className="modal-title fw-bold" style={{ color: '#02311F' }}>
              Import Customers (CSV)
            </h6>
            <button type="button" className="bis-modal-close-btn" onClick={onClose}>
              <i className="bi bi-x-lg" />
            </button>
          </div>
          <div className="modal-body small">
            <p className="text-muted mb-2">
              CSV columns: <code>Name,Mobile,Email,City</code>
            </p>
            <input type="file" accept=".csv" className="form-control form-control-sm mb-3" onChange={handleFile} />
            {(preview.length > 0 || errorCount > 0) && (
              <div className="alert alert-info py-2">
                Valid: <strong>{preview.length}</strong> • Skipped/Invalid:{' '}
                <strong>{errorCount}</strong>
              </div>
            )}
          </div>
          <div className="modal-footer border-top">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-success"
              disabled={preview.length === 0}
              onClick={() => {
                onImport(preview);
                onClose();
              }}
            >
              Import {preview.length} Customers
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
