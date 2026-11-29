'use client';

interface Props {
  senderName: string;
  minDelay: number;
  maxDelay: number;
  dailyLimit: number;
  todayCount: number;
  onSenderName: (v: string) => void;
  onMinDelay: (v: number) => void;
  onMaxDelay: (v: number) => void;
  onDailyLimit: (v: number) => void;
  disabled: boolean;
}

export default function SettingsPanel({
  senderName,
  minDelay,
  maxDelay,
  dailyLimit,
  todayCount,
  onSenderName,
  onMinDelay,
  onMaxDelay,
  onDailyLimit,
  disabled,
}: Props) {
  const remaining = Math.max(0, dailyLimit - todayCount);

  return (
    <div className="card flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Settings</h2>

      <div>
        <label className="label">Your Name (Sender Display Name)</label>
        <input
          type="text"
          className="input"
          placeholder="e.g. Shvet Ghare"
          value={senderName}
          onChange={(e) => onSenderName(e.target.value)}
          disabled={disabled}
        />
        <p className="text-[11px] text-gray-400 mt-1">
          This is the name recipients see in their inbox instead of &quot;ColdMailer&quot;.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Min delay (s)</label>
          <input
            type="number"
            className="input"
            min={1}
            max={300}
            value={minDelay}
            onChange={(e) => onMinDelay(Number(e.target.value))}
            disabled={disabled}
          />
        </div>
        <div>
          <label className="label">Max delay (s)</label>
          <input
            type="number"
            className="input"
            min={1}
            max={600}
            value={maxDelay}
            onChange={(e) => onMaxDelay(Number(e.target.value))}
            disabled={disabled}
          />
        </div>
      </div>

      <div>
        <label className="label">Daily limit (session)</label>
        <input
          type="number"
          className="input"
          min={1}
          max={500}
          value={dailyLimit}
          onChange={(e) => onDailyLimit(Number(e.target.value))}
          disabled={disabled}
        />
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400 flex gap-4">
        <span>
          Sent today: <strong className="text-gray-800 dark:text-gray-200">{todayCount}</strong>
        </span>
        <span>
          Remaining:{' '}
          <strong className={remaining === 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'}>
            {remaining}
          </strong>
        </span>
      </div>
    </div>
  );
}
