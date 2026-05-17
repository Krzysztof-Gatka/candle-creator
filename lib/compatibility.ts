import type { Step, Option, Rule, Selections } from '@/types';

export function getVisibleOptions(
  step: Step,
  selections: Selections,
  rules: Rule[]
): Option[] {
  const available = (step.options ?? []).filter((o) => o.available);
  const precedingOptionIds = Object.entries(selections)
    .filter(([stepId]) => stepId !== step.id)
    .map(([, optionId]) => optionId);

  if (precedingOptionIds.length === 0) return available;

  let allowedIds: string[] | null = null;

  for (const optionId of precedingOptionIds) {
    const rule = rules.find(
      (r) => r.source_option_id === optionId && r.target_step_id === step.id
    );
    if (!rule || rule.mode === 'all') continue;
    if (rule.mode === 'none') return [];

    if (allowedIds === null) {
      allowedIds = [...rule.allowed_option_ids];
    } else {
      const chooseSet = new Set(rule.allowed_option_ids);
      allowedIds = allowedIds.filter((id) => chooseSet.has(id));
    }
  }

  if (allowedIds === null) return available;
  const allowedSet = new Set(allowedIds);
  return available.filter((o) => allowedSet.has(o.id));
}

export function resetInvalidSelections(
  selections: Selections,
  steps: Step[],
  rules: Rule[]
): Selections {
  const updated = { ...selections };

  for (const step of steps) {
    const currentSelection = updated[step.id];
    if (!currentSelection) continue;

    const visible = getVisibleOptions(step, updated, rules);
    const stillValid = visible.some((o) => o.id === currentSelection);

    if (!stillValid) {
      delete updated[step.id];
    }
  }

  return updated;
}

export function getUnavailableStepIds(
  steps: Step[],
  selections: Selections,
  rules: Rule[]
): Set<string> {
  const unavailable = new Set<string>();
  for (const step of steps) {
    const hasAvailableOptions = (step.options ?? []).some((o) => o.available);
    if (!hasAvailableOptions) continue;
    if (getVisibleOptions(step, selections, rules).length === 0) {
      unavailable.add(step.id);
    }
  }
  return unavailable;
}

export interface OptionStatus {
  option: Option;
  disabled: boolean;
  blockedBy: string[];
}

export function getOptionsWithStatus(
  step: Step,
  selections: Selections,
  rules: Rule[],
  allSteps: Step[]
): OptionStatus[] {
  const available = (step.options ?? []).filter((o) => o.available);
  const precedingSelectedIds = Object.entries(selections)
    .filter(([stepId]) => stepId !== step.id)
    .map(([, optionId]) => optionId);

  const optionNameById = new Map<string, string>();
  for (const s of allSteps) {
    for (const o of s.options ?? []) optionNameById.set(o.id, o.name);
  }

  return available.map((option) => {
    const blockedBy: string[] = [];
    for (const selectedId of precedingSelectedIds) {
      const rule = rules.find(
        (r) => r.source_option_id === selectedId && r.target_step_id === step.id
      );
      if (!rule || rule.mode === 'all') continue;

      const blocks =
        rule.mode === 'none' || !rule.allowed_option_ids.includes(option.id);

      if (blocks) {
        blockedBy.push(optionNameById.get(selectedId) ?? '(unknown)');
      }
    }
    return { option, disabled: blockedBy.length > 0, blockedBy };
  });
}
