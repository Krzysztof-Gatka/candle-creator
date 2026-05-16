import { supabaseAdmin } from '@/lib/supabase';
import SubmissionList from '@/components/admin/SubmissionList';
import LogoutButton from '@/components/admin/LogoutButton';
import type { Submission } from '@/types';

export const dynamic = 'force-dynamic';

export default async function SubmissionsPage() {
  const { data } = await supabaseAdmin
    .from('submissions')
    .select(`
      *,
      selections:submission_selections(
        *,
        step:steps(id, name),
        option:options(id, name)
      )
    `)
    .order('submitted_at', { ascending: false });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <a href="/admin/steps" className="text-sm text-amber-700 hover:underline">
              ← Steps
            </a>
            <span className="text-gray-300">/</span>
            <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
          </div>
          <LogoutButton />
        </div>
        <SubmissionList submissions={(data as Submission[]) ?? []} />
      </div>
    </div>
  );
}
