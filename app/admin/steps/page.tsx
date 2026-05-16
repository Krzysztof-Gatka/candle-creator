import { supabaseAdmin } from '@/lib/supabase';
import StepList from '@/components/admin/StepList';
import LogoutButton from '@/components/admin/LogoutButton';
import type { Step } from '@/types';

export const dynamic = 'force-dynamic';

export default async function AdminStepsPage() {
  const { data: steps } = await supabaseAdmin
    .from('steps')
    .select('*')
    .order('position');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Configurator steps</h1>
          <div className="flex items-center gap-4">
            <a href="/admin/submissions" className="text-sm text-amber-700 hover:underline">
              Submissions →
            </a>
            <LogoutButton />
          </div>
        </div>
        <StepList initialSteps={(steps as Step[]) ?? []} />
      </div>
    </div>
  );
}
