import { useRef, useState } from 'react';
import { AlertTriangle, Grid, Image as ImageIcon, Trash2, Upload, X } from 'lucide-react';
import { GALLERY_PHOTOS } from '../../data/gallery';
import { SITE_INFO } from '../../data/site';
import { isLegacyEphemeralUploadUrl, uploadPhotoToCloud } from '../../lib/cloudMedia';
import {
  IMAGE_ASPECT_OPTIONS,
  type ImageAspectOption,
  type ImageFitOption,
} from '../../types/cms';
import { CloudImg } from '../CloudImg';

const BUILT_IN_ASSETS = [
  { id: 'logo', label: 'VUÉ Logo', src: SITE_INFO.logoSrc },
  ...GALLERY_PHOTOS.filter((p) => Boolean(p.src)).map((p) => ({
    id: p.id,
    label: p.caption,
    src: p.src,
  })),
];

interface ImageUploadFieldProps {
  label: string;
  value: string;
  token: string;
  alt?: string;
  onChangeUrl: (nextUrl: string) => void;
  onChangeAlt?: (nextAlt: string) => void;
  aspectClass?: string;
  fit?: ImageFitOption;
  onChangeAspect?: (nextAspect: ImageAspectOption) => void;
  onChangeFit?: (nextFit: ImageFitOption) => void;
  showAlt?: boolean;
  onNotify?: (type: 'success' | 'error', text: string) => void;
}

