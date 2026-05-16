'use client';

import { useState } from 'react';
import type { Step } from '@/types';

interface Props {
  initialSteps: Step[];
}

export default function StepList({ initialSteps }: Props) {
  const [steps, setSteps] = useState(initialSteps);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/steps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!res.ok) throw new Error('Failed to add step');
      const newStep = await res.json();
      setSteps((prev) => [...prev, newStep]);
      setNewName('');
    } catch {
      setError('Failed to add step');
    } finally {
      setAdding(false);
    }
  }

  async function handleRenameSubmit(id: string) {
    if (!renameValue.trim()) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/steps/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      if (!res.ok) throw new Error('Failed to rename step');
      setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, name: renameValue.trim() } : s)));
      setRenamingId(null);
    } catch {
      setError('Failed to rename step');
    }
  }

  async function handleDeleteConfirm(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/steps/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete step');
      setSteps((prev) => prev.filter((s) => s.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setError('Failed to delete step');
      setConfirmDeleteId(null);
    }
  }

  function handleDragStart(id: string) {
    setDragging(id);
  }

  function handleDragOver(e: React.DragEvent, targetId: string) {
    e.preventDefault();
    if (!dragging || dragging === targetId) return;
    const from = steps.findIndex((s) => s.id === dragging);
    const to = steps.findIndex((s) => s.id === targetId);
    const reordered = [...steps];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    setSteps(reordered);
  }

  async function handleDragEnd() {
    setDragging(null);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/steps/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: steps.map((s) => s.id) }),
      });
      if (!res.ok) throw new Error('Failed to save order');
    } catch {
      setError('Failed to save order');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <ul className="space-y-2">
        {steps.map((step) => (
          <li
            key={step.id}
            draggable
            onDragStart={() => handleDragStart(step.id)}
            onDragOver={(e) => handleDragOver(e, step.id)}
            onDragEnd={handleDragEnd}
            className={`flex items-center gap-3 bg-white border rounded-xl px-4 py-3 cursor-grab active:cursor-grabbing transition-opacity
              ${dragging === step.id ? 'opacity-40' : 'opacity-100'}
            `}
          >
            <span className="text-gray-300 select-none">⠿</span>

            {renamingId === step.id ? (
              <>
                <input
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRenameSubmit(step.id);
                    if (e.key === 'Escape') setRenamingId(null);
                  }}
                  className="flex-1 rounded-lg border border-amber-300 px-2 py-1 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  onClick={() => handleRenameSubmit(step.id)}
                  className="text-xs text-amber-700 hover:text-amber-900 font-medium px-2 py-1 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => setRenamingId(null)}
                  className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : confirmDeleteId === step.id ? (
              <>
                <span className="flex-1 text-sm text-gray-600">
                  Delete <strong>{step.name}</strong>?
                </span>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteConfirm(step.id)}
                  className="text-xs text-white bg-red-500 hover:bg-red-600 rounded px-2 py-1 transition-colors"
                >
                  Delete
                </button>
              </>
            ) : (
              <>
                <a
                  href={`/admin/steps/${step.id}`}
                  className="flex-1 font-medium text-gray-800 hover:text-amber-700 transition-colors"
                >
                  {step.name}
                </a>
                <button
                  onClick={() => { setRenamingId(step.id); setRenameValue(step.name); }}
                  className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 transition-colors"
                >
                  Rename
                </button>
                <button
                  onClick={() => setConfirmDeleteId(step.id)}
                  className="text-xs text-red-400 hover:text-red-600 px-2 py-1 transition-colors"
                >
                  Delete
                </button>
              </>
            )}
          </li>
        ))}
        {steps.length === 0 && (
          <li className="text-center text-gray-400 py-8">No steps yet. Add one below.</li>
        )}
      </ul>

      {saving && <p className="text-xs text-gray-400">Saving order...</p>}

      <form onSubmit={handleAdd} className="flex gap-2 pt-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New step name..."
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={adding || !newName.trim()}
          className="bg-amber-600 hover:bg-amber-700 disabled:bg-amber-200 text-white font-medium rounded-lg px-4 py-2 text-sm transition-colors"
        >
          {adding ? 'Adding...' : 'Add step'}
        </button>
      </form>
    </div>
  );
}
