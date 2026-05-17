'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Option } from '@/types';

interface Props {
  option: Option;
  selected: boolean;
  disabled?: boolean;
  blockedBy?: string[];
  onSelect: (optionId: string) => void;
}

export default function OptionCard({
  option,
  selected,
  disabled = false,
  blockedBy = [],
  onSelect,
}: Props) {
  const [pinned, setPinned] = useState(false);

  function handleClick() {
    if (disabled) {
      setPinned((p) => !p);
    } else {
      onSelect(option.id);
    }
  }

  function handleClose(e: React.MouseEvent) {
    e.stopPropagation();
    setPinned(false);
  }

  const cardClasses = disabled
    ? 'border-gray-200 opacity-40 cursor-not-allowed'
    : selected
    ? 'border-amber-500 shadow-lg scale-[1.02]'
    : 'border-gray-200 hover:border-amber-300 hover:shadow-md';

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={handleClick}
        onFocus={() => disabled && setPinned(true)}
        aria-disabled={disabled || undefined}
        className={`relative w-full flex flex-col rounded-xl border-2 overflow-hidden text-left transition-all ${cardClasses}`}
      >
        <div className="relative w-full aspect-square bg-gray-100">
          {option.image_url ? (
            <Image
              src={option.image_url}
              alt={option.name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300 text-4xl">
              ◻
            </div>
          )}
          {selected && !disabled && (
            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-white text-xs font-bold">
              ✓
            </div>
          )}
        </div>
        <div
          className={`px-3 py-2 text-sm font-medium ${
            disabled
              ? 'bg-white text-gray-500'
              : selected
              ? 'bg-amber-50 text-amber-800'
              : 'bg-white text-gray-800'
          }`}
        >
          {option.name}
        </div>
      </button>

      {disabled && blockedBy.length > 0 && (
        <div
          role="tooltip"
          className={`absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-amber-200 rounded-lg shadow-lg px-3 py-2 text-xs text-gray-700 ${
            pinned ? 'block' : 'hidden group-hover:block'
          }`}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className={`absolute top-1 right-1 w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-700 ${
              pinned ? 'block' : 'hidden'
            }`}
          >
            ×
          </button>
          <p className="font-semibold text-amber-700 mb-1 pr-4">Blocked by:</p>
          <ul className="space-y-0.5">
            {blockedBy.map((name, i) => (
              <li key={`${name}-${i}`}>· {name}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
