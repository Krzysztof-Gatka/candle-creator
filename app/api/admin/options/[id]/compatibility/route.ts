import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json();
  const { targetOptionIds } = body; // string[] — replaces all rules for this source option

  if (!Array.isArray(targetOptionIds)) {
    return NextResponse.json({ error: 'Missing required field: targetOptionIds (array)' }, { status: 400 });
  }

  const { error: deleteError } = await supabaseAdmin
    .from('compatibility_rules')
    .delete()
    .eq('source_option_id', params.id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  if (targetOptionIds.length > 0) {
    const rows = targetOptionIds.map((target_id: string) => ({
      source_option_id: params.id,
      target_option_id: target_id,
    }));

    const { error: insertError } = await supabaseAdmin
      .from('compatibility_rules')
      .insert(rows);

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  return new NextResponse(null, { status: 204 });
}
