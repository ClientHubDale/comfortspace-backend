import path from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * "New project inquiry" alert, styled like the Comfort Space website:
 * page grey #EFEFEE, navy ink #1E2538, brand orange #EA580C → #D97706,
 * Plus Jakarta Sans (Arial fallback) and an italic serif wordmark.
 * Built with tables + inline styles so it renders the same in Gmail,
 * Outlook and phone mail apps. The logo is attached inline (cid:).
 */

export const LOGO_CID = 'cs-logo@comfortspace';
export const logoAttachment = {
  filename: 'comfort-space-logo.png',
  path: path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets', 'logo.png'),
  cid: LOGO_CID,
};

const COMPANY = {
  name: 'Comfort Space Designs Pvt. Ltd.',
  address: '# 32, Shivapura, Airport Road, Bagalur Cross, Kattigenahalli, Yelahanka, Bangalore - 560063',
  phone: '080-6646 9013',
};

const C = {
  page: '#EFEFEE',
  card: '#FFFFFF',
  ink: '#1E2538',
  soft: '#64748B',
  line: '#E4E4E2',
  orange: '#EA580C',
  orangeLight: '#FFF7ED',
};
const FONT = "'Plus Jakarta Sans', 'Segoe UI', Arial, Helvetica, sans-serif";
const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const ist = (d) =>
  new Date(d || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const chip = (text) =>
  `<span style="display:inline-block;margin:0 6px 6px 0;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.18);color:#FFFFFF;font:600 12px ${FONT}">${esc(text)}</span>`;

const row = (label, value, href) => `
  <tr>
    <td style="padding:12px 0;border-top:1px solid ${C.line};width:150px;vertical-align:top;font:700 11px ${FONT};letter-spacing:1px;text-transform:uppercase;color:${C.soft}">${label}</td>
    <td style="padding:12px 0;border-top:1px solid ${C.line};vertical-align:top;font:600 14px/1.5 ${FONT};color:${C.ink}">
      ${href ? `<a href="${esc(href)}" style="color:${C.ink};text-decoration:none">${esc(value)}</a>` : esc(value)}
    </td>
  </tr>`;

const button = (href, label, primary) =>
  `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 24px;border-radius:999px;font:700 14px ${FONT};text-decoration:none;${
    primary ? `background:${C.orange};background-image:linear-gradient(135deg,#EA580C,#D97706);color:#FFFFFF` : `background:#FFFFFF;color:${C.ink};border:1.5px solid ${C.line}`
  }">${label}</a>`;

/** → { subject, html, text } for a stored lead */
export function leadAlertEmail(lead, adminUrl) {
  const link = `${adminUrl}/enquiries/${lead._id}`;
  const tel = `tel:${String(lead.phone || '').replace(/\s/g, '')}`;
  const company = lead.company && lead.company !== 'Individual Client' ? lead.company : '';

  const subject = `New project inquiry — ${lead.name}${lead.service ? ` (${lead.service})` : ''}`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Playfair+Display:ital,wght@1,700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(lead.name)} sent a project inquiry${lead.service ? ` for ${esc(lead.service)}` : ''}${lead.budget ? ` · ${esc(lead.budget)}` : ''}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}">
<tr><td align="center" style="padding:28px 14px">

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">

  <!-- brand bar -->
  <tr><td style="padding:0 4px 18px">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="background:#FFFFFF;border:1px solid ${C.line};border-radius:12px;padding:6px 8px;line-height:0">
        <img src="cid:${LOGO_CID}" width="34" height="34" alt="Comfort Space" style="display:block;width:34px;height:34px;border:0">
      </td>
      <td style="padding-left:12px">
        <div style="font:italic 700 22px ${SERIF};color:${C.orange};line-height:1.2">Comfort Space</div>
        <div style="font:700 10px ${FONT};letter-spacing:2px;text-transform:uppercase;color:${C.soft}">Admin alert</div>
      </td>
    </tr></table>
  </td></tr>

  <!-- hero -->
  <tr><td style="background:${C.ink};background-image:radial-gradient(circle at 100% 0%,rgba(234,88,12,0.45),rgba(234,88,12,0) 55%);border-radius:24px 24px 0 0;padding:30px 30px 26px">
    <div style="font:800 11px ${FONT};letter-spacing:2px;text-transform:uppercase;color:#FDBA74">● New project inquiry</div>
    <div style="margin-top:10px;font:800 28px/1.15 ${FONT};color:#FFFFFF;letter-spacing:-0.5px">${esc(lead.name)}</div>
    ${company ? `<div style="margin-top:4px;font:italic 700 17px ${SERIF};color:#FCD9B0">${esc(company)}</div>` : ''}
    <div style="margin-top:18px">
      ${lead.service ? chip(lead.service) : ''}${lead.budget ? chip(lead.budget) : ''}${lead.location ? chip(lead.location) : ''}
    </div>
  </td></tr>

  <!-- details -->
  <tr><td style="background:${C.card};padding:10px 30px 6px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row('Phone', lead.phone, tel)}
      ${row('Email', lead.email, `mailto:${lead.email}`)}
      ${company ? row('Company', company) : ''}
      ${lead.service ? row('Service', lead.service) : ''}
      ${lead.budget ? row('Budget', lead.budget) : ''}
      ${lead.location ? row('Site location', lead.location) : ''}
    </table>
  </td></tr>

  ${
    lead.message
      ? `<tr><td style="background:${C.card};padding:8px 30px 4px">
    <div style="font:700 11px ${FONT};letter-spacing:1px;text-transform:uppercase;color:${C.soft};margin-bottom:8px">Scope &amp; timeline</div>
    <div style="background:${C.orangeLight};border-left:3px solid ${C.orange};border-radius:12px;padding:14px 16px;font:500 14px/1.65 ${FONT};color:${C.ink};white-space:pre-wrap">${esc(lead.message)}</div>
  </td></tr>`
      : ''
  }

  <!-- actions -->
  <tr><td style="background:${C.card};border-radius:0 0 24px 24px;padding:24px 30px 28px">
    ${button(link, 'Open in admin →', true)}${button(tel, 'Call now', false)}${button(`mailto:${lead.email}?subject=${encodeURIComponent('Your project inquiry — Comfort Space')}`, 'Reply by email', false)}
    <div style="margin-top:10px;font:500 12px/1.6 ${FONT};color:${C.soft}">
      Received ${esc(ist(lead.createdAt))} IST · Replying to this email goes straight to ${esc(lead.name)}.
    </div>
  </td></tr>

  <!-- footer -->
  <tr><td align="center" style="padding:22px 20px 8px;font:500 11px/1.7 ${FONT};color:#94A3B8">
    <strong style="color:${C.soft}">${COMPANY.name}</strong> · Turnkey Interiors, Civil &amp; Project Management<br>
    ${esc(COMPANY.address)}<br>
    You receive this because a visitor used the Project Inquiry form on the website.
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    'NEW PROJECT INQUIRY — Comfort Space',
    '',
    `Name: ${lead.name}`,
    company && `Company: ${company}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email}`,
    lead.service && `Service: ${lead.service}`,
    lead.budget && `Budget: ${lead.budget}`,
    lead.location && `Site location: ${lead.location}`,
    lead.message && `\nScope & timeline:\n${lead.message}`,
    '',
    `Open in admin: ${link}`,
    `Received: ${ist(lead.createdAt)} IST`,
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, text };
}
