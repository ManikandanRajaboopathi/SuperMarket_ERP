import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { BarcodePreview } from '../../components/common/BarcodePreview';
import { CustomSelect } from '../../components/common/CustomSelect';
import { generateBarcodeNumber, generateSku } from '../../services/productService';
import { Product, ProductCategory, ProductUnit, TaxType } from '../../types/product';

interface ProductFormModalProps {
  show: boolean;
  editingProduct: Product | null;
  categories: ProductCategory[];
  products: Product[];
  onClose: () => void;
  onSave: (product: Omit<Product, 'id' | 'createdAt'>, addAnother: boolean) => void;
}

const UNITS: ProductUnit[] = ['Piece', 'Kg', 'Gram', 'Litre', 'Packet', 'Box'];
const GST_RATES = [0, 5, 12, 18, 28];

export function ProductFormModal({
  show,
  editingProduct,
  categories,
  products,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [image, setImage] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('Piece');
  const [barcode, setBarcode] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [gstRate, setGstRate] = useState(5);
  const [taxType, setTaxType] = useState<TaxType>('Inclusive');
  const [minStockLevel, setMinStockLevel] = useState('10');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setName('');
    setSku('');
    setCategoryId(categories[0]?.id || '');
    setBrand('');
    setImage('');
    setUnit('Piece');
    setBarcode('');
    setPurchasePrice('');
    setSellingPrice('');
    setMrp('');
    setGstRate(5);
    setTaxType('Inclusive');
    setMinStockLevel('10');
    setErrors({});
  };

  useEffect(() => {
    if (!show) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [show]);

  useEffect(() => {
    if (!show) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setSku(editingProduct.sku);
      setCategoryId(editingProduct.categoryId);
      setBrand(editingProduct.brand || '');
      setImage(editingProduct.image || '');
      setUnit(editingProduct.unit);
      setBarcode(editingProduct.barcode);
      setPurchasePrice(String(editingProduct.purchasePrice));
      setSellingPrice(String(editingProduct.sellingPrice));
      setMrp(String(editingProduct.mrp));
      setGstRate(editingProduct.gstRate);
      setTaxType(editingProduct.taxType);
      setMinStockLevel(String(editingProduct.minStockLevel));
      setErrors({});
    } else {
      resetForm();
    }
  }, [show, editingProduct, categories]);

  if (!show) return null;

  const handleImageFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleImageFile(e.dataTransfer.files?.[0]);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleImageFile(e.target.files?.[0]);
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Product Name is required.';
    if (!sku.trim()) nextErrors.sku = 'SKU Code is required.';
    if (!categoryId) nextErrors.categoryId = 'Please select a category.';
    if (!sellingPrice || Number(sellingPrice) <= 0) {
      nextErrors.sellingPrice = 'Enter a valid selling price.';
    }
    const trimmedBarcode = barcode.trim();
    if (trimmedBarcode) {
      const duplicate = products.some(
        (p) =>
          p.id !== editingProduct?.id &&
          p.barcode.trim() &&
          p.barcode.trim().toLowerCase() === trimmedBarcode.toLowerCase()
      );
      if (duplicate) nextErrors.barcode = 'Barcode already assigned to another product.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent, addAnother: boolean) => {
    e.preventDefault();
    if (!validate()) return;

    onSave(
      {
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        barcode: barcode.trim(),
        categoryId,
        brand: brand.trim(),
        image: image.trim(),
        unit,
        purchasePrice: Number(purchasePrice) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        mrp: Number(mrp) || Number(sellingPrice) || 0,
        gstRate,
        taxType,
        minStockLevel: Number(minStockLevel) || 0,
        active: editingProduct ? editingProduct.active : true,
      },
      addAnother
    );

    if (addAnother) {
      resetForm();
    }
  };

  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16 }}>
          <div className="modal-header bg-white border-bottom py-3 px-4 d-flex align-items-center">
            <h5 className="modal-title fw-bold mb-0 d-flex align-items-center gap-2" style={{ color: '#02311F' }}>
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-2 text-white"
                style={{
                  width: 34,
                  height: 34,
                  background: 'radial-gradient(ellipse at center, #0e8a53 0%, #055c35 100%)',
                  boxShadow: '0 2px 6px rgba(5, 92, 53, 0.25)',
                }}
              >
                <i className="bi bi-box-seam-fill fs-5" />
              </span>
              <span>{editingProduct ? 'Edit Product' : 'Add New Product'}</span>
            </h5>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="btn btn-sm d-inline-flex align-items-center justify-content-center p-0 ms-auto bis-modal-close-btn"
            >
              <i className="bi bi-x-lg" style={{ fontSize: '0.75rem' }} />
            </button>
          </div>

          <form onSubmit={(e) => handleSubmit(e, false)} noValidate className="d-flex flex-column overflow-hidden">
            <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
              {/* 1. Basic Information */}
              <div className="p-3 bg-light rounded border mb-3">
                <h6 className="fw-bold mb-3 text-dark">1. Basic Information</h6>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fw-medium">
                      Product Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                      placeholder="e.g., Ponni Boiled Rice 5kg"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fw-medium">
                      SKU Code <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <input
                        type="text"
                        className={`form-control ${errors.sku ? 'is-invalid' : ''}`}
                        placeholder="e.g., YSS-RIC-001"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setSku(generateSku(name))}
                      >
                        Auto-Generate
                      </button>
                      {errors.sku && <div className="invalid-feedback">{errors.sku}</div>}
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">
                      Product Category <span className="text-danger">*</span>
                    </label>
                    <CustomSelect
                      value={categoryId}
                      onChange={(val) => setCategoryId(val)}
                      options={[
                        { value: '', label: 'Select Category' },
                        ...categories.map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                    {errors.categoryId && (
                      <div className="text-danger small mt-1">{errors.categoryId}</div>
                    )}
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Unit</label>
                    <CustomSelect
                      value={unit}
                      onChange={(val) => setUnit(val as ProductUnit)}
                      options={UNITS.map((u) => ({ value: u, label: u }))}
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Brand (Optional)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Aavin, Britannia"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                    />
                  </div>

                  <div className="col-12">
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <label className="form-label fw-medium mb-0">Product Image (Optional)</label>
                      <button
                        type="button"
                        className="btn btn-sm bis-ai-btn-outline"
                        onClick={() => cameraInputRef.current?.click()}
                      >
                        <i className="bi bi-camera me-1" />
                        Take Photo
                      </button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="d-none"
                      onChange={handleFileChange}
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="d-none"
                      onChange={handleFileChange}
                    />
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`rounded-3 p-3 d-flex align-items-center justify-content-between gap-3 bis-dropzone ${
                        isDragging ? 'is-dragging' : ''
                      }`}
                    >
                      {image ? (
                        <div className="d-flex align-items-center gap-3 w-100">
                          <img
                            src={image}
                            alt="Preview"
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: 'contain',
                              backgroundColor: '#f5f6f8',
                              padding: 4,
                              borderRadius: 6,
                            }}
                          />
                          <div className="flex-grow-1 small">
                            <div className="fw-semibold text-dark">Image ready</div>
                            <div className="text-secondary">Click or drop another image to replace</div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm bis-table-action-btn bis-table-action-danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              setImage('');
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="d-flex align-items-center gap-3 w-100">
                          <span
                            className="d-inline-flex align-items-center justify-content-center rounded-2 bis-dropzone-icon"
                            style={{
                              width: 42,
                              height: 42,
                              backgroundColor: '#f5f6f8',
                              color: '#02311f',
                            }}
                          >
                            <i className="bi bi-cloud-arrow-up fs-5" />
                          </span>
                          <div className="small">
                            <div className="fw-semibold text-dark">
                              Drag &amp; drop product image here, or{' '}
                              <span style={{ color: '#0e8a53' }}>browse</span>
                            </div>
                            <div className="text-secondary">PNG, JPG, WEBP supported</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Barcode Information */}
              <div className="p-3 bg-light rounded border mb-3">
                <h6 className="fw-bold mb-3 text-dark">2. Barcode Information</h6>
                <div className="row g-3 align-items-center">
                  <div className="col-12 col-md-7">
                    <label className="form-label fw-medium">Barcode Number</label>
                    <div className="input-group mb-2">
                      <input
                        ref={barcodeInputRef}
                        type="text"
                        className={`form-control font-monospace ${errors.barcode ? 'is-invalid' : ''}`}
                        placeholder="Scan or enter barcode number"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => barcodeInputRef.current?.focus()}
                      >
                        <i className="bi bi-upc-scan me-1" />
                        Scan
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setBarcode(generateBarcodeNumber())}
                      >
                        Generate
                      </button>
                    </div>
                    {errors.barcode && <div className="invalid-feedback d-block">{errors.barcode}</div>}
                    <div className="form-text mt-0">Optional — leave blank if the product has no barcode.</div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-dark"
                      disabled={!barcode.trim()}
                      onClick={() => window.print()}
                    >
                      <i className="bi bi-printer me-1" />
                      Print Barcode Label
                    </button>
                  </div>

                  <div className="col-12 col-md-5 text-md-end">
                    <BarcodePreview
                      code={barcode}
                      productName={name || undefined}
                      sellingPrice={sellingPrice ? Number(sellingPrice) : undefined}
                      compact
                    />
                  </div>
                </div>
              </div>

              {/* 3. Pricing & Tax Information */}
              <div className="p-3 bg-light rounded border mb-3">
                <h6 className="fw-bold mb-3 text-dark">3. Pricing &amp; Tax Information</h6>
                <div className="row g-3">
                  <div className="col-6 col-md-3">
                    <label className="form-label fw-medium">Purchase Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                    />
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label fw-medium">
                      Selling Price (₹) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={`form-control ${errors.sellingPrice ? 'is-invalid' : ''}`}
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                    />
                    {errors.sellingPrice && (
                      <div className="invalid-feedback">{errors.sellingPrice}</div>
                    )}
                  </div>
                  <div className="col-6 col-md-2">
                    <label className="form-label fw-medium">MRP (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={mrp}
                      onChange={(e) => setMrp(e.target.value)}
                    />
                  </div>
                  <div className="col-6 col-md-2">
                    <label className="form-label fw-medium">GST Rate</label>
                    <CustomSelect
                      value={String(gstRate)}
                      onChange={(val) => setGstRate(Number(val))}
                      options={GST_RATES.map((rate) => ({ value: String(rate), label: `${rate}%` }))}
                    />
                  </div>
                  <div className="col-12 col-md-2">
                    <label className="form-label fw-medium">Tax Type</label>
                    <CustomSelect
                      value={taxType}
                      onChange={(val) => setTaxType(val as TaxType)}
                      options={[
                        { value: 'Inclusive', label: 'Inclusive' },
                        { value: 'Exclusive', label: 'Exclusive' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* 4. Stock Alert Settings */}
              <div className="p-3 bg-light rounded border">
                <h6 className="fw-bold mb-3 text-dark">4. Stock Alert Settings</h6>
                <div className="row g-3">
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-medium">Minimum Stock Level</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={minStockLevel}
                      onChange={(e) => setMinStockLevel(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer bg-light py-2">
              <button
                type="button"
                className="btn btn-sm bis-ai-btn-outline"
                style={{ fontSize: '0.8125rem' }}
                onClick={onClose}
              >
                Cancel
              </button>
              {!editingProduct && (
                <button
                  type="button"
                  className="btn btn-sm bis-ai-btn"
                  style={{
                    fontSize: '0.8125rem',
                    background: 'radial-gradient(ellipse at center, #f8aa25 0%, #c78005 100%)',
                    border: 0,
                    color: '#ffffff',
                  }}
                  onClick={(e) => handleSubmit(e, true)}
                >
                  Save &amp; Add Another
                </button>
              )}
              <button
                type="submit"
                className="btn btn-sm btn-primary bis-ai-btn"
                style={{ fontSize: '0.8125rem' }}
              >
                <i className="bi bi-check-lg me-1" />
                Save Product
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
