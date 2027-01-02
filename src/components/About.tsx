import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { CloudImg } from './CloudImg';
import { useCms } from '../context/CmsContext';

export interface AboutPhoto {
  src: string;
  alt: string;
  objectPosition?: string;
  fit?: 'cover' | 'contain';
}

export function RevealBlock({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-[720ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PhotoFrame({
  photo,
  placeholderLabel,
  className = '',
}: {
  photo?: AboutPhoto;
  placeholderLabel: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo?.src]);

  if (photo?.src && !failed) {
    const isContain = photo.fit === 'contain';
    return (
      <div
        className={`overflow-hidden ${
          isContain ? 'border border-bronze/25 bg-[#F4E9DF] p-2 sm:p-3' : 'bg-[#E7DACB]'
        } ${className}`}
      >
        <CloudImg
          src={photo.src}
          alt={photo.alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          style={{ objectPosition: photo.objectPosition ?? 'center center' }}
          className={`h-full w-full ${isContain ? 'object-contain' : 'object-cover'}`}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${placeholderLabel} placeholder`}
      className={`flex flex-col items-center justify-center border border-bronze/40 bg-[#EAE0D4] px-6 text-center ${className}`}
    >
      <ImageIcon className="mb-3 h-7 w-7 text-bronze" strokeWidth={1.25} aria-hidden="true" />
      <span className="font-marcellus text-[15px] tracking-[0.04em] text-plum/78 sm:text-[16px]">
        {placeholderLabel}
      </span>
      <span className="mt-1 font-roboto text-[12px] tracking-[0.03em] text-plum/55">
        Upload photo from Admin Panel
      </span>
    </div>
  );
}

export function About() {
  const { content } = useCms();
  const { about, businessInfo } = content;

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
      aria-labelledby="about-heading"
      className="w-full scroll-mt-[72px] overflow-x-clip bg-ivory text-plum md:scroll-mt-20"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-32">
        <RevealBlock>
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16 xl:gap-24">
            <PhotoFrame
              photo={introPhoto}
              placeholderLabel={about.introPhotoPlaceholder}
              className={`${introAspect} w-full lg:order-2 ${
                isIntroTall ? 'mx-auto max-w-[440px] lg:ml-auto lg:mr-0' : ''
              }`}
            />

            <div className="lg:order-1">
              <div aria-hidden="true" className="mb-5 h-[1px] w-10 bg-bronze" />
              <h1
                id="about-heading"
                className="font-marcellus text-[40px] leading-[1.1] font-normal tracking-[0.01em] text-plum text-balance sm:text-[50px] lg:text-[60px] lg:leading-[1.06]"
              >
                {about.heading}
              </h1>
              <p className="mt-6 max-w-[50ch] font-roboto text-[16px] leading-[1.8] text-plum/85 sm:text-[17px]">
                {about.introText}
              </p>
            </div>
          </div>
        </RevealBlock>

        <div className="mt-20 border-t border-bronze/35 pt-16 sm:mt-24 sm:pt-20 lg:mt-32 lg:pt-24">
          <RevealBlock className="mb-12 text-center sm:mb-16 lg:mb-20">
            <h2 className="font-marcellus text-[28px] leading-[1.18] font-normal tracking-[0.02em] text-plum sm:text-[34px] lg:text-[38px]">
              {about.experienceHeading}
            </h2>
          </RevealBlock>

          <div className="space-y-16 sm:space-y-20 lg:space-y-24">
            {about.experienceItems.map((item) => {
              const itemAspect = item.photoAspect ?? 'aspect-[4/3]';
              const itemFit = item.photoFit ?? 'cover';
              const isItemTall = itemAspect === 'aspect-[4/5]' || itemAspect === 'aspect-[3/4]';
              const photo: AboutPhoto | undefined = item.photo
                ? { src: item.photo, alt: item.photoAlt || item.title, fit: itemFit }
                : undefined;
              return (
                <RevealBlock key={item.key}>
                  <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center lg:gap-16 xl:gap-24">
                    <PhotoFrame
                      photo={photo}
                      placeholderLabel={item.placeholderLabel}
                      className={`${itemAspect} w-full ${
                        isItemTall ? 'mx-auto max-w-[440px]' : ''
                      } ${item.imageOnRight ? 'lg:order-2' : 'lg:order-1'}`}
                    />

                    <div
                      className={`flex flex-col items-start ${
                        item.imageOnRight
                          ? 'lg:order-1 lg:pr-6 xl:pr-12'
                          : 'lg:order-2 lg:pl-6 xl:pl-12'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="mb-3 font-roboto text-[12px] tracking-[0.14em] text-[#A67C52] tabular-nums"
                      >
                        {item.index}
                      </span>
                      <h3 className="font-marcellus text-[26px] leading-[1.2] font-normal tracking-[0.01em] text-plum sm:text-[30px] lg:text-[34px]">
                        {item.title}
                      </h3>
                      <div aria-hidden="true" className="my-4 h-[1px] w-8 bg-bronze/75" />
                      <p className="max-w-[44ch] font-roboto text-[16px] leading-[1.78] text-plum/82">
                        {item.text}
                      </p>
                    </div>
                  </div>
                </RevealBlock>
              );
            })}
          </div>
        </div>

        <RevealBlock className="mt-20 sm:mt-24 lg:mt-28">
          <div className="border-y border-bronze/45 py-6 sm:py-7">
            <ul
              aria-label="Good to know"
              className="flex flex-col items-center justify-center gap-y-2.5 text-center sm:flex-row sm:flex-wrap sm:gap-y-2"
            >
              {about.goodToKnow.map((detail, index) => (
                <li
                  key={`${detail}-${index}`}
                  className="inline-flex items-center font-roboto text-[14px] font-normal tracking-[0.025em] text-plum/88 tabular-nums sm:text-[15px]"
                >
                  {index > 0 && (
                    <span aria-hidden="true" className="mx-3 hidden text-bronze sm:inline lg:mx-4">
                      ·
                    </span>
                  )}
                  <span className="whitespace-nowrap">{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </RevealBlock>

        <RevealBlock className="mt-16 flex flex-col items-center text-center sm:mt-20 lg:mt-24">
          <p className="font-marcellus text-[30px] leading-[1.15] font-normal tracking-[0.01em] text-plum sm:text-[38px] lg:text-[42px]">
            {about.closingLine}
          </p>
          <a
            href={businessInfo.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex min-h-[52px] w-full max-w-[300px] items-center justify-center whitespace-nowrap bg-bronze px-8 py-3.5 font-marcellus text-[15px] tracking-[0.05em] text-plum transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#22141A] sm:mt-8 sm:w-auto sm:max-w-none"
          >
            Reserve on WhatsApp
          </a>
        </RevealBlock>
      </div>
    </section>
  );
}
