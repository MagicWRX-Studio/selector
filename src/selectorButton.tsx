'use client';

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SelectorMode, SelectorOption } from './selectorTypes';

export type SelectorButtonProps = {
  options: SelectorOption[];
  valueId: string;
  onChange: (nextId: string) => void;
  mode?: SelectorMode;
  ariaLabel?: string;
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function SelectorButton({
  options,
  valueId,
  onChange,
  mode = 'stack',
  ariaLabel = 'Selector'
}: SelectorButtonProps) {
  const selectedIndex = Math.max(0, options.findIndex((o) => o.id === valueId));
  const selected = options[selectedIndex] || options[0];
  const ringColor = selected?.ringColor || '#3b82f6';
  const isSwitchLike = mode === 'switch' || mode === 'switch-snap' || mode === 'switch-snap-v2';
  const isSwitchSnap = mode === 'switch-snap';
  const isSwitchSnapV2 = mode === 'switch-snap-v2';
  const isAnySwitchSnap = isSwitchSnap || isSwitchSnapV2;

  const indicatorSize = isSwitchSnap ? 64 : 32;

  const [open, setOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<'hover' | 'manual'>('manual');
  const [hoveringButton, setHoveringButton] = useState(false);
  const [hoveringPicker, setHoveringPicker] = useState(false);

  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  // STACK state
  const [stackOffset, setStackOffset] = useState(0);
  const [stackIndex, setStackIndex] = useState(selectedIndex);
  const dragRef = useRef<{ active: boolean }>({ active: false });

  // CAROUSEL state
  const [carouselIndex, setCarouselIndex] = useState(selectedIndex);

  // SWITCH state
  const [switchActiveIndex, setSwitchActiveIndex] = useState(selectedIndex);
  const [switchOffset, setSwitchOffset] = useState(0);

  const openPicker = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      setAnchor({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
    setStackIndex(selectedIndex);
    setStackOffset(0);
    setCarouselIndex(selectedIndex);
    setSwitchActiveIndex(selectedIndex);
    setSwitchOffset(0);
    setOpen(true);
  };

  const commit = (nextIndex: number, opts?: { close?: boolean }) => {
    const idx = clamp(nextIndex, 0, options.length - 1);
    const next = options[idx];
    if (!next) return;
    onChange(next.id);
    if (opts?.close) setOpen(false);
    dragRef.current.active = false;
  };

  // Close on hover-out
  React.useEffect(() => {
    if (!open) return;
    if (pickerMode !== 'hover') return;
    if (dragRef.current.active) return;
    if (hoveringButton || hoveringPicker) return;

    const t = window.setTimeout(() => {
      setOpen(false);
      setStackOffset(0);
    }, 40);
    return () => window.clearTimeout(t);
  }, [open, pickerMode, hoveringButton, hoveringPicker]);

  // Track anchor while open (scroll/resize/layout)
  useLayoutEffect(() => {
    if (!open) return;

    let raf = 0;
    const update = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        raf = window.requestAnimationFrame(update);
        return;
      }
      setAnchor({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    };

    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open]);

  const stack = useMemo(() => {
    const RING = 32;
    const GAP = 6;
    const STEP = RING + GAP;

    const updateFromClientY = (clientY: number) => {
      if (!anchor) return;
      const dy = clientY - anchor.y;

      // Eased response so center is stable.
      const normalized = clamp(dy / (RING / 2), -1, 1);
      const eased = Math.sign(normalized) * (normalized * normalized);
      const rawOffset = -eased * STEP * 2.0;

      // Clamp stack translation to viewport
      const viewportH = window.innerHeight || 0;
      const margin = 8;
      const minOffset = -anchor.y + margin;
      const maxOffset = viewportH - anchor.y - RING - margin;
      const clampedOffset = clamp(rawOffset, minOffset, maxOffset);

      setStackOffset(clampedOffset);

      const steps = Math.round(dy / STEP);
      const next = clamp(selectedIndex + steps, 0, options.length - 1);
      setStackIndex(next);
    };

    const onMove = (clientY: number) => {
      updateFromClientY(clientY);
    };

    return { STEP, onMove };
  }, [anchor, options.length, selectedIndex]);

  const switchModel = useMemo(() => {
    // Switch mode: vertical navigation with opposite-direction row motion.
    // Switch-snap mode: same interaction, but bigger spacing + elastic snap feel + size ladder.
    const STEP = isAnySwitchSnap ? 72 : 28;

    const updateFromClientY = (clientY: number) => {
      if (!anchor) return;
      const dy = clientY - anchor.y; // +down

      // Compute steps and remainder for snap logic.
      const steps = Math.trunc(dy / STEP);
      const remainder = dy - steps * STEP;

      // Normalize remainder to [-1, 1] around the step center for elastic offset.
      const normalized = clamp(remainder / (STEP / 2), -1, 1);
      const eased = Math.sign(normalized) * (normalized * normalized);
      const rawOffset = -eased * STEP * (isSwitchSnap ? 1.0 : 0.9);

      // Compute the candidate index relative to the current active index.
      const candidate = clamp(switchActiveIndex + steps, 0, options.length - 1);

      // Snap: once we cross into a new candidate index, make it the new active
      // and reset the offset so the new capital replaces the previous button location.
      // This does NOT commit - user must release/click to commit (same as Switch mode).
      if (candidate !== switchActiveIndex) {
        setSwitchActiveIndex(candidate);
        setSwitchOffset(0);
        return;
      }

      setSwitchOffset(rawOffset);
    };

    return { STEP, onMove: updateFromClientY };
  }, [anchor, isSwitchSnap, options.length, switchActiveIndex]);

  const picker = open && anchor ? (
    <div
      className="fixed z-[9999]"
      style={{ left: `${anchor.x}px`, top: `${anchor.y}px`, transform: 'translate(-50%, -50%)' }}
      onMouseEnter={() => setHoveringPicker(true)}
      onMouseLeave={() => setHoveringPicker(false)}
      onMouseMove={(e) => {
        if (pickerMode !== 'hover') return;
        if (mode === 'stack') stack.onMove(e.clientY);
        if (mode === 'switch' || mode === 'switch-snap') switchModel.onMove(e.clientY);
      }}
    >
      {mode === 'stack' ? (
        <div className="relative h-8 w-8" style={{ width: 32, height: 32 }}>
          {options.map((o, idx) => {
            const offset = (idx - selectedIndex) * stack.STEP;
            const isSelected = idx === stackIndex;
            const color = o.ringColor || '#3b82f6';
            return (
              <button
                key={o.id}
                type="button"
                className="absolute inset-0 h-8 w-8 rounded-full"
                style={{
                  width: 32,
                  height: 32,
                  transform: `translateY(${offset + stackOffset}px)`,
                  border: `2px solid ${color}`,
                  backgroundColor: 'transparent',
                  boxShadow: isSelected ? `0 0 18px ${color}` : undefined
                }}
                title={o.label}
                aria-label={o.label}
                onClick={() => commit(idx, { close: pickerMode === 'manual' })}
                onPointerDown={(e) => e.stopPropagation()}
              />
            );
          })}
        </div>
      ) : mode === 'switch' || mode === 'switch-snap' || mode === 'switch-snap-v2' ? (
        <div className="relative" style={{ width: isAnySwitchSnap ? 140 : 44, height: isSwitchSnapV2 ? 380 : 160 }}>
          {/* Center line (Indicator) sits at the portal anchor */}
          <div className="absolute left-1/2 top-1/2" style={{ transform: 'translate(-50%, -50%)' }}>
            <div className="h-[1px] bg-black/15" style={{ width: isSwitchSnap ? 80 : 40 }} />
          </div>

          {/* Letters stack: only rendered while open (hover/click) */}
          <div
            className="absolute left-1/2 top-1/2 flex flex-col items-center"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            {options.map((o, idx) => {
              const offset = (idx - switchActiveIndex) * switchModel.STEP;
              const isCenter = idx === switchActiveIndex;
              const label = isCenter ? o.label.toUpperCase() : o.label.toLowerCase();

              // Hide far-away letters to keep it compact (like your a..g example)
              const distance = Math.abs(idx - switchActiveIndex);
              if (distance > 3) return null;

              // Size ladder:
              // center = 100%
              // neighbors = 75%
              // others = 50%
              const scale = distance === 0 ? 1 : distance === 1 ? 0.75 : 0.5;
              const baseFont = isAnySwitchSnap ? 32 : 20;

              // ring color and sizes for V2
              const ringColor = o.ringColor || (isSwitchSnapV2 ? '#3b82f6' : undefined);
              const ringSize = isSwitchSnapV2 ? 64 : undefined;
              const ringBorder = isSwitchSnapV2 ? 3 : 0;

              return (
                <button
                  key={o.id}
                  type="button"
                  className="absolute left-1/2 font-semibold"
                  style={{
                    transform: `translate(-50%, -50%) translateY(${offset + switchOffset}px) scale(${scale})`,
                    fontSize: baseFont,
                    opacity: isCenter ? 1 : 0.9,
                    lineHeight: 1,
                    color: 'black',
                    padding: isAnySwitchSnap ? (isSwitchSnapV2 ? 12 : 8) : 6,
                    borderRadius: isAnySwitchSnap ? (isSwitchSnapV2 ? '9999px' : 8) : 8,
                    background: isSwitchSnapV2 ? 'white' : 'transparent',
                    width: isSwitchSnapV2 ? ringSize : undefined,
                    height: isSwitchSnapV2 ? ringSize : undefined,
                    display: isSwitchSnapV2 ? 'grid' : undefined,
                    placeItems: isSwitchSnapV2 ? 'center' : undefined,
                    border: ringBorder ? `${ringBorder}px solid ${ringColor}` : undefined,
                    boxShadow: isSwitchSnapV2 && isCenter ? `0 6px 20px ${ringColor}33` : undefined
                  }}
                  onMouseEnter={() => setHoveringPicker(true)}
                  aria-label={o.label}
                  title={o.label}
                  onClick={() => commit(idx, { close: pickerMode === 'manual' })}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 select-none">
          <button
            type="button"
            className="h-8 w-8 rounded-full border border-gray-300/30 text-xs"
            style={{ width: 32, height: 32 }}
            aria-label="Previous"
            onClick={() => {
              const next = clamp(carouselIndex - 1, 0, options.length - 1);
              setCarouselIndex(next);
              commit(next, { close: false });
            }}
          >
            ‹
          </button>

          <div className="relative overflow-hidden" style={{ width: 220, height: 64 }}>
            <div
              className="absolute left-1/2 top-1/2 flex items-center"
              style={{
                transform: `translate(-50%, -50%) translateX(${-carouselIndex * 70}px)`,
                transition: 'transform 180ms ease-out'
              }}
            >
              {options.map((o, idx) => {
                const d = Math.abs(idx - carouselIndex);
                const scale = d === 0 ? 1 : d === 1 ? 0.9 : 0.8;
                const opacity = d === 0 ? 1 : d === 1 ? 0.95 : 0.75;
                const color = o.ringColor || '#3b82f6';
                return (
                  <button
                    key={o.id}
                    type="button"
                    className="mx-2 h-12 w-12 rounded-full"
                    style={{
                      width: 48,
                      height: 48,
                      transform: `scale(${scale})`,
                      opacity,
                      border: `2px solid ${color}`,
                      backgroundColor: 'transparent',
                      transition: 'transform 180ms ease-out, opacity 180ms ease-out'
                    }}
                    title={o.label}
                    aria-label={o.label}
                    onClick={() => {
                      setCarouselIndex(idx);
                      commit(idx, { close: pickerMode === 'manual' });
                    }}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="h-8 w-8 rounded-full border border-gray-300/30 text-xs"
            style={{ width: 32, height: 32 }}
            aria-label="Next"
            onClick={() => {
              const next = clamp(carouselIndex + 1, 0, options.length - 1);
              setCarouselIndex(next);
              commit(next, { close: false });
            }}
          >
            ›
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="h-8 w-8 rounded-full flex items-center justify-center text-[10px] font-bold uppercase border-2"
        style={{
          width: indicatorSize,
          height: indicatorSize,
          borderColor: ringColor,
          backgroundColor: 'rgba(255,255,255,0.1)',
          color: ringColor,
          fontSize: isSwitchSnap ? 32 : undefined,
          lineHeight: 1
        }}
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={() => {
          setPickerMode('manual');
          setOpen((v) => {
            const next = !v;
            if (next) openPicker();
            return next;
          });
        }}
        onMouseEnter={() => {
          setPickerMode('hover');
          if (!open) openPicker();
          setOpen(true);
          setHoveringButton(true);
        }}
        onMouseLeave={() => setHoveringButton(false)}
        onMouseMove={(e) => {
          if (!open) return;
          if (pickerMode !== 'hover') return;
          if (mode === 'stack') stack.onMove(e.clientY);
          if (mode === 'switch' || mode === 'switch-snap') switchModel.onMove(e.clientY);
        }}
        onPointerDown={(e) => {
          setPickerMode(e.pointerType === 'mouse' ? 'hover' : 'manual');
          openPicker();
          dragRef.current.active = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!open) return;
          if (!dragRef.current.active) return;
          if (mode === 'stack') stack.onMove(e.clientY);
          if (mode === 'switch' || mode === 'switch-snap') switchModel.onMove(e.clientY);
        }}
        onPointerUp={() => {
          if (!open) return;
          if (mode === 'carousel') {
            if (pickerMode === 'manual') setOpen(false);
            return;
          }

          if (mode === 'stack') {
            commit(stackIndex, { close: pickerMode === 'manual' });
            if (pickerMode === 'manual') setStackOffset(0);
            return;
          }

          if (mode === 'switch' || mode === 'switch-snap') {
            commit(switchActiveIndex, { close: pickerMode === 'manual' });
            setSwitchOffset(0);
            return;
          }
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
          setOpen(false);
          setStackOffset(0);
          setSwitchOffset(0);
        }}
      >
        {isSwitchLike
          ? (selected?.label || '').toUpperCase()
          : selected?.label?.toLowerCase() === 'relaxed'
            ? 'set'
            : ''}
      </button>

      {open && anchor ? createPortal(picker, document.body) : null}
    </>
  );
}
