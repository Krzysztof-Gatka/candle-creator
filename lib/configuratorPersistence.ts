import type { Step, Selections } from '@/types';

const STORAGE_KEY = 'candle-configurator-state-v1';

export interface PersistedState {
  version: string;
  selections: Selections;
  currentStepIndex: number;
}

export function hashSteps(steps: Step[]): string {
  let h = 5381;
  for (const s of steps) {
    for (let i = 0; i < s.id.length; i++) {
      h = ((h << 5) + h + s.id.charCodeAt(i)) | 0;
    }
    h = ((h << 5) + h + 124) | 0;
  }
  return h.toString(36);
}

export function loadState(): PersistedState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (
      typeof parsed.version !== 'string' ||
      typeof parsed.currentStepIndex !== 'number' ||
      typeof parsed.selections !== 'object' ||
      parsed.selections === null
    ) {
      return null;
    }
    return {
      version: parsed.version,
      selections: parsed.selections as Selections,
      currentStepIndex: parsed.currentStepIndex,
    };
  } catch {
    return null;
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota exceeded or storage unavailable — drop silently.
  }
}

export function clearState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
