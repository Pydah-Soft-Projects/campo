import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Globe,
  Layers,
  Search,
  RefreshCw,
  Loader2,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Send,
  ExternalLink,
  Mail,
  Phone,
} from 'lucide-react';
import {
  getOnboardings,
  getOnboardingStats,
  updateOnboardingStatus,
  addOnboardingNote,
  deleteOnboarding,
} from '../services/api';

const ONBOARDING_STATUSES = ['Pending Review', 'Provisioning', 'Active', 'On Hold'];

const STATUS_STYLES = {
  'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
  Provisioning: 'bg-blue-50 text-blue-700 border-blue-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Hold': 'bg-slate-100 text-slate-700 border-slate-200',
};

export function AdminOnboardingTab({ showToast, onNewClient }) {
  const [stats, setStats] = useState({
    total: 0,
    pendingReview: 0,
    provisioning: 0,
    active: 0,
    onHold: 0,
    campoDomainCount: 0,
    customDomainCount: 0,
  });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDomainType, setSelectedDomainType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRecord, setActiveRecord] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [statsRes, listRes] = await Promise.all([
          getOnboardingStats(),
          getOnboardings({
            status: selectedStatus,
            domainType: selectedDomainType,
            search: searchQuery,
          }),
        ]);
        setStats(statsRes.stats || {});
        setRecords(listRes.onboardings || []);
      } catch (err) {
        showToast?.(err.message || 'Failed to load onboarding records', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedStatus, selectedDomainType, searchQuery, showToast]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (id, newStatus) => {
    setStatusUpdatingId(id);
    try {
      const res = await updateOnboardingStatus(id, newStatus);
      setRecords((prev) => prev.map((r) => (r._id === id ? res.onboarding : r)));
      if (activeRecord?._id === id) setActiveRecord(res.onboarding);
      const statsRes = await getOnboardingStats();
      setStats(statsRes.stats || {});
      showToast?.(`Status updated to ${newStatus}`);
    } catch (err) {
      showToast?.(err.message || 'Failed to update status', 'error');
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !activeRecord) return;
    setNoteSubmitting(true);
    try {
      const res = await addOnboardingNote(activeRecord._id, noteText.trim());
      setActiveRecord(res.onboarding);
      setRecords((prev) => prev.map((r) => (r._id === activeRecord._id ? res.onboarding : r)));
      setNoteText('');
      showToast?.('Admin note saved');
    } catch (err) {
      showToast?.(err.message || 'Failed to save note', 'error');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const handleDelete = async (id, orgName) => {
    if (!window.confirm(`Delete onboarding configuration for "${orgName}"?`)) return;
    try {
      await deleteOnboarding(id);
      setRecords((prev) => prev.filter((r) => r._id !== id));
      if (activeRecord?._id === id) setActiveRecord(null);
      const statsRes = await getOnboardingStats();
      setStats(statsRes.stats || {});
      showToast?.('Onboarding record deleted');
    } catch (err) {
      showToast?.(err.message || 'Failed to delete record', 'error');
    }
  };

  const handleCopy = (key, value) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <>
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 mb-8">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Clients
            </span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-campo-navy">{stats.total || 0}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
              Pending Review
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">{stats.pendingReview || 0}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
              Provisioning
            </span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-blue-700">{stats.provisioning || 0}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
              Active
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.active || 0}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Custom Domain
            </span>
            <Globe className="w-4 h-4 text-campo-teal-dark" />
          </div>
          <p className="mt-2 text-2xl font-bold text-campo-navy">{stats.customDomainCount || 0}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs mb-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...ONBOARDING_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedStatus === status
                  ? 'bg-campo-navy text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

          <select
            value={selectedDomainType}
            onChange={(e) => setSelectedDomainType(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none"
          >
            <option value="All">All Domain Modes</option>
            <option value="campo_domain">Campo Domain</option>
            <option value="custom_domain">Custom Domain</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search org name, code, domain..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-campo-teal"
            />
          </div>

          <button
            type="button"
            onClick={() => onNewClient?.()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-campo-navy hover:bg-campo-secondary rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>+ New Client</span>
          </button>

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="p-2 text-slate-600 hover:text-campo-navy border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-campo-teal' : ''}`} />
          </button>
        </div>
      </div>

      {/* Onboarding Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-campo-teal mb-3" />
            <p className="text-sm">Loading client onboarding configurations...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-700">No client onboardings found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Organizations registered through the Client Onboarding portal will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Domain Mode & Portal</th>
                  <th className="px-4 py-3">Applications</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-campo-navy">{rec.organizationName}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                          {rec.organizationCode}
                        </span>
                        <span>· {rec.contactInfo?.primaryContactName}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                        <Globe className="w-3.5 h-3.5 text-campo-teal-dark" />
                        {rec.domainPreference?.type === 'custom_domain'
                          ? 'Custom Domain'
                          : 'Campo Domain'}
                      </span>
                      <div className="mt-0.5 font-mono text-xs text-campo-teal-dark">
                        {rec.domainPreference?.mainPortalUrl}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {rec.selectedApplications?.slice(0, 4).map((app) => (
                          <span
                            key={app.appId}
                            className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-campo-navy border border-blue-100"
                          >
                            {app.shortCode.toUpperCase()}
                          </span>
                        ))}
                        {rec.selectedApplications?.length > 4 && (
                          <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            +{rec.selectedApplications.length - 4} more
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        value={rec.status}
                        disabled={statusUpdatingId === rec._id}
                        onChange={(e) => handleStatusChange(rec._id, e.target.value)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${
                          STATUS_STYLES[rec.status] || STATUS_STYLES['Pending Review']
                        }`}
                      >
                        {ONBOARDING_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveRecord(rec)}
                          className="p-1.5 text-slate-600 hover:text-campo-navy hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="View Configuration"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rec._id, rec.organizationName)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Configuration"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {activeRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="font-outfit text-lg font-bold text-campo-navy">
                  {activeRecord.organizationName}
                </h3>
                <p className="text-xs text-slate-500">
                  Code:{' '}
                  <span className="font-mono font-bold text-campo-navy">
                    {activeRecord.organizationCode}
                  </span>{' '}
                  · {activeRecord.organizationType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRecord(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs space-y-1.5">
                  <div className="font-bold uppercase tracking-wider text-slate-500">
                    Contact & Location
                  </div>
                  <div className="font-semibold text-slate-800 text-sm">
                    {activeRecord.contactInfo?.primaryContactName}
                    {activeRecord.contactInfo?.designation
                      ? ` · ${activeRecord.contactInfo.designation}`
                      : ''}
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{activeRecord.contactInfo?.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{activeRecord.contactInfo?.phone}</span>
                  </div>
                  {(activeRecord.organizationDetails?.city ||
                    activeRecord.organizationDetails?.state) && (
                    <div className="text-slate-500 pt-1">
                      {[
                        activeRecord.organizationDetails.city,
                        activeRecord.organizationDetails.state,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs space-y-1.5">
                  <div className="font-bold uppercase tracking-wider text-slate-500">
                    Domain Preference
                  </div>
                  <div className="font-semibold text-campo-navy text-sm">
                    {activeRecord.domainPreference?.type === 'custom_domain'
                      ? "Organization's Own Domain"
                      : 'Campo Domain'}
                  </div>
                  {activeRecord.domainPreference?.customDomain && (
                    <div className="font-mono text-slate-700">
                      Root: {activeRecord.domainPreference.customDomain}
                    </div>
                  )}
                  <div className="font-mono font-bold text-campo-teal-dark">
                    Portal: {activeRecord.domainPreference?.mainPortalUrl}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Selected Applications & Access URLs ({activeRecord.selectedApplications?.length || 0})
                </h4>
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="px-3.5 py-2.5">Application</th>
                        <th className="px-3.5 py-2.5">Access URL</th>
                        <th className="px-3.5 py-2.5 text-right">Copy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeRecord.selectedApplications?.map((app) => (
                        <tr key={app.appId}>
                          <td className="px-3.5 py-2 font-semibold text-slate-800">{app.appName}</td>
                          <td className="px-3.5 py-2 font-mono text-campo-teal-dark">
                            {app.accessUrl}
                          </td>
                          <td className="px-3.5 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleCopy(app.appId, app.accessUrl)}
                              className="p-1 text-slate-500 hover:text-campo-navy cursor-pointer"
                            >
                              {copiedKey === app.appId ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Admin Notes */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Provisioning Notes
                </h4>
                <form onSubmit={handleAddNote} className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add deployment or DNS setup note..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-campo-teal"
                  />
                  <button
                    type="submit"
                    disabled={noteSubmitting || !noteText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-campo-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-campo-secondary disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                {activeRecord.notes?.length > 0 && (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {activeRecord.notes.map((n, i) => (
                      <div
                        key={i}
                        className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs"
                      >
                        <p className="text-slate-700">{n.text}</p>
                        <span className="text-[10px] text-slate-400">
                          {n.author} · {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
