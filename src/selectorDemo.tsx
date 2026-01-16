'use client';

import React, { useMemo, useState } from 'react';
import { SelectorButton } from './selectorButton';
import type { SelectorOption } from './selectorTypes';

export function SelectorDemo() {
  const options = useMemo<SelectorOption[]>(
    () => [
      { id: 'relaxed', label: 'Relaxed', ringColor: '#3b82f6' },
      { id: 'focused', label: 'Focused', ringColor: '#22c55e' },
      { id: 'social', label: 'Social', ringColor: '#a855f7' },
      { id: 'busy', label: 'Busy', ringColor: '#f97316' },
      { id: 'offline', label: 'Offline', ringColor: '#9ca3af' }
    ],
    []
  );

  const [valueStack, setValueStack] = useState(options[0].id);
  const [valueCarousel, setValueCarousel] = useState(options[0].id);

  const letterOptions = useMemo<SelectorOption[]>(
    () => [
      { id: 'a', label: 'a' },
      { id: 'b', label: 'b' },
      { id: 'c', label: 'c' },
      { id: 'd', label: 'd' },
      { id: 'e', label: 'e' },
      { id: 'f', label: 'f' },
      { id: 'g', label: 'g' }
    ],
    []
  );

  const letterOptionsV2 = useMemo<SelectorOption[]>(
    () => [
      { id: 'a', label: 'a', ringColor: '#ef4444' },
      { id: 'b', label: 'b', ringColor: '#f97316' },
      { id: 'c', label: 'c', ringColor: '#f59e0b' },
      { id: 'd', label: 'd', ringColor: '#22c55e' },
      { id: 'e', label: 'e', ringColor: '#3b82f6' },
      { id: 'f', label: 'f', ringColor: '#8b5cf6' },
      { id: 'g', label: 'g', ringColor: '#ec4899' }
    ],
    []
  );
  const [valueSwitch, setValueSwitch] = useState('d');
  const [valueSwitchSnap, setValueSwitchSnap] = useState('d');
  const [valueSwitchSnapV2, setValueSwitchSnapV2] = useState('d');

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Selector</h1>
        <p className="text-sm text-gray-500">
          Reference sandbox for the MXN Selector / Vibe Selector (Indicator replacement).
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Stack mode (ring stack)</h2>
        <div className="flex items-center gap-4">
          <SelectorButton options={options} valueId={valueStack} onChange={setValueStack} mode="stack" ariaLabel="Vibe Selector (stack)" />
          <div className="text-sm text-gray-600">Selected: {valueStack}</div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Carousel mode (gallery-style)</h2>
        <div className="flex items-center gap-4">
          <SelectorButton options={options} valueId={valueCarousel} onChange={setValueCarousel} mode="carousel" ariaLabel="Vibe Selector (carousel)" />
          <div className="text-sm text-gray-600">Selected: {valueCarousel}</div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Switch mode (letter stack)</h2>
        <div className="flex items-center gap-4">
          <SelectorButton
            options={letterOptions}
            valueId={valueSwitch}
            onChange={setValueSwitch}
            mode="switch"
            ariaLabel="Switch Mode (letters)"
          />
          <div className="text-sm text-gray-600">Selected: {valueSwitch}</div>
        </div>
        <p className="text-sm text-gray-500">
          Hover the capital letter to reveal neighbors. Slide up/down to switch which letter becomes the capital button.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Switch Snap mode</h2>
        <div className="flex items-center gap-4">
          <SelectorButton
            mode="switch-snap"
            ariaLabel="Switch Snap"
            options={letterOptions}
            valueId={valueSwitchSnap}
            onChange={setValueSwitchSnap}
          />
          <div className="text-sm text-gray-600">Selected: {valueSwitchSnap}</div>
        </div>
        <p className="text-sm text-gray-500">Bigger button + wider spacing. Slide to preview, release to commit. Size ladder: 50% / 75% / 100%.</p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Switch Snap mode V2 (Colored Rings)</h2>
        <div className="flex items-center gap-4">
          <SelectorButton
            mode="switch-snap-v2"
            ariaLabel="Switch Snap V2"
            options={letterOptionsV2}
            valueId={valueSwitchSnapV2}
            onChange={setValueSwitchSnapV2}
          />
          <div className="text-sm text-gray-600">Selected: {valueSwitchSnapV2}</div>
        </div>
        <p className="text-sm text-gray-500">Same interaction as Switch Snap, with colorful rings around each letter and a stronger visual center emphasis.</p>
      </div>
    </div>
  );
}
