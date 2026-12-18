import { useEffect, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
}

export function CustomSelect({ value, options, onChange, className = '' }: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedLabel = options.find((o) => o.value === value)?.label || options[0]?.label || '';

  return (
    <div ref={containerRef} className={`position-relative ${className}`}>
      <button
        type="button"
        className={`form-select form-select-sm text-start d-flex align-items-center justify-content-between ${
          open ? 'border-dark' : ''
        }`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="text-truncate">{selectedLabel}</span>
      </button>

      {open && (
        <ul
          className="dropdown-menu show w-100 mt-1 p-1 shadow-sm"
          style={{ maxHeight: 240, overflowY: 'auto', zIndex: 1050 }}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  className={`dropdown-item rounded-1 small bis-select-item ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  {opt.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
