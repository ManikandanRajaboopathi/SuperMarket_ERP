import { MouseEvent, ReactNode, useState } from 'react';
import { Check } from 'lucide-react';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface ActionTriggerButtonProps {
  label: string;
  icon: ReactNode;
  variant?: 'primary' | 'outline';
  onTrigger: () => void;
}

export function ActionTriggerButton({
  label,
  icon,
  variant = 'outline',
  onTrigger,
}: ActionTriggerButtonProps) {
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    const id = Date.now();
    setRipples((prev) => [...prev, { id, x, y, size }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 600);

    if (phase !== 'idle') return;
    setPhase('running');

    setTimeout(() => {
      onTrigger();
      setPhase('done');
      setTimeout(() => {
        setPhase('idle');
      }, 900);
    }, 350);
  };

  const baseClass =
    variant === 'primary'
      ? 'btn btn-primary btn-sm bis-ai-btn'
      : 'btn btn-outline-secondary btn-sm bis-ai-btn-outline';

  return (
    <button
      type="button"
      className={baseClass}
      onClick={handleClick}
      disabled={phase === 'running'}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="bis-ripple"
          style={{ width: r.size, height: r.size, left: r.x, top: r.y }}
        />
      ))}
      {phase === 'idle' && (
        <span className="d-inline-flex align-items-center gap-1">
          {icon}
          <span>{label}</span>
        </span>
      )}
      {phase === 'running' && (
        <span className="d-inline-flex align-items-center gap-1">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          <span>Working...</span>
        </span>
      )}
      {phase === 'done' && (
        <span className="d-inline-flex align-items-center gap-1">
          <Check size={15} strokeWidth={2.2} />
          <span>Done</span>
        </span>
      )}
    </button>
  );
}
