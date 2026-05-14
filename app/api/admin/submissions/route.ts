import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data: submissions, error: submissionsError } = await supabaseAdmin
    .from('submissions')
    .select('*')
    .order('submitted_at', { ascending: false });

  if (submissionsError) {
    return NextResponse.json({ error: submissionsError.message }, { status: 500 });
  }

  const { data: selections, error: selectionsError } = await supabaseAdmin
    .from('submission_selections')
    .select('*');

  if (selectionsError) {
    return NextResponse.json({ error: selectionsError.message }, { status: 500 });
  }

  const { data: steps, error: stepsError } = await supabaseAdmin
    .from('steps')
    .select('id, name');

  if (stepsError) {
    return NextResponse.json({ error: stepsError.message }, { status: 500 });
  }

  const { data: options, error: optionsError } = await supabaseAdmin
    .from('options')
    .select('id, name');

  if (optionsError) {
    return NextResponse.json({ error: optionsError.message }, { status: 500 });
  }

  const submissionsWithSelections = submissions.map((submission) => ({
    ...submission,
    selections: selections
      .filter((s) => s.submission_id === submission.id)
      .map((s) => ({
        ...s,
        step: steps.find((st) => st.id === s.step_id),
        option: options.find((o) => o.id === s.option_id),
      })),
  }));

  return NextResponse.json({ submissions: submissionsWithSelections });
}
