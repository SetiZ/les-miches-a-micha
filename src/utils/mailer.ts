import nodemailer from 'nodemailer';

const GMAIL_USER =
  process.env.GMAIL_USER ??
  import.meta.env.GMAIL_USER ??
  'lesmichesamicha@gmail.com';
export const BAKERY_EMAIL =
  process.env.BAKERY_EMAIL ??
  import.meta.env.BAKERY_EMAIL ??
  'lesmichesamicha@gmail.com';
// Astro only fills process.env during build, so .env.local reaches the dev
// server through import.meta.env.
const GMAIL_PASS = process.env.GMAIL_API_PASS ?? import.meta.env.GMAIL_API_PASS;

export const mailConfigured = Boolean(GMAIL_PASS);

type Mail = {
  to: string | string[];
  subject: string;
  html: string;
};

export async function sendMail({ to, subject, html }: Mail): Promise<void> {
  if (!GMAIL_PASS) throw new Error('GMAIL_API_PASS is not set');

  const transporter = nodemailer.createTransport({
    service: 'Gmail',
    host: 'smtp.gmail.com',
    secure: true,
    port: 465,
    auth: { user: GMAIL_USER, pass: GMAIL_PASS },
  });

  await transporter.sendMail({
    from: `Les Miches à Micha <${GMAIL_USER}>`,
    to,
    subject,
    html,
  });
}
