import { useMemo, useState } from 'react';
import { ArrowRight, Clock, Image as ImageIcon, MapPin, MessageCircle, Phone } from 'lucide-react';
import { isPlainLeftClick } from '../data/site';
import { CloudImg } from './CloudImg';
import { useCms } from '../context/CmsContext';
import { PhotoFrame, RevealBlock, type AboutPhoto } from './About';
import { DietMark, DishPhoto } from './Menu';
import { MapEmbed } from './Contact';

interface HomeSectionProps {
  onNavigate: (path: string) => void;
}

export function AboutPreview({ onNavigate }: HomeSectionProps) {
  const { content } = useCms();
  const { about } = content;

  const introAspect = about.introPhotoAspect ?? 'aspect-[4/5]';
  const introFit = about.introPhotoFit ?? 'contain';
  const isIntroTall = introAspect === 'aspect-[4/5]' || introAspect === 'aspect-[3/4]';

  const introPhoto: AboutPhoto | undefined = about.introPhoto
    ? {
        src: about.introPhoto,
        alt: about.introPhotoAlt || about.heading,
        fit: introFit,
      }
    : undefined;

  return (
    <section
      id="about"
      aria-labelledby="home-about-heading"
      className="w-full overflow-x-clip bg-ivory text-plum"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <RevealBlock>
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16 xl:gap-24">
            <PhotoFrame
              photo={introPhoto}
              placeholderLabel={about.introPhotoPlaceholder}
              className={`${introAspect} w-full lg:order-2 ${
                isIntroTall ? 'mx-auto max-w-[440px] lg:ml-auto lg:mr-0' : ''
              }`}
            />

            <div className="flex flex-col items-start lg:order-1">
              <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
              <h2
                id="home-about-heading"
                className="font-marcellus text-[36px] leading-[1.1] font-normal tracking-[0.01em] text-plum text-balance sm:text-[46px] lg:text-[54px] lg:leading-[1.06]"
              >
                {about.heading}
              </h2>
              <p className="mt-6 max-w-[50ch] font-roboto text-[16px] leading-[1.8] text-plum/85 sm:text-[17px]">
                {about.introText}
              </p>

              <a
                href="/about"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onNavigate('/about');
                  }
                }}
                className="mt-8 inline-flex min-h-[50px] items-center justify-center gap-2.5 whitespace-nowrap border border-plum/35 bg-transparent px-8 py-3 font-marcellus text-[15px] tracking-[0.05em] text-plum transition-colors duration-200 hover:border-plum hover:bg-plum hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#22141A]"
              >
                <span>{about.readMoreLabel || 'Read More'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </a>
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}

