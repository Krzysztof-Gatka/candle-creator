'use client';

import type { Step } from '@/types';

interface Props {
  steps: Step[];
  currentStepIndex: number;
  completedStepIds: Set<string>;
  onStepClick: (index: number) => void;
}

export default function StepNav({ steps, currentStepIndex, completedStepIds, onStepClick }: Props) {
  return (
    <nav className="w-full overflow-x-auto">
      <ol className="flex min-w-max gap-0">
        {steps.map((step, i) => {
          const isActive = i === currentStepIndex;
          const isDone = completedStepIds.has(step.id);
          const isAccessible = i <= currentStepIndex || isDone;

          return (
            <li key={step.id} className="flex items-center">
              <button
                onClick={() => isAccessible && onStepClick(i)}
                disabled={!isAccessible}
                className={`flex flex-col items-center gap-1 px-3 py-2 text-xs font-medium transition-colors
                  ${isActive ? 'text-amber-700' : isDone ? 'text-green-700' : 'text-gray-400'}
                  ${isAccessible ? 'cursor-pointer' : 'cursor-default'}
                `}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2
                    ${isActive ? 'border-amber-600 bg-amber-600 text-white' : isDone ? 'border-green-600 bg-green-600 text-white' : 'border-gray-300 bg-white text-gray-400'}
                  `}
                >
                  {isDone && !isActive ? '✓' : i + 1}
                </span>
                <span className="hidden sm:block max-w-[80px] text-center leading-tight">
                  {step.name}
                </span>
              </button>

              {i < steps.length - 1 && (
                <div className={`h-0.5 w-6 mx-1 ${isDone ? 'bg-green-400' : 'bg-gray-200'}`} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
