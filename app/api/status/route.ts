import { NextResponse } from 'next/server';
import { todayCount, contactedEmails, readLog } from '@/lib/sentLog';
import { hasCreds } from '@/lib/mailer';

const DAILY_LIMIT = parseInt(process.env.DAILY_LIMIT ?? '50', 10);

export async function GET() {
  if (!hasCreds()) {
    return NextResponse.json({ error: 'MISSING_CREDENTIALS' }, { status: 500 });
  }

  const count = todayCount();
  const contacted = Array.from(contactedEmails());
  const log = readLog();

  return NextResponse.json({ todayCount: count, dailyLimit: DAILY_LIMIT, contacted, log });
}
