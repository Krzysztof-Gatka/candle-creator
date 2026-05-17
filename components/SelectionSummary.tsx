'use client';

import type { Step, Selections } from '@/types';

interface Props {
  steps: Step[];
  selections: Selections;
  unavailableStepIds: Set<string>;
}

export default function SelectionSummary({ steps, selections, unavailableStepIds }: Props) {
  const rows = steps.filter(
    (s) => selections[s.id] || unavailableStepIds.has(s.id)
  );

  if (rows.length === 0) return null;

  return (
    <aside className="bg-amber-50 border border-amber-200 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-amber-800 mb-3">Your selections</h3>
      <ul className="space-y-1.5">
        {rows.map((step) => {
          const optionId = selections[step.id];
          const option = step.options?.find((o) => o.id === optionId);
          const isUnavailable = unavailableStepIds.has(step.id);

          return (
            <li key={step.id} className="flex justify-between text-sm">
              <span className="text-gray-500">{step.name}</span>
              {isUnavailable ? (
                <span className="italic text-gray-400">Not available</span>
              ) : (
                <span className="font-medium text-gray-800">{option?.name ?? '—'}</span>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
