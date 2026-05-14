import type { Submission } from '@/types';

interface Props {
  submissions: Submission[];
}

export default function SubmissionList({ submissions }: Props) {
  if (submissions.length === 0) {
    return <p className="text-center text-gray-400 py-12">No submissions yet.</p>;
  }

  return (
    <div className="space-y-4">
      {submissions.map((s) => (
        <div key={s.id} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-gray-900">{s.customer_name}</p>
              <p className="text-sm text-gray-500">{s.email}</p>
              {s.phone && <p className="text-sm text-gray-500">{s.phone}</p>}
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-sm font-medium text-gray-700">Qty: {s.quantity}</p>
              <p className="text-xs text-gray-400">
                {new Date(s.submitted_at).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          {s.selections && s.selections.length > 0 && (
            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                Configuration
              </p>
              <ul className="space-y-1">
                {s.selections.map((sel) => (
                  <li key={`${sel.submission_id}-${sel.step_id}`} className="flex justify-between text-sm">
                    <span className="text-gray-500">{sel.step?.name}</span>
                    <span className="font-medium text-gray-800">{sel.option?.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {s.notes && (
            <div className="border-t border-gray-100 pt-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Notes</p>
              <p className="text-sm text-gray-700">{s.notes}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
