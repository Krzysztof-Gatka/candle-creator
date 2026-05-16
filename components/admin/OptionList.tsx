'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { Option, Step, CompatibilityRule } from '@/types';
import OptionEditor from './OptionEditor';
import CompatibilityEditor from './CompatibilityEditor';

interface Props {
  stepId: string;
  initialOptions: Option[];
  allSteps: Step[];
  allRules: CompatibilityRule[];
}

export default function OptionList({ stepId, initialOptions, allSteps, allRules }: Props) {
  const router = useRouter();
  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedCompatId, setExpandedCompatId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/options/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setError('Failed to delete option');
      setConfirmDeleteId(null);
    }
  }

  function handleSaved() {
    setAddingNew(false);
    setEditingId(null);
    router.refresh();
  }

  const rulesForOption = (optionId: string) =>
    allRules.filter((r) => r.source_option_id === optionId);

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {initialOptions.length === 0 && !addingNew && (
        <p className="text-gray-400 text-sm py-4">No options yet.</p>
      )}

      {initialOptions.map((option) => (
        <div key={option.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {editingId === option.id ? (
            <div className="p-4">
              <OptionEditor
                stepId={stepId}
                option={option}
                onSaved={handleSaved}
                onCancel={() => setEditingId(null)}
              />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 p-4">
                {option.image_url ? (
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 border border-gray-100">
                    <Image src={option.image_url} alt={option.name} fill className="object-cover" />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-gray-100 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 truncate">{option.name}</p>
                  <p className={`text-xs ${option.available ? 'text-green-600' : 'text-gray-400'}`}>
                    {option.available ? 'Available' : 'Hidden'}
                  </p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  {confirmDeleteId === option.id ? (
                    <>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleDelete(option.id)}
                        className="text-xs text-white bg-red-500 hover:bg-red-600 rounded px-2 py-1 transition-colors"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() =>
                          setExpandedCompatId(expandedCompatId === option.id ? null : option.id)
                        }
                        className={`text-xs px-2 py-1 rounded transition-colors
                          ${expandedCompatId === option.id
                            ? 'bg-amber-100 text-amber-700'
                            : 'text-gray-400 hover:text-gray-700'
                          }`}
                      >
                        Compatibility {rulesForOption(option.id).length > 0 ? `(${rulesForOption(option.id).length})` : ''}
                      </button>
                      <button
                        onClick={() => setEditingId(option.id)}
                        className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(option.id)}
                        className="text-xs text-red-400 hover:text-red-600 px-2 py-1 transition-colors"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>

              {expandedCompatId === option.id && (
                <div className="border-t border-gray-100 px-4 py-4 bg-gray-50">
                  <CompatibilityEditor
                    sourceOption={option}
                    allSteps={allSteps}
                    initialRules={rulesForOption(option.id)}
                  />
                </div>
              )}
            </>
          )}
        </div>
      ))}

      {addingNew ? (
        <OptionEditor
          stepId={stepId}
          onSaved={handleSaved}
          onCancel={() => setAddingNew(false)}
        />
      ) : (
        <button
          onClick={() => setAddingNew(true)}
          className="w-full border-2 border-dashed border-gray-200 hover:border-amber-300 text-gray-400 hover:text-amber-600 rounded-xl py-3 text-sm font-medium transition-colors"
        >
          + Add option
        </button>
      )}
    </div>
  );
}
