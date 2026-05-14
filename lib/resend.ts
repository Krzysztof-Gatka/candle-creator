import { Resend } from 'resend';
import type { Submission, Step, Option } from '@/types';

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

interface EmailData {
  submission: Submission;
  steps: Step[];
  options: Option[];
}

export async function sendOwnerEmail({ submission, steps, options }: EmailData) {
  const selectionLines = submission.selections
    ?.map((s) => {
      const step = steps.find((st) => st.id === s.step_id);
      const option = options.find((o) => o.id === s.option_id);
      return `<li><strong>${step?.name}:</strong> ${option?.name}</li>`;
    })
    .join('') ?? '';

  await getResend().emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: process.env.OWNER_EMAIL!,
    subject: `New candle quote request from ${submission.customer_name}`,
    html: `
      <h2>New Quote Request</h2>
      <p><strong>Name:</strong> ${submission.customer_name}</p>
      <p><strong>Email:</strong> ${submission.email}</p>
      <p><strong>Phone:</strong> ${submission.phone}</p>
      <p><strong>Quantity:</strong> ${submission.quantity}</p>
      ${submission.notes ? `<p><strong>Notes:</strong> ${submission.notes}</p>` : ''}
      <h3>Configuration</h3>
      <ul>${selectionLines}</ul>
    `,
  });
}

export async function sendCustomerEmail(submission: Submission) {
  await getResend().emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: submission.email,
    subject: 'We received your candle request',
    html: `
      <h2>Thank you, ${submission.customer_name}!</h2>
      <p>We've received your custom candle configuration and will be in touch shortly with pricing and availability.</p>
      <p>If you have any questions, feel free to reply to this email.</p>
    `,
  });
}
