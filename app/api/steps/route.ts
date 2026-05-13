import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { data: steps, error: stepsError } = await supabaseAdmin
    .from('steps')
    .select('*')
    .order('position');

  if (stepsError) {
    return NextResponse.json({ error: stepsError.message }, { status: 500 });
  }

  const { data: options, error: optionsError } = await supabaseAdmin
    .from('options')
    .select('*')
    .eq('available', true)
    .order('position');

  if (optionsError) {
    return NextResponse.json({ error: optionsError.message }, { status: 500 });
  }

  const { data: rules, error: rulesError } = await supabaseAdmin
    .from('compatibility_rules')
    .select('*');

  if (rulesError) {
    return NextResponse.json({ error: rulesError.message }, { status: 500 });
  }

  const stepsWithOptions = steps.map((step) => ({
    ...step,
    options: options.filter((o) => o.step_id === step.id),
  }));

  return NextResponse.json({ steps: stepsWithOptions, rules });
}
