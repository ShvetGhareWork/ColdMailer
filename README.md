# ColdMailer

A local-only tool for sending personalized cold emails through your Gmail account using Next.js + Nodemailer.

---

## Prerequisites

- **Node.js 18+**
- **A Gmail account** with [2-Step Verification](https://myaccount.google.com/security) enabled

---

## 1. Create a Gmail App Password

> You **cannot** use your regular Gmail password. You need an App Password.

1. Go to [myaccount.google.com/security](https://myaccount.google.com/security)
2. Under **"How you sign in to Google"**, click **2-Step Verification** (enable it if not already on)
3. Scroll to the bottom and click **App passwords**
4. Under "Select app" choose **Mail**, under "Select device" choose **Other** → type `ColdMailer`
5. Click **Generate** — copy the 16-character password shown (e.g. `abcd efgh ijkl mnop`)

---

## 2. Configure `.env.local`

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
GMAIL_USER=your.email@gmail.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
DAILY_LIMIT=50
```

---

## 3. Install dependencies

```bash
npm install
```

---

## 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Usage

1. **Recipients** — paste one per line as `email` or `email, Name`
2. **Subject & Body** — use `{{name}}` for personalization; set a fallback name (default: "there")
3. **Attachments** — drag & drop or click to attach files (PDF, pitch decks, images, docs; max 25MB total per Gmail limits)
4. **Signature** — saved automatically in your browser
5. **Preview** — step through recipients to verify rendering and see attached files
6. **Settings** — adjust delay range and daily limit per session
7. **Send test to myself** — sends the rendered email (with attachments) to your own Gmail (not logged)
8. **Send to all** — confirm and watch the progress table

---

## Data

- All sent history is stored in `data/sent-log.json` (never committed to git)
- Already-contacted recipients are automatically skipped on subsequent runs
- The daily limit resets at midnight (local calendar date)

---

## ⚠️ Sender Reputation Tips

> [!CAUTION]
> Sending too much too fast **will get your Gmail account flagged or suspended**.

- **Use a secondary Gmail account**, not your primary one
- **Start slow**: 20–50 emails/day for the first week
- **Warm up gradually**: increase by 10–20 emails/week
- **Keep delays high**: 20–60 seconds between sends is a good baseline
- **Never send to purchased lists** — only people who have opted in or are relevant prospects
- Monitor your Gmail Sent folder and check Google's sending limits documentation

---

## Project structure

```
coldmailer/
├── app/
│   ├── api/send/      POST — sends one email, writes to log
│   ├── api/test/      POST — sends test to yourself, no log
│   ├── api/status/    GET  — today's count, limit, full log
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/        UI components
├── lib/               Pure helpers (parseRecipients, renderTemplate, sentLog, mailer)
├── data/              sent-log.json (git-ignored)
├── .env.local         Your credentials (git-ignored)
└── .env.example       Template
```
