'use client';

import type { Step } from '@/types';

interface Props {
  steps: Step[];
  currentStepIndex: number;
  completedStepIds: Set<string>;
  unavailableStepIds: Set<string>;
  onStepClick: (index: number) => void;
}

export default function StepNav({
  steps,
  currentStepIndex,
  completedStepIds,
  unavailableStepIds,
  onStepClick,
}: Props) {
  return (
    <nav className="w-full">
      <ol className="flex w-full gap-1.5">
        {steps.map((step, i) => {
          const isActive = i === currentStepIndex;
          const isDone = completedStepIds.has(step.id);
          const isUnavailable = unavailableStepIds.has(step.id);
          const isAccessible = i <= currentStepIndex || isDone || isUnavailable;

          let segmentClasses =
            'h-1.5 rounded-full transition-colors bg-gray-200';
          if (isUnavailable && !isActive) segmentClasses = 'h-1.5 rounded-full bg-gray-300';
          if (isDone && !isActive) segmentClasses = 'h-1.5 rounded-full bg-amber-300';
          if (isActive) segmentClasses = 'h-1.5 rounded-full bg-amber-600';

          let labelClasses = 'text-[11px] sm:text-xs text-gray-400 truncate';
          if (isUnavailable && !isActive)
            labelClasses = 'text-[11px] sm:text-xs text-gray-400 italic truncate line-through';
          if (isDone && !isActive)
            labelClasses = 'text-[11px] sm:text-xs text-amber-700 truncate';
          if (isActive)
            labelClasses = 'text-[11px] sm:text-xs font-semibold text-amber-700 truncate';

          return (
            <li key={step.id} className="flex-1 min-w-0">
              <button
                type="button"
                onClick={() => isAccessible && onStepClick(i)}
                disabled={!isAccessible}
                className={`block w-full text-left ${isAccessible ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className={segmentClasses} />
                <div className="mt-1.5 flex items-center gap-1">
                  <span className={labelClasses}>{step.name}</span>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
