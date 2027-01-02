import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  DEFAULT_DESIGN,
  contrastRatio,
  type CmsAbout,
  type CmsBusinessInfo,
  type CmsDesign,
  type CmsHero,
  type CmsPages,
} from '../../types/cms';
import { ImageUploadField } from './ImageUploadField';

function TextInput({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block font-roboto text-[12.5px] font-medium text-[#F4E9DF]/85">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-y border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 py-2.5 font-roboto text-[14px] leading-relaxed text-[#F4E9DF] placeholder:text-[#F4E9DF]/35 focus:border-[#CDA67A] focus:outline-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#1B0F14] px-3.5 font-roboto text-[14px] text-[#F4E9DF] placeholder:text-[#F4E9DF]/35 focus:border-[#CDA67A] focus:outline-none"
        />
      )}
    </div>
  );
}

export function HomePageEditor({
  hero,
  about,
  pages,
  token,
  onChangeHero,
  onChangeAbout,
  onChangePages,
  onNotify,
}: {
  hero: CmsHero;
  about: CmsAbout;
  pages: CmsPages;
  token: string;
  onChangeHero: (next: CmsHero) => void;
  onChangeAbout: (next: CmsAbout) => void;
  onChangePages: (next: CmsPages) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  return (
    <div className="space-y-6">
      <section className="space-y-5 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <div>
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Hero Banner</h2>
          <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
            Main banner shown at the very top of your Home page.
          </p>
        </div>

        <ImageUploadField
          label="Hero Background Photo"
          value={hero.backgroundPhoto}
          token={token}
          alt={hero.backgroundPhotoAlt}
          aspectClass="aspect-[16/9]"
          onChangeUrl={(url) => onChangeHero({ ...hero, backgroundPhoto: url })}
          onChangeAlt={(alt) => onChangeHero({ ...hero, backgroundPhotoAlt: alt })}
          onNotify={onNotify}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextInput
              label="Main Heading"
              value={hero.heading}
              onChange={(heading) => onChangeHero({ ...hero, heading })}
            />
          </div>
          <div className="sm:col-span-2">
            <TextInput
              label="Subheading"
              value={hero.subheading}
              onChange={(subheading) => onChangeHero({ ...hero, subheading })}
              multiline
            />
          </div>
          <TextInput
            label="Primary Button Text"
            value={hero.primaryCtaLabel}
            onChange={(primaryCtaLabel) => onChangeHero({ ...hero, primaryCtaLabel })}
          />
          <TextInput
            label="Primary Button Link"
            value={hero.primaryCtaUrl}
            onChange={(primaryCtaUrl) => onChangeHero({ ...hero, primaryCtaUrl })}
          />
          <TextInput
            label="Secondary Button Text"
            value={hero.secondaryCtaLabel}
            onChange={(secondaryCtaLabel) => onChangeHero({ ...hero, secondaryCtaLabel })}
          />
          <TextInput
            label="Secondary Button Link"
            value={hero.secondaryCtaUrl}
            onChange={(secondaryCtaUrl) => onChangeHero({ ...hero, secondaryCtaUrl })}
          />
          <div className="sm:col-span-2">
            <TextInput
              label="Hours & Location Line"
              value={hero.hoursLine}
              onChange={(hoursLine) => onChangeHero({ ...hero, hoursLine })}
            />
          </div>
        </div>
      </section>

      <section className="space-y-5 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <div>
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Home Section Headings & Footer Note</h2>
          <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
            Changes here update both the Home page previews and section titles.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            label="About Preview Button Label"
            value={about.readMoreLabel}
            onChange={(readMoreLabel) => onChangeAbout({ ...about, readMoreLabel })}
          />
          <TextInput
            label="Footer Note (bottom right)"
            value={pages.footerNote}
            onChange={(footerNote) => onChangePages({ ...pages, footerNote })}
          />
          <TextInput
            label="Home Menu Section Heading"
            value={pages.homeMenuHeading}
            onChange={(homeMenuHeading) => onChangePages({ ...pages, homeMenuHeading })}
          />
          <TextInput
            label="Home Menu Section Subtitle"
            value={pages.homeMenuSubheading}
            onChange={(homeMenuSubheading) => onChangePages({ ...pages, homeMenuSubheading })}
          />
        </div>
      </section>
    </div>
  );
}

export function PagesContentEditor({
  about,
  pages,
  token,
  onChangeAbout,
  onChangePages,
  onNotify,
}: {
  about: CmsAbout;
  pages: CmsPages;
  token: string;
  onChangeAbout: (next: CmsAbout) => void;
  onChangePages: (next: CmsPages) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  return (
    <div className="space-y-6">
      {/* About Page & Photos */}
      <section className="space-y-6 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <div>
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">About Page (Our Story & Photos)</h2>
          <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
            Upload your venue photos and edit all text on the About page and Home About preview.
          </p>
        </div>

        <ImageUploadField
          label="Our Story Photo (also shown on Home)"
          value={about.introPhoto}
          token={token}
          alt={about.introPhotoAlt}
          aspectClass={about.introPhotoAspect ?? 'aspect-[4/5]'}
          fit={about.introPhotoFit ?? 'contain'}
          onChangeUrl={(introPhoto) => onChangeAbout({ ...about, introPhoto })}
          onChangeAlt={(introPhotoAlt) => onChangeAbout({ ...about, introPhotoAlt })}
          onChangeAspect={(introPhotoAspect) => onChangeAbout({ ...about, introPhotoAspect })}
          onChangeFit={(introPhotoFit) => onChangeAbout({ ...about, introPhotoFit })}
          onNotify={onNotify}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            label="Heading"
            value={about.heading}
            onChange={(heading) => onChangeAbout({ ...about, heading })}
          />
          <TextInput
            label="Experience Section Heading"
            value={about.experienceHeading}
            onChange={(experienceHeading) => onChangeAbout({ ...about, experienceHeading })}
          />
          <div className="sm:col-span-2">
            <TextInput
              label="Intro Paragraph"
              value={about.introText}
              onChange={(introText) => onChangeAbout({ ...about, introText })}
              multiline
            />
          </div>
          <div className="sm:col-span-2">
            <TextInput
              label="Good to Know Tags (separate with comma)"
              value={about.goodToKnow.join(', ')}
              onChange={(val) =>
                onChangeAbout({
                  ...about,
                  goodToKnow: val
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <TextInput
              label="Closing Line"
              value={about.closingLine}
              onChange={(closingLine) => onChangeAbout({ ...about, closingLine })}
            />
          </div>
        </div>

        <div className="space-y-5 border-t border-[#CDA67A]/18 pt-6">
          <h3 className="font-marcellus text-[19px] text-[#CDA67A]">Experience Photo Rows</h3>
          {about.experienceItems.map((exp, idx) => (
            <div key={exp.key} className="space-y-4 border border-[#CDA67A]/18 bg-[#1B0F14]/70 p-4 sm:p-5">
              <ImageUploadField
                label={`${exp.title} Photo`}
                value={exp.photo}
                token={token}
                alt={exp.photoAlt}
                aspectClass={exp.photoAspect ?? 'aspect-[4/3]'}
                fit={exp.photoFit ?? 'cover'}
                onChangeUrl={(photo) =>
                  onChangeAbout({
                    ...about,
                    experienceItems: about.experienceItems.map((it, i) =>
                      i === idx ? { ...it, photo } : it
                    ),
                  })
                }
                onChangeAlt={(photoAlt) =>
                  onChangeAbout({
                    ...about,
                    experienceItems: about.experienceItems.map((it, i) =>
                      i === idx ? { ...it, photoAlt } : it
                    ),
                  })
                }
                onChangeAspect={(photoAspect) =>
                  onChangeAbout({
                    ...about,
                    experienceItems: about.experienceItems.map((it, i) =>
                      i === idx ? { ...it, photoAspect } : it
                    ),
                  })
                }
                onChangeFit={(photoFit) =>
                  onChangeAbout({
                    ...about,
                    experienceItems: about.experienceItems.map((it, i) =>
                      i === idx ? { ...it, photoFit } : it
                    ),
                  })
                }
                onNotify={onNotify}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label="Row Title"
                  value={exp.title}
                  onChange={(title) =>
                    onChangeAbout({
                      ...about,
                      experienceItems: about.experienceItems.map((it, i) =>
                        i === idx ? { ...it, title } : it
                      ),
                    })
                  }
                />
                <TextInput
                  label="Description"
                  value={exp.text}
                  onChange={(text) =>
                    onChangeAbout({
                      ...about,
                      experienceItems: about.experienceItems.map((it, i) =>
                        i === idx ? { ...it, text } : it
                      ),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Menu, Gallery, Contact & Legal Headings */}
      <section className="space-y-5 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
        <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Menu, Gallery & Contact Text</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            label="Menu Page Heading"
            value={pages.menuHeading}
            onChange={(menuHeading) => onChangePages({ ...pages, menuHeading })}
          />
          <TextInput
            label="Gallery Heading"
            value={pages.galleryHeading}
            onChange={(galleryHeading) => onChangePages({ ...pages, galleryHeading })}
          />
          <div className="sm:col-span-2">
            <TextInput
              label="Gallery Subtitle"
              value={pages.gallerySubheading}
              onChange={(gallerySubheading) => onChangePages({ ...pages, gallerySubheading })}
            />
          </div>
          <TextInput
            label="Contact Heading"
            value={pages.contactHeading}
            onChange={(contactHeading) => onChangePages({ ...pages, contactHeading })}
          />
          <TextInput
            label="Contact Subtitle"
            value={pages.contactSubheading}
            onChange={(contactSubheading) => onChangePages({ ...pages, contactSubheading })}
          />
          <div className="sm:col-span-2">
            <TextInput
              label="Legal / Disclaimer Note"
              value={pages.legalText}
              onChange={(legalText) => onChangePages({ ...pages, legalText })}
              multiline
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-[#CDA67A]/18 pt-5">
          <h3 className="font-marcellus text-[18px] text-[#CDA67A]">Contact Page FAQs</h3>
          {pages.contactFaq.map((faq, idx) => (
            <div key={faq.id} className="grid grid-cols-1 gap-3 border border-[#CDA67A]/18 bg-[#1B0F14]/70 p-4">
              <TextInput
                label={`Question ${idx + 1}`}
                value={faq.question}
                onChange={(question) =>
                  onChangePages({
                    ...pages,
                    contactFaq: pages.contactFaq.map((f, i) =>
                      i === idx ? { ...f, question } : f
                    ),
                  })
                }
              />
              <TextInput
                label="Answer"
                value={faq.answer}
                onChange={(answer) =>
                  onChangePages({
                    ...pages,
                    contactFaq: pages.contactFaq.map((f, i) =>
                      i === idx ? { ...f, answer } : f
                    ),
                  })
                }
                multiline
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function DesignEditor({
  design,
  token,
  onChange,
  onNotify,
}: {
  design: CmsDesign;
  token: string;
  onChange: (next: CmsDesign) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const lightTextContrast = contrastRatio(design.primaryBg, design.secondaryBg);
  const accentOnDarkContrast = contrastRatio(design.primaryBg, design.accentColor);
  const lowContrast =
    (lightTextContrast !== null && lightTextContrast < 4.5) ||
    (accentOnDarkContrast !== null && accentOnDarkContrast < 3);

  return (
    <section className="space-y-6 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Logo, Colours & Button Style</h2>
          <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
            Update the brand logo and website colours across all pages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onChange({ ...DEFAULT_DESIGN });
            onNotify('success', 'Design reset to VUÉ defaults. Click Save & Publish to apply.');
          }}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#CDA67A]/45 px-4 font-roboto text-[13px] text-[#F4E9DF] hover:bg-[#CDA67A]/12"
        >
          <RotateCcw className="h-4 w-4 text-[#CDA67A]" />
          <span>Reset to Default</span>
        </button>
      </div>

      <ImageUploadField
        label="Website Logo"
        value={design.logoSrc}
        token={token}
        alt="Brand Logo"
        aspectClass="aspect-[3/1]"
        showAlt={false}
        onChangeUrl={(logoSrc) => onChange({ ...design, logoSrc })}
        onNotify={onNotify}
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {(
          [
            { key: 'primaryBg', label: 'Dark Background (Plum)' },
            { key: 'secondaryBg', label: 'Light Background (Ivory)' },
            { key: 'accentColor', label: 'Accent Colour (Bronze)' },
          ] as const
        ).map((field) => (
          <div key={field.key} className="space-y-2 border border-[#CDA67A]/20 bg-[#1B0F14]/70 p-4">
            <label className="block font-roboto text-[13px] font-medium text-[#F4E9DF]">
              {field.label}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={design[field.key]}
                onChange={(e) => onChange({ ...design, [field.key]: e.target.value.toUpperCase() })}
                className="h-11 w-14 cursor-pointer border border-[#CDA67A]/35 bg-transparent"
              />
              <input
                type="text"
                value={design[field.key]}
                onChange={(e) => onChange({ ...design, [field.key]: e.target.value })}
                className="min-h-[44px] w-full border border-[#CDA67A]/35 bg-[#2A1920] px-3 font-roboto text-[14px] uppercase text-[#F4E9DF] tabular-nums focus:border-[#CDA67A] focus:outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      {lowContrast && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-[#E6A48C]/45 bg-[#3D1F22] px-4 py-3 font-roboto text-[13.5px] text-[#F7CFC1]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6A48C]" />
          <span>
            Low colour contrast detected. Text may be hard to read—try a darker background or lighter text colour.
          </span>
        </div>
      )}

      <div>
        <label className="mb-2 block font-roboto text-[13px] font-medium text-[#F4E9DF]">
          Button Style
        </label>
        <div className="inline-flex border border-[#CDA67A]/35 bg-[#1B0F14] p-1">
          {(
            [
              { id: 'sharp', label: 'Sharp Corners' },
              { id: 'soft', label: 'Soft Corners' },
              { id: 'rounded', label: 'Rounded Pill' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...design, buttonRadius: opt.id })}
              className={`min-h-[40px] cursor-pointer px-4 font-roboto text-[13px] transition-colors ${
                design.buttonRadius === opt.id
                  ? 'bg-[#CDA67A] font-medium text-[#22141A]'
                  : 'text-[#F4E9DF]/80 hover:text-[#F4E9DF]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BusinessInfoEditor({
  info,
  onChange,
}: {
  info: CmsBusinessInfo;
  onChange: (next: CmsBusinessInfo) => void;
}) {
  return (
    <section className="space-y-5 border border-[#CDA67A]/25 bg-[#2A1920] p-5 sm:p-7">
      <div>
        <h2 className="font-marcellus text-[22px] text-[#F4E9DF]">Business Info & Links</h2>
        <p className="font-roboto text-[13px] text-[#F4E9DF]/68">
          Editing here updates Header, Footer, Hero, About, Gallery, and Contact automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextInput
          label="Brand Name"
          value={info.brandName}
          onChange={(brandName) => onChange({ ...info, brandName })}
        />
        <TextInput
          label="Full Title"
          value={info.fullTitle}
          onChange={(fullTitle) => onChange({ ...info, fullTitle })}
        />
        <div className="sm:col-span-2">
          <TextInput
            label="Tagline"
            value={info.tagline}
            onChange={(tagline) => onChange({ ...info, tagline })}
          />
        </div>
        <div className="sm:col-span-2">
          <TextInput
            label="Full Address"
            value={info.address}
            onChange={(address) => onChange({ ...info, address })}
          />
        </div>
        <TextInput
          label="Short Address"
          value={info.shortAddress}
          onChange={(shortAddress) => onChange({ ...info, shortAddress })}
        />
        <TextInput
          label="Opening Hours"
          value={info.hours}
          onChange={(hours) => onChange({ ...info, hours })}
        />
        <TextInput
          label="Phone Display"
          value={info.phoneDisplay}
          onChange={(phoneDisplay) => onChange({ ...info, phoneDisplay })}
        />
        <TextInput
          label="Phone Tap Link (tel:...)"
          value={info.phoneTel}
          onChange={(phoneTel) => onChange({ ...info, phoneTel })}
        />
        <TextInput
          label="Email Address"
          value={info.email}
          onChange={(email) => onChange({ ...info, email })}
        />
        <TextInput
          label="WhatsApp URL"
          value={info.whatsappUrl}
          onChange={(whatsappUrl) => onChange({ ...info, whatsappUrl })}
        />
        <TextInput
          label="Reserve on WhatsApp URL"
          value={info.reserveWhatsappUrl}
          onChange={(reserveWhatsappUrl) => onChange({ ...info, reserveWhatsappUrl })}
        />
        <TextInput
          label="Order Now URL"
          value={info.orderNowUrl}
          onChange={(orderNowUrl) => onChange({ ...info, orderNowUrl })}
        />
        <TextInput
          label="Google Maps Directions URL"
          value={info.directionsUrl}
          onChange={(directionsUrl) => onChange({ ...info, directionsUrl })}
        />
        <TextInput
          label="Instagram URL"
          value={info.instagramUrl}
          onChange={(instagramUrl) => onChange({ ...info, instagramUrl })}
        />
        <div className="sm:col-span-2">
          <TextInput
            label="Facebook URL"
            value={info.facebookUrl}
            onChange={(facebookUrl) => onChange({ ...info, facebookUrl })}
          />
        </div>
      </div>
    </section>
  );
}
