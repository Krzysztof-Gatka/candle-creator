'use client';

import Image from 'next/image';
import type { Option } from '@/types';

interface Props {
  option: Option;
  selected: boolean;
  onSelect: (optionId: string) => void;
}

export default function OptionCard({ option, selected, onSelect }: Props) {
  return (
    <button
      onClick={() => onSelect(option.id)}
      className={`relative flex flex-col rounded-xl border-2 overflow-hidden text-left transition-all
        ${selected
          ? 'border-amber-500 shadow-lg scale-[1.02]'
          : 'border-gray-200 hover:border-amber-300 hover:shadow-md'
        }
      `}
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
        {selected && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-white text-xs font-bold">
            ✓
          </div>
        )}
      </div>
      <div className={`px-3 py-2 text-sm font-medium ${selected ? 'bg-amber-50 text-amber-800' : 'bg-white text-gray-800'}`}>
        {option.name}
      </div>
    </button>
  );
}
