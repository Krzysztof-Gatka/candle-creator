'use client';

import { useState, useEffect } from 'react';
import type { Step, CompatibilityRule, Selections } from '@/types';
import { getVisibleOptions, resetInvalidSelections } from '@/lib/compatibility';
import StepNav from './StepNav';
import OptionGrid from './OptionGrid';
import SelectionSummary from './SelectionSummary';
import QuoteForm from './QuoteForm';

interface ApiResponse {
  steps: Step[];
  rules: CompatibilityRule[];
}

type Phase = 'configure' | 'quote';

export default function Configurator() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [rules, setRules] = useState<CompatibilityRule[]>([]);
  const [selections, setSelections] = useState<Selections>({});
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('configure');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/steps')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load configurator data');
        return r.json() as Promise<ApiResponse>;
      })
      .then(({ steps, rules }) => {
        setSteps(steps);
        setRules(rules);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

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
      setCurrentStepIndex((i) => i - 1);
    }
  }

  const completedStepIds = new Set(
    steps.filter((s) => selections[s.id]).map((s) => s.id)
  );

  const currentStep = steps[currentStepIndex];
  const visibleOptions = currentStep
    ? getVisibleOptions(currentStep, selections, rules)
    : [];
  const currentSelection = currentStep ? selections[currentStep.id] : undefined;
  const isLastStep = currentStepIndex === steps.length - 1;
  const canAdvance = !!currentSelection;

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
              onStepClick={setCurrentStepIndex}
            />
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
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

            <OptionGrid
              options={visibleOptions}
              selectedOptionId={currentSelection}
              onSelect={handleSelect}
            />

            <SelectionSummary steps={steps} selections={selections} />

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
              <SelectionSummary steps={steps} selections={selections} />
            </div>
            <QuoteForm selections={selections} onSuccess={() => window.location.href = '/success'} />
          </>
        )}
      </main>
    </div>
  );
}
