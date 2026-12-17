interface BarcodePreviewProps {
  code: string;
  productName?: string;
  sellingPrice?: number;
  compact?: boolean;
}

export function BarcodePreview({
  code,
  productName,
  sellingPrice,
  compact = false,
}: BarcodePreviewProps) {
  if (!code.trim()) {
    return (
      <div className="border rounded p-3 text-center text-secondary bg-light small">
        <i className="bi bi-upc me-1" />
        No barcode assigned
      </div>
    );
  }

  // Deterministic bar widths from character codes for crisp SVG preview
  const bars: number[] = [];
  for (let i = 0; i < code.length; i++) {
    const charCode = code.charCodeAt(i);
    bars.push((charCode % 3) + 1, ((charCode >> 2) % 2) + 1, ((charCode >> 4) % 3) + 1);
  }

  const totalUnits = bars.reduce((sum, w) => sum + w + 1, 4);
  let xPos = 2;

  return (
    <div
      className={`border rounded bg-white text-center ${compact ? 'p-2' : 'p-3'}`}
      style={{ display: 'inline-block', minWidth: compact ? '160px' : '210px' }}
    >
      {productName && (
        <div className="fw-semibold text-dark text-truncate small mb-1" style={{ maxWidth: 200 }}>
          {productName}
        </div>
      )}
      <svg
        viewBox={`0 0 ${totalUnits} ${compact ? 34 : 46}`}
        style={{ width: '100%', height: compact ? '34px' : '46px', display: 'block' }}
        aria-label={`Barcode ${code}`}
      >
        {bars.map((width, idx) => {
          const rectX = xPos;
          xPos += width + 1;
          return (
            <rect
              key={idx}
              x={rectX}
              y={0}
              width={width}
              height={compact ? 34 : 46}
              fill="#111827"
            />
          );
        })}
      </svg>
      <div className="font-monospace small fw-semibold text-dark mt-1">{code}</div>
      {typeof sellingPrice === 'number' && (
        <div className="fw-bold text-primary small">MRP / Price: ₹{sellingPrice.toFixed(2)}</div>
      )}
    </div>
  );
}
