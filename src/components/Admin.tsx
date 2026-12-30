import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Home,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  Menu as MenuIcon,
  Palette,
  Save,
  Settings,
  Store,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { SITE_INFO, isPlainLeftClick } from '../data/site';
import {
  buildDefaultCmsContent,
  type CmsContent,
  type CmsEnquiry,
  type CmsVersionSummary,
} from '../types/cms';
import { useCms } from '../context/CmsContext';
import { auth, googleProvider } from '../lib/firebase';
import {
  isCurrentUserAdmin,
  listEnquiriesFromCloud,
  loadAdminCmsFromCloud,
  loadPublicCmsFromCloud,
  restoreVersionFromCloud,
  saveCmsToCloud,
} from '../lib/cmsCloud';
import { CloudImg } from './CloudImg';
import { ErrorBoundary } from './ErrorBoundary';
import {
  BusinessInfoEditor,
  DesignEditor,
  HomePageEditor,
  PagesContentEditor,
} from './admin/PagesEditor';
import { MenuEditor } from './admin/MenuEditor';
import { GalleryEditor } from './admin/GalleryEditor';
import { EnquiriesManager, SettingsPanel } from './admin/EnquiriesAndSettings';

type SectionId =
  | 'home-page'
  | 'pages'
  | 'menu-manager'
  | 'media-library'
  | 'design'
  | 'business-info'
  | 'enquiries'
  | 'settings';

const SIDEBAR_ITEMS: Array<{ id: SectionId; label: string; icon: typeof Home }> = [
  { id: 'home-page', label: 'Home Page', icon: Home },
  { id: 'pages', label: 'Pages & About', icon: FileText },
  { id: 'menu-manager', label: 'Menu Manager', icon: UtensilsCrossed },
  { id: 'media-library', label: 'Gallery & Photos', icon: ImageIcon },
  { id: 'design', label: 'Design & Colours', icon: Palette },
  { id: 'business-info', label: 'Business Info', icon: Store },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'settings', label: 'Settings & History', icon: Settings },
];

interface AdminUser {
  userId: string;
  internalAccount: string;
  role: 'admin';
  mustChangePassword: boolean;
}

interface LoginStatus {
  needsSetup: boolean;
  usingTempPassword: boolean;
  locked: boolean;
  lockRemainingSeconds: number;
  minPasswordLength: number;
}

interface AdminProps {
  onNavigate: (path: string) => void;
}

