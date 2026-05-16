'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Option, Step, CompatibilityRule } from '@/types';

interface Props {
  sourceOption: Option;
  allSteps: Step[];
  initialRules: CompatibilityRule[];
}

export default function CompatibilityEditor({ sourceOption, allSteps, initialRules }: Props) {
  const router = useRouter();
  const [rules, setRules] = useState<Set<string>>(
    new Set(initialRules.map((r) => r.target_option_id))
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only show other steps' options (not the source option's own step)
  const otherSteps = allSteps.filter(
    (s) => s.id !== sourceOption.step_id && (s.options?.length ?? 0) > 0
  );

  function toggle(optionId: string) {
    setRules((prev) => {
      const next = new Set(prev);
      if (next.has(optionId)) next.delete(optionId);
      else next.add(optionId);
      return next;
    });
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/options/${sourceOption.id}/compatibility`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetOptionIds: Array.from(rules) }),
      });
      if (!res.ok) throw new Error('Failed to save rules');
      setSaved(true);
      router.refresh();
    } catch {
      setError('Failed to save rules');
    } finally {
      setSaving(false);
    }
  }

  if (otherSteps.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-4">
        No other steps with options to restrict.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">
        Tick the options from other steps that <strong>{sourceOption.name}</strong> is compatible
        with. Leave a step unchecked to allow all its options.
      </p>

      {otherSteps.map((step) => (
        <div key={step.id}>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            {step.name}
          </p>
          <div className="space-y-1">
            {step.options?.map((opt) => (
              <label key={opt.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rules.has(opt.id)}
                  onChange={() => toggle(opt.id)}
                  className="rounded accent-amber-500"
                />
                {opt.name}
              </label>
            ))}
          </div>
        </div>
      ))}

      {error && <p className="text-xs text-red-500">{error}</p>}
      {saved && <p className="text-xs text-green-600">Saved!</p>}

      <button
        onClick={handleSave}
        disabled={saving}
        className="bg-amber-600 hover:bg-amber-700 disabled:bg-amber-200 text-white text-sm font-medium rounded-lg px-4 py-1.5 transition-colors"
      >
        {saving ? 'Saving...' : 'Save compatibility rules'}
      </button>
    </div>
  );
}
