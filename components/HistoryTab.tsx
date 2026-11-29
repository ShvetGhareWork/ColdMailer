'use client';

import { useState } from 'react';
import type { LogEntry } from '@/lib/sentLog';

interface Props {
  log: LogEntry[];
}

export default function HistoryTab({ log }: Props) {
  const [search, setSearch] = useState('');

  const filtered = log.filter((e) => {
    const q = search.toLowerCase();
    return (
      e.email.toLowerCase().includes(q) ||
      e.name.toLowerCase().includes(q) ||
      e.subject.toLowerCase().includes(q)
    );
  });

  function exportCsv() {
    const header = 'email,name,subject,status,timestamp';
    const rows = log.map(
      (e) =>
        `"${e.email}","${e.name.replace(/"/g, '""')}","${e.subject.replace(/"/g, '""')}","${e.status}","${e.timestamp}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coldmailer-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3 items-center">
        <input
          type="search"
          className="input flex-1"
          placeholder="Search email, name, subject…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn-secondary whitespace-nowrap" onClick={exportCsv} disabled={log.length === 0}>
          Export CSV
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-gray-400 italic">
          {log.length === 0 ? 'No emails sent yet.' : 'No results match your search.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                <th className="pb-2 pr-3">Email</th>
                <th className="pb-2 pr-3">Name</th>
                <th className="pb-2 pr-3">Subject</th>
                <th className="pb-2 pr-3">Status</th>
                <th className="pb-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e, i) => (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-1.5 pr-3 font-mono text-xs">{e.email}</td>
                  <td className="py-1.5 pr-3 text-xs">{e.name || '—'}</td>
                  <td className="py-1.5 pr-3 text-xs max-w-xs truncate">{e.subject}</td>
                  <td className="py-1.5 pr-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        e.status === 'sent'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                          : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                      }`}
                    >
                      {e.status}
                    </span>
                  </td>
                  <td className="py-1.5 text-xs text-gray-400">
                    {new Date(e.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
