import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const { data: options, error } = await supabaseAdmin
    .from('options')
    .select('*')
    .eq('step_id', params.id)
    .order('position');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ options });
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const { name, image_url } = body;

  if (!name) {
    return NextResponse.json({ error: 'Missing required field: name' }, { status: 400 });
  }

  const { data: last, error: posError } = await supabaseAdmin
    .from('options')
    .select('position')
    .eq('step_id', params.id)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (posError) {
    return NextResponse.json({ error: posError.message }, { status: 500 });
  }

  const position = (last?.position ?? 0) + 1;

  const { data: option, error } = await supabaseAdmin
    .from('options')
    .insert({ step_id: params.id, name, image_url: image_url ?? null, available: true, position })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(option, { status: 201 });
}
