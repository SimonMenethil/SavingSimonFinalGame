import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number) => void;
  compact?: boolean;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, compact = false }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePointerRef = useRef<number | null>(null);
  const maxRadius = compact ? 22 : 24;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    const nx = dx / maxRadius;
    const ny = dy / maxRadius;
    if (Math.hypot(nx, ny) < 0.08) {
      onMove(0, 0);
    } else {
      onMove(nx, ny);
    }
  };

  const resetStick = () => {
    activePointerRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Виртуальный джойстик"
      data-testid="virtual-joystick"
      onPointerDown={(e) => {
        e.preventDefault();
        activePointerRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerRef.current !== e.pointerId) return;
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerRef.current !== e.pointerId) return;
        resetStick();
      }}
      className={`relative rounded-full border-2 shadow-inner flex items-center justify-center touch-none select-none shrink-0 cursor-grab active:cursor-grabbing ${
        compact
          ? 'w-[74px] h-[74px] bg-[#3a221d]/80 backdrop-blur-sm border-[#e3cbb3]/70 shadow-lg'
          : 'w-[78px] h-[78px] bg-[#4f322c]/95 border-[#e3cbb3]/65'
      }`}
    >
      {/* Subtle cross guide */}
      <div className="absolute w-10 h-0.5 bg-[#e3cbb3]/20 rounded-full pointer-events-none" />
      <div className="absolute h-10 w-0.5 bg-[#e3cbb3]/20 rounded-full pointer-events-none" />
      {/* Draggable knob */}
      <div
        className={`${
          compact ? 'w-7 h-7' : 'w-8 h-8'
        } rounded-full bg-gradient-to-b from-[#ffd37d] to-[#e69b35] border-2 border-[#fffaf2] shadow-md pointer-events-none transition-transform duration-75`}
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
};
