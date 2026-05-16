'use client';

import { useState } from 'react';
import ImageUploader from './ImageUploader';
import type { Option } from '@/types';

interface Props {
  stepId: string;
  option?: Option;
  onSaved: () => void;
  onCancel: () => void;
}

export default function OptionEditor({ stepId, option, onSaved, onCancel }: Props) {
  const isEdit = !!option;
  const [name, setName] = useState(option?.name ?? '');
  const [imageUrl, setImageUrl] = useState(option?.image_url ?? '');
  const [available, setAvailable] = useState(option?.available ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);

    try {
      let res: Response;
      if (isEdit) {
        res = await fetch(`/api/admin/options/${option.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), image_url: imageUrl, available }),
        });
      } else {
        res = await fetch(`/api/admin/steps/${stepId}/options`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), image_url: imageUrl, available }),
        });
      }
      if (!res.ok) throw new Error('Failed to save option');
      onSaved();
    } catch {
      setError('Failed to save option');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Image</label>
        <ImageUploader currentUrl={imageUrl} onUploaded={setImageUrl} />
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          checked={available}
          onChange={(e) => setAvailable(e.target.checked)}
          className="rounded accent-amber-500"
        />
        Available to customers
      </label>

      {error && <p className="text-xs text-red-500">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="bg-amber-600 hover:bg-amber-700 disabled:bg-amber-200 text-white text-sm font-medium rounded-lg px-4 py-1.5 transition-colors"
        >
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add option'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
