import { NextRequest, NextResponse } from 'next/server';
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
    .order('position');

  if (optionsError) {
    return NextResponse.json({ error: optionsError.message }, { status: 500 });
  }

  const stepsWithOptions = steps.map((step) => ({
    ...step,
    options: options.filter((o) => o.step_id === step.id),
  }));

  return NextResponse.json({ steps: stepsWithOptions });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name } = body;

  if (!name) {
    return NextResponse.json({ error: 'Missing required field: name' }, { status: 400 });
  }

  const { data: last, error: posError } = await supabaseAdmin
    .from('steps')
    .select('position')
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (posError) {
    return NextResponse.json({ error: posError.message }, { status: 500 });
  }

  const position = (last?.position ?? 0) + 1;

  const { data: step, error } = await supabaseAdmin
    .from('steps')
    .insert({ name, position })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(step, { status: 201 });
}
