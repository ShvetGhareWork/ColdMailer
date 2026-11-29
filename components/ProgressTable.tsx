'use client';

export type SendStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';

export interface RecipientRow {
  email: string;
  name: string;
  status: SendStatus;
  error?: string;
}

interface Props {
  rows: RecipientRow[];
  sentCount: number;
  totalCount: number;
  countdown: number | null; // seconds until next send, null if not counting
  isPaused: boolean;
  isSending: boolean;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onRetryFailed: () => void;
}

const STATUS_STYLES: Record<SendStatus, string> = {
  pending: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
  sending: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  sent: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  skipped: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
};

function StatusBadge({ status }: { status: SendStatus }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}>
      {status === 'sending' ? '⏳ sending' : status}
    </span>
  );
}

export default function ProgressTable({
  rows, sentCount, totalCount, countdown,
  isPaused, isSending,
  onPause, onResume, onStop, onRetryFailed,
}: Props) {
  const hasFailed = rows.some((r) => r.status === 'failed');
  const percent = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;
  const avgDelay = 40; // rough estimate midpoint
  const remaining = rows.filter((r) => r.status === 'pending').length;
  const etaSeconds = remaining * avgDelay;
  const etaMin = Math.ceil(etaSeconds / 60);

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Progress</h2>
        <span className="text-xs text-gray-500">
          Sent {sentCount} / {totalCount}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
        <div
          className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Countdown */}
      {countdown !== null && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Next send in <strong className="text-indigo-500">{countdown}s</strong>
          {remaining > 0 && ` · ~${etaMin} min remaining`}
        </p>
      )}

      {/* Controls */}
      {isSending && (
        <div className="flex gap-2 flex-wrap">
          {!isPaused ? (
            <button className="btn-secondary" onClick={onPause}>⏸ Pause</button>
          ) : (
            <button className="btn-primary" onClick={onResume}>▶ Resume</button>
          )}
          <button className="btn-danger" onClick={onStop}>⏹ Stop</button>
          {hasFailed && (
            <button className="btn-secondary" onClick={onRetryFailed}>↺ Retry failed</button>
          )}
        </div>
      )}
      {!isSending && hasFailed && (
        <button className="btn-secondary w-fit" onClick={onRetryFailed}>↺ Retry failed</button>
      )}

      {/* Table */}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                <th className="pb-2 pr-3">#</th>
                <th className="pb-2 pr-3">Email</th>
                <th className="pb-2 pr-3">Name</th>
                <th className="pb-2 pr-3">Status</th>
                <th className="pb-2">Error</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.email} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-1.5 pr-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="py-1.5 pr-3 font-mono text-xs">{row.email}</td>
                  <td className="py-1.5 pr-3 text-xs">{row.name || '—'}</td>
                  <td className="py-1.5 pr-3"><StatusBadge status={row.status} /></td>
                  <td className="py-1.5 text-xs text-red-500">{row.error ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
