import { supabaseAdmin } from '@/lib/supabase';
import OptionList from '@/components/admin/OptionList';
import LogoutButton from '@/components/admin/LogoutButton';
import type { Step, Option, Rule, RuleMode } from '@/types';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default async function StepDetailPage({ params }: Props) {
  const [
    { data: step },
    { data: options },
    { data: allStepsRaw },
    { data: allOptions },
    { data: ruleRows },
    { data: allowedRows },
  ] = await Promise.all([
    supabaseAdmin.from('steps').select('*').eq('id', params.id).single(),
    supabaseAdmin.from('options').select('*').eq('step_id', params.id).order('position'),
    supabaseAdmin.from('steps').select('*').order('position'),
    supabaseAdmin.from('options').select('*').order('position'),
    supabaseAdmin.from('rules').select('*'),
    supabaseAdmin.from('rule_allowed_options').select('*'),
  ]);

  if (!step) notFound();

  const stepsWithOptions: (Step & { options: Option[] })[] = (allStepsRaw ?? []).map((s) => ({
    ...(s as Step),
    options: ((allOptions ?? []) as Option[]).filter((o) => o.step_id === s.id),
  }));

  const allRules: Rule[] = (ruleRows ?? []).map((r) => ({
    source_option_id: r.source_option_id,
    target_step_id: r.target_step_id,
    mode: r.mode as RuleMode,
    allowed_option_ids: (allowedRows ?? [])
      .filter(
        (a) =>
          a.source_option_id === r.source_option_id &&
          a.target_step_id === r.target_step_id
      )
      .map((a) => a.option_id),
  }));

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <a href="/admin/steps" className="text-sm text-amber-700 hover:underline">
              ← Steps
            </a>
            <span className="text-gray-300">/</span>
            <h1 className="text-2xl font-bold text-gray-900">{(step as Step).name}</h1>
          </div>
          <LogoutButton />
        </div>

        <OptionList
          stepId={params.id}
          initialOptions={(options as Option[]) ?? []}
          allSteps={stepsWithOptions}
          allRules={allRules}
        />
      </div>
    </div>
  );
}
