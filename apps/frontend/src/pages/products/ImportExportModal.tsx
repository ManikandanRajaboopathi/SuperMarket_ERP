import { ChangeEvent, useState } from 'react';
import { Product, ProductCategory } from '../../types/product';

interface ImportRow {
  name: string;
  sku: string;
  barcode: string;
  sellingPrice: number;
  mrp: number;
  gstRate: number;
  error?: string;
}

interface ImportExportModalProps {
  show: boolean;
  existingProducts: Product[];
  categories: ProductCategory[];
  onClose: () => void;
  onImport: (rows: Omit<Product, 'id' | 'createdAt'>[]) => void;
}

export function ImportExportModal({
  show,
  existingProducts,
  categories,
  onClose,
  onImport,
}: ImportExportModalProps) {
  const [rows, setRows] = useState<ImportRow[]>([]);

  if (!show) return null;

  const downloadTemplate = () => {
    const csv = [
      'Product Name,SKU Code,Barcode,Selling Price,MRP,GST Rate',
      'Toor Dal 1kg,YSS-DAL-101,8901001000999,145,160,5',
      'Green Tea 100g,YSS-TEA-102,8901001000888,180,195,5',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yaazhi-product-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validateRow = (row: ImportRow): string | undefined => {
    if (!row.name.trim()) return 'Missing Product Name';
    if (!row.sku.trim()) return 'Missing SKU';
    if (existingProducts.some((p) => p.sku.toLowerCase() === row.sku.trim().toLowerCase())) {
      return 'Duplicate SKU';
    }
    const trimmedBarcode = row.barcode.trim();
    if (
      trimmedBarcode &&
      existingProducts.some(
        (p) => p.barcode.trim() && p.barcode.trim().toLowerCase() === trimmedBarcode.toLowerCase()
      )
    ) {
      return 'Duplicate Barcode';
    }
    if (!row.sellingPrice || row.sellingPrice <= 0) return 'Invalid Price';
    return undefined;
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).slice(1).filter((l) => l.trim());
      const parsed: ImportRow[] = lines.map((line) => {
        const [name = '', sku = '', barcode = '', sp = '0', mrp = '0', gst = '5'] = line
          .split(',')
          .map((s) => s.trim());
        const item: ImportRow = {
          name,
          sku,
          barcode,
          sellingPrice: Number(sp) || 0,
          mrp: Number(mrp) || Number(sp) || 0,
          gstRate: Number(gst) || 0,
        };
        item.error = validateRow(item);
        return item;
      });
      setRows(parsed);
    };
    reader.readAsText(file);
  };

  const updateRowField = (idx: number, field: keyof ImportRow, val: string) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const updated = {
          ...r,
          [field]: field === 'sellingPrice' || field === 'mrp' ? Number(val) || 0 : val,
        };
        updated.error = validateRow(updated);
        return updated;
      })
    );
  };

  const validRows = rows.filter((r) => !r.error);
  const errorCount = rows.length - validRows.length;

  const handleConfirmImport = () => {
    const defaultCat = categories[0]?.id || 'cat-1';
    onImport(
      validRows.map((r) => ({
        name: r.name.trim(),
        sku: r.sku.trim().toUpperCase(),
        barcode: r.barcode.trim(),
        categoryId: defaultCat,
        unit: 'Piece',
        purchasePrice: Math.round(r.sellingPrice * 0.85),
        sellingPrice: r.sellingPrice,
        mrp: r.mrp,
        gstRate: r.gstRate,
        taxType: 'Inclusive',
        minStockLevel: 10,
        active: true,
      }))
    );
    setRows([]);
    onClose();
  };

  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header bg-light">
            <h5 className="modal-title fw-bold">
              <i className="bi bi-file-earmark-spreadsheet me-2 text-primary" />
              Bulk Product Import (CSV / Excel)
            </h5>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>
          <div className="modal-body">
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={downloadTemplate}
              >
                <i className="bi bi-download me-1" />
                Download Sample CSV Template
              </button>
              <input
                type="file"
                accept=".csv,text/csv"
                className="form-control form-control-sm"
                style={{ maxWidth: 300 }}
                onChange={handleFileUpload}
              />
            </div>

            {rows.length > 0 && (
              <>
                <div className="d-flex gap-3 mb-2 small">
                  <span className="badge text-bg-success">Valid: {validRows.length}</span>
                  <span className="badge text-bg-danger">Errors: {errorCount}</span>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle small">
                    <thead className="table-light">
                      <tr>
                        <th>Product Name</th>
                        <th>SKU</th>
                        <th>Barcode</th>
                        <th>Selling Price</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, idx) => (
                        <tr key={idx} className={r.error ? 'table-danger' : ''}>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={r.name}
                              onChange={(e) => updateRowField(idx, 'name', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={r.sku}
                              onChange={(e) => updateRowField(idx, 'sku', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={r.barcode}
                              onChange={(e) => updateRowField(idx, 'barcode', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              value={r.sellingPrice}
                              onChange={(e) => updateRowField(idx, 'sellingPrice', e.target.value)}
                            />
                          </td>
                          <td>
                            {r.error ? (
                              <span className="text-danger fw-semibold">{r.error}</span>
                            ) : (
                              <span className="text-success fw-semibold">Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
          <div className="modal-footer bg-light">
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={validRows.length === 0}
              onClick={handleConfirmImport}
            >
              Import {validRows.length} Valid Products
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
