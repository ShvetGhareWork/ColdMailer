import fs from 'fs';
import path from 'path';

export interface LogEntry {
  email: string;
  name: string;
  subject: string;
  status: 'sent' | 'failed';
  timestamp: string; // ISO string
}

const DATA_DIR = path.join(process.cwd(), 'data');
const LOG_FILE = path.join(DATA_DIR, 'sent-log.json');
const TMP_FILE = path.join(DATA_DIR, 'sent-log.tmp');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readLog(): LogEntry[] {
  ensureDataDir();
  if (!fs.existsSync(LOG_FILE)) return [];
  try {
    const raw = fs.readFileSync(LOG_FILE, 'utf-8');
    return JSON.parse(raw) as LogEntry[];
  } catch {
    return [];
  }
}

export function appendLog(entry: LogEntry): void {
  ensureDataDir();
  const log = readLog();
  log.push(entry);
  const json = JSON.stringify(log, null, 2);
  // Atomic write: write to temp then rename
  fs.writeFileSync(TMP_FILE, json, 'utf-8');
  fs.renameSync(TMP_FILE, LOG_FILE);
}

export function todayCount(): number {
  const log = readLog();
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  return log.filter((e) => {
    const d = new Date(e.timestamp).toLocaleDateString('en-CA');
    return d === today && e.status === 'sent';
  }).length;
}

export function contactedEmails(): Set<string> {
  const log = readLog();
  return new Set(log.filter((e) => e.status === 'sent').map((e) => e.email.toLowerCase()));
}
