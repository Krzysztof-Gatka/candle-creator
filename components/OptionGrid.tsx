'use client';

import OptionCard from './OptionCard';
import type { OptionStatus } from '@/lib/compatibility';

interface Props {
  items: OptionStatus[];
  selectedOptionId: string | undefined;
  onSelect: (optionId: string) => void;
}

export default function OptionGrid({ items, selectedOptionId, onSelect }: Props) {
  if (items.length === 0) {
    return (
      <p className="text-center text-gray-400 py-12">
        No options available for this step.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map(({ option, disabled, blockedBy }) => (
        <OptionCard
          key={option.id}
          option={option}
          selected={option.id === selectedOptionId}
          disabled={disabled}
          blockedBy={blockedBy}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
