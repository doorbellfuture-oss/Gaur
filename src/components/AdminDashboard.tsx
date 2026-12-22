import React, { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Inbox,
  Lock,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  APPROVAL_OPTIONS,
  ENQUIRY_STATUSES,
  PAYMENT_OPTIONS,
  PROPERTY_CATEGORIES,
  type ApprovalOption,
  type CategoryPlan,
  type EnquiryRecord,
  type EnquiryStatus,
  type LocationItem,
  type PaymentOption,
  type PaymentSubmission,
  type PropertyCategory,
  type PropertyItem,
  type SiteSettings,
} from '../types';
import { buildUpiUri, downloadQrFromContainer } from '../lib/utils';
import { BrandLogoMark } from './BrandLogo';

interface AdminDashboardProps {
  onClose: () => void;
  onDataUpdated: () => Promise<void>;
}

type AdminTab =
  | 'overview'
  | 'enquiries'
  | 'properties'
  | 'locations'
  | 'plans'
  | 'payments'
  | 'settings'
  | 'qrcodes';

interface DashboardPayload {
  locations: LocationItem[];
  properties: PropertyItem[];
  categoryPlans: CategoryPlan[];
  settings: SiteSettings;
  enquiries: EnquiryRecord[];
  payments: PaymentSubmission[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onClose, onDataUpdated }) => {
  // Token kept strictly in React state memory — never persisted to localStorage
  const [token, setToken] = useState<string | null>(null);
  const [setupComplete, setSetupComplete] = useState<boolean | null>(null);
  const [envOverride, setEnvOverride] = useState(false);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirm, setAuthConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);

  // Enquiries filters
  const [enqFilter, setEnqFilter] = useState<string>('');
  const [enqSearch, setEnqSearch] = useState('');

  // Property modal form
  const [editingProperty, setEditingProperty] = useState<Partial<PropertyItem> | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  // New location form
  const [newLoc, setNewLoc] = useState({
    name: '',
    region: '',
    highlight: '',
    lat: '28.5355',
    lng: '77.3910',
  });

  // Editable plans & settings drafts
  const [plansDraft, setPlansDraft] = useState<CategoryPlan[]>([]);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);

  // Protected receipt preview modal
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);

  // QR download refs
  const qrWebRef = useRef<HTMLDivElement>(null);
  const qrAppRef = useRef<HTMLDivElement>(null);
  const qrUpiRef = useRef<HTMLDivElement>(null);

  const notify = (text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    window.setTimeout(() => setToast(null), 3200);
  };

  const authHeaders = useCallback(
    (extra?: Record<string, string>) => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(extra || {}),
    }),
    [token]
  );

  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      const json = await res.json();
      setSetupComplete(Boolean(json.setupComplete));
      setEnvOverride(Boolean(json.envOverride));
    } catch {
      setAuthError('Unable to reach server authentication status.');
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const loadDashboard = useCallback(async (sessionToken: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const json = (await res.json()) as DashboardPayload;
      setData(json);
      setPlansDraft(json.categoryPlans);
      setSettingsDraft(json.settings);
    } catch {
      notify('Failed to load dashboard data.', 'err');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!setupComplete) {
      if (authPassword.length < 8) {
        setAuthError('Choose a password with at least 8 characters.');
        return;
      }
      if (authPassword !== authConfirm) {
        setAuthError('Passwords do not match.');
        return;
      }
    }
    setAuthBusy(true);
    try {
      const endpoint = setupComplete ? '/api/admin/login' : '/api/admin/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: authPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Authentication failed.');
        return;
      }
      setSetupComplete(true);
      setToken(json.token);
      setAuthPassword('');
      setAuthConfirm('');
      await loadDashboard(json.token);
    } catch {
      setAuthError('Network error during sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
    }
    setToken(null);
    setData(null);
    if (receiptUrl) {
      URL.revokeObjectURL(receiptUrl);
      setReceiptUrl(null);
    }
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Use JPEG, PNG, or WebP images only.', 'err');
      return null;
    }
    if (file.size > 4 * 1024 * 1024) {
      notify('Image must be smaller than 4 MB.', 'err');
      return null;
    }
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.onerror = () => reject(new Error('read failed'));
        r.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ dataUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Upload failed.', 'err');
        return null;
      }
      notify('Image uploaded.');
      return json.url as string;
    } catch {
      notify('Image upload failed.', 'err');
      return null;
    } finally {
      setUploadingImg(false);
    }
  };

  const downloadProtectedFile = async (url: string, filename: string) => {
    try {
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        notify('Export failed.', 'err');
        return;
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(objUrl);
    } catch {
      notify('Network error during download.', 'err');
    }
  };

  const openReceiptPreview = async (paymentId: string) => {
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/receipt`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        notify('No receipt available.', 'err');
        return;
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      setReceiptUrl(objUrl);
    } catch {
      notify('Unable to load receipt.', 'err');
    }
  };

  const saveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProperty || !token) return;
    const isEdit = Boolean(editingProperty.id);
    const res = await fetch(
      isEdit ? `/api/admin/properties/${editingProperty.id}` : '/api/admin/properties',
      {
        method: isEdit ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(editingProperty),
      }
    );
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Could not save property.', 'err');
      return;
    }
    notify(isEdit ? 'Property updated.' : 'Property added.');
    setEditingProperty(null);
    await loadDashboard(token);
    await onDataUpdated();
  };

  const deleteProperty = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/properties/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      notify('Property deleted.');
      await loadDashboard(token);
      await onDataUpdated();
    }
  };

  const addLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/locations', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        name: newLoc.name,
        region: newLoc.region,
        highlight: newLoc.highlight,
        lat: Number(newLoc.lat),
        lng: Number(newLoc.lng),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Failed to add location.', 'err');
      return;
    }
    setNewLoc({ name: '', region: '', highlight: '', lat: '28.5355', lng: '77.3910' });
    notify('Location added.');
    await loadDashboard(token);
    await onDataUpdated();
  };

  const deleteLocation = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/locations/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      notify('Location removed.');
      await loadDashboard(token);
      await onDataUpdated();
    }
  };

  const savePlans = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/category-plans', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ plans: plansDraft }),
    });
    if (!res.ok) {
      notify('Could not save pricing plans.', 'err');
      return;
    }
    notify('Starting prices and booking plans updated.');
    await loadDashboard(token);
    await onDataUpdated();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsDraft) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(settingsDraft),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Could not update settings.', 'err');
      return;
    }
    notify('Website settings saved.');
    await loadDashboard(token);
    await onDataUpdated();
  };

  const updateEnquiry = async (id: string, status: EnquiryStatus, adminNotes: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ status, adminNotes }),
    });
    if (res.ok) {
      notify('Enquiry updated.');
      await loadDashboard(token);
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      notify('Enquiry deleted.');
      await loadDashboard(token);
    }
  };

  const updatePayment = async (
    id: string,
    verificationStatus: PaymentSubmission['verificationStatus'],
    adminRemarks: string
  ) => {
    if (!token) return;
    const res = await fetch(`/api/admin/payments/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ verificationStatus, adminRemarks }),
    });
    if (res.ok) {
      notify('Payment verification status updated.');
      await loadDashboard(token);
    }
  };

  // Unauthenticated gate (Login or One-Time Setup)
  if (!token) {
    return (
      <div className="min-h-screen bg-[#0A1628] flex flex-col items-center justify-center p-4 text-white">
        <div className="w-full max-w-md rounded-2xl bg-[#112240] border border-[#C9A24B]/30 p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <BrandLogoMark className="w-9 h-9" />
              <div>
                <h1 className="font-display text-xl font-semibold text-white">Admin Portal</h1>
                <p className="text-xs text-[#DFC070]">DOOR BELL Management Console</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Back to website"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {setupComplete === null ? (
            <p className="py-8 text-center text-sm text-slate-300">Checking authentication status...</p>
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                <Lock className="w-4 h-4 text-[#DFC070] shrink-0 mt-0.5" />
                <span>
                  {setupComplete
                    ? envOverride
                      ? 'Enter the configured server ADMIN_PASSCODE to access enquiries and catalog controls.'
                      : 'Sign in with your administrator password to manage listings, enquiries, and payments.'
                    : 'First-run setup: create a strong administrator password (min 8 characters). This setup form locks immediately after saving.'}
                </span>
              </div>

              {authError && (
                <p className="rounded-lg bg-red-500/15 border border-red-400/40 px-3.5 py-2 text-xs text-red-200" role="alert">
                  {authError}
                </p>
              )}

              <div>
                <label htmlFor="admin-pw" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  {setupComplete ? 'Admin Password' : 'Create Admin Password'}
                </label>
                <input
                  id="admin-pw"
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#0A1628] border border-white/20 text-sm text-white focus:border-[#C9A24B]"
                />
              </div>

              {!setupComplete && (
                <div>
                  <label htmlFor="admin-pw-confirm" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Confirm Admin Password
                  </label>
                  <input
                    id="admin-pw-confirm"
                    type="password"
                    required
                    value={authConfirm}
                    onChange={(e) => setAuthConfirm(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#0A1628] border border-white/20 text-sm text-white focus:border-[#C9A24B]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070] disabled:opacity-60 cursor-pointer"
              >
                {authBusy
                  ? 'Verifying...'
                  : setupComplete
                  ? 'Sign In to Dashboard'
                  : 'Create Admin Account'}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Return to Public Website
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const siteUrl = typeof window !== 'undefined' ? window.location.origin : 'https://doorbell.realestate';
  const filteredEnquiries = (data?.enquiries || []).filter((e) => {
    if (enqFilter && e.status !== enqFilter) return false;
    const q = enqSearch.trim().toLowerCase();
    if (q) {
      return `${e.id} ${e.fullName} ${e.mobile} ${e.location} ${e.propertyType}`.toLowerCase().includes(q);
    }
    return true;
  });

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'enquiries', label: 'Enquiries', icon: <Inbox className="w-4 h-4" /> },
    { id: 'properties', label: 'Properties', icon: <Building2 className="w-4 h-4" /> },
    { id: 'locations', label: 'Locations', icon: <MapPin className="w-4 h-4" /> },
    { id: 'plans', label: 'Pricing & Plans', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'settings', label: 'Site Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'qrcodes', label: 'QR Codes', icon: <QrCode className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0A1628] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#0A1628] text-white shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="p-5 flex items-center justify-between lg:justify-start gap-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <BrandLogoMark className="w-7 h-7" />
            <span className="font-display text-lg font-semibold">DOOR BELL</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-xs text-[#DFC070] underline cursor-pointer"
          >
            Exit
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#C9A24B] text-[#0A1628]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-lg border border-white/20 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            View Live Website
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-6xl">
        {toast && (
          <div
            role="status"
            className={`mb-4 rounded-lg px-4 py-2.5 text-xs font-semibold border ${
              toast.kind === 'err'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {toast.text}
          </div>
        )}

        {loading && !data ? (
          <p className="text-sm text-slate-500">Loading dashboard...</p>
        ) : data ? (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-3xl font-semibold">Dashboard Overview</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Manage inventory, client leads, legal document status, and payment references.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => downloadProtectedFile('/api/admin/enquiries/export.csv', 'door-bell-enquiries.csv')}
                      className="px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Enquiries CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadProtectedFile('/api/admin/backup.json', 'door-bell-backup.json')}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#0A1628] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download JSON Backup</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Active Listings', value: data.properties.length },
                    { label: 'Locations', value: data.locations.length },
                    {
                      label: 'New Enquiries',
                      value: data.enquiries.filter((e) => e.status === 'New').length,
                    },
                    {
                      label: 'Pending Payments',
                      value: data.payments.filter((p) => p.verificationStatus === 'Pending Verification').length,
                    },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl bg-white border border-slate-200 p-5">
                      <p className="text-xs text-slate-500">{stat.label}</p>
                      <p className="mt-2 font-mono tabular-nums text-3xl font-semibold text-[#0A1628]">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-6">
                  <h3 className="font-display text-xl font-semibold">Google Workspace &amp; Analytics</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Enquiry exports work immediately via Excel-compatible UTF-8 CSV download. You can configure
                    your Google Analytics Measurement ID and Google Business Profile link inside{' '}
                    <button
                      type="button"
                      onClick={() => setTab('settings')}
                      className="underline font-semibold text-[#0A1628] cursor-pointer"
                    >
                      Site Settings
                    </button>
                    . All backups exclude administrator password hashes.
                  </p>
                </div>
              </div>
            )}

            {/* ENQUIRIES */}
            {tab === 'enquiries' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-3xl font-semibold">Client Enquiries</h2>
                  <button
                    type="button"
                    onClick={() => downloadProtectedFile('/api/admin/enquiries/export.csv', 'door-bell-enquiries.csv')}
                    className="px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Excel / CSV</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-3">
                  <input
                    type="text"
                    value={enqSearch}
                    onChange={(e) => setEnqSearch(e.target.value)}
                    placeholder="Search name, mobile, location..."
                    className="h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-xs w-64"
                  />
                  <select
                    value={enqFilter}
                    onChange={(e) => setEnqFilter(e.target.value)}
                    className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                  >
                    <option value="">All Statuses</option>
                    {ENQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredEnquiries.length === 0 ? (
                  <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                    No client enquiries match the current filter yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredEnquiries.map((enq) => (
                      <div key={enq.id} className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500 font-mono">
                              {enq.id} · {new Date(enq.createdAt).toLocaleString()}
                            </p>
                            <h3 className="text-base font-semibold text-[#0A1628] mt-0.5">
                              {enq.fullName} · <span className="font-mono">{enq.mobile}</span>
                            </h3>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {enq.propertyType} · {enq.location} · {enq.plotSize} · {enq.budget}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={`mailto:${data.settings.email}?subject=${encodeURIComponent(`Enquiry ${enq.id} – ${enq.fullName}`)}&body=${encodeURIComponent(`${enq.fullName} (${enq.mobile}) – ${enq.propertyType} in ${enq.location}. Budget: ${enq.budget}. Message: ${enq.message}`)}`}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-[11px] font-semibold text-[#0A1628] hover:border-[#C9A24B]"
                            >
                              Email Copy
                            </a>
                            <button
                              type="button"
                              onClick={() => deleteEnquiry(enq.id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              aria-label="Delete enquiry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600">
                          <strong>Payment:</strong> {enq.paymentPreference} · <strong>Visit:</strong> {enq.siteVisit}
                          {enq.approvalPreferences.length > 0 && (
                            <> · <strong>Approvals:</strong> {enq.approvalPreferences.join(', ')}</>
                          )}
                        </p>
                        {enq.message && (
                          <p className="text-xs text-slate-700 bg-slate-50 rounded-lg p-3">{enq.message}</p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100">
                          <select
                            defaultValue={enq.status}
                            onChange={(e) => updateEnquiry(enq.id, e.target.value as EnquiryStatus, enq.adminNotes)}
                            className="sm:col-span-4 h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium"
                          >
                            {ENQUIRY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            defaultValue={enq.adminNotes}
                            placeholder="Internal follow-up notes (saves on blur)"
                            onBlur={(e) => {
                              if (e.target.value !== enq.adminNotes) {
                                updateEnquiry(enq.id, enq.status, e.target.value);
                              }
                            }}
                            className="sm:col-span-8 h-9 px-3 rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PROPERTIES */}
            {tab === 'properties' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-3xl font-semibold">Properties</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProperty({
                        title: '',
                        category: 'Residential Plots',
                        locationId: data.locations[0]?.id || '',
                        priceLabel: '₹15 Lakh+',
                        minPriceLakhs: 15,
                        sizeSummary: '50, 100, 150, 200 sq yd+',
                        bookingPercent: 30,
                        description: '',
                        imageUrl: data.categoryPlans[0]?.imageUrl || '',
                        gallery: [],
                        approvals: [],
                        documentsVerified: false,
                        paymentOptions: ['Self Payment'],
                        featured: true,
                        availability: 'Available',
                      })
                    }
                    className="px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Property</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl bg-white border border-slate-200">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                        <th className="text-left px-4 py-3 font-semibold">Property</th>
                        <th className="text-left px-4 py-3 font-semibold">Category / Location</th>
                        <th className="text-right px-4 py-3 font-semibold">Starting Price</th>
                        <th className="text-left px-4 py-3 font-semibold">Verification</th>
                        <th className="text-right px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.properties.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-[#0A1628]">{p.title}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {p.category} · {p.locationName}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-xs font-semibold text-[#8F6D22]">
                            {p.priceLabel}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {p.documentsVerified ? 'Verified Docs' : 'Pending Review'}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => setEditingProperty(p)}
                              className="text-xs font-semibold text-[#0A1628] underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProperty(p.id)}
                              className="text-xs font-semibold text-red-700 underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* LOCATIONS */}
            {tab === 'locations' && (
              <div className="space-y-6">
                <h2 className="font-display text-3xl font-semibold">Property Locations</h2>
                <form
                  onSubmit={addLocation}
                  className="rounded-xl bg-white border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
                >
                  <input
                    required
                    placeholder="Location name"
                    value={newLoc.name}
                    onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                    className="h-10 px-3 rounded-lg border border-slate-300 text-xs lg:col-span-2"
                  />
                  <input
                    placeholder="Region / State"
                    value={newLoc.region}
                    onChange={(e) => setNewLoc({ ...newLoc, region: e.target.value })}
                    className="h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    placeholder="Highlight note"
                    value={newLoc.highlight}
                    onChange={(e) => setNewLoc({ ...newLoc, highlight: e.target.value })}
                    className="h-10 px-3 rounded-lg border border-slate-300 text-xs lg:col-span-2"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-lg bg-[#0A1628] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add Location
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.locations.map((loc) => (
                    <div
                      key={loc.id}
                      className="rounded-xl bg-white border border-slate-200 p-4 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-[#0A1628]">{loc.name}</p>
                        <p className="text-xs text-slate-500">{loc.region}</p>
                        <p className="text-xs text-slate-600 mt-1">{loc.highlight}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteLocation(loc.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        aria-label={`Remove ${loc.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PRICING & BOOKING PLANS */}
            {tab === 'plans' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-3xl font-semibold">Starting Prices &amp; Booking Plans</h2>
                  <button
                    type="button"
                    onClick={savePlans}
                    className="px-5 py-2.5 rounded-lg bg-[#C9A24B] text-[#0A1628] text-xs font-bold hover:bg-[#DFC070] cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
                <div className="space-y-4">
                  {plansDraft.map((plan, idx) => (
                    <div key={plan.id} className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold">{plan.category}</h3>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628] cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#8F6D22]" />
                          <span>{uploadingImg ? 'Uploading...' : 'Upload Image'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await uploadImageFile(file);
                              if (url) {
                                setPlansDraft((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, imageUrl: url } : item))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Starting Price Label
                          </label>
                          <input
                            value={plan.startingPriceLabel}
                            onChange={(e) =>
                              setPlansDraft((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, startingPriceLabel: e.target.value } : item
                                )
                              )
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Indicative Min Booking (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={plan.minBookingPercent}
                            onChange={(e) =>
                              setPlansDraft((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, minBookingPercent: Number(e.target.value) } : item
                                )
                              )
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                            Size Note
                          </label>
                          <input
                            value={plan.sizeNote}
                            onChange={(e) =>
                              setPlansDraft((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, sizeNote: e.target.value } : item))
                              )
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PAYMENTS */}
            {tab === 'payments' && (
              <div className="space-y-5">
                <h2 className="font-display text-3xl font-semibold">Payment Reference Verification</h2>
                <p className="text-xs text-slate-600">
                  Independently verify every UTR transaction against your bank statement before marking verified.
                </p>
                {data.payments.length === 0 ? (
                  <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                    No payment references submitted yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.payments.map((pay) => (
                      <div key={pay.id} className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-mono text-slate-500">
                              {pay.id} · UTR: {pay.utrReference}
                            </p>
                            <h3 className="text-base font-semibold mt-0.5">
                              {pay.payerName} · <span className="font-mono">{pay.amount}</span>
                            </h3>
                            <p className="text-xs text-slate-600">
                              {pay.mobile} · {pay.propertyInterest}
                            </p>
                          </div>
                          {pay.hasReceipt && (
                            <button
                              type="button"
                              onClick={() => openReceiptPreview(pay.id)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:border-[#C9A24B] cursor-pointer"
                            >
                              View Screenshot
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <select
                            defaultValue={pay.verificationStatus}
                            onChange={(e) =>
                              updatePayment(
                                pay.id,
                                e.target.value as PaymentSubmission['verificationStatus'],
                                pay.adminRemarks
                              )
                            }
                            className="sm:col-span-4 h-9 px-3 rounded-lg border border-slate-300 text-xs"
                          >
                            <option value="Pending Verification">Pending Verification</option>
                            <option value="Verified by Admin">Verified by Admin</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                          <input
                            type="text"
                            defaultValue={pay.adminRemarks}
                            placeholder="Bank reconciliation remarks (saves on blur)"
                            onBlur={(e) => {
                              if (e.target.value !== pay.adminRemarks) {
                                updatePayment(pay.id, pay.verificationStatus, e.target.value);
                              }
                            }}
                            className="sm:col-span-8 h-9 px-3 rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SITE SETTINGS */}
            {tab === 'settings' && settingsDraft && (
              <form onSubmit={saveSettings} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-3xl font-semibold">Website &amp; Contact Settings</h2>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#C9A24B] text-[#0A1628] text-xs font-bold hover:bg-[#DFC070] cursor-pointer"
                  >
                    Save Settings
                  </button>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { key: 'brandName', label: 'Brand Name' },
                    { key: 'tagline', label: 'Tagline' },
                    { key: 'primaryPhone', label: 'Primary Call Number' },
                    { key: 'secondaryPhone', label: 'Alternate Call Number' },
                    { key: 'primaryWhatsApp', label: 'Primary WhatsApp (digits with 91)' },
                    { key: 'secondaryWhatsApp', label: 'Secondary WhatsApp (digits with 91)' },
                    { key: 'email', label: 'Business Email' },
                    { key: 'address', label: 'Business Address' },
                    { key: 'upiId', label: 'UPI Payment ID' },
                    { key: 'upiPayeeName', label: 'UPI Payee Name' },
                    { key: 'youtubeMusicUrl', label: 'Background Music YouTube URL' },
                    { key: 'googleBusinessProfileUrl', label: 'Google Business Profile URL (optional)' },
                    { key: 'gaMeasurementId', label: 'Google Analytics ID (G-XXXX, optional)' },
                    { key: 'heroHeading', label: 'Hero Headline' },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="block text-xs font-semibold text-[#0A1628] mb-1">
                        {field.label}
                      </label>
                      <input
                        value={String(settingsDraft[field.key as keyof SiteSettings] || '')}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, [field.key]: e.target.value })
                        }
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                  ))}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#0A1628] mb-1">
                      Hero Subheading
                    </label>
                    <textarea
                      rows={2}
                      value={settingsDraft.heroSubheading}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroSubheading: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </form>
            )}

            {/* QR CODES */}
            {tab === 'qrcodes' && (
              <div className="space-y-5">
                <h2 className="font-display text-3xl font-semibold">QR Code Studio</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      title: 'Website QR',
                      value: siteUrl,
                      ref: qrWebRef,
                      file: 'door-bell-website-qr.png',
                      note: siteUrl,
                    },
                    {
                      title: 'App Install QR',
                      value: `${siteUrl}/?install=app`,
                      ref: qrAppRef,
                      file: 'door-bell-app-qr.png',
                      note: `${siteUrl}/?install=app`,
                    },
                    {
                      title: 'UPI Token QR',
                      value: buildUpiUri(data.settings.upiId, data.settings.upiPayeeName),
                      ref: qrUpiRef,
                      file: 'door-bell-upi-qr.png',
                      note: data.settings.upiId,
                    },
                  ].map((q) => (
                    <div
                      key={q.title}
                      className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col items-center text-center"
                    >
                      <div ref={q.ref} className="p-3 rounded-lg border border-slate-200 bg-white">
                        <QRCodeSVG value={q.value} size={156} level="M" fgColor="#0A1628" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-semibold">{q.title}</h3>
                      <p className="text-[11px] font-mono text-slate-500 mt-1 break-all">{q.note}</p>
                      <button
                        type="button"
                        onClick={() => downloadQrFromContainer(q.ref.current, q.file)}
                        className="mt-4 px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PNG</span>
                      </button>
                    </div>
                  ))}
                </div>
                {data.settings.googleBusinessProfileUrl && (
                  <a
                    href={data.settings.googleBusinessProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8F6D22] underline"
                  >
                    <span>Open Google Business Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </>
        ) : null}
      </main>

      {/* Add/Edit Property Modal */}
      {editingProperty && data && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingProperty(null)}
        >
          <form
            onSubmit={saveProperty}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 space-y-4 border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-2xl font-semibold">
                {editingProperty.id ? 'Edit Property' : 'Add Property'}
              </h3>
              <button type="button" onClick={() => setEditingProperty(null)} className="p-1.5 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Property Title *</label>
                <input
                  required
                  value={editingProperty.title || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, title: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={editingProperty.category || 'Residential Plots'}
                  onChange={(e) =>
                    setEditingProperty({ ...editingProperty, category: e.target.value as PropertyCategory })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                >
                  {PROPERTY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Location</label>
                <select
                  value={editingProperty.locationId || data.locations[0]?.id}
                  onChange={(e) => setEditingProperty({ ...editingProperty, locationId: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                >
                  {data.locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price Label *</label>
                <input
                  required
                  value={editingProperty.priceLabel || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, priceLabel: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Indicative Booking (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingProperty.bookingPercent ?? 30}
                  onChange={(e) =>
                    setEditingProperty({ ...editingProperty, bookingPercent: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Plot / Unit Sizes</label>
                <input
                  value={editingProperty.sizeSummary || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, sizeSummary: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Availability</label>
                <select
                  value={editingProperty.availability || 'Available'}
                  onChange={(e) =>
                    setEditingProperty({
                      ...editingProperty,
                      availability: e.target.value as PropertyItem['availability'],
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                >
                  <option value="Available">Available</option>
                  <option value="Limited Inventory">Limited Inventory</option>
                  <option value="Upcoming">Upcoming</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Image URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    value={editingProperty.imageUrl || ''}
                    onChange={(e) => setEditingProperty({ ...editingProperty, imageUrl: e.target.value })}
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                  <label className="h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#C9A24B] whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadImageFile(file);
                        if (url) setEditingProperty({ ...editingProperty, imageUrl: url });
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProperty.description || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            {/* Explicit document verification gate */}
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingProperty.documentsVerified)}
                  onChange={(e) =>
                    setEditingProperty({ ...editingProperty, documentsVerified: e.target.checked })
                  }
                />
                <span>I confirm original legal approval documents have been verified by admin</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {APPROVAL_OPTIONS.map((opt) => {
                  const selected = (editingProperty.approvals || []).includes(opt);
                  return (
                    <button
                      key={`prop-ap-${opt}`}
                      type="button"
                      disabled={!editingProperty.documentsVerified}
                      onClick={() => {
                        const current = editingProperty.approvals || [];
                        const next = selected
                          ? current.filter((a) => a !== opt)
                          : [...current, opt as ApprovalOption];
                        setEditingProperty({ ...editingProperty, approvals: next });
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer disabled:opacity-40 ${
                        selected
                          ? 'bg-[#0A1628] text-white border-[#0A1628]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold mb-1.5">Payment Options</span>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const selected = (editingProperty.paymentOptions || []).includes(opt);
                  return (
                    <button
                      key={`prop-pay-${opt}`}
                      type="button"
                      onClick={() => {
                        const current = editingProperty.paymentOptions || [];
                        const next = selected
                          ? current.filter((p) => p !== opt)
                          : [...current, opt as PaymentOption];
                        setEditingProperty({ ...editingProperty, paymentOptions: next });
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                        selected
                          ? 'bg-[#0A1628] text-white border-[#0A1628]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingProperty(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold cursor-pointer"
              >
                Save Property
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Protected Payment Screenshot Modal */}
      {receiptUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => {
            URL.revokeObjectURL(receiptUrl);
            setReceiptUrl(null);
          }}
        >
          <div className="relative max-w-2xl max-h-[85vh] bg-white rounded-xl p-3">
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(receiptUrl);
                setReceiptUrl(null);
              }}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-[#0A1628] shadow flex items-center justify-center cursor-pointer"
              aria-label="Close receipt preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={receiptUrl} alt="Payment receipt proof" className="max-h-[78vh] w-auto rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
};
