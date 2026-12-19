import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Globe,
  Layers,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ExternalLink,
  Search,
  Download,
  RotateCcw,
} from 'lucide-react';
import {
  ONBOARDING_APPLICATIONS,
  ONBOARDING_APP_GROUPS,
  ORGANIZATION_TYPES,
  STUDENT_STRENGTH_OPTIONS,
  sanitizeOrgCode,
  sanitizeCustomDomain,
  getMainPortalUrl,
  getAppAccessUrl,
} from '../data/onboardingApps';
import { checkOrganizationCode, submitClientOnboarding } from '../services/api';
import { SEO } from '../components/SEO';

const STEPS = [
  { id: 1, title: 'Organization Details', short: 'Organization', icon: Building2 },
  { id: 2, title: 'Domain Preference', short: 'Domain', icon: Globe },
  { id: 3, title: 'Application Selection', short: 'Applications', icon: Layers },
  { id: 4, title: 'Configuration Confirmation', short: 'Confirm', icon: CheckCircle2 },
];

const CATEGORIES = [
  'All',
  'Academics Operations',
  'Administrative Operations',
  'Campus Operations',
  'Student Management & Engagement',
];

export function ClientOnboardingPage({ onNavigate, embedded = false, onBackToList }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);

  // Form State
  const [organizationName, setOrganizationName] = useState('');
  const [organizationCode, setOrganizationCode] = useState('');
  const [organizationType, setOrganizationType] = useState('Engineering / Degree College');
  const [studentStrength, setStudentStrength] = useState('1,500 – 5,000 students');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');

  // Contact Info
  const [primaryContactName, setPrimaryContactName] = useState('');
  const [designation, setDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');

  // Domain Preference
  const [domainType, setDomainType] = useState('campo_domain');
  const [campoPrefix, setCampoPrefix] = useState('');
  const [prefixManuallyEdited, setPrefixManuallyEdited] = useState(false);
  const [customDomain, setCustomDomain] = useState('');

  // Applications
  const [selectedAppIds, setSelectedAppIds] = useState(['crm', 'sdms', 'fees']);
  const [appCategoryFilter, setAppCategoryFilter] = useState('All');
  const [appSearch, setAppSearch] = useState('');

  // Code Availability Check
  const [codeCheck, setCodeCheck] = useState({ status: 'idle', message: '' });

  // Submission & Confirmation
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedOnboarding, setSavedOnboarding] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Auto-suggest organization code from organization name
  useEffect(() => {
    if (!codeManuallyEdited && organizationName) {
      const suggested = sanitizeOrgCode(organizationName);
      setOrganizationCode(suggested);
    }
  }, [organizationName, codeManuallyEdited]);

  // Auto-sync Campo URL short suffix from organization code unless edited manually
  useEffect(() => {
    if (!prefixManuallyEdited && organizationCode) {
      setCampoPrefix(sanitizeOrgCode(organizationCode));
    }
  }, [organizationCode, prefixManuallyEdited]);

  // Debounced availability check for unique organization code
  useEffect(() => {
    const clean = sanitizeOrgCode(organizationCode);
    if (!clean || clean.length < 3) {
      setCodeCheck({
        status: clean.length > 0 ? 'invalid' : 'idle',
        message: clean.length > 0 ? 'Code must be at least 3 characters (a-z, 0-9, -).' : '',
      });
      return;
    }

    setCodeCheck({ status: 'checking', message: 'Checking availability...' });
    const timer = setTimeout(async () => {
      try {
        const res = await checkOrganizationCode(clean);
        if (res.available) {
          setCodeCheck({ status: 'available', message: res.message });
        } else {
          setCodeCheck({ status: 'taken', message: res.message });
        }
      } catch (err) {
        setCodeCheck({
          status: err.status === 400 ? 'invalid' : 'idle',
          message: err.message || '',
        });
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [organizationCode]);

  const effectiveCode = sanitizeOrgCode(organizationCode) || 'client1';
  const effectiveCampoPrefix = sanitizeOrgCode(campoPrefix) || effectiveCode;
  const effectiveCustomDomain = sanitizeCustomDomain(customDomain) || 'clientdomain.edu.in';
  const mainPortalUrl = getMainPortalUrl(effectiveCampoPrefix, domainType, effectiveCustomDomain);

  const selectedAppsWithUrls = useMemo(() => {
    return ONBOARDING_APPLICATIONS.filter((app) => selectedAppIds.includes(app.id)).map((app) => ({
      ...app,
      accessUrl: getAppAccessUrl(effectiveCampoPrefix, domainType, effectiveCustomDomain, app.shortCode),
    }));
  }, [selectedAppIds, effectiveCampoPrefix, domainType, effectiveCustomDomain]);

  const filteredApps = useMemo(() => {
    return ONBOARDING_APPLICATIONS.filter((app) => {
      const matchesCat = appCategoryFilter === 'All' || app.category === appCategoryFilter;
      const q = appSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.fullName.toLowerCase().includes(q) ||
        app.shortCode.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [appCategoryFilter, appSearch]);

  const toggleApp = (appId) => {
    const app = ONBOARDING_APPLICATIONS.find((a) => a.id === appId);
    if (app?.mandatory) return;
    setSelectedAppIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const validateStep = (step) => {
    setErrorMessage('');
    if (step === 1) {
      if (!organizationName.trim()) {
        setErrorMessage('Please enter the Organization / Institution Name.');
        return false;
      }
      const clean = sanitizeOrgCode(organizationCode);
      if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(clean)) {
        setErrorMessage('Unique Organization Code must be 3–32 lowercase letters, numbers, or hyphens.');
        return false;
      }
      if (codeCheck.status === 'taken') {
        setErrorMessage(`Organization code "${clean}" is already registered. Please choose another.`);
        return false;
      }
      if (!primaryContactName.trim() || !email.trim() || !phone.trim()) {
        setErrorMessage('Please provide Primary Contact Name, Official Email, and Phone Number.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrorMessage('Please enter a valid email address.');
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (domainType === 'campo_domain') {
        const cleanPrefix = sanitizeOrgCode(campoPrefix || organizationCode);
        if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(cleanPrefix)) {
          setErrorMessage('Please enter a valid short suffix (3–32 lowercase letters, numbers, or hyphens) for your Campo domain URLs.');
          return false;
        }
      }
      if (domainType === 'custom_domain') {
        const cleanDomain = sanitizeCustomDomain(customDomain);
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanDomain)) {
          setErrorMessage('Please enter a valid organization domain (e.g. clientdomain.edu.in).');
          return false;
        }
      }
      return true;
    }

    if (step === 3) {
      if (selectedAppIds.length === 0) {
        setErrorMessage('Please select at least one Campo application to include in your configuration.');
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(4, prev + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setErrorMessage('');
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        organizationName: organizationName.trim(),
        organizationCode: sanitizeOrgCode(organizationCode),
        organizationType,
        organizationDetails: {
          description: description.trim(),
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          website: website.trim(),
          studentStrength,
        },
        contactInfo: {
          primaryContactName: primaryContactName.trim(),
          designation: designation.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          alternatePhone: alternatePhone.trim(),
        },
        domainPreference: {
          type: domainType,
          campoPrefix:
            domainType === 'campo_domain'
              ? sanitizeOrgCode(campoPrefix || organizationCode)
              : '',
          customDomain: domainType === 'custom_domain' ? sanitizeCustomDomain(customDomain) : '',
        },
        selectedAppIds,
      };

      const res = await submitClientOnboarding(payload);
      setSavedOnboarding(res.onboarding);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save onboarding configuration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadConfig = () => {
    if (!savedOnboarding) return;
    const blob = new Blob([JSON.stringify(savedOnboarding, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${savedOnboarding.organizationCode}-campo-onboarding.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setSavedOnboarding(null);
    setCurrentStep(1);
    setOrganizationName('');
    setOrganizationCode('');
    setCodeManuallyEdited(false);
    setPrimaryContactName('');
    setDesignation('');
    setEmail('');
    setPhone('');
    setAlternatePhone('');
    setCity('');
    setStateName('');
    setAddress('');
    setWebsite('');
    setDescription('');
    setDomainType('campo_domain');
    setCustomDomain('');
    setSelectedAppIds(['crm', 'sdms', 'fees']);
    setErrorMessage('');
  };

  return (
    <div className={embedded ? 'pb-10' : 'min-h-screen bg-[#F8FAFC] pt-24 pb-20 sm:pt-28'}>
      {!embedded && (
        <SEO
          title="Client Onboarding | Campo Institutional Platform"
          description="Register your institution, choose your domain preference, and select Campo applications for your campus."
          canonical="https://campo.co.in/onboarding"
        />
      )}

      <div className={embedded ? 'max-w-5xl mx-auto' : 'container-campo max-w-5xl'}>
        {/* Page Header */}
        {!embedded && (
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-campo-navy px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-campo-teal" />
              <span>CAMPO | Client Onboarding</span>
            </div>
            <h1 className="mt-4 font-outfit text-3xl font-extrabold tracking-tight text-campo-navy sm:text-4xl">
              Configure Your Institutional Workspace
            </h1>
            <p className="mx-auto mt-2.5 max-w-2xl text-sm text-slate-600 sm:text-base">
              Register your organization identity, select how your portals are accessed, and pick the
              Campo applications required for your campus.
            </p>
          </div>
        )}

        {/* Confirmed / Saved State */}
        {savedOnboarding ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-elevated sm:p-8"
          >
            <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-4 ring-emerald-500/10">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 uppercase">
                    Configuration Confirmed
                  </span>
                  <h2 className="mt-1 font-outfit text-2xl font-bold text-campo-navy">
                    {savedOnboarding.organizationName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Organization Code:{' '}
                    <span className="font-mono font-bold text-campo-navy">
                      {savedOnboarding.organizationCode}
                    </span>{' '}
                    · Status: <span className="font-semibold text-amber-600">{savedOnboarding.status}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadConfig}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-campo-navy px-4 py-2 text-xs font-semibold text-white hover:bg-campo-secondary cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Onboard Another Client</span>
                </button>
              </div>
            </div>

            {/* Summary Grid */}
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Organization & Contact
                </h3>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Type:</dt>
                    <dd className="font-semibold text-slate-800">{savedOnboarding.organizationType}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Contact:</dt>
                    <dd className="font-semibold text-slate-800">
                      {savedOnboarding.contactInfo?.primaryContactName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Email:</dt>
                    <dd className="font-medium text-slate-800">{savedOnboarding.contactInfo?.email}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Phone:</dt>
                    <dd className="font-medium text-slate-800">{savedOnboarding.contactInfo?.phone}</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Domain Preference
                </h3>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Mode:</dt>
                    <dd className="font-semibold text-campo-navy">
                      {savedOnboarding.domainPreference?.type === 'custom_domain'
                        ? "Organization's Own Domain"
                        : 'Campo Domain'}
                    </dd>
                  </div>
                  {savedOnboarding.domainPreference?.customDomain && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Custom Domain:</dt>
                      <dd className="font-mono font-semibold text-slate-800">
                        {savedOnboarding.domainPreference.customDomain}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Main Portal:</dt>
                    <dd className="font-mono font-bold text-campo-teal-dark">
                      {savedOnboarding.domainPreference?.mainPortalUrl}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Selected Apps:</dt>
                    <dd className="font-semibold text-slate-800">
                      {savedOnboarding.selectedApplications?.length || 0} Modules
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Application Access URLs Table */}
            <div className="mt-6">
              <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase mb-3">
                Configured Application Access URLs
              </h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Application</th>
                      <th className="px-4 py-3 hidden sm:table-cell">Category</th>
                      <th className="px-4 py-3">Access URL</th>
                      <th className="px-4 py-3 text-right">Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-blue-50/30">
                      <td className="px-4 py-3 font-bold text-campo-navy">Main Institutional Portal</td>
                      <td className="px-4 py-3 text-xs text-slate-500 hidden sm:table-cell">Core Entry</td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-campo-navy">
                        {savedOnboarding.domainPreference?.mainPortalUrl}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy('main-portal', savedOnboarding.domainPreference?.mainPortalUrl)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {copiedKey === 'main-portal' ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                    {savedOnboarding.selectedApplications?.map((app) => (
                      <tr key={app.appId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-800">{app.appName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 hidden sm:table-cell">
                          {app.category}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-medium text-campo-teal-dark">
                          {app.accessUrl}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopy(app.appId, app.accessUrl)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedKey === app.appId ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-500">
              <span>This configuration is stored as the reference for your organization setup.</span>
              <button
                type="button"
                onClick={() => (embedded && onBackToList ? onBackToList() : onNavigate?.('/'))}
                className="inline-flex items-center gap-1 font-semibold text-campo-navy hover:underline cursor-pointer"
              >
                <span>{embedded ? 'View All Onboarded Clients' : 'Back to Home'}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        ) : (
          <>
            {/* Stepper Header */}
            <div className="mb-8 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs sm:p-4">
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((step) => {
                  const Icon = step.icon;
                  const isActive = currentStep === step.id;
                  const isCompleted = currentStep > step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        if (step.id < currentStep) {
                          setErrorMessage('');
                          setCurrentStep(step.id);
                        }
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-left transition-all sm:justify-start sm:px-3.5 ${
                        isActive
                          ? 'bg-campo-navy text-white shadow-sm'
                          : isCompleted
                          ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80 cursor-pointer'
                          : 'bg-slate-50 text-slate-500'
                      }`}
                    >
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isActive
                            ? 'bg-white/15 text-campo-teal'
                            : isCompleted
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200/70 text-slate-600'
                        }`}
                      >
                        {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                      </div>
                      <div className="hidden min-w-0 sm:block">
                        <span className="block text-[10px] font-bold uppercase opacity-75">
                          Step 0{step.id}
                        </span>
                        <span className="block truncate text-xs font-bold">{step.short}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div className="mb-6 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Step Content Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card sm:p-8">
              <AnimatePresence mode="wait">
                {/* STEP 1: ORGANIZATION DETAILS */}
                {currentStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-7"
                  >
                    <div>
                      <h2 className="font-outfit text-xl font-bold text-campo-navy">
                        1. Organization & Institution Identity
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Enter your institution details and reserve a unique Organization Code for the
                        Campo platform.
                      </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Organization / Institution Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={organizationName}
                          onChange={(e) => setOrganizationName(e.target.value)}
                          placeholder="e.g., St. Xavier's Institute of Technology"
                          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Unique Organization Code <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={organizationCode}
                            onChange={(e) => {
                              setCodeManuallyEdited(true);
                              setOrganizationCode(sanitizeOrgCode(e.target.value));
                            }}
                            placeholder="e.g., client1 or xavier-tech"
                            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 pr-10 font-mono text-sm text-campo-navy placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                          />
                          <div className="absolute right-3 top-2.5">
                            {codeCheck.status === 'checking' && (
                              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                            )}
                            {codeCheck.status === 'available' && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            )}
                            {(codeCheck.status === 'taken' || codeCheck.status === 'invalid') && (
                              <AlertCircle className="h-4 w-4 text-rose-500" />
                            )}
                          </div>
                        </div>
                        {codeCheck.message && (
                          <p
                            className={`mt-1.5 text-xs font-medium ${
                              codeCheck.status === 'available'
                                ? 'text-emerald-600'
                                : codeCheck.status === 'taken' || codeCheck.status === 'invalid'
                                ? 'text-rose-600'
                                : 'text-slate-500'
                            }`}
                          >
                            {codeCheck.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Institution Type
                        </label>
                        <select
                          value={organizationType}
                          onChange={(e) => setOrganizationType(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        >
                          {ORGANIZATION_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Student Strength
                        </label>
                        <select
                          value={studentStrength}
                          onChange={(e) => setStudentStrength(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        >
                          {STUDENT_STRENGTH_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Official Website (Optional)
                        </label>
                        <input
                          type="text"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                          placeholder="e.g., https://www.institution.edu.in"
                          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          City
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g., Hyderabad"
                          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          State
                        </label>
                        <input
                          type="text"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          placeholder="e.g., Telangana"
                          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Organization Details / Campus Address
                        </label>
                        <textarea
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Brief overview of your campus, departments, or specific onboarding requirements..."
                          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        />
                      </div>
                    </div>

                    {/* Contact Information */}
                    <div className="border-t border-slate-100 pt-6">
                      <h3 className="font-outfit text-base font-bold text-campo-navy mb-4">
                        Primary Contact Information
                      </h3>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            Contact Person Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={primaryContactName}
                            onChange={(e) => setPrimaryContactName(e.target.value)}
                            placeholder="e.g., Dr. Rajesh Sharma"
                            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            Designation / Role
                          </label>
                          <input
                            type="text"
                            value={designation}
                            onChange={(e) => setDesignation(e.target.value)}
                            placeholder="e.g., Registrar / IT Director"
                            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            Official Email <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@institution.edu.in"
                            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            Phone Number <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: DOMAIN PREFERENCE */}
                {currentStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="font-outfit text-xl font-bold text-campo-navy">
                        2. Domain Preference Selection
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Choose how your institution will access its Campo portals and applications.
                      </p>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      {/* Option 1: Campo Domain */}
                      <button
                        type="button"
                        onClick={() => setDomainType('campo_domain')}
                        className={`relative flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all cursor-pointer ${
                          domainType === 'campo_domain'
                            ? 'border-campo-navy bg-blue-50/40 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-campo-navy px-2.5 py-0.5 text-[11px] font-bold text-white uppercase">
                              Option 1 · Recommended
                            </span>
                            <div
                              className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                domainType === 'campo_domain'
                                  ? 'border-campo-navy bg-campo-navy text-white'
                                  : 'border-slate-300'
                              }`}
                            >
                              {domainType === 'campo_domain' && <Check className="h-3 w-3" />}
                            </div>
                          </div>

                          <h3 className="mt-3 font-outfit text-lg font-bold text-campo-navy">
                            Campo Domain Structure
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            Instant zero-DNS setup using Campo&apos;s managed SSL domain structure
                            under <span className="font-mono font-semibold">campo.co.in</span>.
                          </p>
                        </div>

                        <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-3 font-mono text-xs text-slate-700 space-y-1">
                          <div className="text-[10px] font-sans font-bold uppercase text-slate-400">
                            Live URL Preview:
                          </div>
                          <div className="font-semibold text-campo-navy">{effectiveCampoPrefix}-crm.campo.co.in</div>
                          <div>{effectiveCampoPrefix}-crm.campo.co.in/fees/</div>
                          <div>{effectiveCampoPrefix}-crm.campo.co.in/sdms/</div>
                        </div>
                      </button>

                      {/* Option 2: Organization's Own Domain */}
                      <button
                        type="button"
                        onClick={() => setDomainType('custom_domain')}
                        className={`relative flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all cursor-pointer ${
                          domainType === 'custom_domain'
                            ? 'border-campo-navy bg-blue-50/40 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 uppercase">
                              Option 2 · Custom Brand
                            </span>
                            <div
                              className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                domainType === 'custom_domain'
                                  ? 'border-campo-navy bg-campo-navy text-white'
                                  : 'border-slate-300'
                              }`}
                            >
                              {domainType === 'custom_domain' && <Check className="h-3 w-3" />}
                            </div>
                          </div>

                          <h3 className="mt-3 font-outfit text-lg font-bold text-campo-navy">
                            Organization&apos;s Own Domain
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            Use your institution&apos;s existing domain name with dedicated subdomains
                            for every application.
                          </p>
                        </div>

                        <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-3 font-mono text-xs text-slate-700 space-y-1">
                          <div className="text-[10px] font-sans font-bold uppercase text-slate-400">
                            Live URL Preview:
                          </div>
                          <div className="font-semibold text-campo-navy">crm.{effectiveCustomDomain}</div>
                          <div>crm.{effectiveCustomDomain}/fees/</div>
                          <div>crm.{effectiveCustomDomain}/sdms/</div>
                        </div>
                      </button>
                    </div>

                    {/* Campo Domain Short Suffix Input */}
                    {domainType === 'campo_domain' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5"
                      >
                        <label className="block text-xs font-bold text-campo-navy uppercase tracking-wider mb-1.5">
                          Short Suffix for Campo URLs <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <input
                            type="text"
                            value={campoPrefix}
                            onChange={(e) => {
                              setPrefixManuallyEdited(true);
                              setCampoPrefix(sanitizeOrgCode(e.target.value));
                            }}
                            placeholder="e.g., client1 or pydah"
                            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-sm text-campo-navy placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                          />
                          <span className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-600">
                            .campo.co.in
                          </span>
                        </div>
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                          <ShieldCheck className="h-4 w-4 text-campo-teal-dark shrink-0" />
                          <span>
                            All application URLs will be generated under your CRM portal (e.g.{' '}
                            <span className="font-mono font-semibold text-campo-navy">
                              {effectiveCampoPrefix}-crm.campo.co.in/fees/
                            </span>
                            ).
                          </span>
                        </p>
                      </motion.div>
                    )}

                    {/* Custom Domain Input */}
                    {domainType === 'custom_domain' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5"
                      >
                        <label className="block text-xs font-bold text-campo-navy uppercase tracking-wider mb-1.5">
                          Your Organization&apos;s Root Domain <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={customDomain}
                          onChange={(e) => setCustomDomain(e.target.value)}
                          placeholder="e.g., clientdomain.edu.in"
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-sm text-campo-navy placeholder:text-slate-400 focus:border-campo-teal focus:outline-none focus:ring-2 focus:ring-campo-teal/20"
                        />
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                          <ShieldCheck className="h-4 w-4 text-campo-teal-dark shrink-0" />
                          <span>
                            DNS CNAME records for each selected subdomain will be provided during
                            deployment.
                          </span>
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {/* STEP 3: APPLICATION SELECTION */}
                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="font-outfit text-xl font-bold text-campo-navy">
                          3. Application / Portal Selection
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Select the Campo applications required for your institution.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-campo-navy px-3 py-1 text-xs font-bold text-white">
                          {selectedAppIds.length} Selected
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedAppIds(ONBOARDING_APPLICATIONS.map((a) => a.id))}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedAppIds(
                              ONBOARDING_APPLICATIONS.filter((a) => a.mandatory).map((a) => a.id)
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                        {CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setAppCategoryFilter(cat)}
                            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              appCategoryFilter === cat
                                ? 'bg-campo-navy text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:w-60">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={appSearch}
                          onChange={(e) => setAppSearch(e.target.value)}
                          placeholder="Search applications..."
                          className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-campo-teal focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Applications Grouped by Navbar Pillars */}
                    <div className="space-y-6">
                      {ONBOARDING_APP_GROUPS.map((group) => {
                        const groupApps = filteredApps.filter(
                          (app) => app.category === group.title
                        );
                        if (groupApps.length === 0) return null;

                        const allGroupSelected = groupApps.every((app) =>
                          selectedAppIds.includes(app.id)
                        );
                        const selectedInGroupCount = groupApps.filter((app) =>
                          selectedAppIds.includes(app.id)
                        ).length;

                        const toggleGroup = () => {
                          const groupIds = groupApps.map((a) => a.id);
                          const mandatoryIds = groupApps
                            .filter((a) => a.mandatory)
                            .map((a) => a.id);
                          if (allGroupSelected) {
                            setSelectedAppIds((prev) =>
                              prev.filter(
                                (id) => !groupIds.includes(id) || mandatoryIds.includes(id)
                              )
                            );
                          } else {
                            setSelectedAppIds((prev) =>
                              Array.from(new Set([...prev, ...groupIds]))
                            );
                          }
                        };

                        return (
                          <div
                            key={group.num}
                            className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 sm:p-5"
                          >
                            <div className="mb-3.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="inline-flex h-6 min-w-[26px] items-center justify-center rounded-md bg-campo-navy px-1.5 font-outfit text-[11px] font-bold text-campo-teal">
                                  {group.num}
                                </span>
                                <h3 className="font-outfit text-sm font-bold text-campo-navy sm:text-base">
                                  {group.title}
                                </h3>
                                <span className="text-[11px] font-semibold text-slate-400">
                                  ({selectedInGroupCount}/{groupApps.length})
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={toggleGroup}
                                className="text-xs font-semibold text-campo-navy hover:text-campo-teal-dark cursor-pointer"
                              >
                                {allGroupSelected ? 'Deselect Group' : 'Select Group'}
                              </button>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              {groupApps.map((app) => {
                                const Icon = app.icon;
                                const isSelected = selectedAppIds.includes(app.id);
                                const previewUrl = getAppAccessUrl(
                                  effectiveCampoPrefix,
                                  domainType,
                                  effectiveCustomDomain,
                                  app.shortCode
                                );

                                return (
                                  <button
                                    key={app.id}
                                    type="button"
                                    onClick={() => toggleApp(app.id)}
                                    className={`group flex items-start gap-3.5 rounded-xl border-2 p-3.5 text-left transition-all ${
                                      app.mandatory ? 'cursor-default' : 'cursor-pointer'
                                    } ${
                                      isSelected
                                        ? 'border-campo-navy bg-white shadow-xs'
                                        : 'border-slate-200/90 bg-white/80 hover:border-slate-300 hover:bg-white'
                                    }`}
                                  >
                                    <div
                                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                        isSelected
                                          ? 'bg-campo-navy text-campo-teal'
                                          : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/70'
                                      }`}
                                    >
                                      <Icon className="h-5 w-5" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="font-outfit text-sm font-bold text-slate-900">
                                            {app.name}
                                          </span>
                                          {app.mandatory && (
                                            <span className="rounded-full bg-campo-teal/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-campo-navy">
                                              Mandatory
                                            </span>
                                          )}
                                        </div>
                                        <div
                                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                            isSelected
                                              ? 'border-campo-navy bg-campo-navy text-white'
                                              : 'border-slate-300 bg-white'
                                          }`}
                                        >
                                          {isSelected && <Check className="h-3.5 w-3.5" />}
                                        </div>
                                      </div>
                                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                                        {app.description}
                                      </p>
                                      <div className="mt-2 inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-campo-navy">
                                        {previewUrl}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* STEP 4: CONFIRMATION */}
                {currentStep === 4 && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="font-outfit text-xl font-bold text-campo-navy">
                        4. Organization Configuration Confirmation
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Review your organization identity, domain preference, selected applications,
                        and generated access URLs before confirming.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-sm">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Organization Details
                        </h3>
                        <p className="font-outfit text-base font-bold text-campo-navy">
                          {organizationName}
                        </p>
                        <p className="text-xs text-slate-600">
                          Code: <span className="font-mono font-bold text-campo-navy">{effectiveCode}</span> ·{' '}
                          {organizationType}
                        </p>
                        {(city || stateName) && (
                          <p className="text-xs text-slate-500">
                            {[city, stateName].filter(Boolean).join(', ')}
                          </p>
                        )}
                        <div className="pt-2 border-t border-slate-200/70 text-xs text-slate-600 space-y-0.5">
                          <p>
                            <span className="font-semibold">Contact:</span> {primaryContactName}
                            {designation ? ` (${designation})` : ''}
                          </p>
                          <p>
                            <span className="font-semibold">Email:</span> {email}
                          </p>
                          <p>
                            <span className="font-semibold">Phone:</span> {phone}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-sm">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Domain & Portal Setup
                        </h3>
                        <p className="font-outfit text-base font-bold text-campo-navy">
                          {domainType === 'custom_domain'
                            ? "Organization's Own Domain"
                            : 'Campo Managed Domain'}
                        </p>
                        <p className="text-xs text-slate-600">
                          Main Portal:{' '}
                          <span className="font-mono font-bold text-campo-teal-dark">
                            {mainPortalUrl}
                          </span>
                        </p>
                        {domainType === 'custom_domain' && (
                          <p className="text-xs text-slate-600">
                            Root Domain:{' '}
                            <span className="font-mono font-semibold">{effectiveCustomDomain}</span>
                          </p>
                        )}
                        <p className="text-xs text-slate-600 pt-1">
                          Total Selected Applications:{' '}
                          <span className="font-bold text-campo-navy">
                            {selectedAppsWithUrls.length}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Generated Application Access URLs */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                        Application Access URLs ({selectedAppsWithUrls.length})
                      </h3>
                      <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-sm">
                          <thead className="sticky top-0 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                            <tr>
                              <th className="px-4 py-2.5">Application</th>
                              <th className="px-4 py-2.5">Access URL</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {selectedAppsWithUrls.map((app) => (
                              <tr key={app.id}>
                                <td className="px-4 py-2.5 font-semibold text-slate-800">
                                  {app.name}
                                </td>
                                <td className="px-4 py-2.5 font-mono text-xs font-medium text-campo-teal-dark">
                                  {app.accessUrl}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Footer Navigation */}
              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>
                ) : (
                  <div />
                )}

                {currentStep < 4 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 rounded-xl bg-campo-navy px-6 py-2.5 text-sm font-bold text-white shadow-card hover:bg-campo-secondary cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4 text-blue-300" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-campo-teal px-6 py-2.5 text-sm font-bold text-campo-navy shadow-card hover:brightness-95 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Saving Configuration...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Confirm & Save Onboarding</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
