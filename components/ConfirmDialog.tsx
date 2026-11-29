'use client';

interface Props {
  totalToSend: number;
  skipCount: number;
  minDelay: number;
  maxDelay: number;
  attachmentCount?: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  totalToSend,
  skipCount,
  minDelay,
  maxDelay,
  attachmentCount = 0,
  onConfirm,
  onCancel,
}: Props) {
  const avgDelay = (minDelay + maxDelay) / 2;
  const etaMin = Math.ceil((totalToSend * avgDelay) / 60);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Confirm Send</h2>

        <div className="text-sm text-gray-700 dark:text-gray-300 flex flex-col gap-2">
          <p>
            You are about to send{' '}
            <strong className="text-indigo-600 dark:text-indigo-400">
              {totalToSend} email{totalToSend !== 1 ? 's' : ''}
            </strong>
            .
          </p>
          {attachmentCount > 0 && (
            <p>
              📎 Each email will include{' '}
              <strong>
                {attachmentCount} attached file{attachmentCount !== 1 ? 's' : ''}
              </strong>
              .
            </p>
          )}
          {skipCount > 0 && (
            <p>
              <strong className="text-yellow-600 dark:text-yellow-400">{skipCount}</strong> recipient
              {skipCount !== 1 ? 's' : ''} already contacted and will be skipped.
            </p>
          )}
          <p>
            Delay between sends: <strong>{minDelay}–{maxDelay} seconds</strong>
          </p>
          <p>
            Estimated total time: <strong>~{etaMin} minute{etaMin !== 1 ? 's' : ''}</strong>
          </p>
        </div>

        <p className="text-xs text-gray-400">
          Do not close this tab while sending. Already-sent emails are logged server-side and are safe if you stop.
        </p>

        <div className="flex gap-3 justify-end">
          <button className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn-primary" onClick={onConfirm}>
            Send now
          </button>
        </div>
      </div>
    </div>
  );
}
