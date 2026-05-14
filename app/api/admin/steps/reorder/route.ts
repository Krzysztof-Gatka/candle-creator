import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { order } = body; // expected: string[] — step IDs in the new order

  if (!Array.isArray(order) || order.length === 0) {
    return NextResponse.json({ error: 'Missing required field: order (array of step IDs)' }, { status: 400 });
  }

  const updates = order.map((id: string, index: number) =>
    supabaseAdmin.from('steps').update({ position: index + 1 }).eq('id', id)
  );

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);

  if (failed?.error) {
    return NextResponse.json({ error: failed.error.message }, { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}
