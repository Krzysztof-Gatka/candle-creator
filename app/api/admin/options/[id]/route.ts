import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const { name, image_url, available } = body;

  if (!name) {
    return NextResponse.json({ error: 'Missing required field: name' }, { status: 400 });
  }

  const { data: option, error } = await supabaseAdmin
    .from('options')
    .update({ name, image_url: image_url ?? '', available: available ?? true })
    .eq('id', params.id)
    .select()
    .single();

  if (error) {
    console.log(error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(option);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await supabaseAdmin
    .from('options')
    .delete()
    .eq('id', params.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}
