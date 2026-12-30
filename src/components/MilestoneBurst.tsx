import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

interface MilestoneBurstProps {
  triggerKey: number;
  label?: string;
}

const PARTICLES: { bx: string; by: string; color: string; size: string; round: boolean }[] = [
  { bx: '-72px', by: '-44px', color: '#58CC02', size: '10px', round: true },
  { bx: '-42px', by: '-68px', color: '#FF9600', size: '9px', round: false },
  { bx: '-8px', by: '-78px', color: '#1CB0F6', size: '8px', round: true },
  { bx: '32px', by: '-70px', color: '#58CC02', size: '9px', round: false },
  { bx: '68px', by: '-48px', color: '#FF9600', size: '10px', round: true },
  { bx: '84px', by: '-6px', color: '#1CB0F6', size: '8px', round: true },
  { bx: '62px', by: '40px', color: '#FF4B4B', size: '7px', round: false },
  { bx: '-64px', by: '36px', color: '#FF9600', size: '7px', round: true },
  { bx: '-86px', by: '-4px', color: '#1CB0F6', size: '8px', round: false },
  { bx: '18px', by: '50px', color: '#58CC02', size: '8px', round: true },
];

export default function MilestoneBurst({ triggerKey, label }: MilestoneBurstProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 1150);
    return () => window.clearTimeout(t);
  }, [triggerKey]);

  if (!visible) return null;

  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
    >
      <div className="relative">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="burst-dot absolute left-1/2 top-1/2"
            style={
              {
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                borderRadius: p.round ? '9999px' : '3px',
                '--bx': p.bx,
                '--by': p.by,
              } as CSSProperties
            }
          />
        ))}
        {label && (
          <div className="celebrate-pop px-5 py-2 rounded-2xl bg-[#1A222D] text-white text-sm font-bold shadow-xl whitespace-nowrap">
            {label}
          </div>
        )}
      </div>
    </div>
  );
}
