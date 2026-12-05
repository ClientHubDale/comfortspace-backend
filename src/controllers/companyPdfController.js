import path from 'path';
import fs from 'fs';
import CompanyPdf from '../models/CompanyPdf.js';
import ApiError from '../utils/ApiError.js';

const PUBLIC_FALLBACK_PDF_URL =
  process.env.PUBLIC_PDF_URL || 'https://www.comfortspace.in/ComfortSpace-Company-Profile.pdf';

const getFallbackPath = () => {
  const localWebsitePdf = path.resolve('../comfortspace/public/ComfortSpace-Company-Profile.pdf');
  if (fs.existsSync(localWebsitePdf)) return localWebsitePdf;
  return null;
};

/** GET /api/company-pdf & GET /api/admin/company-pdf */
export const getPdf = async (req, res) => {
  let doc = await CompanyPdf.findOne().sort({ updatedAt: -1 });

  if (!doc) {
    const fallback = getFallbackPath();
    if (fallback) {
      const stats = fs.statSync(fallback);
      return res.json({
        success: true,
        data: {
          title: 'Comfort Space Company Profile',
          originalName: 'ComfortSpace-Company-Profile.pdf',
          filename: 'ComfortSpace-Company-Profile.pdf',
          size: stats.size,
          url: '/api/company-pdf/file',
          isPublished: true,
          updatedAt: stats.mtime,
          isDefault: true,
        },
      });
    }

    return res.json({
      success: true,
      data: {
        title: 'Comfort Space Company Profile',
        originalName: 'ComfortSpace-Company-Profile.pdf',
        filename: 'ComfortSpace-Company-Profile.pdf',
        size: 10166700,
        url: PUBLIC_FALLBACK_PDF_URL,
        isPublished: true,
        isDefault: true,
      },
    });
  }

  res.json({
    success: true,
    data: {
      id: doc._id,
      title: doc.title,
      originalName: doc.originalName,
      filename: doc.filename,
      size: doc.size,
      mimeType: doc.mimeType,
      url: '/api/company-pdf/file',
      isPublished: doc.isPublished,
      updatedAt: doc.updatedAt,
      isDefault: false,
    },
  });
};

/** GET /api/company-pdf/file — Streams the PDF directly in the browser with inline disposition */
export const servePdf = async (req, res) => {
  const doc = await CompanyPdf.findOne().sort({ updatedAt: -1 });

  let targetPath = null;
  let filename = 'ComfortSpace-Company-Profile.pdf';

  if (doc && doc.path && fs.existsSync(doc.path)) {
    targetPath = doc.path;
    filename = doc.originalName || doc.filename || filename;
  } else {
    targetPath = getFallbackPath();
  }

  if (!targetPath || !fs.existsSync(targetPath)) {
    return res.redirect(302, PUBLIC_FALLBACK_PDF_URL);
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
  res.setHeader('Cache-Control', 'public, max-age=300');

  res.sendFile(path.resolve(targetPath));
};

/** POST /api/admin/company-pdf — Upload or replace the single active company PDF */
export const uploadOrUpdatePdf = async (req, res) => {
  const file = req.file;
  if (!file) {
    throw new ApiError(400, 'Please select a valid PDF file to upload');
  }

  const title = (req.body?.title || file.originalname.replace(/\.[^/.]+$/, '')).trim();

  // Find any existing PDF record
  const existingDocs = await CompanyPdf.find();

  // Remove old files from disk to ensure only one PDF is kept
  for (const oldDoc of existingDocs) {
    if (oldDoc.path && oldDoc.path !== file.path && fs.existsSync(oldDoc.path)) {
      try {
        fs.unlinkSync(oldDoc.path);
      } catch (err) {
        console.warn(`[PDF] Could not remove old PDF ${oldDoc.path}:`, err.message);
      }
    }
  }

  // Remove any previous records from MongoDB (singleton enforcement)
  await CompanyPdf.deleteMany({});

  // Sync to website public directory if accessible so static links also work immediately
  try {
    const websitePublicPath = path.resolve('../comfortspace/public/ComfortSpace-Company-Profile.pdf');
    const websitePublicDir = path.dirname(websitePublicPath);
    if (fs.existsSync(websitePublicDir)) {
      fs.copyFileSync(file.path, websitePublicPath);
    }
  } catch (syncErr) {
    console.warn('[PDF] Could not sync to client public directory:', syncErr.message);
  }

  const newDoc = await CompanyPdf.create({
    title,
    originalName: file.originalname,
    filename: file.filename,
    path: file.path,
    size: file.size,
    mimeType: file.mimetype || 'application/pdf',
    url: '/api/company-pdf/file',
    isPublished: true,
  });

  res.status(201).json({
    success: true,
    message: 'Company profile PDF uploaded successfully',
    data: {
      id: newDoc._id,
      title: newDoc.title,
      originalName: newDoc.originalName,
      filename: newDoc.filename,
      size: newDoc.size,
      mimeType: newDoc.mimeType,
      url: '/api/company-pdf/file',
      isPublished: newDoc.isPublished,
      updatedAt: newDoc.updatedAt,
    },
  });
};

/** PATCH /api/admin/company-pdf — Edit the title or status of the existing PDF */
export const updatePdfDetails = async (req, res) => {
  const { title, isPublished } = req.body || {};

  const doc = await CompanyPdf.findOne().sort({ updatedAt: -1 });
  if (!doc) {
    throw new ApiError(404, 'No company PDF document found to edit. Please upload a PDF first.');
  }

  if (title !== undefined) doc.title = String(title).trim().slice(0, 160);
  if (isPublished !== undefined) doc.isPublished = Boolean(isPublished);

  await doc.save();

  res.json({
    success: true,
    message: 'PDF details updated successfully',
    data: {
      id: doc._id,
      title: doc.title,
      originalName: doc.originalName,
      filename: doc.filename,
      size: doc.size,
      mimeType: doc.mimeType,
      url: '/api/company-pdf/file',
      isPublished: doc.isPublished,
      updatedAt: doc.updatedAt,
    },
  });
};

/** DELETE /api/admin/company-pdf — Delete the current company PDF */
export const deletePdf = async (req, res) => {
  const doc = await CompanyPdf.findOne().sort({ updatedAt: -1 });
  if (!doc) {
    return res.json({ success: true, message: 'No PDF was currently stored' });
  }

  if (doc.path && fs.existsSync(doc.path)) {
    try {
      fs.unlinkSync(doc.path);
    } catch (err) {
      console.warn(`[PDF] Could not remove file ${doc.path}:`, err.message);
    }
  }

  await CompanyPdf.deleteMany({});

  res.json({
    success: true,
    message: 'Company PDF deleted successfully',
  });
};
