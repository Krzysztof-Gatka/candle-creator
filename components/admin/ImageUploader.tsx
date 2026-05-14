'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';

interface Props {
  currentUrl: string;
  onUploaded: (url: string) => void;
}

export default function ImageUploader({ currentUrl, onUploaded }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);

    try {
      const sigRes = await fetch('/api/cloudinary/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder: 'candle-options' }),
      });
      if (!sigRes.ok) throw new Error('Failed to get upload signature');
      const { signature, timestamp, cloudName, apiKey } = await sigRes.json();

      const form = new FormData();
      form.append('file', file);
      form.append('signature', signature);
      form.append('timestamp', String(timestamp));
      form.append('api_key', apiKey);
      form.append('folder', 'candle-options');

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: 'POST', body: form }
      );
      if (!uploadRes.ok) throw new Error('Upload failed');
      const { secure_url } = await uploadRes.json();
      onUploaded(secure_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2">
      {currentUrl && (
        <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
          <Image src={currentUrl} alt="Option image" fill className="object-cover" />
        </div>
      )}
      <div className="flex items-center gap-2">
        <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg px-3 py-1.5 transition-colors">
          {uploading ? 'Uploading...' : currentUrl ? 'Replace image' : 'Upload image'}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            disabled={uploading}
            className="hidden"
          />
        </label>
        {currentUrl && (
          <button
            type="button"
            onClick={() => onUploaded('')}
            className="text-xs text-red-400 hover:text-red-600 transition-colors"
          >
            Remove
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
