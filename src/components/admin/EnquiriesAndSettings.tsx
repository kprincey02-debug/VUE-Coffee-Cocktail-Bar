import { useMemo, useState } from 'react';
import { Cloud, Download, History, KeyRound, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { CmsContent, CmsEnquiry, CmsSeo, CmsVersionSummary } from '../../types/cms';
import { deleteEnquiryInCloud, updateEnquiryStatusInCloud } from '../../lib/cmsCloud';

export function EnquiriesManager({
  enquiries,
  onRefresh,
  onNotify,
}: {
  enquiries: CmsEnquiry[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enquiries;
    return enquiries.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.occasion.toLowerCase().includes(q) ||
        e.status.toLowerCase().includes(q)
    );
  }, [enquiries, query]);

  const handleStatusChange = async (id: string, status: CmsEnquiry['status']) => {
    try {
      await updateEnquiryStatusInCloud(id, status);
      await onRefresh();
      onNotify('success', 'Enquiry status saved to Cloud.');
    } catch {
      onNotify('error', 'Could not update enquiry status.');
    }
  };

  const handleDelete = async (item: CmsEnquiry) => {
    try {
      await deleteEnquiryInCloud(item.id);
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('success', 'Enquiry deleted.');
    } catch {
      onNotify('error', 'Could not delete enquiry.');
    }
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Phone', 'Date', 'Time', 'Guests', 'Occasion', 'Status', 'Message', 'SubmittedAt'];
    const rows = enquiries.map((e) => [
      e.name,
      e.phone,
      e.date,
      e.time,
      e.guests,
      e.occasion,
      e.status,
      e.message,
      e.createdAt,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vue-enquiries.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-5 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">
            Reservation Enquiries ({enquiries.length})
          </h2>
          <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
            Messages submitted from the Contact page are saved permanently in Cloud.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={enquiries.length === 0}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#CDA67A]/40 px-4 font-roboto text-[13px] text-[#F4E9DF] hover:bg-[#CDA67A]/12 disabled:opacity-40"
        >
          <Download className="h-4 w-4 text-[#CDA67A]" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#CDA67A]/70" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, phone, occasion, or status…"
          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] pr-4 pl-10 font-roboto text-[14px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/40 focus:border-[#CDA67A] focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[#CDA67A]/18 bg-[#1B0F14]/60 p-10 text-center font-roboto text-[14px] text-[#F4E9DF]/65">
          No enquiries yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 border border-[#CDA67A]/20 bg-[#1B0F14]/75 p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <p className="font-marcellus text-[18px] text-[#F4E9DF]">{item.name}</p>
                <p className="font-roboto text-[13.5px] text-[#CDA67A] tabular-nums">
                  {item.phone} · {item.date} at {item.time} · {item.guests}
                </p>
                {item.occasion && (
                  <p className="font-roboto text-[12.5px] text-[#F4E9DF]/70">
                    Occasion: {item.occasion}
                  </p>
                )}
                {item.message && (
                  <p className="pt-1 font-roboto text-[13.5px] text-[#F4E9DF]/85">{item.message}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={item.status}
                  disabled={item.status === 'cancelled'}
                  title={item.status === 'cancelled' ? 'Cancelled enquiries are locked' : 'Change status'}
                  onChange={(e) =>
                    void handleStatusChange(item.id, e.target.value as CmsEnquiry['status'])
                  }
                  className="min-h-[38px] border border-[#CDA67A]/35 bg-[#2A1920] px-3 font-roboto text-[13px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none disabled:opacity-60"
                >
                  <option value="new">New</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="min-h-[38px] cursor-pointer bg-[#B43E32] px-2.5 font-roboto text-[11px] font-medium text-white"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[38px] cursor-pointer border border-[#CDA67A]/30 px-2.5 font-roboto text-[11px] text-[#F4E9DF]/80"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Delete enquiry"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center border border-[#E6A48C]/35 text-[#E6A48C] hover:bg-[#3D1F22]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function SettingsPanel({
  seo,
  draft,
  versions,
  token,
  cloudConnected,
  adminEmail,
  lastSavedAt,
  onConnectCloud,
  onChangeSeo,
  onRestoreVersion,
  onNotify,
}: {
  seo: CmsSeo;
  draft: CmsContent;
  versions: CmsVersionSummary[];
  token: string;
  cloudConnected: boolean;
  adminEmail: string;
  lastSavedAt: string | null;
  onConnectCloud: () => Promise<void>;
  onChangeSeo: (next: CmsSeo) => void;
  onRestoreVersion: (versionId: string) => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotify('error', data.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('success', 'Admin password updated successfully.');
    } catch {
      onNotify('error', 'Network error. Please try again.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vue-website-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Cloud Sync Status */}
      <section className="space-y-3 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <div className="flex items-center gap-2">
          <Cloud className="h-5 w-5 text-[#CDA67A]" />
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Permanent Cloud Storage</h2>
        </div>
        <p className="font-roboto text-[14px] leading-relaxed text-[#F4E9DF]/82">
          Every change you save with <strong className="text-[#CDA67A]">Save &amp; Publish</strong> is stored permanently in your Google Cloud database. Whenever you log back in—on this device or any other computer or phone—your latest edits appear automatically.
        </p>
        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
          <div className="border border-[#CDA67A]/20 bg-[#1B0F14]/75 px-4 py-3">
            <p className="font-roboto text-[11px] tracking-[0.06em] text-[#CDA67A] uppercase">
              Cloud Database Status
            </p>
            {cloudConnected ? (
              <p className="mt-1 truncate font-roboto text-[14px] text-[#8AD0A0]">
                Connected ({adminEmail})
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="font-roboto text-[13px] text-[#E6A48C]">Not connected</span>
                <button
                  type="button"
                  onClick={() => void onConnectCloud()}
                  className="cursor-pointer bg-[#CDA67A] px-3 py-1 font-roboto text-[12px] font-medium text-[#22141A] hover:bg-[#D8B58D]"
                >
                  Connect Cloud (Google)
                </button>
              </div>
            )}
          </div>
          <div className="border border-[#CDA67A]/20 bg-[#1B0F14]/75 px-4 py-3">
            <p className="font-roboto text-[11px] tracking-[0.06em] text-[#CDA67A] uppercase">
              Last Saved to Cloud
            </p>
            <p className="mt-1 font-roboto text-[14px] text-[#F4E9DF] tabular-nums">
              {lastSavedAt ? new Date(lastSavedAt).toLocaleString() : 'Not published yet'}
            </p>
          </div>
        </div>
      </section>

      {/* SEO Settings */}
      <section className="space-y-4 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">SEO & Browser Title</h2>
        <div>
          <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/85">
            Site Title
          </label>
          <input
            type="text"
            value={seo.siteTitle}
            onChange={(e) => onChangeSeo({ ...seo, siteTitle: e.target.value })}
            className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/85">
            Search Description
          </label>
          <textarea
            rows={2}
            value={seo.siteDescription}
            onChange={(e) => onChangeSeo({ ...seo, siteDescription: e.target.value })}
            className="w-full resize-y border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 py-2.5 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
          />
        </div>
      </section>

      {/* Version History & Backup */}
      <section className="space-y-4 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#CDA67A]" />
            <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Version History & Backup</h2>
          </div>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#CDA67A]/45 px-4 font-roboto text-[13px] text-[#F4E9DF] hover:bg-[#CDA67A]/12"
          >
            <Download className="h-4 w-4 text-[#CDA67A]" />
            <span>Download Backup (JSON)</span>
          </button>
        </div>

        {versions.length === 0 ? (
          <p className="font-roboto text-[13.5px] text-[#F4E9DF]/65">
            Snapshots are created automatically in Cloud every time you click Save & Publish.
          </p>
        ) : (
          <div className="divide-y divide-[#CDA67A]/18 border-y border-[#CDA67A]/18">
            {versions.slice(0, 12).map((ver) => (
              <div
                key={ver.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-roboto text-[14px] text-[#F4E9DF]">{ver.label}</p>
                  <p className="font-roboto text-[12px] text-[#F4E9DF]/55 tabular-nums">
                    {new Date(ver.createdAt).toLocaleString()}
                  </p>
                </div>
                {confirmRestoreId === ver.id ? (
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRestoreId(null);
                        void onRestoreVersion(ver.id);
                      }}
                      className="min-h-[38px] cursor-pointer bg-[#CDA67A] px-3.5 font-roboto text-[12.5px] font-medium text-[#22141A]"
                    >
                      Confirm Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRestoreId(null)}
                      className="min-h-[38px] cursor-pointer border border-[#CDA67A]/35 px-3 font-roboto text-[12.5px] text-[#F4E9DF]/80"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRestoreId(ver.id)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 self-start border border-[#CDA67A]/40 px-3.5 font-roboto text-[12.5px] text-[#F4E9DF] hover:bg-[#CDA67A] hover:text-[#22141A] sm:self-auto"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Change Admin Password */}
      <section className="space-y-4 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#CDA67A]" />
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Admin Password</h2>
        </div>

        <p className="max-w-[640px] font-roboto text-[13.5px] leading-relaxed text-[#F4E9DF]/78">
          You will no longer be forced to reset your password after restarts. Your configured <strong className="text-[#CDA67A]">ADMIN_TEMP_PASSWORD</strong> secret now logs you in directly every time. To change it permanently across server restarts, update it in <strong className="text-[#F4E9DF]">Settings → Secrets</strong>.
        </p>

        <form onSubmit={handlePasswordSubmit} className="max-w-[440px] space-y-4" noValidate>
          <div>
            <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/85">
              Current Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/85">
              New Password (minimum 8 characters)
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block font-roboto text-[12.5px] text-[#F4E9DF]/85">
              Confirm New Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 font-roboto text-[14px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={pwBusy}
            className="inline-flex min-h-[46px] cursor-pointer items-center justify-center bg-[#CDA67A] px-6 font-marcellus text-[15px] tracking-[0.04em] text-[#22141A] hover:bg-[#D8B58D] disabled:opacity-60"
          >
            {pwBusy ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
