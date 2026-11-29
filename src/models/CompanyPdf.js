import mongoose from 'mongoose';

const companyPdfSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: 'Comfort Space Company Profile',
      trim: true,
      maxlength: 160,
    },
    originalName: {
      type: String,
      default: 'ComfortSpace-Company-Profile.pdf',
      trim: true,
    },
    filename: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      default: 0,
    },
    mimeType: {
      type: String,
      default: 'application/pdf',
    },
    url: {
      type: String,
      default: '',
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const CompanyPdf = mongoose.model('CompanyPdf', companyPdfSchema);
export default CompanyPdf;
