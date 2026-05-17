'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Option, Step, Rule, RuleMode } from '@/types';

interface CopySource {
  sourceOptionId: string;
  label: string;
  allowedOptionIds: string[];
}

interface Props {
  sourceOption: Option;
  allSteps: Step[];
  allRules: Rule[];
}

interface StepState {
  mode: RuleMode;
  checked: Set<string>;
}

export default function CompatibilityEditor({ sourceOption, allSteps, allRules }: Props) {
  const router = useRouter();

  const sourceStepPosition =
    allSteps.find((s) => s.id === sourceOption.step_id)?.position ?? -Infinity;
  const otherSteps = allSteps.filter(
    (s) => s.position > sourceStepPosition && (s.options?.length ?? 0) > 0
  );

  const ownRules = allRules.filter((r) => r.source_option_id === sourceOption.id);

  const [stateByStep, setStateByStep] = useState<Record<string, StepState>>(() => {
    const initial: Record<string, StepState> = {};
    for (const step of otherSteps) {
      const rule = ownRules.find((r) => r.target_step_id === step.id);
      if (!rule) {
        initial[step.id] = { mode: 'all', checked: new Set() };
      } else {
        initial[step.id] = {
          mode: rule.mode,
          checked: new Set(rule.mode === 'choose' ? rule.allowed_option_ids : []),
        };
      }
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setMode(stepId: string, mode: RuleMode) {
    setStateByStep((prev) => ({
      ...prev,
      [stepId]: { ...prev[stepId], mode },
    }));
    setSaved(false);
  }

  function toggle(stepId: string, optionId: string) {
    setStateByStep((prev) => {
      const next = { ...prev };
      const checked = new Set(next[stepId].checked);
      if (checked.has(optionId)) checked.delete(optionId);
      else checked.add(optionId);
      next[stepId] = { ...next[stepId], checked };
      return next;
    });
    setSaved(false);
  }

  function copyFrom(stepId: string, allowedOptionIds: string[]) {
    setStateByStep((prev) => ({
      ...prev,
      [stepId]: { ...prev[stepId], checked: new Set(allowedOptionIds) },
    }));
    setSaved(false);
  }

  const copySourcesByTargetStep = useMemo(() => {
    const map = new Map<string, CopySource[]>();
    const labelFor = (optionId: string): string | null => {
      for (const s of allSteps) {
        const o = s.options?.find((o) => o.id === optionId);
        if (o) return `${s.name} — ${o.name}`;
      }
      return null;
    };
    for (const rule of allRules) {
      if (rule.source_option_id === sourceOption.id) continue;
      if (rule.mode !== 'choose') continue;
      if (rule.allowed_option_ids.length === 0) continue;
      const label = labelFor(rule.source_option_id);
      if (!label) continue;
      const arr = map.get(rule.target_step_id) ?? [];
      arr.push({
        sourceOptionId: rule.source_option_id,
        label,
        allowedOptionIds: rule.allowed_option_ids,
      });
      map.set(rule.target_step_id, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.label.localeCompare(b.label));
    }
    return map;
  }, [allRules, sourceOption.id, allSteps]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const rulesByTargetStep = otherSteps.map((step) => {
        const s = stateByStep[step.id];
        if (s.mode === 'choose') {
          return {
            targetStepId: step.id,
            mode: 'choose' as const,
            allowedOptionIds: Array.from(s.checked),
          };
        }
        return { targetStepId: step.id, mode: s.mode };
      });

      const res = await fetch(`/api/admin/options/${sourceOption.id}/compatibility`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rulesByTargetStep }),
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
        No later steps to restrict.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-gray-500">
        For each other step, choose whether <strong>{sourceOption.name}</strong> allows{' '}
        <strong>All</strong> options, blocks the step (<strong>None</strong>), or restricts
        to specific options (<strong>Choose</strong>).
      </p>

      {otherSteps.map((step) => {
        const s = stateByStep[step.id];
        return (
          <div key={step.id} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {step.name}
              </p>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
                {(['all', 'none', 'choose'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setMode(step.id, mode)}
                    className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors capitalize ${
                      s.mode === mode
                        ? 'bg-white text-amber-700 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {s.mode === 'choose' && (
              <div className="space-y-2 pl-1">
                {(copySourcesByTargetStep.get(step.id)?.length ?? 0) > 0 && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-500">Copy rules from:</label>
                    <select
                      value=""
                      onChange={(e) => {
                        const sourceId = e.target.value;
                        if (!sourceId) return;
                        const src = copySourcesByTargetStep
                          .get(step.id)
                          ?.find((c) => c.sourceOptionId === sourceId);
                        if (src) copyFrom(step.id, src.allowedOptionIds);
                        e.target.value = '';
                      }}
                      className="text-xs border border-gray-300 rounded px-1.5 py-0.5 bg-white text-gray-700"
                    >
                      <option value="">— Select option —</option>
                      {copySourcesByTargetStep.get(step.id)?.map((c) => (
                        <option key={c.sourceOptionId} value={c.sourceOptionId}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  {step.options?.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={s.checked.has(opt.id)}
                        onChange={() => toggle(step.id, opt.id)}
                        className="rounded accent-amber-500"
                      />
                      {opt.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {s.mode === 'none' && (
              <p className="text-xs text-gray-400 italic pl-1">
                Selecting <strong>{sourceOption.name}</strong> will skip this step entirely.
              </p>
            )}
          </div>
        );
      })}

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
