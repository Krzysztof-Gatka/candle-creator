import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import type { Rule, RuleMode } from '@/types';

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

  const { data: ruleRows, error: rulesError } = await supabaseAdmin
    .from('rules')
    .select('*');

  if (rulesError) {
    return NextResponse.json({ error: rulesError.message }, { status: 500 });
  }

  const { data: allowedRows, error: allowedError } = await supabaseAdmin
    .from('rule_allowed_options')
    .select('*');

  if (allowedError) {
    return NextResponse.json({ error: allowedError.message }, { status: 500 });
  }

  const stepsWithOptions = (steps ?? []).map((step) => ({
    ...step,
    options: (options ?? []).filter((o) => o.step_id === step.id),
  }));

  const rules: Rule[] = (ruleRows ?? []).map((r) => ({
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

  return NextResponse.json({ steps: stepsWithOptions, rules });
}
