import { useEffect, useState } from 'react';
import { isPlainLeftClick } from '../data/site';
import { CloudImg } from './CloudImg';
import { useCms } from '../context/CmsContext';

interface HeroProps {
  onNavigate?: (path: string) => void;
}

export function Hero({ onNavigate }: HeroProps) {
  const { content } = useCms();
  const { hero, design } = content;

  const [photoFailed, setPhotoFailed] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    setPhotoFailed(false);
  }, [hero.backgroundPhoto]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener('change', updatePreference);
    return () => mediaQuery.removeEventListener('change', updatePreference);
  }, []);

  const hasPhoto = Boolean(hero.backgroundPhoto && !photoFailed);
  const buttonRadiusClass =
    design.buttonRadius === 'rounded'
      ? 'rounded-full'
      : design.buttonRadius === 'soft'
      ? 'rounded-md'
      : 'rounded-none';

  const isExternalSecondary =
    hero.secondaryCtaUrl.startsWith('http://') || hero.secondaryCtaUrl.startsWith('https://');

  return (
    <section
      id="home"
      aria-label={hero.heading}
      className="relative flex min-h-[max(560px,90svh)] w-full items-center overflow-hidden border-b border-bronze/15 bg-plum"
    >
      {/* Background gradient */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${!hasPhoto && !prefersReducedMotion ? 'vue-hero-zoom' : ''}`}
        style={{
          backgroundImage:
            'radial-gradient(64% 70% at 82% 30%, rgba(205, 166, 122, 0.16) 0%, rgba(62, 33, 45, 0.46) 38%, rgba(34, 20, 26, 0) 74%), radial-gradient(50% 60% at 94% 86%, rgba(98, 48, 65, 0.30) 0%, rgba(34, 20, 26, 0) 70%), radial-gradient(45% 55% at 18% 12%, rgba(72, 38, 50, 0.22) 0%, rgba(34, 20, 26, 0) 72%), linear-gradient(122deg, rgba(23,12,17,0.88) 0%, rgba(34,20,26,0.72) 48%, rgba(49,27,36,0.82) 100%)',
        }}
      />

      {/* Uploaded Hero photo from Admin Panel */}
      {hasPhoto && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <CloudImg
            src={hero.backgroundPhoto}
            alt={hero.backgroundPhotoAlt || hero.heading}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="sync"
            onError={() => setPhotoFailed(true)}
            className={`h-full w-full object-cover ${!prefersReducedMotion ? 'vue-hero-zoom' : ''}`}
          />
        </div>
      )}

      {/* Contrast scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: hasPhoto
            ? 'linear-gradient(90deg, rgba(34, 20, 26, 0.92) 0%, rgba(34, 20, 26, 0.72) 46%, rgba(34, 20, 26, 0.28) 78%, rgba(34, 20, 26, 0.20) 100%), linear-gradient(180deg, rgba(34, 20, 26, 0.28) 0%, rgba(34, 20, 26, 0) 26%, rgba(34, 20, 26, 0.44) 100%)'
            : 'linear-gradient(90deg, rgba(23, 12, 17, 0.65) 0%, rgba(34, 20, 26, 0.22) 54%, rgba(34, 20, 26, 0.04) 100%), linear-gradient(180deg, rgba(23, 12, 17, 0.22) 0%, rgba(34, 20, 26, 0) 28%, rgba(23, 12, 17, 0.40) 100%)',
        }}
      />

      {/* Foreground Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="flex w-full max-w-[840px] flex-col items-start text-left">
          <h1
            className="vue-hero-enter font-marcellus text-[40px] leading-[1.12] font-normal tracking-[0.01em] text-ivory text-balance sm:text-[56px] sm:leading-[1.08] lg:text-[72px] lg:leading-[1.06] lg:tracking-[0.006em]"
            style={{ animationDelay: '0ms' }}
          >
            {hero.heading}
          </h1>

          <p
            className="vue-hero-enter mt-6 max-w-[52ch] font-roboto text-[16px] leading-[1.68] font-normal tracking-[0.01em] text-ivory/85 sm:mt-7 sm:text-[18px]"
            style={{ animationDelay: '160ms' }}
          >
            {hero.subheading}
          </p>

          <div
            className="vue-hero-enter mt-9 flex w-full flex-col gap-3.5 sm:mt-10 sm:w-auto sm:flex-row sm:items-center sm:gap-4"
            style={{ animationDelay: '320ms' }}
          >
            <a
              href={hero.primaryCtaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[52px] w-full items-center justify-center whitespace-nowrap bg-bronze px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-plum transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#F4E9DF] sm:w-auto ${buttonRadiusClass}`}
            >
              {hero.primaryCtaLabel}
            </a>

            <a
              href={hero.secondaryCtaUrl}
              target={isExternalSecondary ? '_blank' : undefined}
              rel={isExternalSecondary ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                if (!isExternalSecondary && onNavigate && isPlainLeftClick(e)) {
                  e.preventDefault();
                  onNavigate(hero.secondaryCtaUrl);
                }
              }}
              className={`inline-flex min-h-[52px] w-full items-center justify-center whitespace-nowrap border border-bronze bg-transparent px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-ivory transition-colors duration-200 hover:bg-bronze/15 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#CDA67A] sm:w-auto ${buttonRadiusClass}`}
            >
              {hero.secondaryCtaLabel}
            </a>
          </div>

          <div
            className="vue-hero-enter mt-10 flex items-center gap-3.5 sm:mt-12"
            style={{ animationDelay: '480ms' }}
          >
            <span
              aria-hidden="true"
              className="hidden h-[1px] w-8 shrink-0 bg-bronze/65 sm:inline-block"
            />
            <p className="font-roboto text-[13px] leading-[1.6] font-normal tracking-[0.03em] text-ivory/78 tabular-nums sm:text-[14px]">
              {hero.hoursLine}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
