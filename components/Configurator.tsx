'use client';

import { useState, useEffect, useRef } from 'react';
import type { Step, Rule, Selections } from '@/types';
import {
  resetInvalidSelections,
  getUnavailableStepIds,
  getOptionsWithStatus,
} from '@/lib/compatibility';
import {
  hashSteps,
  loadState,
  saveState,
  clearState,
} from '@/lib/configuratorPersistence';
import StepNav from './StepNav';
import OptionGrid from './OptionGrid';
import SelectionSummary from './SelectionSummary';
import QuoteForm from './QuoteForm';
import ConfirmDialog from './ui/ConfirmDialog';

interface ApiResponse {
  steps: Step[];
  rules: Rule[];
}

type Phase = 'configure' | 'quote';

export default function Configurator() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [selections, setSelections] = useState<Selections>({});
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('configure');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUnavailable, setShowUnavailable] = useState(true);
  const [pendingTargetIndex, setPendingTargetIndex] = useState<number | null>(null);
  const [staleRestoreNotice, setStaleRestoreNotice] = useState(false);
  const versionRef = useRef<string | null>(null);
  const restoredRef = useRef(false);

  useEffect(() => {
    fetch('/api/steps')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load configurator data');
        return r.json() as Promise<ApiResponse>;
      })
      .then(({ steps, rules }) => {
        setSteps(steps);
        setRules(rules);

        const version = hashSteps(steps);
        versionRef.current = version;
        const saved = loadState();
        if (saved) {
          if (saved.version === version) {
            const cleaned = resetInvalidSelections(saved.selections, steps, rules);
            const clampedIndex = Math.min(
              Math.max(saved.currentStepIndex, 0),
              Math.max(steps.length - 1, 0)
            );
            setSelections(cleaned);
            setCurrentStepIndex(clampedIndex);
          } else {
            clearState();
            setStaleRestoreNotice(true);
          }
        }
        restoredRef.current = true;
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!restoredRef.current || !versionRef.current) return;
    saveState({
      version: versionRef.current,
      selections,
      currentStepIndex,
    });
  }, [selections, currentStepIndex]);

  function handleSelect(optionId: string) {
    const currentStep = steps[currentStepIndex];
    const next: Selections = { ...selections, [currentStep.id]: optionId };
    const cleaned = resetInvalidSelections(next, steps, rules);
    setSelections(cleaned);
  }

  function handleNext() {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((i) => i + 1);
    } else {
      setPhase('quote');
    }
  }

  function handleBack() {
    if (phase === 'quote') {
      setPhase('configure');
      return;
    }
    if (currentStepIndex > 0) {
      requestBackwardNav(currentStepIndex - 1);
    }
  }

  function requestBackwardNav(targetIndex: number) {
    if (targetIndex === currentStepIndex) return;
    const wouldClear = steps
      .slice(targetIndex + 1)
      .filter((s) => !!selections[s.id]).length;
    if (wouldClear === 0) {
      setCurrentStepIndex(targetIndex);
      return;
    }
    setPendingTargetIndex(targetIndex);
  }

  function handleStepClick(targetIndex: number) {
    if (targetIndex < currentStepIndex) {
      requestBackwardNav(targetIndex);
    } else {
      setCurrentStepIndex(targetIndex);
    }
  }

  function confirmBackwardNav() {
    if (pendingTargetIndex === null) return;
    const next = { ...selections };
    for (let i = pendingTargetIndex + 1; i < steps.length; i++) {
      delete next[steps[i].id];
    }
    setSelections(next);
    setCurrentStepIndex(pendingTargetIndex);
    setPendingTargetIndex(null);
  }

  function cancelBackwardNav() {
    setPendingTargetIndex(null);
  }

  const pendingClearCount =
    pendingTargetIndex !== null
      ? steps
          .slice(pendingTargetIndex + 1)
          .filter((s) => !!selections[s.id]).length
      : 0;

  const completedStepIds = new Set(
    steps.filter((s) => selections[s.id]).map((s) => s.id)
  );
  const unavailableStepIds = getUnavailableStepIds(steps, selections, rules);

  const currentStep = steps[currentStepIndex];
  const isCurrentStepUnavailable = currentStep
    ? unavailableStepIds.has(currentStep.id)
    : false;
  const optionsWithStatus = currentStep
    ? getOptionsWithStatus(currentStep, selections, rules, steps)
    : [];
  const hasDisabledOptions = optionsWithStatus.some((o) => o.disabled);
  const gridItems = showUnavailable
    ? optionsWithStatus
    : optionsWithStatus.filter((o) => !o.disabled);
  const currentSelection = currentStep ? selections[currentStep.id] : undefined;
  const isLastStep = currentStepIndex === steps.length - 1;
  const canAdvance = isCurrentStepUnavailable || !!currentSelection;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-400 animate-pulse">Loading configurator...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  if (steps.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-400">No configurator steps set up yet.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-xl font-bold text-gray-900 mb-4">Build your candle</h1>
          {phase === 'configure' && (
            <StepNav
              steps={steps}
              currentStepIndex={currentStepIndex}
              completedStepIds={completedStepIds}
              unavailableStepIds={unavailableStepIds}
              onStepClick={handleStepClick}
            />
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {staleRestoreNotice && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm">
            <p className="flex-1">
              The configurator has changed since your last visit, so your previous
              selections couldn&apos;t be restored.
            </p>
            <button
              type="button"
              onClick={() => setStaleRestoreNotice(false)}
              className="text-amber-700 hover:text-amber-900 font-medium"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}
        {phase === 'configure' ? (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">
                {currentStep.name}
              </h2>
              <span className="text-sm text-gray-400">
                Step {currentStepIndex + 1} of {steps.length}
              </span>
            </div>

            {isCurrentStepUnavailable && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl px-6 py-6 text-center">
                <p className="text-gray-600 font-medium mb-1">
                  This step has no options available for your current selections.
                </p>
                <p className="text-sm text-gray-400">
                  You can continue to the next step.
                </p>
              </div>
            )}

            {hasDisabledOptions && (
              <div className="flex justify-end -mb-2">
                <button
                  type="button"
                  onClick={() => setShowUnavailable((v) => !v)}
                  className="text-xs text-amber-700 hover:underline"
                >
                  {showUnavailable ? 'Hide unavailable' : 'Show unavailable'}
                </button>
              </div>
            )}

            {gridItems.length > 0 && (
              <OptionGrid
                items={gridItems}
                selectedOptionId={currentSelection}
                onSelect={handleSelect}
              />
            )}

            <SelectionSummary
              steps={steps}
              selections={selections}
              unavailableStepIds={unavailableStepIds}
            />

            <div className="flex gap-3 pt-2">
              {currentStepIndex > 0 && (
                <button
                  onClick={handleBack}
                  className="flex-1 sm:flex-none border border-gray-300 text-gray-700 font-medium rounded-lg px-6 py-2.5 hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
              )}
              <button
                onClick={handleNext}
                disabled={!canAdvance}
                className="flex-1 sm:flex-none bg-amber-600 hover:bg-amber-700 disabled:bg-amber-200 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-6 py-2.5 transition-colors ml-auto"
              >
                {isLastStep ? 'Request a quote' : 'Next'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <button
                onClick={handleBack}
                className="text-sm text-amber-700 hover:underline mb-4 block"
              >
                ← Back to configurator
              </button>
              <h2 className="text-lg font-semibold text-gray-800 mb-1">Your details</h2>
              <p className="text-sm text-gray-500 mb-6">
                Review your selections below, then fill in your contact info.
              </p>
              <SelectionSummary
                steps={steps}
                selections={selections}
                unavailableStepIds={unavailableStepIds}
              />
            </div>
            <QuoteForm
              selections={selections}
              onSuccess={() => {
                clearState();
                window.location.href = '/success';
              }}
            />
          </>
        )}
      </main>

      <ConfirmDialog
        open={pendingTargetIndex !== null}
        title="Go back?"
        description={`This will clear your selection${
          pendingClearCount === 1 ? '' : 's'
        } for ${pendingClearCount} later step${
          pendingClearCount === 1 ? '' : 's'
        }.`}
        confirmLabel="Go back"
        cancelLabel="Stay here"
        onConfirm={confirmBackwardNav}
        onCancel={cancelBackwardNav}
      />
    </div>
  );
}
