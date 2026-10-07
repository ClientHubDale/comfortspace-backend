import mongoose from 'mongoose';
import Lead, { LEAD_STATUSES } from '../models/Lead.js';
import ApiError from '../utils/ApiError.js';
import { sendLeadAlert } from '../config/mailer.js';

const PAGE_SIZE = 20;

const findOr404 = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Enquiry not found');
  const lead = await Lead.findById(id);
  if (!lead) throw new ApiError(404, 'Enquiry not found');
  return lead;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Filter shared by the list and the CSV export: ?status=New&q=search */
const filterFrom = (query) => {
  const filter = {};
  if (LEAD_STATUSES.includes(query.status)) filter.status = query.status;
  const q = String(query.q || '').trim().slice(0, 100);
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: re }, { email: re }, { phone: re }, { company: re }, { location: re }];
  }
  return filter;
};

/* ---------- public ---------- */

/** POST /api/leads — a Project Inquiry from the website */
export const createLead = async (req, res) => {
  const { hp_field: trap, ...data } = req.body;
  // honeypot filled → a bot: answer as if it worked, store nothing
  if (trap) {
    console.warn(`[Leads] Spam trap filled — enquiry from "${data.name}" <${data.email}> ignored`);
    return res.status(201).json({ success: true, data: { received: true } });
  }

  const lead = await Lead.create({
    ...data,
    company: data.company || '',
    ip: req.ip || '',
    userAgent: String(req.get('user-agent') || '').slice(0, 400),
  });

  // the email goes out in the background; the visitor gets their answer now
  sendLeadAlert(lead);

  res.status(201).json({ success: true, data: { received: true, id: lead._id } });
};

/* ---------- admin ---------- */

/** GET /api/admin/leads?status=&q=&page= */
export const listLeads = async (req, res) => {
  const filter = filterFrom(req.query);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const [items, total] = await Promise.all([
    Lead.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select('-ip -userAgent'),
    Lead.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) } });
};

/** GET /api/admin/leads/summary — counts per status + the latest few */
export const leadSummary = async (req, res) => {
  const [groups, latest] = await Promise.all([
    Lead.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Lead.find().sort({ createdAt: -1 }).limit(5).select('name company service status createdAt'),
  ]);
  const counts = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0]));
  for (const g of groups) counts[g._id] = g.n;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  res.json({ success: true, data: { counts, total, latest } });
};

export const getLead = async (req, res) => {
  res.json({ success: true, data: await findOr404(req.params.id) });
};

/** PATCH /api/admin/leads/:id — status and/or internal notes */
export const updateLead = async (req, res) => {
  const lead = await findOr404(req.params.id);
  lead.set(req.body);
  await lead.save();
  res.json({ success: true, data: lead });
};

export const deleteLead = async (req, res) => {
  const lead = await findOr404(req.params.id);
  await lead.deleteOne();
  res.json({ success: true, data: { id: lead._id } });
};

/** "02/10/2026 22:23" in Indian time, whatever zone the server runs in */
const istStamp = (d) =>
  new Date(d)
    .toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    .replace(',', '');

/** GET /api/admin/leads/export.csv?status=&q= — opens in Excel */
export const exportLeads = async (req, res) => {
  const leads = await Lead.find(filterFrom(req.query)).sort({ createdAt: -1 }).lean();
  const cols = [
    ['Date (IST)', (l) => istStamp(l.createdAt)],
    ['Status', (l) => l.status],
    ['Name', (l) => l.name],
    ['Company', (l) => l.company],
    ['Phone', (l) => l.phone],
    ['Email', (l) => l.email],
    ['Service', (l) => l.service],
    ['Budget', (l) => l.budget],
    ['Location', (l) => l.location],
    ['Details', (l) => l.message],
    ['Notes', (l) => l.notes],
  ];
  const cell = (v) => {
    let s = String(v ?? '');
    // stop spreadsheet apps from running a value as a formula (plain phone numbers like +91 98… are fine)
    if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s()-]+$/.test(s))) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [cols.map(([h]) => cell(h)).join(','), ...leads.map((l) => cols.map(([, get]) => cell(get(l))).join(','))].join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="comfortspace-enquiries-${stamp}.csv"`);
  res.send('﻿' + csv); // BOM so Excel reads ₹ and other characters correctly
};