export function ImageUploadField({
  label,
  value,
  alt = '',
  onChangeUrl,
  onChangeAlt,
  aspectClass = 'aspect-[4/3]',
  fit = 'cover',
  onChangeAspect,
  onChangeFit,
  showAlt = true,
  onNotify,
}: ImageUploadFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const isLegacyExpired = isLegacyEphemeralUploadUrl(value);
  const isTallPreview = aspectClass === 'aspect-[4/5]' || aspectClass === 'aspect-[3/4]';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadPhotoToCloud(file);
      onChangeUrl(url);
      onNotify?.(
        'success',
        `Photo saved permanently to Cloud for "${label}". Click Save & Publish to update the live site.`
      );
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="font-roboto text-[13px] font-medium text-[#F4E9DF]/90">{label}</p>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          title={value ? 'Click to replace photo' : 'Click to upload photo'}
          className={`group relative w-full shrink-0 cursor-pointer overflow-hidden border border-[#CDA67A]/35 ${
            fit === 'contain' ? 'bg-[#F4E9DF]/95 p-1.5' : 'bg-[#1B0F14]'
          } transition-colors hover:border-[#CDA67A] disabled:opacity-60 ${
            isTallPreview ? 'max-w-[200px] sm:w-[176px]' : 'sm:w-[200px]'
          } ${aspectClass}`}
        >
          {value && !isLegacyExpired ? (
            <CloudImg
              src={value}
              alt={alt || label}
              referrerPolicy="no-referrer"
              className={`h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
              <ImageIcon className="mb-1.5 h-5 w-5 text-[#CDA67A]/70" />
              <span
                className={`font-roboto text-[11px] ${
                  fit === 'contain' ? 'text-[#22141A]/70' : 'text-[#F4E9DF]/55'
                }`}
              >
                {uploading ? 'Saving to Cloud…' : isLegacyExpired ? 'Re-upload photo' : 'Tap to upload'}
              </span>
            </div>
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-2.5">
          {isLegacyExpired && (
            <div className="flex items-start gap-2 border border-[#E6A48C]/45 bg-[#3D1F22] px-3 py-2 font-roboto text-[12px] text-[#F7CFC1]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E6A48C]" />
              <span>
                This old upload was cleared on server restart. Please re-upload it once — all new uploads are saved permanently in Cloud.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#CDA67A] px-4 py-2 font-roboto text-[13px] font-medium text-[#22141A] transition-colors hover:bg-[#D8B58D] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? 'Saving to Cloud…' : value ? 'Replace Photo' : 'Upload Photo'}</span>
            </button>

            {BUILT_IN_ASSETS.length > 0 && (
              <button
                type="button"
                onClick={() => setPickerOpen((prev) => !prev)}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#CDA67A]/40 px-3.5 py-2 font-roboto text-[13px] text-[#F4E9DF] transition-colors hover:border-[#CDA67A] hover:bg-[#CDA67A]/12"
              >
                <Grid className="h-4 w-4 text-[#CDA67A]" />
                <span>{pickerOpen ? 'Close Picker' : 'Choose Built-In'}</span>
              </button>
            )}

            {value && (
              <button
                type="button"
                onClick={() => onChangeUrl('')}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-[#E6A48C]/40 px-3.5 py-2 font-roboto text-[13px] text-[#E6A48C] hover:bg-[#3D1F22]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChangeUrl(e.target.value)}
            placeholder="Or paste permanent image URL (https://...)"
            className="min-h-[40px] w-full border border-[#CDA67A]/30 bg-[#1B0F14] px-3 font-roboto text-[13px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/35 focus:border-[#CDA67A] focus:outline-none"
          />

          {showAlt && onChangeAlt && (
            <input
              type="text"
              value={alt}
              onChange={(e) => onChangeAlt(e.target.value)}
              placeholder="Alt text (short description for search & accessibility)"
              className="min-h-[40px] w-full border border-[#CDA67A]/25 bg-[#1B0F14] px-3 font-roboto text-[13px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/35 focus:border-[#CDA67A] focus:outline-none"
            />
          )}
          {(onChangeAspect || onChangeFit) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {onChangeAspect && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-roboto text-[11.5px] text-[#F4E9DF]/70">Shape:</span>
                  {IMAGE_ASPECT_OPTIONS.map((opt) => {
                    const active = aspectClass === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeAspect(opt.value)}
                        className={`min-h-[32px] cursor-pointer border px-2.5 font-roboto text-[11.5px] transition-colors ${
                          active
                            ? 'border-[#CDA67A] bg-[#CDA67A] font-medium text-[#22141A]'
                            : 'border-[#CDA67A]/30 bg-[#1B0F14] text-[#F4E9DF]/80 hover:border-[#CDA67A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {onChangeFit && (
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 font-roboto text-[11.5px] text-[#F4E9DF]/70">Fit:</span>
                  {(
                    [
                      { value: 'contain', label: 'Full Image' },
                      { value: 'cover', label: 'Crop to Fill' },
                    ] as const
                  ).map((opt) => {
                    const active = fit === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeFit(opt.value)}
                        className={`min-h-[32px] cursor-pointer border px-2.5 font-roboto text-[11.5px] transition-colors ${
                          active
                            ? 'border-[#CDA67A] bg-[#CDA67A] font-medium text-[#22141A]'
                            : 'border-[#CDA67A]/30 bg-[#1B0F14] text-[#F4E9DF]/80 hover:border-[#CDA67A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <p className="font-roboto text-[11px] leading-relaxed text-[#F4E9DF]/55">
            Photos uploaded here are compressed and saved permanently in your Cloud database (never lost on restarts or other devices). Click Save &amp; Publish to update the live site.
          </p>
        </div>
      </div>

      {pickerOpen && (
        <div className="border border-[#CDA67A]/30 bg-[#160B10] p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-roboto text-[12.5px] font-medium text-[#CDA67A]">
              Built-in VUÉ assets
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="cursor-pointer p-1 text-[#F4E9DF]/65 hover:text-[#CDA67A]"
              aria-label="Close photo picker"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {BUILT_IN_ASSETS.map((asset) => {
              const selected = value === asset.src;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onChangeUrl(asset.src);
                    setPickerOpen(false);
                    onNotify?.('success', `Selected "${asset.label}". Click Save & Publish to apply.`);
                  }}
                  className={`group cursor-pointer overflow-hidden border text-left transition-colors ${
                    selected
                      ? 'border-[#CDA67A] bg-[#2A1920]'
                      : 'border-[#CDA67A]/20 bg-[#22141A] hover:border-[#CDA67A]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#1B0F14]">
                    <CloudImg
                      src={asset.src}
                      alt={asset.label}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <p className="truncate px-2 py-1.5 font-roboto text-[11px] text-[#F4E9DF]/85">
                    {asset.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