function AdminPanelInner({ onNavigate }: AdminProps) {
  const { applyLocalContent } = useCms();

  // Mandatory User ID + Password gate (held ONLY in React memory so /admin always prompts on return)
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loginStatus, setLoginStatus] = useState<LoginStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  // Login / First-time setup form state
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Forced password change state (when logging in with temporary password secret)
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changeBusy, setChangeBusy] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);

  // Firebase Cloud connection state (authorizes permanent Firestore saves)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudAdminAllowed, setCloudAdminAllowed] = useState(false);
  const [connectingCloud, setConnectingCloud] = useState(false);

  // CMS editing state
  const [activeSection, setActiveSection] = useState<SectionId>('home-page');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<CmsContent>(() => buildDefaultCmsContent());
  const [hasCloudData, setHasCloudData] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [versions, setVersions] = useState<CmsVersionSummary[]>([]);
  const [enquiries, setEnquiries] = useState<CmsEnquiry[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contentLoading, setContentLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }, []);

  const loadLoginStatus = useCallback(async () => {
    setStatusLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as LoginStatus;
      if (res.ok) setLoginStatus(data);
      else setAuthError('Could not connect to the admin server.');
    } catch {
      setAuthError('Server unreachable. Please try again.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLoginStatus();
  }, [loadLoginStatus]);

  // Monitor Firebase Auth quietly for Cloud persistence (never bypasses User ID + Password gate!)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCloudAdminAllowed(false);
        return;
      }
      void isCurrentUserAdmin(user)
        .then((allowed) => setCloudAdminAllowed(allowed))
        .catch(() => setCloudAdminAllowed(false));
    });
    return unsubscribe;
  }, []);

  const loadAdminData = useCallback(async () => {
    setContentLoading(true);
    try {
      if (firebaseUser && cloudAdminAllowed) {
        const result = await loadAdminCmsFromCloud();
        setDraft(result.content);
        setHasCloudData(result.hasCloudData);
        setLastSavedAt(result.hasCloudData ? result.content.updatedAt : null);
        setEnquiries(result.enquiries);
        setVersions(result.versions);
        setHasUnsavedChanges(false);
        if (result.hasCloudData) {
          applyLocalContent(result.content);
        }
      } else {
        // Still show the latest published Cloud content in editors until Google Cloud is connected for saving
        const pub = await loadPublicCmsFromCloud();
        setDraft(pub.content);
        setHasCloudData(pub.hasCloudData);
        setLastSavedAt(pub.hasCloudData ? pub.content.updatedAt : null);
        setEnquiries([]);
        setVersions([]);
        setHasUnsavedChanges(false);
      }
    } catch {
      notify('error', 'Could not load website content from Cloud. Please check your connection.');
    } finally {
      setContentLoading(false);
    }
  }, [applyLocalContent, cloudAdminAllowed, firebaseUser, notify]);

  useEffect(() => {
    if (token && adminUser && !adminUser.mustChangePassword) {
      void loadAdminData();
    }
  }, [token, adminUser, cloudAdminAllowed, loadAdminData]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerOpen]);

  const handleConnectCloud = async () => {
    setConnectingCloud(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const allowed = await isCurrentUserAdmin(cred.user);
      if (!allowed) {
        await signOut(auth);
        notify(
          'error',
          `Google account "${cred.user.email}" is not authorized for Cloud saving. Please sign in with the owner account.`
        );
        return;
      }
      setCloudAdminAllowed(true);
      notify('success', 'Cloud database connected! Click Save & Publish to save edits permanently.');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        notify('error', 'Browser blocked the Google popup. Please allow popups and try again.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        notify('error', 'Could not connect Cloud database. Please try again.');
      }
    } finally {
      setConnectingCloud(false);
    }
  };

  const refreshEnquiries = useCallback(async () => {
    if (!cloudAdminAllowed) return;
    try {
      const list = await listEnquiriesFromCloud();
      setEnquiries(list);
    } catch {
      notify('error', 'Could not refresh enquiries.');
    }
  }, [cloudAdminAllowed, notify]);

  const updateDraft = useCallback((updater: (prev: CmsContent) => CmsContent) => {
    setDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
  }, []);

  const handleSavePublish = async () => {
    if (!firebaseUser || !cloudAdminAllowed) {
      notify('error', 'Please click "Connect Cloud (Google)" first so your changes are saved permanently.');
      return;
    }
    setSaving(true);
    try {
      const label = SIDEBAR_ITEMS.find((i) => i.id === activeSection)?.label || 'Updated content';
      const { savedContent, versions: nextVersions } = await saveCmsToCloud(
        draft,
        `Updated ${label}`
      );
      setDraft(savedContent);
      setHasCloudData(true);
      setLastSavedAt(savedContent.updatedAt);
      setVersions(nextVersions);
      setHasUnsavedChanges(false);
      applyLocalContent(savedContent);
      notify('success', 'Saved permanently to Cloud and published live to your website.');
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Could not save changes to Cloud.';
      let friendly = raw;
      if (raw.startsWith('{')) {
        try {
          const parsed = JSON.parse(raw) as { error?: string; path?: string };
          const detail = parsed.error || '';
          if (/permission|insufficient/i.test(detail)) {
            friendly =
              'Cloud permission denied. Please make sure you are connected with the owner Google account (kprincey02@gmail.com) and try again.';
          } else if (detail) {
            friendly = `Could not save changes: ${detail}`;
          } else {
            friendly = 'Could not save changes to Cloud. Please try again.';
          }
        } catch {
          friendly = 'Could not save changes to Cloud. Please try again.';
        }
      }
      notify('error', friendly);
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    if (!firebaseUser || !cloudAdminAllowed) {
      notify('error', 'Please connect Cloud (Google) first to restore a version.');
      return;
    }
    setSaving(true);
    try {
      const { savedContent, versions: nextVersions } = await restoreVersionFromCloud(versionId);
      setDraft(savedContent);
      setHasCloudData(true);
      setLastSavedAt(savedContent.updatedAt);
      setVersions(nextVersions);
      setHasUnsavedChanges(false);
      applyLocalContent(savedContent);
      notify('success', 'Selected version restored and saved permanently to Cloud.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not restore version.';
      notify('error', msg.startsWith('{') ? 'Could not restore version due to a cloud permission error.' : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, newPassword: password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setToken(data.token);
      setAdminUser(data.user);
      setPassword('');
      setConfirmPassword('');
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login failed.');
        if (data.locked) {
          setLoginStatus((prev) =>
            prev
              ? { ...prev, locked: true, lockRemainingSeconds: data.lockRemainingSeconds || 900 }
              : prev
          );
        }
        return;
      }
      setToken(data.token);
      setAdminUser(data.user);
      setPassword('');
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForceChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setChangeError(null);
    setChangeBusy(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChangeError(data.error || 'Could not update password.');
        return;
      }
      setAdminUser(data.user);
      setNewPassword('');
      setConfirmNewPassword('');
    } catch {
      setChangeError('Network error. Please try again.');
    } finally {
      setChangeBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setAdminUser(null);
    setUserId('');
    setPassword('');
    setHasUnsavedChanges(false);
    setToast(null);
    void loadLoginStatus();
  };

  const handlePublicNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (isPlainLeftClick(e)) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  // ---------- Loading ----------
  if (statusLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#22141A] px-5 text-[#F4E9DF]">
        <div className="text-center">
          <p className="font-marcellus text-[26px] tracking-[0.08em] text-[#CDA67A]">VUÉ</p>
          <p className="mt-2 font-roboto text-[14px] text-[#F4E9DF]/70">Loading Admin Panel…</p>
        </div>
      </div>
    );
  }

  // ---------- Mandatory User ID + Password Gate ----------
  if (!adminUser || !token) {
    const isSetup = Boolean(loginStatus?.needsSetup);
    const isLocked = Boolean(loginStatus?.locked);

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#22141A] px-5 py-12 text-[#F4E9DF]">
        <div className="w-full max-w-[440px] border border-[#CDA67A]/30 bg-[#2A1920] p-7 shadow-2xl sm:p-10">
          <div className="mb-8 text-center">
            <img
              src={SITE_INFO.logoSrc}
              alt="VUÉ"
              referrerPolicy="no-referrer"
              className="mx-auto h-10 w-auto object-contain"
            />
            <h1 className="mt-5 font-marcellus text-[28px] leading-[1.15] text-[#F4E9DF]">
              {isSetup ? 'Set Admin Password' : 'VUÉ Admin Login'}
            </h1>
            <p className="mt-2 font-roboto text-[14px] text-[#F4E9DF]/75">
              {isSetup
                ? 'Enter your Admin User ID (12345) and create your password to lock the Admin Panel.'
                : 'Sign in with your Admin User ID and password.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 border border-[#E6A48C]/45 bg-[#3D1F22] px-4 py-3 font-roboto text-[13.5px] text-[#F7CFC1]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6A48C]" />
              <span>{authError}</span>
            </div>
          )}

          {isLocked && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 border border-[#CDA67A]/45 bg-[#1B0F14] px-4 py-3 font-roboto text-[13.5px] text-[#CDA67A]"
            >
              <Lock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Account temporarily locked after repeated wrong attempts. Try again in{' '}
                {Math.max(1, Math.ceil((loginStatus?.lockRemainingSeconds || 900) / 60))} minute(s).
              </span>
            </div>
          )}

          {isSetup ? (
            <form onSubmit={handleClaim} className="space-y-4" noValidate>
              <div>
                <label htmlFor="setup-id" className="mb-1.5 block font-roboto text-[13px] text-[#F4E9DF]/88">
                  User ID
                </label>
                <input
                  id="setup-id"
                  type="text"
                  inputMode="numeric"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="12345"
                  className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] tabular-nums focus:border-[#CDA67A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="setup-pw" className="mb-1.5 block font-roboto text-[13px] text-[#F4E9DF]/88">
                  New Password (minimum 8 characters)
                </label>
                <input
                  id="setup-pw"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="setup-cf" className="mb-1.5 block font-roboto text-[13px] text-[#F4E9DF]/88">
                  Confirm Password
                </label>
                <input
                  id="setup-cf"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-center bg-[#CDA67A] px-6 font-marcellus text-[16px] tracking-[0.04em] text-[#22141A] hover:bg-[#D8B58D] disabled:opacity-60"
              >
                {authBusy ? 'Saving…' : 'Create Admin Password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-id" className="mb-1.5 block font-roboto text-[13px] text-[#F4E9DF]/88">
                  User ID
                </label>
                <input
                  id="login-id"
                  type="text"
                  inputMode="numeric"
                  autoComplete="username"
                  required
                  disabled={isLocked}
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter User ID"
                  className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] tabular-nums focus:border-[#CDA67A] focus:outline-none disabled:opacity-60"
                />
              </div>
              <div>
                <label htmlFor="login-pw" className="mb-1.5 block font-roboto text-[13px] text-[#F4E9DF]/88">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-pw"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    disabled={isLocked}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter Password"
                    className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] pr-12 pl-4 font-roboto text-[15px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center text-[#F4E9DF]/65 hover:text-[#CDA67A]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={authBusy || isLocked}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-center bg-[#CDA67A] px-6 font-marcellus text-[16px] tracking-[0.04em] text-[#22141A] hover:bg-[#D8B58D] disabled:opacity-60"
              >
                {authBusy ? 'Signing In…' : 'Sign In'}
              </button>
            </form>
          )}

          <div className="mt-7 flex items-center justify-between border-t border-[#CDA67A]/18 pt-5 font-roboto text-[13px] text-[#F4E9DF]/60">
            <span>Admin access only</span>
            <a
              href="/"
              onClick={(e) => handlePublicNav(e, '/')}
              className="inline-flex items-center gap-1.5 text-[#CDA67A] hover:text-[#D8B58D]"
            >
              <span>Back to Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Forced Password Reset ----------
  if (adminUser.mustChangePassword) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#22141A] px-5 py-12 text-[#F4E9DF]">
        <div className="w-full max-w-[440px] border border-[#CDA67A]/35 bg-[#2A1920] p-7 shadow-2xl sm:p-10">
          <div className="mb-7 text-center">
            <KeyRound className="mx-auto mb-3 h-8 w-8 text-[#CDA67A]" strokeWidth={1.5} />
            <h1 className="font-marcellus text-[28px] text-[#F4E9DF]">Set Your New Password</h1>
            <p className="mt-2 font-roboto text-[14px] text-[#F4E9DF]/75">
              Please replace your temporary password before continuing (minimum 8 characters).
            </p>
          </div>
          {changeError && (
            <div role="alert" className="mb-4 border border-[#E6A48C]/45 bg-[#3D1F22] px-4 py-3 font-roboto text-[13.5px] text-[#F7CFC1]">
              {changeError}
            </div>
          )}
          <form onSubmit={handleForceChangePassword} className="space-y-4" noValidate>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirm new password"
              className="min-h-[48px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-4 font-roboto text-[15px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={changeBusy}
              className="flex min-h-[52px] w-full cursor-pointer items-center justify-center bg-[#CDA67A] font-marcellus text-[16px] text-[#22141A] hover:bg-[#D8B58D]"
            >
              {changeBusy ? 'Updating…' : 'Save New Password & Continue'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------- Main Dashboard ----------
  const currentItem = SIDEBAR_ITEMS.find((i) => i.id === activeSection) ?? SIDEBAR_ITEMS[0];
  const cloudConnected = Boolean(firebaseUser && cloudAdminAllowed);

  const renderSidebar = () => (
    <div className="flex h-full flex-col bg-[#170C11] text-[#F4E9DF]">
      <div className="flex items-center justify-between border-b border-[#CDA67A]/18 px-5 py-5">
        <div className="flex min-w-0 items-center gap-3">
          <CloudImg
            src={draft.design.logoSrc || SITE_INFO.logoSrc}
            alt="VUÉ"
            referrerPolicy="no-referrer"
            className="h-8 w-auto shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="font-marcellus text-[15px] tracking-[0.05em] text-[#CDA67A]">Admin Panel</p>
            <p className="truncate font-roboto text-[11px] text-[#F4E9DF]/55">ID: {adminUser.userId}</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-[#F4E9DF]/70 hover:text-[#CDA67A] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`flex min-h-[46px] w-full cursor-pointer items-center gap-3 px-3.5 py-2 text-left font-roboto text-[14px] transition-colors ${
                    isActive
                      ? 'bg-[#CDA67A] font-medium text-[#22141A]'
                      : 'text-[#F4E9DF]/82 hover:bg-[#2A1920] hover:text-[#F4E9DF]'
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-[#22141A]' : 'text-[#CDA67A]'}`}
                    strokeWidth={1.6}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'enquiries' && enquiries.length > 0 && (
                    <span
                      className={`ml-auto px-1.5 py-0.5 text-[11px] tabular-nums ${
                        isActive ? 'bg-[#22141A]/15 text-[#22141A]' : 'bg-[#CDA67A]/20 text-[#CDA67A]'
                      }`}
                    >
                      {enquiries.length}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-2 border-t border-[#CDA67A]/18 p-4">
        <a
          href="/"
          onClick={(e) => handlePublicNav(e, '/')}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#CDA67A]/35 px-4 font-roboto text-[13px] text-[#F4E9DF] hover:border-[#CDA67A] hover:bg-[#CDA67A]/12"
        >
          <span>View Website</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#CDA67A]" />
        </a>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 px-4 font-roboto text-[13px] text-[#F4E9DF]/72 hover:bg-[#2A1920] hover:text-[#E6A48C]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#22141A] text-[#F4E9DF]">
      <aside className="hidden w-[260px] shrink-0 border-r border-[#CDA67A]/20 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 h-full w-[272px] max-w-[85vw] border-r border-[#CDA67A]/25">
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b border-[#CDA67A]/20 bg-[#22141A]/95 px-4 py-2.5 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-[#CDA67A]/30 text-[#F4E9DF] lg:hidden"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-marcellus text-[20px] leading-tight text-[#F4E9DF] sm:text-[24px]">
                {currentItem.label}
              </h1>
              {hasUnsavedChanges ? (
                <p className="font-roboto text-[11.5px] text-[#CDA67A]">
                  Unsaved changes — click Save &amp; Publish to store permanently
                </p>
              ) : cloudConnected && lastSavedAt ? (
                <p className="inline-flex items-center gap-1.5 font-roboto text-[11.5px] text-[#8AD0A0]">
                  <Cloud className="h-3 w-3" />
                  <span>Saved in Cloud · {new Date(lastSavedAt).toLocaleString()}</span>
                </p>
              ) : cloudConnected ? (
                <p className="inline-flex items-center gap-1.5 font-roboto text-[11.5px] text-[#8AD0A0]">
                  <Cloud className="h-3 w-3" />
                  <span>Cloud database connected</span>
                </p>
              ) : (
                <p className="font-roboto text-[11.5px] text-[#E6A48C]">
                  Connect Cloud (Google) to save edits permanently
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!cloudConnected && (
              <button
                type="button"
                disabled={connectingCloud}
                onClick={handleConnectCloud}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#CDA67A] px-4 font-roboto text-[13px] text-[#CDA67A] hover:bg-[#CDA67A]/12 disabled:opacity-60"
              >
                <Cloud className="h-4 w-4" />
                <span>{connectingCloud ? 'Connecting…' : 'Connect Cloud (Google)'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={saving || contentLoading}
              onClick={handleSavePublish}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#CDA67A] px-5 font-marcellus text-[14.5px] tracking-[0.04em] text-[#22141A] transition-colors hover:bg-[#D8B58D] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving to Cloud…' : 'Save & Publish'}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 space-y-5 px-4 py-6 sm:px-8 sm:py-8">
          {!cloudConnected && (
            <div className="flex flex-col gap-3 border border-[#CDA67A]/35 bg-[#2A1920] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#CDA67A]" />
                <p className="font-roboto text-[13.5px] leading-relaxed text-[#F4E9DF]/88">
                  To save all your edits permanently across restarts and other devices, click <strong className="text-[#CDA67A]">Connect Cloud (Google)</strong> once.
                </p>
              </div>
              <button
                type="button"
                disabled={connectingCloud}
                onClick={handleConnectCloud}
                className="min-h-[40px] shrink-0 cursor-pointer bg-[#CDA67A] px-4 font-roboto text-[13px] font-medium text-[#22141A] hover:bg-[#D8B58D] disabled:opacity-60"
              >
                {connectingCloud ? 'Connecting…' : 'Connect Cloud'}
              </button>
            </div>
          )}

          {cloudConnected && !contentLoading && !hasCloudData && (
            <div className="flex items-start gap-3 border border-[#CDA67A]/35 bg-[#2A1920] px-5 py-4">
              <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#CDA67A]" />
              <p className="font-roboto text-[13.5px] leading-relaxed text-[#F4E9DF]/88">
                Your website is currently showing default content. Click <strong className="text-[#CDA67A]">Save &amp; Publish</strong> once (now or after editing) to store everything permanently in Cloud.
              </p>
            </div>
          )}

          {toast && (
            <div
              role={toast.type === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-2.5 border px-4 py-3 font-roboto text-[13.5px] ${
                toast.type === 'error'
                  ? 'border-[#E6A48C]/45 bg-[#3D1F22] text-[#F7CFC1]'
                  : 'border-[#4CAF70]/45 bg-[#1B2B22] text-[#D7F0DF]'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6A48C]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4CAF70]" />
              )}
              <span>{toast.text}</span>
            </div>
          )}

          {contentLoading ? (
            <div className="border border-[#CDA67A]/20 bg-[#2A1920] p-12 text-center font-roboto text-[14px] text-[#F4E9DF]/70">
              Loading your saved website from Cloud…
            </div>
          ) : activeSection === 'home-page' ? (
            <HomePageEditor
              hero={draft.hero}
              about={draft.about}
              pages={draft.pages}
              token={token}
              onChangeHero={(hero) => updateDraft((p) => ({ ...p, hero }))}
              onChangeAbout={(about) => updateDraft((p) => ({ ...p, about }))}
              onChangePages={(pages) => updateDraft((p) => ({ ...p, pages }))}
              onNotify={notify}
            />
          ) : activeSection === 'pages' ? (
            <PagesContentEditor
              about={draft.about}
              pages={draft.pages}
              token={token}
              onChangeAbout={(about) => updateDraft((p) => ({ ...p, about }))}
              onChangePages={(pages) => updateDraft((p) => ({ ...p, pages }))}
              onNotify={notify}
            />
          ) : activeSection === 'menu-manager' ? (
            <MenuEditor
              categories={draft.menuCategories}
              items={draft.menuItems}
              token={token}
              onChangeCategories={(menuCategories) =>
                updateDraft((p) => ({ ...p, menuCategories }))
              }
              onChangeItems={(menuItems) => updateDraft((p) => ({ ...p, menuItems }))}
              onNotify={notify}
            />
          ) : activeSection === 'media-library' ? (
            <GalleryEditor
              photos={draft.galleryPhotos}
              token={token}
              onChange={(galleryPhotos) => updateDraft((p) => ({ ...p, galleryPhotos }))}
              onNotify={notify}
            />
          ) : activeSection === 'design' ? (
            <DesignEditor
              design={draft.design}
              token={token}
              onChange={(design) => updateDraft((p) => ({ ...p, design }))}
              onNotify={notify}
            />
          ) : activeSection === 'business-info' ? (
            <BusinessInfoEditor
              info={draft.businessInfo}
              onChange={(businessInfo) => updateDraft((p) => ({ ...p, businessInfo }))}
            />
          ) : activeSection === 'enquiries' ? (
            cloudConnected ? (
              <EnquiriesManager
                enquiries={enquiries}
                onRefresh={refreshEnquiries}
                onNotify={notify}
              />
            ) : (
              <div className="border border-[#CDA67A]/25 bg-[#2A1920] p-8 text-center">
                <Cloud className="mx-auto mb-3 h-7 w-7 text-[#CDA67A]" />
                <p className="font-marcellus text-[20px] text-[#F4E9DF]">Connect Cloud to View Enquiries</p>
                <p className="mt-2 font-roboto text-[13.5px] text-[#F4E9DF]/72">
                  Guest reservation enquiries are private and stored in your Cloud database.
                </p>
                <button
                  type="button"
                  disabled={connectingCloud}
                  onClick={handleConnectCloud}
                  className="mt-5 min-h-[44px] cursor-pointer bg-[#CDA67A] px-5 font-marcellus text-[14.5px] text-[#22141A] hover:bg-[#D8B58D]"
                >
                  {connectingCloud ? 'Connecting…' : 'Connect Cloud (Google)'}
                </button>
              </div>
            )
          ) : (
            <SettingsPanel
              seo={draft.seo}
              draft={draft}
              versions={versions}
              token={token}
              cloudConnected={cloudConnected}
              adminEmail={firebaseUser?.email || ''}
              lastSavedAt={lastSavedAt}
              onConnectCloud={handleConnectCloud}
              onChangeSeo={(seo) => updateDraft((p) => ({ ...p, seo }))}
              onRestoreVersion={handleRestoreVersion}
              onNotify={notify}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export function Admin({ onNavigate }: AdminProps) {
  return (
    <ErrorBoundary>
      <AdminPanelInner onNavigate={onNavigate} />
    </ErrorBoundary>
  );
}
