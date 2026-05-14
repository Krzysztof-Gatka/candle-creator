'use client';

import type { Option } from '@/types';
import OptionCard from './OptionCard';

interface Props {
  options: Option[];
  selectedOptionId: string | undefined;
  onSelect: (optionId: string) => void;
}

export default function OptionGrid({ options, selectedOptionId, onSelect }: Props) {
  if (options.length === 0) {
    return (
      <p className="text-center text-gray-400 py-12">
        No options available for this step.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {options.map((option) => (
        <OptionCard
          key={option.id}
          option={option}
          selected={option.id === selectedOptionId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
