import nodemailer from 'nodemailer';
import env from './env.js';
import { leadAlertEmail, logoAttachment } from '../emails/leadAlert.js';

/* Email alerts for new project inquiries. Optional: without SMTP settings the
   enquiry is still saved and shown in the admin — only the email is skipped. */
const transporter = env.mailConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

const recipients = () => (env.LEAD_ALERT_TO || env.SMTP_USER || '').split(',').map((s) => s.trim()).filter(Boolean);

/** Logged at startup so wrong SMTP details show immediately, not at the first enquiry. */
export const verifyMailer = async () => {
  if (!transporter) {
    console.warn('[Mail] SMTP not configured — new enquiries are saved, but no email alert is sent');
    return;
  }
  try {
    await transporter.verify();
    console.log(`[Mail] Ready — enquiry alerts go to ${recipients().join(', ')}`);
  } catch (err) {
    console.error(`[Mail] SMTP login failed — check SMTP_* in .env (${err.message})`);
  }
};

/** Sends the "new enquiry" alert. Never throws — a mail problem must not fail the visitor's submission. */
export const sendLeadAlert = async (lead) => {
  if (!transporter) return;
  const { subject, html, text } = leadAlertEmail(lead, env.adminUrl);
  try {
    await transporter.sendMail({
      from: env.MAIL_FROM || `"Comfort Space Website" <${env.SMTP_USER}>`,
      to: recipients(),
      replyTo: { name: lead.name, address: lead.email },
      subject,
      text,
      html,
      attachments: [logoAttachment],
    });
    console.log(`[Mail] Enquiry alert sent for ${lead.name}`);
  } catch (err) {
    console.error(`[Mail] Could not send enquiry alert (${err.message}) — the enquiry is saved in the admin`);
  }
};
