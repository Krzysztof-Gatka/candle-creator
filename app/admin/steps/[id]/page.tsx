import { supabaseAdmin } from '@/lib/supabase';
import OptionList from '@/components/admin/OptionList';
import LogoutButton from '@/components/admin/LogoutButton';
import type { Step, Option, CompatibilityRule } from '@/types';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default async function StepDetailPage({ params }: Props) {
  const [{ data: step }, { data: options }, { data: allSteps }, { data: allRules }] =
    await Promise.all([
      supabaseAdmin.from('steps').select('*').eq('id', params.id).single(),
      supabaseAdmin.from('options').select('*').eq('step_id', params.id).order('position'),
      supabaseAdmin.from('steps').select('*, options(*)').order('position'),
      supabaseAdmin.from('compatibility_rules').select('*'),
    ]);

  if (!step) notFound();

  // Attach options to allSteps for CompatibilityEditor
  const stepsWithOptions = (allSteps as (Step & { options: Option[] })[]) ?? [];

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
          allRules={(allRules as CompatibilityRule[]) ?? []}
        />
      </div>
    </div>
  );
}
