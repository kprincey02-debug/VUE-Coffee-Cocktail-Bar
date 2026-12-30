import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, User, Users, X } from 'lucide-react';
import { CloudImg } from './CloudImg';
import {
  CATEGORY_PLACEHOLDERS,
  GALLERY_CATEGORIES,
  type GalleryCategory,
} from '../data/gallery';
import type { CmsGalleryPhoto } from '../types/cms';
import { useCms } from '../context/CmsContext';

type FilterTab = 'All' | GalleryCategory;

const IS_PUBLISHED = import.meta.env.PROD;

function isValidGalleryCategory(cat: string): cat is GalleryCategory {
  return cat === 'Exterior' || cat === 'Interior' || cat === 'Our Team';
}

function SpacePlaceholder({
  label,
  aspectClass,
  large = false,
}: {
  label: string;
  aspectClass: string;
  large?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex w-full flex-col items-center justify-center border border-bronze/25 bg-[#2A1920]/70 px-4 text-center transition-colors duration-300 group-hover:border-bronze/50 ${aspectClass}`}
    >
      <ImageIcon
        className={`text-bronze/65 ${large ? 'mb-3 h-9 w-9 sm:h-11 sm:w-11' : 'mb-2 h-6 w-6 sm:h-7 sm:w-7'}`}
        strokeWidth={1.2}
      />
      <span
        className={`font-marcellus text-ivory/88 ${large ? 'text-[20px] sm:text-[26px]' : 'text-[14px] sm:text-[16px]'}`}
      >
        {label}
      </span>
      <span className="mt-1 font-roboto text-[11px] tracking-[0.03em] text-ivory/48 sm:text-[12px]">
        Upload in Admin Panel
      </span>
    </div>
  );
}

function TeamPlaceholder({
  label,
  isStaff = false,
}: {
  label: string;
  isStaff?: boolean;
}) {
  const Icon = isStaff ? Users : User;
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex w-full flex-col items-center justify-center border border-bronze/25 bg-[#2A1920]/70 px-6 text-center ${
        isStaff ? 'aspect-[16/9]' : 'aspect-[3/4]'
      }`}
    >
      <Icon
        className={`text-bronze/60 ${isStaff ? 'mb-3 h-10 w-10 sm:h-12 sm:w-12' : 'mb-3 h-12 w-12 sm:h-14 sm:w-14'}`}
        strokeWidth={1.1}
      />
      <span className="font-marcellus text-[16px] text-ivory/85 sm:text-[19px]">{label}</span>
      <span className="mt-1 font-roboto text-[11px] text-ivory/48 sm:text-[12px]">
        Upload in Admin Panel
      </span>
    </div>
  );
}

export function Gallery() {
  const { content } = useCms();
  const [activeCategory, setActiveCategory] = useState<FilterTab>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Only allow Exterior, Interior, and Our Team; never show food/drinks here.
  // Hide empty placeholders when the site is published (production build).
  const allEntries = useMemo(() => {
    return [...content.galleryPhotos]
      .filter((photo) => !photo.hidden && isValidGalleryCategory(photo.category))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((photo) => {
        const hasRealPhoto = Boolean(photo.src && photo.src.trim()) && !failedImages[photo.id];
        if (hasRealPhoto) return true;
        return !IS_PUBLISHED;
      });
  }, [content.galleryPhotos, failedImages]);

  const spaceEntries = useMemo(
    () => allEntries.filter((p) => p.category === 'Exterior' || p.category === 'Interior'),
    [allEntries]
  );

  const filteredSpace = useMemo(() => {
    if (activeCategory === 'Our Team') return [];
    if (activeCategory === 'All') return spaceEntries;
    return spaceEntries.filter((p) => p.category === activeCategory);
  }, [activeCategory, spaceEntries]);

  const teamEntries = useMemo(
    () => allEntries.filter((p) => p.category === 'Our Team'),
    [allEntries]
  );

  const showTeamSection = activeCategory === 'All' || activeCategory === 'Our Team';

  // Pick one large featured photo at the top (only for All / Exterior / Interior views)
  const featuredPhoto = useMemo(() => {
    if (filteredSpace.length === 0) return null;
    const explicitReal = filteredSpace.find((p) => p.isFeaturedHero && p.src && !failedImages[p.id]);
    if (explicitReal) return explicitReal;
    const firstReal = filteredSpace.find((p) => p.src && !failedImages[p.id]);
    if (firstReal) return firstReal;
    const explicitPlaceholder = filteredSpace.find((p) => p.isFeaturedHero);
    return explicitPlaceholder ?? filteredSpace[0];
  }, [filteredSpace, failedImages]);

  const masonryPhotos = useMemo(() => {
    if (!featuredPhoto) return filteredSpace;
    return filteredSpace.filter((p) => p.id !== featuredPhoto.id);
  }, [filteredSpace, featuredPhoto]);

  // Split Our Team into portrait cards (Owner / Manager / others) and Staff group photo
  const teamPortraits = useMemo(
    () => teamEntries.filter((p) => p.teamSlot !== 'staff'),
    [teamEntries]
  );
  const staffGroupPhotos = useMemo(
    () => teamEntries.filter((p) => p.teamSlot === 'staff'),
    [teamEntries]
  );

  // Lightbox strictly cycles through real loaded photos in the current view
  const lightboxItems = useMemo(() => {
    const visibleInView: CmsGalleryPhoto[] = [];
    if (activeCategory !== 'Our Team') {
      if (featuredPhoto) visibleInView.push(featuredPhoto);
      visibleInView.push(...masonryPhotos);
    }
    if (showTeamSection) {
      visibleInView.push(...teamPortraits, ...staffGroupPhotos);
    }
    return visibleInView.filter((p) => Boolean(p.src && p.src.trim()) && !failedImages[p.id]);
  }, [activeCategory, featuredPhoto, masonryPhotos, showTeamSection, teamPortraits, staffGroupPhotos, failedImages]);

  const openLightboxForId = (photoId: string, trigger: HTMLButtonElement) => {
    const idx = lightboxItems.findIndex((item) => item.id === photoId);
    if (idx === -1) return;
    lastTriggerRef.current = trigger;
    setLightboxIndex(idx);
  };

  const activeLightboxPhoto: CmsGalleryPhoto | null =
    lightboxIndex !== null ? lightboxItems[lightboxIndex] ?? null : null;

  useEffect(() => {
    setLightboxIndex(null);
  }, [activeCategory]);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  const showNext = useCallback(() => {
    if (lightboxItems.length === 0) return;
    setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % lightboxItems.length));
  }, [lightboxItems.length]);

  const showPrev = useCallback(() => {
    if (lightboxItems.length === 0) return;
    setLightboxIndex((prev) =>
      prev === null ? 0 : (prev - 1 + lightboxItems.length) % lightboxItems.length
    );
  }, [lightboxItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPrev();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showNext, showPrev]);

  const handleSelectTab = (tab: FilterTab) => {
    setActiveCategory(tab);
    const btn = tabRefs.current[tab];
    if (btn) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      btn.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = event.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    if (startX === null || endX === null) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 48) return;
    if (deltaX < 0) showNext();
    else showPrev();
  };

  const realCountInView = lightboxItems.length;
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
    <div className="min-h-[calc(100svh-80px)] w-full bg-plum text-ivory">
      <section aria-labelledby="gallery-heading" className="w-full">
        {/* Top Heading */}
        <div className="mx-auto max-w-[1440px] px-5 pt-14 pb-8 sm:px-8 sm:pt-20 sm:pb-10 lg:px-12 lg:pt-24 lg:pb-12">
          <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
          <h1
            id="gallery-heading"
            className="font-marcellus text-[40px] leading-[1.08] font-normal tracking-[0.01em] text-ivory sm:text-[54px] lg:text-[66px]"
          >
            {headingText}
          </h1>
          <p className="mt-4 max-w-[54ch] font-roboto text-[16px] leading-[1.68] text-ivory/80 sm:text-[18px]">
            {subheadingText}
          </p>
        </div>

        {/* Sticky Filter Bar: All | Exterior | Interior | Our Team */}
        <div className="sticky top-[72px] z-30 w-full border-y border-bronze/20 bg-plum/95 backdrop-blur-md md:top-20">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
            <div
              role="tablist"
              aria-label="Gallery sections"
              className="no-scrollbar flex snap-x snap-mandatory items-center gap-6 overflow-x-auto scroll-smooth sm:gap-9"
            >
              {GALLERY_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    ref={(el) => {
                      tabRefs.current[category] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="gallery-content"
                    onClick={() => handleSelectTab(category)}
                    className={`relative shrink-0 snap-start cursor-pointer whitespace-nowrap py-3.5 font-roboto text-[13.5px] tracking-[0.03em] transition-colors sm:py-4 sm:text-[14px] ${
                      isActive ? 'font-medium text-bronze' : 'font-normal text-ivory/74 hover:text-ivory'
                    }`}
                  >
                    {category}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-bronze transition-transform duration-200 ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {realCountInView > 0 && (
              <p className="hidden shrink-0 whitespace-nowrap font-roboto text-[13px] tracking-[0.03em] text-ivory/60 tabular-nums sm:block">
                {realCountInView} {realCountInView === 1 ? 'photo' : 'photos'}
              </p>
            )}
          </div>
        </div>

        {/* Main Gallery Body */}
        <div
          id="gallery-content"
          key={activeCategory}
          className="vue-menu-fade mx-auto max-w-[1440px] px-4 pt-9 pb-16 sm:px-8 sm:pt-12 sm:pb-20 lg:px-12 lg:pt-14 lg:pb-24"
        >
          {/* Exterior / Interior Featured + Masonry Section */}
          {activeCategory !== 'Our Team' && (
            <div>
              {activeCategory !== 'All' && (
                <div className="mb-7 max-w-[58ch]">
                  <h2 className="font-marcellus text-[26px] leading-[1.2] text-ivory sm:text-[32px]">
                    {CATEGORY_PLACEHOLDERS[activeCategory].title}
                  </h2>
                  <p className="mt-2 font-roboto text-[14.5px] leading-[1.65] text-ivory/70">
                    {CATEGORY_PLACEHOLDERS[activeCategory].subtitle}
                  </p>
                </div>
              )}

              {!featuredPhoto && masonryPhotos.length === 0 ? (
                IS_PUBLISHED ? (
                  <p className="py-12 text-center font-roboto text-[15px] text-ivory/65">
                    Photos for this section are coming soon.
                  </p>
                ) : null
              ) : (
                <>
                  {/* Large Featured Photo */}
                  {featuredPhoto && (
                    <figure className="mb-4 sm:mb-6 lg:mb-8">
                      {featuredPhoto.src && !failedImages[featuredPhoto.id] ? (
                        <button
                          type="button"
                          onClick={(e) => openLightboxForId(featuredPhoto.id, e.currentTarget)}
                          aria-label={`View ${featuredPhoto.caption} in lightbox`}
                          className="group relative block aspect-[16/9] w-full cursor-pointer overflow-hidden bg-[#190E13] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A] sm:aspect-[21/10]"
                        >
                          <CloudImg
                            src={featuredPhoto.src}
                            alt={featuredPhoto.alt}
                            referrerPolicy="no-referrer"
                            decoding="async"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [featuredPhoto.id]: true }))
                            }
                            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#190E13]/88 via-[#22141A]/20 to-transparent p-5 opacity-95 transition-opacity duration-300 group-hover:opacity-100 sm:p-8"
                          >
                            <span className="font-roboto text-[11px] tracking-[0.12em] text-bronze uppercase">
                              {featuredPhoto.category}
                            </span>
                            <span className="mt-1 font-marcellus text-[22px] leading-tight text-ivory sm:text-[32px]">
                              {featuredPhoto.caption}
                            </span>
                          </div>
                        </button>
                      ) : (
                        <div className="group">
                          <SpacePlaceholder
                            label={featuredPhoto.placeholderLabel || `${featuredPhoto.caption} photo`}
                            aspectClass="aspect-[16/9] sm:aspect-[21/10]"
                            large
                          />
                        </div>
                      )}
                    </figure>
                  )}

                  {/* Masonry Grid — 2 columns on mobile, 3 on desktop */}
                  {masonryPhotos.length > 0 && (
                    <div className="columns-2 gap-3 sm:gap-5 lg:columns-3 lg:gap-6">
                      {masonryPhotos.map((photo) => {
                        const hasPhoto = Boolean(photo.src && photo.src.trim()) && !failedImages[photo.id];
                        return (
                          <figure key={photo.id} className="mb-3 break-inside-avoid sm:mb-5 lg:mb-6">
                            {hasPhoto ? (
                              <button
                                type="button"
                                onClick={(e) => openLightboxForId(photo.id, e.currentTarget)}
                                aria-label={`View ${photo.caption} in lightbox`}
                                className={`group relative block w-full cursor-pointer overflow-hidden bg-[#190E13] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A] ${
                                  photo.aspectClass ?? 'aspect-[4/3]'
                                }`}
                              >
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
                                  className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#190E13]/92 via-[#22141A]/30 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:p-4 lg:p-5"
                                >
                                  <span className="font-marcellus text-[14px] leading-snug text-ivory sm:text-[18px]">
                                    {photo.caption}
                                  </span>
                                  <span className="mt-1 font-roboto text-[11px] tracking-[0.06em] text-bronze uppercase">
                                    {photo.category}
                                  </span>
                                </div>
                              </button>
                            ) : (
                              <div className="group">
                                <SpacePlaceholder
                                  label={photo.placeholderLabel || `${photo.caption} photo`}
                                  aspectClass={photo.aspectClass ?? 'aspect-[4/3]'}
                                />
                              </div>
                            )}
                          </figure>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Our Team Section: Owner & Manager Portraits + Staff Group Photo */}
          {showTeamSection && (teamPortraits.length > 0 || staffGroupPhotos.length > 0) && (
            <div
              className={
                activeCategory === 'All' && (featuredPhoto || masonryPhotos.length > 0)
                  ? 'mt-20 border-t border-bronze/20 pt-16 sm:mt-24 sm:pt-20'
                  : ''
              }
            >
              <div className="mb-10 max-w-[58ch]">
                <div aria-hidden="true" className="mb-4 h-[1px] w-10 bg-bronze" />
                <h2 className="font-marcellus text-[30px] leading-[1.15] text-ivory sm:text-[40px]">
                  Our Team
                </h2>
                <p className="mt-2.5 font-roboto text-[15px] leading-[1.65] text-ivory/74 sm:text-[16px]">
                  Meet the people behind VUÉ.
                </p>
              </div>

              {/* Large Owner & Manager Portrait Cards */}
              {teamPortraits.length > 0 && (
                <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:gap-12">
                  {teamPortraits.map((member) => {
                    const hasPhoto = Boolean(member.src && member.src.trim()) && !failedImages[member.id];
                    return (
                      <figure key={member.id} className="group flex flex-col">
                        {hasPhoto ? (
                          <button
                            type="button"
                            onClick={(e) => openLightboxForId(member.id, e.currentTarget)}
                            aria-label={`View ${member.caption} portrait in lightbox`}
                            className="block aspect-[3/4] w-full cursor-pointer overflow-hidden border border-bronze/25 bg-[#190E13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
                          >
                            <CloudImg
                              src={member.src}
                              alt={member.alt}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [member.id]: true }))
                              }
                              className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
                            />
                          </button>
                        ) : (
                          <TeamPlaceholder
                            label={member.placeholderLabel || `${member.caption} photo`}
                          />
                        )}
                        <figcaption className="mt-4 border-l border-bronze/50 pl-4">
                          <p className="font-marcellus text-[22px] leading-snug text-ivory sm:text-[26px]">
                            {member.caption}
                          </p>
                          {member.role && (
                            <p className="mt-1 font-roboto text-[12px] tracking-[0.1em] text-bronze uppercase">
                              {member.role}
                            </p>
                          )}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              )}

              {/* Staff Group Photo */}
              {staffGroupPhotos.length > 0 && (
                <div className="mt-12 space-y-10 sm:mt-16">
                  {staffGroupPhotos.map((group) => {
                    const hasPhoto = Boolean(group.src && group.src.trim()) && !failedImages[group.id];
                    return (
                      <figure key={group.id} className="group">
                        {hasPhoto ? (
                          <button
                            type="button"
                            onClick={(e) => openLightboxForId(group.id, e.currentTarget)}
                            aria-label={`View ${group.caption} in lightbox`}
                            className="relative block aspect-[16/9] w-full cursor-pointer overflow-hidden border border-bronze/25 bg-[#190E13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
                          >
                            <CloudImg
                              src={group.src}
                              alt={group.alt}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [group.id]: true }))
                              }
                              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02] motion-reduce:transform-none"
                            />
                          </button>
                        ) : (
                          <TeamPlaceholder
                            label={group.placeholderLabel || 'Staff group photo'}
                            isStaff
                          />
                        )}
                        <figcaption className="mt-4 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                          <p className="font-marcellus text-[20px] text-ivory sm:text-[24px]">
                            {group.caption}
                          </p>
                          {group.role && (
                            <p className="font-roboto text-[12px] tracking-[0.08em] text-bronze uppercase">
                              {group.role}
                            </p>
                          )}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeCategory === 'Our Team' &&
            teamPortraits.length === 0 &&
            staffGroupPhotos.length === 0 &&
            IS_PUBLISHED && (
              <p className="py-12 text-center font-roboto text-[15px] text-ivory/65">
                Team photos are coming soon.
              </p>
            )}
        </div>
      </section>

      {/* Bottom CTA */}
      <section aria-labelledby="gallery-cta-heading" className="w-full border-t border-bronze/20 bg-[#1B0F14]">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
          <h2
            id="gallery-cta-heading"
            className="font-marcellus text-[30px] leading-[1.15] text-ivory sm:text-[38px] lg:text-[42px]"
          >
            Visit us at {content.businessInfo.brandName}
          </h2>
          <a
            href={content.businessInfo.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex min-h-[52px] w-full max-w-[300px] items-center justify-center whitespace-nowrap bg-bronze px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-plum hover:opacity-90 sm:w-auto sm:max-w-none"
          >
            Reserve on WhatsApp
          </a>
        </div>
      </section>

      {/* Full-Screen Lightbox */}
      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxPhoto.caption}
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#12090D]/96 p-4 backdrop-blur-sm sm:p-8"
        >
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close lightbox"
            onClick={(e) => {
              e.stopPropagation();
              closeLightbox();
            }}
            className="fixed top-4 right-4 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-bronze/35 bg-plum/85 text-ivory hover:border-bronze hover:text-bronze sm:top-6 sm:right-6"
          >
            <X className="h-5 w-5" />
          </button>

          {lightboxItems.length > 1 && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                showPrev();
              }}
              className="fixed top-1/2 left-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center border border-bronze/35 bg-plum/85 text-ivory hover:border-bronze hover:text-bronze sm:left-6 sm:h-12 sm:w-12"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {lightboxItems.length > 1 && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                showNext();
              }}
              className="fixed top-1/2 right-3 z-10 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center border border-bronze/35 bg-plum/85 text-ivory hover:border-bronze hover:text-bronze sm:right-6 sm:h-12 sm:w-12"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}

          <figure
            onClick={(e) => e.stopPropagation()}
            className="vue-menu-fade flex max-h-[86svh] w-full max-w-[1040px] flex-col items-center"
          >
            <CloudImg
              key={activeLightboxPhoto.id}
              src={activeLightboxPhoto.src}
              alt={activeLightboxPhoto.alt}
              referrerPolicy="no-referrer"
              className="max-h-[72svh] w-auto max-w-full object-contain"
            />
            <figcaption className="mt-4 flex w-full max-w-[760px] flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
              <div>
                <p className="font-marcellus text-[18px] text-ivory sm:text-[20px]">
                  {activeLightboxPhoto.caption}
                </p>
                <p className="mt-0.5 font-roboto text-[12px] tracking-[0.06em] text-bronze uppercase">
                  {activeLightboxPhoto.category === 'Our Team' && activeLightboxPhoto.role
                    ? activeLightboxPhoto.role
                    : activeLightboxPhoto.category}
                </p>
              </div>
              <span className="font-roboto text-[12px] text-ivory/65 tabular-nums">
                {lightboxIndex + 1} / {lightboxItems.length}
              </span>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
