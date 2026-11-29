'use client';

import React, { useRef } from 'react';

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  disabled: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function AttachmentInput({ files, onChange, disabled }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalBytes = files.reduce((acc, f) => acc + f.size, 0);
  const isOverLimit = totalBytes > 25 * 1024 * 1024; // 25MB Gmail limit

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files);
    // Avoid duplicate files with same name and size
    const existing = new Set(files.map((f) => `${f.name}-${f.size}`));
    const newFiles = selected.filter((f) => !existing.has(`${f.name}-${f.size}`));
    onChange([...files, ...newFiles]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRemove(index: number) {
    if (disabled) return;
    const updated = files.filter((_, i) => i !== index);
    onChange(updated);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (disabled || !e.dataTransfer.files) return;
    const dropped = Array.from(e.dataTransfer.files);
    const existing = new Set(files.map((f) => `${f.name}-${f.size}`));
    const newFiles = dropped.filter((f) => !existing.has(`${f.name}-${f.size}`));
    onChange([...files, ...newFiles]);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="label mb-0">Attachments (optional)</label>
        {files.length > 0 && (
          <span
            className={`text-xs ${
              isOverLimit ? 'text-red-500 font-semibold' : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {files.length} file{files.length !== 1 ? 's' : ''} ({formatBytes(totalBytes)})
            {isOverLimit && ' — Exceeds 25MB Gmail limit!'}
          </span>
        )}
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-3 text-center cursor-pointer transition ${
          disabled
            ? 'opacity-50 cursor-not-allowed border-gray-200 dark:border-gray-800'
            : 'border-gray-300 dark:border-gray-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-white/50 dark:bg-gray-800/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileSelect}
          disabled={disabled}
        />
        <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1.5">
          <span>📎 Click or drag &amp; drop files to attach (PDF, images, decks, docs)</span>
        </div>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {files.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="inline-flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs px-2.5 py-1 rounded-md text-gray-800 dark:text-gray-200 max-w-full"
            >
              <span className="truncate max-w-[200px]" title={file.name}>
                {file.name}
              </span>
              <span className="text-gray-400 dark:text-gray-500">({formatBytes(file.size)})</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(i);
                  }}
                  className="ml-1 text-gray-400 hover:text-red-500 transition font-bold"
                  aria-label="Remove attachment"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
