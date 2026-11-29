import { NextRequest, NextResponse } from 'next/server';
import { sendMail, hasCreds, AttachmentItem } from '@/lib/mailer';

export async function POST(req: NextRequest) {
  if (!hasCreds()) {
    return NextResponse.json({ success: false, error: 'MISSING_CREDENTIALS' }, { status: 500 });
  }

  const contentType = req.headers.get('content-type') || '';
  let subject = '';
  let text = '';
  let senderName = '';
  const attachments: AttachmentItem[] = [];

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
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

  if (!subject?.trim() || !text?.trim()) {
    return NextResponse.json({ success: false, error: 'Subject or body is empty.' }, { status: 400 });
  }

  const to = process.env.GMAIL_USER!;
  const result = await sendMail({
    to,
    name: 'myself',
    subject: `[TEST] ${subject}`,
    body: text,
    senderName,
    attachments: attachments.length > 0 ? attachments : undefined,
  });
  return NextResponse.json(result);
}
