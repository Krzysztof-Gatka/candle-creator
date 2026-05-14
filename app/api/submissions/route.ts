import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendOwnerEmail, sendCustomerEmail } from '@/lib/resend';
import type { Selections } from '@/types';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { customer_name, email, phone, quantity, notes, selections } = body;

  if (
    !customer_name ||
    !email ||
    !phone ||
    !quantity ||
    !selections ||
    Object.keys(selections).length === 0
  ) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const { data: submission, error: submissionError } = await supabaseAdmin
    .from('submissions')
    .insert({ customer_name, email, phone, quantity, notes: notes ?? null })
    .select()
    .single();

  if (submissionError) {
    return NextResponse.json({ error: submissionError.message }, { status: 500 });
  }

  const selectionRows = Object.entries(selections as Selections).map(([step_id, option_id]) => ({
    submission_id: submission.id,
    step_id,
    option_id,
  }));

  const { error: selectionsError } = await supabaseAdmin
    .from('submission_selections')
    .insert(selectionRows);

  if (selectionsError) {
    return NextResponse.json({ error: selectionsError.message }, { status: 500 });
  }

  const stepIds = Object.keys(selections as Selections);
  const optionIds = Object.values(selections as Selections);

  const [{ data: steps }, { data: options }] = await Promise.all([
    supabaseAdmin.from('steps').select('*').in('id', stepIds),
    supabaseAdmin.from('options').select('*').in('id', optionIds),
  ]);

  const submissionWithSelections = { ...submission, selections: selectionRows };

  try {
    await Promise.all([
      sendOwnerEmail({ submission: submissionWithSelections, steps: steps ?? [], options: options ?? [] }),
      sendCustomerEmail(submissionWithSelections),
    ]);
  } catch (emailError) {
    console.error('Email send failed:', emailError);
  }

  return NextResponse.json(submissionWithSelections, { status: 201 });
}
