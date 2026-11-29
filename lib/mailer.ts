import nodemailer, { Transporter } from 'nodemailer';

let transporter: Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error('MISSING_CREDENTIALS');
  }

  transporter = nodemailer.createTransport({
    pool: true,
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    maxConnections: 3,
    maxMessages: 50,
  });

  return transporter;
}

function plainToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${escaped}</div>`;
}

function readableSmtpError(err: unknown): string {
  if (!(err instanceof Error)) return 'Unknown error';
  const msg = err.message.toLowerCase();
  if (msg.includes('invalid login') || msg.includes('authentication') || msg.includes('535')) {
    return 'Authentication failed. Check your GMAIL_USER and GMAIL_APP_PASSWORD.';
  }
  if (msg.includes('rate') || msg.includes('quota') || msg.includes('421') || msg.includes('450')) {
    return 'Rate limited by Gmail. Try again later or reduce send volume.';
  }
  if (msg.includes('invalid address') || msg.includes('550') || msg.includes('553')) {
    return 'Invalid recipient address.';
  }
  if (msg.includes('enotfound') || msg.includes('econnrefused') || msg.includes('network')) {
    return 'Network error. Check your internet connection.';
  }
  if (msg.includes('too large') || msg.includes('size limit') || msg.includes('552')) {
    return 'Message or attachments exceed Gmail size limits (max 25MB).';
  }
  return err.message;
}

export interface AttachmentItem {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface SendMailOptions {
  to: string;
  name: string;
  subject: string;
  body: string;
  senderName?: string;
  attachments?: AttachmentItem[];
}

export async function sendMail(opts: SendMailOptions): Promise<{ success: boolean; error?: string }> {
  try {
    const t = getTransporter();
    const sender = opts.senderName?.trim() || process.env.SENDER_NAME?.trim() || 'Shvet Ghare';
    const from = `"${sender}" <${process.env.GMAIL_USER}>`;
    await t.sendMail({
      from,
      to: opts.to,
      subject: opts.subject,
      text: opts.body,
      html: plainToHtml(opts.body),
      attachments: opts.attachments,
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: readableSmtpError(err) };
  }
}

export function hasCreds(): boolean {
  return !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}
