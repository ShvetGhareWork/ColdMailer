'use client';

import { useEffect, useState } from 'react';

export default function EnvBanner() {
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then((d) => {
        if (d.error === 'MISSING_CREDENTIALS') setMissing(true);
      })
      .catch(() => setMissing(true));
  }, []);

  if (!missing) return null;

  return (
    <div className="bg-red-600 text-white px-4 py-3 text-sm leading-relaxed">
      <strong>⚠️ Gmail credentials not configured.</strong> Create{' '}
      <code className="bg-red-700 px-1 rounded">.env.local</code> in the project root with:
      <pre className="mt-1 bg-red-700 rounded p-2 text-xs overflow-auto">
{`GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
DAILY_LIMIT=50`}
      </pre>
      To get an App Password: Google Account → Security → 2-Step Verification → App passwords.
      Then restart the dev server.
    </div>
  );
}
