import { NextRequest, NextResponse } from 'next/server';
import { sendMail, hasCreds, AttachmentItem } from '@/lib/mailer';
import { appendLog, contactedEmails, todayCount } from '@/lib/sentLog';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAILY_LIMIT = parseInt(process.env.DAILY_LIMIT ?? '50', 10);

export async function POST(req: NextRequest) {
  if (!hasCreds()) {
    return NextResponse.json({ success: false, error: 'MISSING_CREDENTIALS' }, { status: 500 });
  }

  const contentType = req.headers.get('content-type') || '';
  let to = '';
  let name = '';
  let subject = '';
  let text = '';
  let senderName = '';
  const attachments: AttachmentItem[] = [];

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    to = (formData.get('to') as string) || '';
    name = (formData.get('name') as string) || '';
    subject = (formData.get('subject') as string) || '';
    text = (formData.get('body') as string) || '';
    senderName = (formData.get('senderName') as string) || '';

    const files = formData.getAll('files') as File[];
    for (const file of files) {
      if (file && typeof file.arrayBuffer === 'function') {
        const buffer = Buffer.from(await file.arrayBuffer());
        attachments.push({
          filename: file.name,
          content: buffer,
          contentType: file.type || undefined,
        });
      }
    }
  } else {
    const body = await req.json();
    to = body.to || '';
    name = body.name || '';
    subject = body.subject || '';
    text = body.body || '';
    senderName = body.senderName || '';
    if (Array.isArray(body.attachments)) {
      for (const att of body.attachments) {
        if (att.filename && att.content) {
          attachments.push({
            filename: att.filename,
            content: Buffer.from(att.content, att.encoding === 'base64' ? 'base64' : 'utf-8'),
            contentType: att.contentType,
          });
        }
      }
    }
  }

  if (!to || !EMAIL_RE.test(to)) {
    return NextResponse.json({ success: false, error: 'Invalid recipient email.' }, { status: 400 });
  }
  if (!subject?.trim()) {
    return NextResponse.json({ success: false, error: 'Subject is empty.' }, { status: 400 });
  }
  if (!text?.trim()) {
    return NextResponse.json({ success: false, error: 'Body is empty.' }, { status: 400 });
  }

  const contacted = contactedEmails();
  if (contacted.has(to.toLowerCase())) {
    return NextResponse.json({ success: false, error: 'Already contacted.' });
  }

  const count = todayCount();
  if (count >= DAILY_LIMIT) {
    return NextResponse.json({ success: false, error: 'Daily limit reached.' });
  }

  const result = await sendMail({
    to,
    name,
    subject,
    body: text,
    senderName,
    attachments: attachments.length > 0 ? attachments : undefined,
  });

  if (result.success) {
    appendLog({
      email: to,
      name,
      subject,
      status: 'sent',
      timestamp: new Date().toISOString(),
    });
  }

  return NextResponse.json(result);
}