export function MenuPreview({ onNavigate }: HomeSectionProps) {
  const { content } = useCms();

  const featuredItems = useMemo(() => {
    const visible = [...content.menuItems]
      .filter((item) => !item.hidden)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const featured = visible.filter((item) => item.featuredOnHome);
    if (featured.length >= 8) return featured.slice(0, 8);
    const seen = new Set(featured.map((i) => i.id));
    const fallback = visible.filter((i) => !seen.has(i.id) && Boolean(i.photo));
    return [...featured, ...fallback].slice(0, 8);
  }, [content.menuItems]);

  return (
    <section
      id="menu"
      aria-labelledby="home-menu-heading"
      className="w-full bg-plum text-ivory"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <RevealBlock>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
              <h2
                id="home-menu-heading"
                className="font-marcellus text-[36px] leading-[1.1] font-normal tracking-[0.01em] text-ivory text-balance sm:text-[46px] lg:text-[52px]"
              >
                {content.pages.homeMenuHeading}
              </h2>
              <p className="mt-3 max-w-[52ch] font-roboto text-[15px] leading-[1.65] text-ivory/72 sm:text-[16px]">
                {content.pages.homeMenuSubheading}
              </p>
            </div>

            <a
              href="/menu"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onNavigate('/menu');
                }
              }}
              className="hidden min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap border border-bronze px-7 py-2.5 font-marcellus text-[14.5px] tracking-[0.05em] text-ivory transition-colors hover:bg-bronze/15 sm:inline-flex"
            >
              <span>View Full Menu</span>
              <ArrowRight className="h-4 w-4 text-bronze" strokeWidth={1.6} aria-hidden="true" />
            </a>
          </div>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:mt-12 lg:gap-6">
          {featuredItems.map((item) => (
            <article
              key={item.id}
              className={`group flex flex-col gap-4 border border-bronze/18 bg-[#2A1920]/75 p-4 transition-colors hover:border-bronze/48 hover:bg-[#311D25] sm:flex-row sm:items-stretch sm:gap-5 sm:p-5 ${
                item.soldOut ? 'opacity-70' : ''
              }`}
            >
              <DishPhoto item={item} />

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-marcellus text-[19px] leading-[1.25] font-normal tracking-[0.01em] text-ivory sm:text-[21px]">
                    {item.name}
                  </h3>
                  <DietMark diet={item.diet} />
                </div>

                <p className="mt-2 font-roboto text-[14px] leading-[1.6] text-ivory/76">
                  {item.description}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <p className="font-roboto text-[13px] font-medium tracking-[0.04em] text-bronze tabular-nums">
                    {item.priceLabel}
                  </p>
                  {item.soldOut && (
                    <span className="border border-[#E6A48C]/50 px-2 py-0.5 font-roboto text-[11px] text-[#E6A48C]">
                      Sold out
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 flex justify-center sm:mt-12">
          <a
            href="/menu"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onNavigate('/menu');
              }
            }}
            className="inline-flex min-h-[52px] w-full max-w-[280px] items-center justify-center gap-2.5 whitespace-nowrap bg-bronze px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-plum transition-opacity hover:opacity-90 sm:w-auto sm:max-w-none"
          >
            <span>View Full Menu</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

const IS_PUBLISHED = import.meta.env.PROD;

export function GalleryPreview({ onNavigate }: HomeSectionProps) {
  const { content } = useCms();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Home shows ONLY 6 Exterior and Interior photos (never Food, Drinks, or Our Team)
  const featuredPhotos = useMemo(() => {
    const spaceOnly = [...content.galleryPhotos]
      .filter(
        (p) =>
          !p.hidden &&
          (p.category === 'Exterior' || p.category === 'Interior') &&
          (IS_PUBLISHED ? Boolean(p.src && p.src.trim()) && !failedImages[p.id] : true)
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const featured = spaceOnly.filter((p) => p.featuredOnHome);
    if (featured.length >= 6) return featured.slice(0, 6);
    const seen = new Set(featured.map((p) => p.id));
    return [...featured, ...spaceOnly.filter((p) => !seen.has(p.id))].slice(0, 6);
  }, [content.galleryPhotos, failedImages]);

  // In published production, if no Exterior/Interior photos are uploaded yet, hide the empty grid gracefully
  if (IS_PUBLISHED && featuredPhotos.length === 0) {
    return null;
  }

  const headingText =
    content.pages.galleryHeading && content.pages.galleryHeading !== 'Gallery'
      ? content.pages.galleryHeading
      : 'Inside VUÉ';
  const subheadingText =
    content.pages.gallerySubheading &&
    content.pages.gallerySubheading !== 'A glimpse of life at VUÉ.'
      ? content.pages.gallerySubheading
      : 'Take a look around our space and meet the people behind it.';

  return (
    <section
      id="gallery"
      aria-labelledby="home-gallery-heading"
      className="w-full bg-ivory text-plum"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <RevealBlock>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
              <h2
                id="home-gallery-heading"
                className="font-marcellus text-[36px] leading-[1.1] font-normal tracking-[0.01em] text-plum sm:text-[46px] lg:text-[52px]"
              >
                {headingText}
              </h2>
              <p className="mt-3 max-w-[52ch] font-roboto text-[15px] leading-[1.65] text-plum/75 sm:text-[16px]">
                {subheadingText}
              </p>
            </div>

            <a
              href="/gallery"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onNavigate('/gallery');
                }
              }}
              className="hidden min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap border border-plum/35 px-7 py-2.5 font-marcellus text-[14.5px] tracking-[0.05em] text-plum transition-colors hover:border-plum hover:bg-plum hover:text-ivory sm:inline-flex"
            >
              <span>View Gallery</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </a>
          </div>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:mt-12 lg:grid-cols-3 lg:gap-6">
          {featuredPhotos.map((photo) => {
            const hasRealPhoto = Boolean(photo.src && photo.src.trim()) && !failedImages[photo.id];
            return (
              <figure key={photo.id} className="group flex flex-col">
                <a
                  href="/gallery"
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      onNavigate('/gallery');
                    }
                  }}
                  aria-label={`View ${photo.caption} in Gallery`}
                  className="relative block aspect-[4/3] w-full overflow-hidden border border-plum/12 bg-[#EAE0D5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22141A]"
                >
                  {hasRealPhoto ? (
                    <>
                      <CloudImg
                        src={photo.src}
                        alt={photo.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [photo.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#190E13]/88 via-[#22141A]/25 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:p-4"
                      >
                        <span className="font-marcellus text-[14px] leading-snug text-ivory sm:text-[17px]">
                          {photo.caption}
                        </span>
                        <span className="mt-0.5 font-roboto text-[10.5px] tracking-[0.06em] text-bronze uppercase">
                          {photo.category}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center transition-colors group-hover:bg-[#E2D6C8]">
                      <ImageIcon
                        className="mb-2 h-6 w-6 text-plum/45 sm:h-7 sm:w-7"
                        strokeWidth={1.25}
                        aria-hidden="true"
                      />
                      <span className="font-marcellus text-[14px] text-plum/85 sm:text-[16px]">
                        {photo.placeholderLabel || `${photo.caption} photo`}
                      </span>
                      <span className="mt-1 font-roboto text-[10.5px] tracking-[0.05em] text-plum/50 uppercase">
                        {photo.category}
                      </span>
                    </div>
                  )}
                </a>
              </figure>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center sm:hidden">
          <a
            href="/gallery"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onNavigate('/gallery');
              }
            }}
            className="inline-flex min-h-[52px] w-full max-w-[280px] items-center justify-center gap-2.5 whitespace-nowrap border border-plum/40 px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-plum transition-colors hover:bg-plum hover:text-ivory"
          >
            <span>View Gallery</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function ContactPreview({ onNavigate }: HomeSectionProps) {
  const { content } = useCms();
  const { businessInfo } = content;

  return (
    <section
      id="contact"
      aria-labelledby="home-contact-heading"
      className="w-full bg-plum text-ivory"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14 xl:gap-20">
          <RevealBlock>
            <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
            <h2
              id="home-contact-heading"
              className="font-marcellus text-[36px] leading-[1.1] font-normal tracking-[0.01em] text-ivory sm:text-[46px] lg:text-[52px]"
            >
              Visit {businessInfo.brandName}
            </h2>

            <dl className="mt-8 divide-y divide-bronze/20 border-y border-bronze/20">
              <div className="flex items-start gap-4 py-4">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-bronze" strokeWidth={1.4} aria-hidden="true" />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-bronze">Address</dt>
                  <dd className="mt-1 font-roboto text-[15px] leading-[1.6] text-ivory/88">
                    {businessInfo.address}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4 py-4">
                <Clock className="mt-1 h-5 w-5 shrink-0 text-bronze" strokeWidth={1.4} aria-hidden="true" />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-bronze">Opening Hours</dt>
                  <dd className="mt-1 font-roboto text-[15px] text-ivory/88 tabular-nums">
                    {businessInfo.hours}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-4 py-4">
                <Phone className="mt-1 h-5 w-5 shrink-0 text-bronze" strokeWidth={1.4} aria-hidden="true" />
                <div>
                  <dt className="font-roboto text-[12px] tracking-[0.08em] text-bronze">Phone</dt>
                  <dd className="mt-1">
                    <a
                      href={businessInfo.phoneTel}
                      className="font-roboto text-[15px] text-ivory tabular-nums transition-colors hover:text-bronze"
                    >
                      {businessInfo.phoneDisplay}
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <a
                href={businessInfo.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 whitespace-nowrap bg-bronze px-7 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-plum transition-opacity hover:opacity-90 sm:w-auto"
              >
                <MessageCircle className="h-4.5 w-4.5" strokeWidth={1.6} aria-hidden="true" />
                <span>WhatsApp</span>
              </a>

              <a
                href="/contact"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onNavigate('/contact');
                  }
                }}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 whitespace-nowrap border border-bronze bg-transparent px-7 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-ivory transition-colors hover:bg-bronze/15 sm:w-auto"
              >
                <span>Contact Us</span>
                <ArrowRight className="h-4 w-4 text-bronze" strokeWidth={1.6} aria-hidden="true" />
              </a>
            </div>
          </RevealBlock>

          <div className="overflow-hidden border border-bronze/25">
            <MapEmbed className="h-[340px] sm:h-[400px] lg:h-[420px]" />
          </div>
        </div>
      </div>
    </section>
  );
}
