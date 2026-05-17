import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import type { RuleMode } from '@/types';

interface RuleEntry {
  targetStepId: string;
  mode: RuleMode;
  allowedOptionIds?: string[];
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const { rulesByTargetStep } = body as { rulesByTargetStep?: RuleEntry[] };

  if (!Array.isArray(rulesByTargetStep)) {
    return NextResponse.json(
      { error: 'Missing required field: rulesByTargetStep (array)' },
      { status: 400 }
    );
  }

  for (const entry of rulesByTargetStep) {
    if (!entry.targetStepId || !['all', 'none', 'choose'].includes(entry.mode)) {
      return NextResponse.json(
        { error: 'Each entry needs targetStepId and a valid mode' },
        { status: 400 }
      );
    }
  }

  const { error: deleteError } = await supabaseAdmin
    .from('rules')
    .delete()
    .eq('source_option_id', params.id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  const ruleRows = rulesByTargetStep
    .filter((e) => e.mode !== 'all')
    .map((e) => ({
      source_option_id: params.id,
      target_step_id: e.targetStepId,
      mode: e.mode,
    }));

  if (ruleRows.length > 0) {
    const { error: insertError } = await supabaseAdmin.from('rules').insert(ruleRows);
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  const allowedRows = rulesByTargetStep
    .filter((e) => e.mode === 'choose' && (e.allowedOptionIds?.length ?? 0) > 0)
    .flatMap((e) =>
      (e.allowedOptionIds ?? []).map((optionId) => ({
        source_option_id: params.id,
        target_step_id: e.targetStepId,
        option_id: optionId,
      }))
    );

  if (allowedRows.length > 0) {
    const { error: allowedError } = await supabaseAdmin
      .from('rule_allowed_options')
      .insert(allowedRows);
    if (allowedError) {
      return NextResponse.json({ error: allowedError.message }, { status: 500 });
    }
  }

  return new NextResponse(null, { status: 204 });
}
