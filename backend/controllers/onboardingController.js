import { ClientOnboarding } from '../models/ClientOnboarding.js';

const APP_CATALOG = {
  crm: { appId: 'crm', appName: 'CRM (Unified Campus Portal)', shortCode: 'crm', category: 'Administrative Operations' },
  admissions: { appId: 'admissions', appName: 'Admissions Portal', shortCode: 'admissions', category: 'Administrative Operations' },
  sdms: { appId: 'sdms', appName: 'SDMS (Student Data Management)', shortCode: 'sdms', category: 'Student Management' },
  fees: { appId: 'fees', appName: 'Fees Management', shortCode: 'fees', category: 'Administrative Operations' },
  transport: { appId: 'transport', appName: 'Transport Management', shortCode: 'transport', category: 'Campus Operations' },
  hostel: { appId: 'hostel', appName: 'Hostel Management', shortCode: 'hostel', category: 'Campus Operations' },
  hrms: { appId: 'hrms', appName: 'HRMS & Payroll', shortCode: 'hrms', category: 'Administrative Operations' },
  ems: { appId: 'ems', appName: 'EMS (Examination Management)', shortCode: 'ems', category: 'Academics Operations' },
  stationery: { appId: 'stationery', appName: 'Stationery Management', shortCode: 'stationery', category: 'Campus Operations' },
  academics: { appId: 'academics', appName: 'Academic Management', shortCode: 'academics', category: 'Academics Operations' },
  library: { appId: 'library', appName: 'Library Management', shortCode: 'library', category: 'Academics Operations' },
  maintenance: { appId: 'maintenance', appName: 'Maintenance & Assets', shortCode: 'maintenance', category: 'Campus Operations' },
  recruitment: { appId: 'recruitment', appName: 'Staff Recruitment', shortCode: 'recruitment', category: 'Administrative Operations' },
  placement: { appId: 'placement', appName: 'Placement Training', shortCode: 'placement', category: 'Academics Operations' },
};

function sanitizeOrgCode(code = '') {
  return String(code)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function sanitizeCustomDomain(domain = '') {
  return String(domain)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^www\./, '');
}

function buildDomainUrls(urlPrefix, domainType, customDomain, appIds) {
  const mainPortalUrl =
    domainType === 'custom_domain'
      ? `crm.${customDomain}`
      : `${urlPrefix}-crm.campo.co.in`;

  const selectedApplications = appIds
    .map((id) => APP_CATALOG[id])
    .filter(Boolean)
    .map((app) => ({
      appId: app.appId,
      appName: app.appName,
      shortCode: app.shortCode,
      category: app.category,
      accessUrl:
        domainType === 'custom_domain'
          ? `${app.shortCode}.${customDomain}`
          : `${urlPrefix}-${app.shortCode}.campo.co.in`,
    }));

  const applicationAccessUrls = [
    mainPortalUrl,
    ...selectedApplications.map((app) => app.accessUrl),
  ];

  const portalUrls = {
    main: mainPortalUrl,
  };
  for (const app of selectedApplications) {
    portalUrls[app.shortCode] = app.accessUrl;
  }

  return { mainPortalUrl, selectedApplications, applicationAccessUrls, portalUrls };
}

// @desc    Check if an organization code is available
// @route   GET /api/onboarding/check-code/:code
// @access  Public
export async function checkOrganizationCode(req, res) {
  try {
    const normalized = sanitizeOrgCode(req.params.code);
    if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(normalized)) {
      return res.status(400).json({
        success: false,
        available: false,
        normalized,
        message: 'Code must be 3-32 characters using lowercase letters, numbers, and hyphens.',
      });
    }

    const existing = await ClientOnboarding.findOne({ organizationCode: normalized }).select('_id');
    return res.json({
      success: true,
      available: !existing,
      normalized,
      message: existing
        ? `Organization code "${normalized}" is already registered.`
        : `Organization code "${normalized}" is available.`,
    });
  } catch (error) {
    console.error('[Onboarding] Check code error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify organization code availability.',
    });
  }
}

