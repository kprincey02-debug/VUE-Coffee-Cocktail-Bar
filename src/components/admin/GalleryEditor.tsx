import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Star,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import type { GalleryCategory, GalleryTeamSlot } from '../../data/gallery';
import type { CmsGalleryPhoto } from '../../types/cms';
import { isLegacyEphemeralUploadUrl, uploadPhotoToCloud } from '../../lib/cloudMedia';
import { CloudImg } from '../CloudImg';

const CATEGORIES: GalleryCategory[] = ['Exterior', 'Interior', 'Our Team'];

interface GalleryEditorProps {
  photos: CmsGalleryPhoto[];
  token: string;
  onChange: (next: CmsGalleryPhoto[]) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function PhotoUploadControl({
  photo,
  onChangeSrc,
  onNotify,
}: {
  photo: CmsGalleryPhoto;
  token: string;
  onChangeSrc: (url: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadPhotoToCloud(file);
      onChangeSrc(url);
      onNotify(
        'success',
        'Photo saved permanently to Cloud! Click "Save & Publish" to update the live site.'
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          className={`relative w-full shrink-0 overflow-hidden border border-[#CDA67A]/30 bg-[#1B0F14] sm:w-[176px] ${
            photo.category === 'Our Team'
              ? photo.teamSlot === 'staff'
                ? 'aspect-[16/9]'
                : 'aspect-[3/4]'
              : photo.aspectClass ?? 'aspect-[4/3]'
          }`}
        >
          {photo.src && !isLegacyEphemeralUploadUrl(photo.src) ? (
            <CloudImg
              src={photo.src}
              alt={photo.alt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
              {photo.category === 'Our Team' ? (
                photo.teamSlot === 'staff' ? (
                  <Users className="mb-1.5 h-6 w-6 text-[#CDA67A]/60" />
                ) : (
                  <User className="mb-1.5 h-6 w-6 text-[#CDA67A]/60" />
                )
              ) : (
                <ImageIcon className="mb-1.5 h-5 w-5 text-[#CDA67A]/60" />
              )}
              <span className="font-roboto text-[11px] text-[#F4E9DF]/50">
                {photo.placeholderLabel || 'No photo yet'}
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#CDA67A] px-4 py-2 font-roboto text-[13px] font-medium text-[#22141A] transition-colors hover:bg-[#D8B58D] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? 'Uploading…' : photo.src ? 'Replace Photo' : 'Upload Photo'}</span>
            </button>

            {photo.src && (
              <button
                type="button"
                onClick={() => onChangeSrc('')}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-[#E6A48C]/40 px-3.5 py-2 font-roboto text-[13px] text-[#E6A48C] hover:bg-[#3D1F22]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remove Photo</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={photo.src}
            onChange={(e) => onChangeSrc(e.target.value)}
            placeholder="Or paste a permanent image URL (https://...)"
            className="min-h-[40px] w-full border border-[#CDA67A]/30 bg-[#1B0F14] px-3 font-roboto text-[13px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/35 focus:border-[#CDA67A] focus:outline-none"
          />

          <p className="font-roboto text-[11px] leading-relaxed text-[#F4E9DF]/55">
            Uploaded photos are compressed and saved permanently in your Cloud database so they never disappear on server restarts or other devices.
          </p>
        </div>
      </div>
    </div>
  );
}

function QuickUploadButton({
  hasPhoto,
  onUploaded,
  onNotify,
}: {
  hasPhoto: boolean;
  token: string;
  onUploaded: (url: string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadPhotoToCloud(file);
      onUploaded(url);
      onNotify(
        'success',
        'Photo saved permanently to Cloud! Click "Save & Publish" to update the live site.'
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleSelect}
        className="hidden"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 bg-[#CDA67A] px-3 font-roboto text-[12.5px] font-medium text-[#22141A] transition-colors hover:bg-[#D8B58D] disabled:opacity-60"
      >
        <Upload className="h-3.5 w-3.5" />
        <span>{uploading ? 'Uploading…' : hasPhoto ? 'Replace' : 'Upload'}</span>
      </button>
    </>
  );
}

export function GalleryEditor({ photos, token, onChange, onNotify }: GalleryEditorProps) {
  const [filterCat, setFilterCat] = useState<'All' | GalleryCategory>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedPhotos = [...photos].sort((a, b) => a.sortOrder - b.sortOrder);
  const visiblePhotos = sortedPhotos.filter((p) =>
    filterCat === 'All' ? true : p.category === filterCat
  );

  const handleAddSlot = (defaultTeamSlot: GalleryTeamSlot = 'none') => {
    const category: GalleryCategory = filterCat === 'All' ? 'Interior' : filterCat;
    const id = `${category.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    const isTeam = category === 'Our Team';
    const nextPhoto: CmsGalleryPhoto = {
      id,
      src: '',
      alt: isTeam ? 'Team member photo' : 'VUÉ venue photo',
      caption: isTeam
        ? defaultTeamSlot === 'staff'
          ? 'The VUÉ Team'
          : 'Team Member Name'
        : 'New Photo',
      role: isTeam ? (defaultTeamSlot === 'staff' ? 'Staff Group Photo' : 'Role') : '',
      teamSlot: isTeam ? (defaultTeamSlot === 'none' ? 'manager' : defaultTeamSlot) : 'none',
      placeholderLabel: isTeam
        ? defaultTeamSlot === 'staff'
          ? 'Staff group photo'
          : 'Team member photo'
        : 'New photo',
      category,
      aspectClass: isTeam && defaultTeamSlot !== 'staff' ? 'aspect-[3/4]' : 'aspect-[4/3]',
      isFeaturedHero: false,
      isIllustrative: false,
      featuredOnHome: false,
      hidden: false,
      sortOrder: 0,
    };
    onChange([nextPhoto, ...sortedPhotos.map((p, idx) => ({ ...p, sortOrder: idx + 1 }))]);
    setExpandedId(id);
    onNotify('success', 'New slot added. Upload a real photo or paste a URL, then Save & Publish.');
  };

  const updatePhoto = (id: string, patch: Partial<CmsGalleryPhoto>) => {
    onChange(
      sortedPhotos.map((p) => {
        if (patch.isFeaturedHero === true && p.id !== id) {
          return { ...p, isFeaturedHero: false };
        }
        return p.id === id ? { ...p, ...patch } : p;
      })
    );
  };

  const movePhoto = (photoId: string, dir: -1 | 1) => {
    const idx = sortedPhotos.findIndex((p) => p.id === photoId);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= sortedPhotos.length) return;
    const next = [...sortedPhotos];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next.map((p, i) => ({ ...p, sortOrder: i })));
  };

  const deletePhoto = (photo: CmsGalleryPhoto) => {
    onChange(
      sortedPhotos.filter((p) => p.id !== photo.id).map((p, i) => ({ ...p, sortOrder: i }))
    );
    if (expandedId === photo.id) setExpandedId(null);
    setConfirmDeleteId(null);
    onNotify('success', `Deleted "${photo.caption}". Click Save & Publish to update Cloud.`);
  };

  return (
    <section className="space-y-6 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">
            Inside VUÉ — Gallery &amp; Team ({photos.length})
          </h2>
          <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
            Upload real Exterior, Interior, and Our Team photos. Reorder, caption, choose sections, pick 1 featured hero photo, and select up to 6 Exterior/Interior photos for Home.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleAddSlot(filterCat === 'Our Team' ? 'manager' : 'none')}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 bg-[#CDA67A] px-5 font-roboto text-[13.5px] font-medium text-[#22141A] hover:bg-[#D8B58D]"
        >
          <Plus className="h-4 w-4" />
          <span>{filterCat === 'Our Team' ? 'Add Team Member' : 'Add Photo Slot'}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(['All', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`min-h-[38px] cursor-pointer border px-4 font-roboto text-[13px] transition-colors ${
              filterCat === cat
                ? 'border-[#CDA67A] bg-[#CDA67A] font-medium text-[#22141A]'
                : 'border-[#CDA67A]/30 bg-[#1B0F14] text-[#F4E9DF]/80 hover:border-[#CDA67A]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {visiblePhotos.length === 0 ? (
        <div className="border border-[#CDA67A]/20 bg-[#1B0F14]/60 p-10 text-center">
          <p className="font-marcellus text-[20px] text-[#F4E9DF]">No items in {filterCat} yet</p>
          <p className="mt-1 font-roboto text-[13.5px] text-[#F4E9DF]/60">
            Click the button above to add one.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePhotos.map((photo) => {
            const isOpen = expandedId === photo.id;
            const globalIndex = sortedPhotos.findIndex((p) => p.id === photo.id);
            const isTeam = photo.category === 'Our Team';
            return (
              <div key={photo.id} className="border border-[#CDA67A]/22 bg-[#1B0F14]/75">
                <div className="flex flex-wrap items-center gap-3 p-3.5 sm:flex-nowrap">
                  <div
                    className={`h-16 shrink-0 overflow-hidden bg-[#2A1920] ${
                      isTeam && photo.teamSlot !== 'staff' ? 'w-12' : 'w-[84px]'
                    }`}
                  >
                    {photo.src && !isLegacyEphemeralUploadUrl(photo.src) ? (
                      <CloudImg
                        src={photo.src}
                        alt={photo.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-1 text-center font-roboto text-[10px] leading-tight text-[#F4E9DF]/45">
                        {isLegacyEphemeralUploadUrl(photo.src) ? 'Re-upload' : 'Empty'}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-marcellus text-[17px] text-[#F4E9DF]">
                      {photo.caption}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-roboto text-[11px] text-[#CDA67A]">
                      <span>{photo.category}</span>
                      {isTeam && photo.role && (
                        <span className="text-[#F4E9DF]/65">· {photo.role}</span>
                      )}
                      {photo.isFeaturedHero && !isTeam && (
                        <span className="border border-[#CDA67A]/50 px-1.5 py-0.5">Featured Hero</span>
                      )}
                      {photo.featuredOnHome && !isTeam && (
                        <span className="inline-flex items-center gap-1 border border-[#CDA67A]/40 px-1.5 py-0.5">
                          <Star className="h-2.5 w-2.5 fill-current" /> Home
                        </span>
                      )}
                      {isLegacyEphemeralUploadUrl(photo.src) && (
                        <span className="border border-[#E6A48C]/45 bg-[#3D1F22] px-1.5 py-0.5 text-[#F7CFC1]">
                          Expired — please re-upload once
                        </span>
                      )}
                      {!photo.src && (
                        <span className="text-[#F4E9DF]/45">Placeholder (hidden when published)</span>
                      )}
                      {photo.hidden && <span className="text-[#E6A48C]">Hidden</span>}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <QuickUploadButton
                      hasPhoto={Boolean(photo.src)}
                      token={token}
                      onUploaded={(src) => updatePhoto(photo.id, { src, isIllustrative: false })}
                      onNotify={onNotify}
                    />
                    <button
                      type="button"
                      title="Move up"
                      disabled={globalIndex <= 0}
                      onClick={() => movePhoto(photo.id, -1)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#CDA67A]/25 text-[#F4E9DF]/70 hover:text-[#CDA67A] disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={globalIndex >= sortedPhotos.length - 1}
                      onClick={() => movePhoto(photo.id, 1)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#CDA67A]/25 text-[#F4E9DF]/70 hover:text-[#CDA67A] disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title={photo.hidden ? 'Show' : 'Hide'}
                      onClick={() => updatePhoto(photo.id, { hidden: !photo.hidden })}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#CDA67A]/25 text-[#F4E9DF]/70 hover:text-[#CDA67A]"
                    >
                      {photo.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : photo.id)}
                      className="min-h-[36px] cursor-pointer border border-[#CDA67A]/40 px-3.5 font-roboto text-[12.5px] text-[#F4E9DF] hover:bg-[#CDA67A] hover:text-[#22141A]"
                    >
                      {isOpen ? 'Done' : 'Edit'}
                    </button>
                    {confirmDeleteId === photo.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deletePhoto(photo)}
                          className="min-h-[36px] cursor-pointer bg-[#B43E32] px-2.5 font-roboto text-[11px] font-medium text-white"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] cursor-pointer border border-[#CDA67A]/30 px-2.5 font-roboto text-[11px] text-[#F4E9DF]/80"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => setConfirmDeleteId(photo.id)}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#E6A48C]/35 text-[#E6A48C] hover:bg-[#3D1F22]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="space-y-4 border-t border-[#CDA67A]/18 bg-[#23141A] p-4 sm:p-5">
                    <PhotoUploadControl
                      photo={photo}
                      token={token}
                      onChangeSrc={(src) => updatePhoto(photo.id, { src, isIllustrative: false })}
                      onNotify={onNotify}
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                          {isTeam ? 'Name / Title' : 'Caption'}
                        </label>
                        <input
                          type="text"
                          value={photo.caption}
                          onChange={(e) => updatePhoto(photo.id, { caption: e.target.value })}
                          placeholder={isTeam ? 'Owner Name' : 'e.g. Entrance'}
                          className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                          Section
                        </label>
                        <select
                          value={photo.category}
                          onChange={(e) => {
                            const nextCat = e.target.value as GalleryCategory;
                            updatePhoto(photo.id, {
                              category: nextCat,
                              teamSlot:
                                nextCat === 'Our Team'
                                  ? photo.teamSlot && photo.teamSlot !== 'none'
                                    ? photo.teamSlot
                                    : 'manager'
                                  : 'none',
                              featuredOnHome: nextCat === 'Our Team' ? false : photo.featuredOnHome,
                              isFeaturedHero: nextCat === 'Our Team' ? false : photo.isFeaturedHero,
                            });
                          }}
                          className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                          Alt Text (accessibility)
                        </label>
                        <input
                          type="text"
                          value={photo.alt}
                          onChange={(e) => updatePhoto(photo.id, { alt: e.target.value })}
                          className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        />
                      </div>

                      {isTeam && (
                        <>
                          <div>
                            <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                              Role
                            </label>
                            <input
                              type="text"
                              value={photo.role ?? ''}
                              onChange={(e) => updatePhoto(photo.id, { role: e.target.value })}
                              placeholder="e.g. Owner, Manager, Staff"
                              className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                              Team Card Type
                            </label>
                            <select
                              value={photo.teamSlot ?? 'manager'}
                              onChange={(e) =>
                                updatePhoto(photo.id, {
                                  teamSlot: e.target.value as GalleryTeamSlot,
                                })
                              }
                              className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                            >
                              <option value="owner">Owner (Portrait Card)</option>
                              <option value="manager">Manager (Portrait Card)</option>
                              <option value="staff">Staff Group (Wide Photo)</option>
                            </select>
                          </div>
                        </>
                      )}

                      <div>
                        <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                          Placeholder Label (before upload)
                        </label>
                        <input
                          type="text"
                          value={photo.placeholderLabel ?? ''}
                          onChange={(e) =>
                            updatePhoto(photo.id, { placeholderLabel: e.target.value })
                          }
                          placeholder="e.g. Entrance photo"
                          className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                        />
                      </div>

                      {!isTeam && (
                        <div>
                          <label className="mb-1 block font-roboto text-[12px] text-[#F4E9DF]/80">
                            Photo Shape
                          </label>
                          <select
                            value={photo.aspectClass ?? 'aspect-[4/3]'}
                            onChange={(e) =>
                              updatePhoto(photo.id, {
                                aspectClass: e.target.value as CmsGalleryPhoto['aspectClass'],
                              })
                            }
                            className="min-h-[40px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3 font-roboto text-[13.5px] text-[#F4E9DF] focus:border-[#CDA67A] focus:outline-none"
                          >
                            <option value="aspect-[4/3]">4:3 Wide</option>
                            <option value="aspect-square">1:1 Square</option>
                            <option value="aspect-[4/5]">4:5 Tall</option>
                            <option value="aspect-[3/4]">3:4 Taller</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {!isTeam && (
                      <div className="flex flex-wrap gap-6 pt-1 font-roboto text-[13px] text-[#F4E9DF]/85">
                        <label className="inline-flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={Boolean(photo.featuredOnHome)}
                            onChange={(e) =>
                              updatePhoto(photo.id, { featuredOnHome: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#CDA67A]"
                          />
                          <span>Show on Home page (max 6)</span>
                        </label>

                        <label className="inline-flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={Boolean(photo.isFeaturedHero)}
                            onChange={(e) =>
                              updatePhoto(photo.id, { isFeaturedHero: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#CDA67A]"
                          />
                          <span>Use as large featured photo at top of Gallery</span>
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
