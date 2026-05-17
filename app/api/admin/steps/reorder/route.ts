import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { order } = body; // expected: string[] — step IDs in the new order

  if (!Array.isArray(order) || order.length === 0) {
    return NextResponse.json({ error: 'Missing required field: order (array of step IDs)' }, { status: 400 });
  }

  const newPositionByStepId = new Map<string, number>();
  order.forEach((id: string, index: number) => {
    newPositionByStepId.set(id, index + 1);
  });

  const updates = order.map((id: string, index: number) =>
    supabaseAdmin.from('steps').update({ position: index + 1 }).eq('id', id)
  );

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);

  if (failed?.error) {
    return NextResponse.json({ error: failed.error.message }, { status: 500 });
  }

  const [{ data: ruleRows }, { data: optionRows }] = await Promise.all([
    supabaseAdmin.from('rules').select('source_option_id, target_step_id'),
    supabaseAdmin.from('options').select('id, step_id'),
  ]);

  const sourceStepByOptionId = new Map<string, string>();
  for (const o of optionRows ?? []) {
    sourceStepByOptionId.set(o.id as string, o.step_id as string);
  }

  const violating = (ruleRows ?? []).filter((r) => {
    const sourceStepId = sourceStepByOptionId.get(r.source_option_id as string);
    if (!sourceStepId) return false;
    const sourcePos = newPositionByStepId.get(sourceStepId);
    const targetPos = newPositionByStepId.get(r.target_step_id as string);
    if (sourcePos === undefined || targetPos === undefined) return false;
    return sourcePos >= targetPos;
  });

  for (const r of violating) {
    const { error } = await supabaseAdmin
      .from('rules')
      .delete()
      .eq('source_option_id', r.source_option_id)
      .eq('target_step_id', r.target_step_id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return new NextResponse(null, { status: 204 });
}
