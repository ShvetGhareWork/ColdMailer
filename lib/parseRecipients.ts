export interface Recipient {
  email: string;
  name: string;
}

export interface ParseResult {
  valid: Recipient[];
  invalid: string[];
  duplicates: string[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseRecipients(raw: string): ParseResult {
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  const seen = new Map<string, Recipient>(); // key = lowercase email
  const invalid: string[] = [];
  const duplicates: string[] = [];

  for (const line of lines) {
    // Split by comma, semicolon, or tab
    const parts = line.split(/[,;\t]/).map((p) => p.trim());
    const email = parts[0] ?? '';
    const name = parts[1] ?? '';

    if (!EMAIL_RE.test(email)) {
      invalid.push(line);
      continue;
    }

    const key = email.toLowerCase();
    if (seen.has(key)) {
      duplicates.push(email);
    } else {
      seen.set(key, { email, name });
    }
  }

  return { valid: Array.from(seen.values()), invalid, duplicates };
}
