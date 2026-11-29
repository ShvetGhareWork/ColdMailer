'use client';

import { useMemo } from 'react';
import { parseRecipients } from '@/lib/parseRecipients';

interface Props {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  contactedEmails: Set<string>;
}

export default function RecipientInput({ value, onChange, disabled, contactedEmails }: Props) {
  const parsed = useMemo(() => parseRecipients(value), [value]);

  const lines = value.split('\n');

  return (
    <div className="flex flex-col gap-2">
      <label className="label">Recipients</label>

      {/* Annotated line display */}
      <div className="relative">
        <div
          className="absolute inset-0 font-mono text-sm leading-6 px-3 py-2 pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          {lines.map((line, i) => {
            const trimmed = line.trim();
            const isInvalid = trimmed && parsed.invalid.includes(trimmed);
            return (
              <div
                key={i}
                className={isInvalid ? 'bg-red-100 dark:bg-red-900/30 rounded' : ''}
              >
                {line || '\u00a0'}
              </div>
            );
          })}
        </div>
        <textarea
          className="textarea font-mono relative z-10 bg-transparent"
          rows={8}
          placeholder={'alice@example.com, Alice\nbob@example.com'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          spellCheck={false}
        />
      </div>

      {/* Live count */}
      <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap gap-3">
        <span className="text-green-600 dark:text-green-400 font-medium">
          {parsed.valid.length} valid
        </span>
        {parsed.invalid.length > 0 && (
          <span className="text-red-500 font-medium">{parsed.invalid.length} invalid</span>
        )}
        {parsed.duplicates.length > 0 && (
          <span className="text-yellow-500 font-medium">{parsed.duplicates.length} duplicates removed</span>
        )}
        {contactedEmails.size > 0 && (
          <span className="text-indigo-500 font-medium">
            {parsed.valid.filter((r) => contactedEmails.has(r.email.toLowerCase())).length} already contacted (will skip)
          </span>
        )}
      </div>
    </div>
  );
}
