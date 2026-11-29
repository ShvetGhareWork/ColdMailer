'use client';

import { useState } from 'react';
import { renderTemplate } from '@/lib/renderTemplate';
import type { Recipient } from '@/lib/parseRecipients';

interface Props {
  recipients: Recipient[];
  subject: string;
  body: string;
  fallback: string;
  signature: string;
  senderName?: string;
  attachments?: File[];
}

export default function Preview({
  recipients,
  subject,
  body,
  fallback,
  signature,
  senderName,
  attachments = [],
}: Props) {
  const [index, setIndex] = useState(0);
  const safeIndex = Math.min(index, Math.max(0, recipients.length - 1));
  const recipient = recipients[safeIndex] ?? { email: '', name: '' };

  const renderedSubject = renderTemplate(subject || '(no subject)', recipient.name, fallback);
  const renderedBody = renderTemplate(body || '(no body)', recipient.name, fallback);
  const fullBody = signature ? `${renderedBody}\n\n${signature}` : renderedBody;

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Live Preview</h2>
        {recipients.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <button
              className="btn-ghost"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={safeIndex === 0}
            >
              ← Prev
            </button>
            <span>
              {safeIndex + 1} / {recipients.length}
            </span>
            <button
              className="btn-ghost"
              onClick={() => setIndex((i) => Math.min(recipients.length - 1, i + 1))}
              disabled={safeIndex === recipients.length - 1}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {recipients.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Add recipients to see a preview.</p>
      ) : (
        <>
          {senderName && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              <span className="font-medium">From:</span> {senderName}
            </div>
          )}
          <div className="text-xs text-gray-500 dark:text-gray-400">
            <span className="font-medium">To:</span> {recipient.email}
            {recipient.name && ` (${recipient.name})`}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            <span className="font-medium">Subject:</span>{' '}
            <span className="text-gray-800 dark:text-gray-200">{renderedSubject}</span>
          </div>

          {attachments.length > 0 && (
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 flex-wrap pt-1">
              <span className="font-medium">📎 Attachments ({attachments.length}):</span>
              {attachments.map((f, i) => (
                <span
                  key={i}
                  className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-[11px] text-gray-700 dark:text-gray-300"
                >
                  {f.name}
                </span>
              ))}
            </div>
          )}

          <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
            <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-mono leading-relaxed">
              {fullBody}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}
