import mongoose from 'mongoose';

const selectedApplicationSchema = new mongoose.Schema(
  {
    appId: { type: String, required: true, trim: true },
    appName: { type: String, required: true, trim: true },
    shortCode: { type: String, required: true, trim: true, lowercase: true },
    category: { type: String, default: '', trim: true },
    accessUrl: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const clientOnboardingSchema = new mongoose.Schema(
  {
    organizationName: {
      type: String,
      required: [true, 'Organization / Institution Name is required'],
      trim: true,
    },
    organizationCode: {
      type: String,
      required: [true, 'Unique Organization Code is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/,
        'Organization code must be 3-32 lowercase alphanumeric characters or hyphens',
      ],
    },
    organizationType: {
      type: String,
      default: 'Engineering / Degree College',
      trim: true,
    },
    organizationDetails: {
      description: { type: String, default: '', trim: true },
      address: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
      website: { type: String, default: '', trim: true },
      studentStrength: { type: String, default: '', trim: true },
    },
    contactInfo: {
      primaryContactName: {
        type: String,
        required: [true, 'Primary contact name is required'],
        trim: true,
      },
      designation: {
        type: String,
        default: '',
        trim: true,
      },
      email: {
        type: String,
        required: [true, 'Contact email is required'],
        trim: true,
        lowercase: true,
      },
      phone: {
        type: String,
        required: [true, 'Contact phone is required'],
        trim: true,
      },
      alternatePhone: {
        type: String,
        default: '',
        trim: true,
      },
    },
    domainPreference: {
      type: {
        type: String,
        enum: ['campo_domain', 'custom_domain'],
        required: [true, 'Domain preference type is required'],
      },
      campoPrefix: {
        type: String,
        default: '',
        trim: true,
        lowercase: true,
      },
      customDomain: {
        type: String,
        default: '',
        trim: true,
        lowercase: true,
      },
      mainPortalUrl: {
        type: String,
        required: true,
        trim: true,
      },
    },
    selectedApplications: {
      type: [selectedApplicationSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one application must be selected',
      },
    },
    applicationAccessUrls: {
      type: [String],
      default: [],
    },
    portalUrls: {
      type: Map,
      of: String,
      default: {},
    },
    status: {
      type: String,
      enum: ['Pending Review', 'Provisioning', 'Active', 'On Hold'],
      default: 'Pending Review',
    },
    notes: [
      {
        text: { type: String, required: true },
        author: { type: String, default: 'Admin' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

clientOnboardingSchema.index({ status: 1, createdAt: -1 });
clientOnboardingSchema.index({
  organizationName: 'text',
  organizationCode: 'text',
  'contactInfo.primaryContactName': 'text',
  'contactInfo.email': 'text',
});

export const ClientOnboarding = mongoose.model('ClientOnboarding', clientOnboardingSchema);
