'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import EnvBanner from '@/components/EnvBanner';
import RecipientInput from '@/components/RecipientInput';
import Preview from '@/components/Preview';
import SettingsPanel from '@/components/SettingsPanel';
import ProgressTable, { type RecipientRow, type SendStatus } from '@/components/ProgressTable';
import HistoryTab from '@/components/HistoryTab';
import ConfirmDialog from '@/components/ConfirmDialog';
import AttachmentInput from '@/components/AttachmentInput';
import { renderTemplate } from '@/lib/renderTemplate';
import { parseRecipients, type Recipient } from '@/lib/parseRecipients';
import type { LogEntry } from '@/lib/sentLog';

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export default function MainLayout() {
  // ── Compose state ─────────────────────────────────────────────────
  const [recipientsRaw, setRecipientsRaw] = useState('');
  const recipients = useMemo(() => parseRecipients(recipientsRaw).valid, [recipientsRaw]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [fallback, setFallback] = useState('there');
  const [signature, setSignature] = useState('');
  const [senderName, setSenderName] = useState('Shvet Ghare');
  const [attachments, setAttachments] = useState<File[]>([]);

  // ── Settings ──────────────────────────────────────────────────────
  const [minDelay, setMinDelay] = useState(5);
  const [maxDelay, setMaxDelay] = useState(15);
  const [dailyLimit, setDailyLimit] = useState(50);
  const [todayCount, setTodayCount] = useState(0);
  const [contactedEmails, setContactedEmails] = useState<Set<string>>(new Set());
  const [log, setLog] = useState<LogEntry[]>([]);

  // ── Send loop state ───────────────────────────────────────────────
  const [rows, setRows] = useState<RecipientRow[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const isPausedRef = useRef(false);
  const isStoppedRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [finishMessage, setFinishMessage] = useState('');

  // ── UI ────────────────────────────────────────────────────────────
  const [tab, setTab] = useState<'compose' | 'history'>('compose');
  const [showConfirm, setShowConfirm] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [testError, setTestError] = useState('');

  // ── Load signature & sender name from localStorage ──────────────
  useEffect(() => {
    const saved = localStorage.getItem('cm_signature');
    if (saved) setSignature(saved);
    const savedName = localStorage.getItem('cm_sender_name');
    if (savedName) setSenderName(savedName);
  }, []);

  useEffect(() => {
    localStorage.setItem('cm_signature', signature);
  }, [signature]);

  useEffect(() => {
    localStorage.setItem('cm_sender_name', senderName);
  }, [senderName]);

  // ── Fetch server status ───────────────────────────────────────────
  const refreshStatus = useCallback(async () => {
    try {
      const r = await fetch('/api/status');
      if (!r.ok) return;
      const d = await r.json();
      setTodayCount(d.todayCount ?? 0);
      setDailyLimit(d.dailyLimit ?? 50);
      setContactedEmails(new Set((d.contacted as string[]) ?? []));
      setLog((d.log as LogEntry[]) ?? []);
    } catch {}
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // ── Helpers ───────────────────────────────────────────────────────
  const updateRow = (email: string, status: SendStatus, error?: string) => {
    setRows((prev) =>
      prev.map((r) => (r.email === email ? { ...r, status, error: error ?? r.error } : r))
    );
  };

  const sentCount = rows.filter((r) => r.status === 'sent').length;

  // ── Send loop ─────────────────────────────────────────────────────
  const runLoop = useCallback(
    async (toSend: RecipientRow[]) => {
      setIsSending(true);
      setFinishMessage('');
      let sent = 0;

      for (const row of toSend) {
        if (isStoppedRef.current) break;
        while (isPausedRef.current) {
          await sleep(400);
        }
        if (isStoppedRef.current) break;

        updateRow(row.email, 'sending');

        const renderedSubject = renderTemplate(subject, row.name, fallback);
        const renderedBody = renderTemplate(body, row.name, fallback);
        const fullBody = signature ? `${renderedBody}\n\n${signature}` : renderedBody;

        const formData = new FormData();
        formData.append('to', row.email);
        formData.append('name', row.name);
        formData.append('subject', renderedSubject);
        formData.append('body', fullBody);
        formData.append('senderName', senderName);
        for (const file of attachments) {
          formData.append('files', file);
        }

        const res = await fetch('/api/send', {
          method: 'POST',
          body: formData,
        });
        const json = await res.json();

        if (json.success) {
          updateRow(row.email, 'sent');
          sent++;
          await refreshStatus();
        } else {
          updateRow(row.email, 'failed', json.error ?? 'Unknown error');
          if (json.error === 'Daily limit reached.') {
            setFinishMessage(`Daily limit reached. Sent ${sent} email${sent !== 1 ? 's' : ''} this run.`);
            break;
          }
        }

        // Countdown delay (skip after last item)
        const isLast = toSend.indexOf(row) === toSend.length - 1;
        if (!isLast && !isStoppedRef.current) {
          const delay = randomBetween(minDelay, maxDelay);
          setCountdown(delay);
          for (let i = delay; i > 0; i--) {
            if (isStoppedRef.current) break;
            while (isPausedRef.current) await sleep(400);
            setCountdown(i);
            await sleep(1000);
          }
          setCountdown(null);
        }
      }

      setIsSending(false);
      setCountdown(null);
      if (!finishMessage && !isStoppedRef.current) {
        setFinishMessage(`Done! Sent ${sent} email${sent !== 1 ? 's' : ''} this run.`);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subject, body, fallback, signature, senderName, attachments, minDelay, maxDelay, refreshStatus]
  );

  // ── Action handlers ───────────────────────────────────────────────
  function handleSendAll() {
    const warnings: string[] = [];
    if (!subject.trim()) warnings.push('Subject is empty.');
    if (!body.trim()) warnings.push('Body is empty.');

    const totalAttachmentBytes = attachments.reduce((acc, f) => acc + f.size, 0);
    if (totalAttachmentBytes > 25 * 1024 * 1024) {
      warnings.push('Total attachments exceed 25MB (Gmail limit). Please remove or shrink attachments.');
    }

    if (warnings.length) {
      alert(warnings.join('\n'));
      return;
    }

    const remaining = dailyLimit - todayCount;
    if (recipients.length > remaining) {
      alert(
        `Warning: you have ${recipients.length} recipients but only ${remaining} sends left today. Only ${remaining} will be sent.`
      );
    }
    setShowConfirm(true);
  }

  function handleConfirmSend() {
    setShowConfirm(false);
    isPausedRef.current = false;
    isStoppedRef.current = false;
    setIsPaused(false);
    setFinishMessage('');

    const initialRows: RecipientRow[] = recipients.map((r) => ({
      email: r.email,
      name: r.name,
      status: contactedEmails.has(r.email.toLowerCase()) ? 'skipped' : 'pending',
    }));
    setRows(initialRows);

    const toSend = initialRows.filter((r) => r.status === 'pending');
    runLoop(toSend);
  }

  async function handleTest() {
    if (!subject.trim() || !body.trim()) {
      alert('Subject and body must not be empty for a test send.');
      return;
    }
    const totalAttachmentBytes = attachments.reduce((acc, f) => acc + f.size, 0);
    if (totalAttachmentBytes > 25 * 1024 * 1024) {
      alert('Total attachments exceed 25MB (Gmail limit).');
      return;
    }

    setTestStatus('sending');
    setTestError('');
    const first = recipients[0] ?? { email: '', name: '' };
    const renderedSubject = renderTemplate(subject, first.name, fallback);
    const renderedBody = renderTemplate(body, first.name, fallback);
    const fullBody = signature ? `${renderedBody}\n\n${signature}` : renderedBody;

    const formData = new FormData();
    formData.append('subject', renderedSubject);
    formData.append('body', fullBody);
    formData.append('senderName', senderName);
    for (const file of attachments) {
      formData.append('files', file);
    }

    const res = await fetch('/api/test', {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (json.success) {
      setTestStatus('sent');
      setTimeout(() => setTestStatus('idle'), 4000);
    } else {
      setTestStatus('error');
      setTestError(json.error ?? 'Unknown error');
    }
  }

  function handlePause() {
    isPausedRef.current = true;
    setIsPaused(true);
  }
  function handleResume() {
    isPausedRef.current = false;
    setIsPaused(false);
  }
  function handleStop() {
    isStoppedRef.current = true;
    isPausedRef.current = false;
    setIsPaused(false);
  }
  function handleRetryFailed() {
    const failed = rows.filter((r) => r.status === 'failed');
    setRows((prev) =>
      prev.map((r) => (r.status === 'failed' ? { ...r, status: 'pending', error: undefined } : r))
    );
    isPausedRef.current = false;
    isStoppedRef.current = false;
    setIsPaused(false);
    setFinishMessage('');
    runLoop(failed.map((r) => ({ ...r, status: 'pending' })));
  }

  const skipCount = recipients.filter((r) => contactedEmails.has(r.email.toLowerCase())).length;
  const toSendCount = recipients.length - skipCount;

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <EnvBanner />

      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-indigo-600">✉ ColdMailer</h1>
        <div className="flex gap-1">
          {(['compose', 'history'] as const).map((t) => (
            <button
              key={t}
              className={`tab ${tab === t ? 'tab-active' : 'tab-inactive'}`}
              onClick={() => {
                setTab(t);
                if (t === 'history') refreshStatus();
              }}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {tab === 'history' ? (
          <HistoryTab log={log} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ── LEFT COLUMN ── */}
            <div className="flex flex-col gap-5">
              <RecipientInput
                value={recipientsRaw}
                onChange={setRecipientsRaw}
                disabled={isSending}
                contactedEmails={contactedEmails}
              />

              <div>
                <label className="label">Subject</label>
                <input
                  className="input"
                  placeholder="Your subject line"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  disabled={isSending}
                />
              </div>

              <div>
                <label className="label">Message body</label>
                <textarea
                  className="textarea"
                  rows={8}
                  placeholder="Hi {{name}},&#10;&#10;..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  disabled={isSending}
                />
                <p className="text-xs text-gray-400 mt-1">
                  Use <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">{'{{name}}'}</code> to insert
                  the recipient&apos;s name. If no name, the fallback below is used.
                </p>
              </div>

              <div>
                <label className="label">Fallback name</label>
                <input
                  className="input"
                  placeholder="there"
                  value={fallback}
                  onChange={(e) => setFallback(e.target.value)}
                  disabled={isSending}
                />
              </div>

              <div>
                <label className="label">Signature (optional, persisted)</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Best regards,&#10;Your Name"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                />
              </div>

              {/* Attachments */}
              <AttachmentInput files={attachments} onChange={setAttachments} disabled={isSending} />
            </div>

            {/* ── RIGHT COLUMN ── */}
            <div className="flex flex-col gap-5">
              <Preview
                recipients={recipients}
                subject={subject}
                body={body}
                fallback={fallback}
                signature={signature}
                senderName={senderName}
                attachments={attachments}
              />

              <SettingsPanel
                senderName={senderName}
                onSenderName={setSenderName}
                minDelay={minDelay}
                maxDelay={maxDelay}
                dailyLimit={dailyLimit}
                todayCount={todayCount}
                onMinDelay={setMinDelay}
                onMaxDelay={setMaxDelay}
                onDailyLimit={setDailyLimit}
                disabled={isSending}
              />

              {/* Action buttons */}
              <div className="flex gap-3 flex-wrap">
                <button
                  className="btn-secondary"
                  onClick={handleTest}
                  disabled={isSending || testStatus === 'sending'}
                >
                  {testStatus === 'sending'
                    ? 'Sending…'
                    : testStatus === 'sent'
                    ? '✓ Test sent!'
                    : 'Send test to myself'}
                </button>
                <button
                  className="btn-primary"
                  onClick={handleSendAll}
                  disabled={isSending || recipients.length === 0}
                >
                  Send to all ({toSendCount})
                </button>
              </div>

              {testStatus === 'error' && <p className="text-sm text-red-500">Test failed: {testError}</p>}

              {finishMessage && (
                <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-4 py-3 text-sm text-indigo-700 dark:text-indigo-300">
                  {finishMessage}
                </div>
              )}

              {rows.length > 0 && (
                <ProgressTable
                  rows={rows}
                  sentCount={sentCount}
                  totalCount={rows.filter((r) => r.status !== 'skipped').length}
                  countdown={countdown}
                  isPaused={isPaused}
                  isSending={isSending}
                  onPause={handlePause}
                  onResume={handleResume}
                  onStop={handleStop}
                  onRetryFailed={handleRetryFailed}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {showConfirm && (
        <ConfirmDialog
          totalToSend={toSendCount}
          skipCount={skipCount}
          minDelay={minDelay}
          maxDelay={maxDelay}
          attachmentCount={attachments.length}
          onConfirm={handleConfirmSend}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  );
}
