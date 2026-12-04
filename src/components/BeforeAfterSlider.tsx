import React, { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Before: Legacy Tangled Closet',
  afterLabel = 'After: Twin Technologies Certified Rack',
}) => {
  const [position, setPosition] = useState(52);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, Math.round(pct))));
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) {
            updateFromClientX(e.clientX);
          }
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-white/[0.1] bg-[#07090D] select-none cursor-ew-resize touch-none shadow-2xl"
      >
        {/* After Image (Full Background) */}
        <img
          src={afterSrc}
          alt={afterLabel}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />

        {/* Before Image (Clipped to left percentage) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            className="absolute inset-0 w-full h-full object-cover"
            draggable={false}
          />
        </div>

        {/* Labels */}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/75 backdrop-blur-sm border border-rose-500/30 text-xs font-mono text-rose-200 pointer-events-none">
          {beforeLabel}
        </div>
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/75 backdrop-blur-sm border border-[#00A3FF]/40 text-xs font-mono text-[#7DD3FC] pointer-events-none">
          {afterLabel}
        </div>

        {/* Vertical Split Line & Handle */}
        <div
          className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_16px_rgba(0,163,255,0.9)] pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0F131A] border-2 border-[#00A3FF] shadow-[0_0_20px_rgba(0,112,243,0.6)] flex items-center justify-center text-white">
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Accessible Slider & Quick Compare Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <span className="text-xs font-mono text-[#94A3B8] whitespace-nowrap">Compare</span>
          <input
            type="range"
            min={4}
            max={96}
            value={position}
            onChange={(e) => setPosition(Number(e.target.value))}
            aria-label="Slide to compare before and after server rack installation"
            className="w-full accent-[#0070F3] cursor-pointer"
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <button
            type="button"
            onClick={() => setPosition(92)}
            className="px-2.5 py-1 rounded border border-white/[0.08] bg-[#0F131A] hover:bg-[#161C26] text-[#CBD5E1] transition-colors"
          >
            View Before
          </button>
          <button
            type="button"
            onClick={() => setPosition(50)}
            className="px-2.5 py-1 rounded border border-white/[0.08] bg-[#0F131A] hover:bg-[#161C26] text-[#CBD5E1] transition-colors"
          >
            50/50
          </button>
          <button
            type="button"
            onClick={() => setPosition(8)}
            className="px-2.5 py-1 rounded border border-[#0070F3]/40 bg-[#0070F3]/15 hover:bg-[#0070F3]/25 text-[#7DD3FC] transition-colors"
          >
            View After
          </button>
        </div>
      </div>
    </div>
  );
};