// @desc    Register and store a new client onboarding configuration
// @route   POST /api/onboarding
// @access  Public
export async function createOnboarding(req, res) {
  try {
    const {
      organizationName,
      organizationCode,
      organizationType,
      organizationDetails = {},
      contactInfo = {},
      domainPreference = {},
      selectedAppIds = [],
    } = req.body;

    const cleanCode = sanitizeOrgCode(organizationCode);
    if (!organizationName?.trim() || !cleanCode) {
      return res.status(400).json({
        success: false,
        message: 'Organization Name and Unique Organization Code are required.',
      });
    }

    if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(cleanCode)) {
      return res.status(400).json({
        success: false,
        message: 'Organization Code must be 3-32 lowercase letters, numbers, or hyphens.',
      });
    }

    if (!contactInfo.primaryContactName?.trim() || !contactInfo.email?.trim() || !contactInfo.phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Primary contact name, email, and phone number are required.',
      });
    }

    const domainType = domainPreference.type;
    if (!['campo_domain', 'custom_domain'].includes(domainType)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid domain preference (Campo Domain or Organization Domain).',
      });
    }

    const cleanCustomDomain = domainType === 'custom_domain'
      ? sanitizeCustomDomain(domainPreference.customDomain)
      : '';

    const cleanCampoPrefix = domainType === 'campo_domain'
      ? sanitizeOrgCode(domainPreference.campoPrefix || cleanCode)
      : '';

    if (domainType === 'campo_domain' && !/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(cleanCampoPrefix)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid short suffix (3-32 lowercase letters, numbers, or hyphens) for your Campo domain URLs.',
      });
    }

    if (domainType === 'custom_domain' && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanCustomDomain)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid organization domain (e.g., clientdomain.edu.in).',
      });
    }

    if (!Array.isArray(selectedAppIds) || selectedAppIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one Campo application to onboard.',
      });
    }

    const existing = await ClientOnboarding.findOne({ organizationCode: cleanCode }).select('_id');
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Organization code "${cleanCode}" is already taken. Please choose a unique code.`,
      });
    }

    const normalizedAppIds = Array.from(
      new Set(['crm', ...(Array.isArray(selectedAppIds) ? selectedAppIds : [])])
    );

    const { mainPortalUrl, selectedApplications, applicationAccessUrls, portalUrls } = buildDomainUrls(
      cleanCampoPrefix || cleanCode,
      domainType,
      cleanCustomDomain,
      normalizedAppIds
    );

    if (selectedApplications.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid Campo applications were selected.',
      });
    }

    const onboarding = await ClientOnboarding.create({
      organizationName: organizationName.trim(),
      organizationCode: cleanCode,
      organizationType: (organizationType || 'Engineering / Degree College').trim(),
      organizationDetails: {
        description: (organizationDetails.description || '').trim(),
        address: (organizationDetails.address || '').trim(),
        city: (organizationDetails.city || '').trim(),
        state: (organizationDetails.state || '').trim(),
        website: (organizationDetails.website || '').trim(),
        studentStrength: (organizationDetails.studentStrength || '').trim(),
      },
      contactInfo: {
        primaryContactName: contactInfo.primaryContactName.trim(),
        designation: (contactInfo.designation || '').trim(),
        email: contactInfo.email.trim().toLowerCase(),
        phone: contactInfo.phone.trim(),
        alternatePhone: (contactInfo.alternatePhone || '').trim(),
      },
      domainPreference: {
        type: domainType,
        campoPrefix: cleanCampoPrefix,
        customDomain: cleanCustomDomain,
        mainPortalUrl,
      },
      selectedApplications,
      applicationAccessUrls,
      portalUrls,
      status: 'Pending Review',
    });

    console.log(
      `[Onboarding] New organization onboarded: ${onboarding.organizationName} (${onboarding.organizationCode}) with ${onboarding.selectedApplications.length} apps`
    );

    res.status(201).json({
      success: true,
      message: 'Organization onboarding configuration confirmed and saved successfully.',
      onboarding,
    });
  } catch (error) {
    console.error('[Onboarding] Create error:', error);
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An organization with this unique code already exists.',
      });
    }
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to save onboarding configuration.',
    });
  }
}

// @desc    Get configured portals and URLs by unique organization code (for external portals)
// @route   GET /api/onboarding/config/:code
// @access  Public
export async function getOnboardingConfigByCode(req, res) {
  try {
    const cleanCode = sanitizeOrgCode(req.params.code);
    if (!cleanCode) {
      return res.status(400).json({
        success: false,
        message: 'Organization code is required.',
      });
    }

    const onboarding = await ClientOnboarding.findOne({ organizationCode: cleanCode }).select(
      'organizationName organizationCode organizationType domainPreference selectedApplications applicationAccessUrls portalUrls status createdAt updatedAt'
    );

    if (!onboarding) {
      return res.status(404).json({
        success: false,
        message: `No onboarding configuration found for organization code "${cleanCode}".`,
      });
    }

    const portalUrlsObj =
      onboarding.portalUrls instanceof Map
        ? Object.fromEntries(onboarding.portalUrls)
        : onboarding.portalUrls || {};

    return res.json({
      success: true,
      organizationCode: onboarding.organizationCode,
      organizationName: onboarding.organizationName,
      organizationType: onboarding.organizationType,
      status: onboarding.status,
      domainPreference: onboarding.domainPreference,
      configuredPortals: onboarding.selectedApplications,
      portalUrls: portalUrlsObj,
      applicationAccessUrls: onboarding.applicationAccessUrls,
    });
  } catch (error) {
    console.error('[Onboarding] Config lookup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organization portal configuration.',
    });
  }
}

// @desc    Get all client onboardings with search and filters
// @route   GET /api/onboarding
// @access  Private (Admin)
export async function getOnboardings(req, res) {
  try {
    const { status, domainType, search, page = 1, limit = 25 } = req.query;
    const query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (domainType && domainType !== 'All') {
      query['domainPreference.type'] = domainType;
    }

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { organizationName: { $regex: s, $options: 'i' } },
        { organizationCode: { $regex: s, $options: 'i' } },
        { 'contactInfo.primaryContactName': { $regex: s, $options: 'i' } },
        { 'contactInfo.email': { $regex: s, $options: 'i' } },
        { 'domainPreference.customDomain': { $regex: s, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 25;
    const skip = (pageNum - 1) * limitNum;

    const [onboardings, total] = await Promise.all([
      ClientOnboarding.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      ClientOnboarding.countDocuments(query),
    ]);

    res.json({
      success: true,
      count: onboardings.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      onboardings,
    });
  } catch (error) {
    console.error('[Onboarding] List error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve client onboarding records.',
    });
  }
}

// @desc    Get onboarding stats summary
// @route   GET /api/onboarding/stats/summary
// @access  Private (Admin)
export async function getOnboardingStats(req, res) {
  try {
    const [total, pendingReview, provisioning, active, onHold, campoDomainCount, customDomainCount] =
      await Promise.all([
        ClientOnboarding.countDocuments(),
        ClientOnboarding.countDocuments({ status: 'Pending Review' }),
        ClientOnboarding.countDocuments({ status: 'Provisioning' }),
        ClientOnboarding.countDocuments({ status: 'Active' }),
        ClientOnboarding.countDocuments({ status: 'On Hold' }),
        ClientOnboarding.countDocuments({ 'domainPreference.type': 'campo_domain' }),
        ClientOnboarding.countDocuments({ 'domainPreference.type': 'custom_domain' }),
      ]);

    res.json({
      success: true,
      stats: {
        total,
        pendingReview,
        provisioning,
        active,
        onHold,
        campoDomainCount,
        customDomainCount,
      },
    });
  } catch (error) {
    console.error('[Onboarding] Stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load onboarding statistics.',
    });
  }
}

// @desc    Update onboarding status
// @route   PATCH /api/onboarding/:id/status
// @access  Private (Admin)
export async function updateOnboardingStatus(req, res) {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Pending Review', 'Provisioning', 'Active', 'On Hold'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid onboarding status.',
      });
    }

    const onboarding = await ClientOnboarding.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!onboarding) {
      return res.status(404).json({
        success: false,
        message: 'Onboarding record not found.',
      });
    }

    res.json({
      success: true,
      message: `Status updated to ${status}`,
      onboarding,
    });
  } catch (error) {
    console.error('[Onboarding] Status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update onboarding status.',
    });
  }
}

// @desc    Add admin note to onboarding record
// @route   POST /api/onboarding/:id/notes
// @access  Private (Admin)
export async function addOnboardingNote(req, res) {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note text cannot be empty.',
      });
    }

    const onboarding = await ClientOnboarding.findById(req.params.id);
    if (!onboarding) {
      return res.status(404).json({
        success: false,
        message: 'Onboarding record not found.',
      });
    }

    onboarding.notes.unshift({
      text: text.trim(),
      author: req.admin?.name || 'Admin',
      createdAt: new Date(),
    });

    await onboarding.save();

    res.json({
      success: true,
      message: 'Note added successfully.',
      onboarding,
    });
  } catch (error) {
    console.error('[Onboarding] Add note error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add note.',
    });
  }
}

// @desc    Update onboarding configuration (organization info, domain preference, selected portals & URLs)
// @route   PUT /api/onboarding/:id
// @access  Private (Admin)
export async function updateOnboarding(req, res) {
  try {
    const onboarding = await ClientOnboarding.findById(req.params.id);
    if (!onboarding) {
      return res.status(404).json({
        success: false,
        message: 'Onboarding record not found.',
      });
    }

    const {
      organizationName,
      organizationType,
      organizationDetails,
      contactInfo,
      domainPreference,
      selectedAppIds,
      customPortalUrls = {},
    } = req.body;

    if (organizationName !== undefined) {
      if (!organizationName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Organization Name cannot be empty.',
        });
      }
      onboarding.organizationName = organizationName.trim();
    }

    if (organizationType !== undefined) {
      onboarding.organizationType = String(organizationType).trim() || onboarding.organizationType;
    }

    if (organizationDetails && typeof organizationDetails === 'object') {
      onboarding.organizationDetails = {
        ...onboarding.organizationDetails?.toObject?.(),
        ...organizationDetails,
      };
    }

    if (contactInfo && typeof contactInfo === 'object') {
      onboarding.contactInfo = {
        ...onboarding.contactInfo?.toObject?.(),
        ...contactInfo,
      };
    }

    const domainType = domainPreference?.type || onboarding.domainPreference?.type || 'campo_domain';
    if (!['campo_domain', 'custom_domain'].includes(domainType)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid domain preference (Campo Domain or Custom Domain).',
      });
    }

    const cleanCustomDomain =
      domainType === 'custom_domain'
        ? sanitizeCustomDomain(domainPreference?.customDomain ?? onboarding.domainPreference?.customDomain)
        : '';

    const cleanCampoPrefix =
      domainType === 'campo_domain'
        ? sanitizeOrgCode(
            domainPreference?.campoPrefix ??
              onboarding.domainPreference?.campoPrefix ??
              onboarding.organizationCode
          )
        : '';

    if (domainType === 'custom_domain' && !cleanCustomDomain) {
      return res.status(400).json({
        success: false,
        message: 'Custom domain is required when Custom Domain mode is selected.',
      });
    }

    if (domainType === 'campo_domain' && !/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(cleanCampoPrefix)) {
      return res.status(400).json({
        success: false,
        message: 'Campo prefix must be 3-32 lowercase letters, numbers, or hyphens.',
      });
    }

    const appIdsToUse = Array.isArray(selectedAppIds)
      ? [...new Set(selectedAppIds.filter((id) => APP_CATALOG[id]))]
      : (onboarding.selectedApplications || []).map((a) => a.appId).filter((id) => APP_CATALOG[id]);

    if (appIdsToUse.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one application must be selected.',
      });
    }

    const built = buildDomainUrls(
      cleanCampoPrefix || onboarding.organizationCode,
      domainType,
      cleanCustomDomain,
      appIdsToUse
    );

    const existingUrlMap = new Map(
      (onboarding.selectedApplications || []).map((a) => [a.appId, a.accessUrl])
    );

    const crmOverride = typeof customPortalUrls?.crm === 'string' ? customPortalUrls.crm.trim() : '';
    const finalMainPortalUrl =
      crmOverride ||
      String(domainPreference?.mainPortalUrl || '').trim() ||
      built.mainPortalUrl;

    const finalSelectedApplications = built.selectedApplications.map((app) => {
      const override = customPortalUrls?.[app.appId];
      const cleanedOverride = typeof override === 'string' ? override.trim() : '';
      const resolvedUrl =
        cleanedOverride ||
        (app.appId === 'crm' ? finalMainPortalUrl : '') ||
        (!domainPreference && existingUrlMap.get(app.appId)) ||
        app.accessUrl;
      return {
        ...app,
        accessUrl: resolvedUrl,
      };
    });

    const finalPortalUrls = { main: finalMainPortalUrl };
    for (const app of finalSelectedApplications) {
      finalPortalUrls[app.shortCode] = app.accessUrl;
    }

    onboarding.domainPreference = {
      type: domainType,
      campoPrefix: cleanCampoPrefix,
      customDomain: cleanCustomDomain,
      mainPortalUrl: finalMainPortalUrl,
    };
    onboarding.selectedApplications = finalSelectedApplications;
    onboarding.applicationAccessUrls = [...new Set([
      finalMainPortalUrl,
      ...finalSelectedApplications.map((a) => a.accessUrl),
    ])];
    onboarding.portalUrls = finalPortalUrls;

    await onboarding.save();

    res.json({
      success: true,
      message: 'Onboarding configuration updated successfully.',
      onboarding,
    });
  } catch (error) {
    console.error('[Onboarding] Update error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update onboarding configuration.',
    });
  }
}

// @desc    Delete onboarding record
// @route   DELETE /api/onboarding/:id
// @access  Private (Admin)
export async function deleteOnboarding(req, res) {
  try {
    const onboarding = await ClientOnboarding.findByIdAndDelete(req.params.id);
    if (!onboarding) {
      return res.status(404).json({
        success: false,
        message: 'Onboarding record not found.',
      });
    }

    res.json({
      success: true,
      message: 'Onboarding configuration deleted.',
    });
  } catch (error) {
    console.error('[Onboarding] Delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete onboarding record.',
    });
  }
}
