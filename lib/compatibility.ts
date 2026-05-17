import type { Step, Option, Rule, Selections } from '@/types';

export function getVisibleOptions(
  step: Step,
  selections: Selections,
  rules: Rule[],
  allSteps: Step[]
): Option[] {
  const available = (step.options ?? []).filter((o) => o.available);
  const precedingEntries = Object.entries(selections).filter(
    ([stepId]) => stepId !== step.id
  );

  if (precedingEntries.length === 0) return available;

  const stepPositionById = new Map(allSteps.map((s) => [s.id, s.position]));
  let allowedIds: string[] | null = null;

  for (const [sourceStepId, optionId] of precedingEntries) {
    const sourcePos = stepPositionById.get(sourceStepId);
    if (sourcePos === undefined || sourcePos >= step.position) continue;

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

    const visible = getVisibleOptions(step, updated, rules, steps);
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
    if (getVisibleOptions(step, selections, rules, steps).length === 0) {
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
  const precedingEntries = Object.entries(selections).filter(
    ([stepId]) => stepId !== step.id
  );

  const stepPositionById = new Map(allSteps.map((s) => [s.id, s.position]));
  const optionNameById = new Map<string, string>();
  for (const s of allSteps) {
    for (const o of s.options ?? []) optionNameById.set(o.id, o.name);
  }

  return available.map((option) => {
    const blockedBy: string[] = [];
    for (const [sourceStepId, selectedId] of precedingEntries) {
      const sourcePos = stepPositionById.get(sourceStepId);
      if (sourcePos === undefined || sourcePos >= step.position) continue;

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
