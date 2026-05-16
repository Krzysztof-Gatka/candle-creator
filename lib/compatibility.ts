import type { Step, Option, CompatibilityRule, Selections } from '@/types';

export function getVisibleOptions(
  step: Step,
  selections: Selections,
  allRules: CompatibilityRule[]
): Option[] {
  const available = (step.options ?? []).filter((o) => o.available);
  const precedingSelections = Object.entries(selections)
    .filter(([stepId]) => stepId !== step.id)
    .map(([, optionId]) => optionId)

  if (precedingSelections.length === 0) return available;

  const stepOptionIds = new Set(available.map((o) => o.id));

  // Collect restriction sets from each selected option that has rules targeting this step
  const restrictionSets: Set<string>[] = [];
  for (const selectedOptionId of precedingSelections) {
    const targets = allRules
      .filter((r) => r.source_option_id === selectedOptionId && stepOptionIds.has(r.target_option_id))
      .map((r) => r.target_option_id);

    if (targets.length > 0) {
      restrictionSets.push(new Set(targets));
    }
  }

  if (restrictionSets.length === 0) return available;

  // Intersect all restriction sets
  const allowed = restrictionSets.reduce((acc, set) => {
    return new Set(Array.from(acc).filter((id) => set.has(id)));
  });

  return available.filter((o) => allowed.has(o.id));
}

export function resetInvalidSelections(
  selections: Selections,
  steps: Step[],
  allRules: CompatibilityRule[]
): Selections {
  const updated = { ...selections };

  for (const step of steps) {
    const currentSelection = updated[step.id];
    if (!currentSelection) continue;

    const visible = getVisibleOptions(step, updated, allRules);
    const stillValid = visible.some((o) => o.id === currentSelection);

    if (!stillValid) {
      delete updated[step.id];
    }
  }

  return updated;
}
