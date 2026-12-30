import { useEffect, useState } from 'react';
import { Clock, ExternalLink, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { NAV_ITEMS, isPlainLeftClick } from '../data/site';
import { CloudImg } from './CloudImg';
import { useCms } from '../context/CmsContext';

interface FooterProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Footer({ currentPath, onNavigate }: FooterProps) {
  const { content } = useCms();
  const { businessInfo, design, pages } = content;
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [design.logoSrc]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: string
  ) => {
    if (isPlainLeftClick(event)) {
      event.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <footer className="w-full border-t border-bronze/20 bg-[#170C11] text-ivory">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_1.1fr] lg:gap-16">
          {/* Column 1: Brand & Hours */}
          <div className="flex flex-col items-start">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              aria-label={`${businessInfo.fullTitle}, Home`}
              className="inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
            >
              {logoFailed ? (
                <span className="font-marcellus text-3xl tracking-[0.12em] text-bronze">
                  {businessInfo.brandName}
                </span>
              ) : (
                <CloudImg
                  src={design.logoSrc}
                  alt={businessInfo.brandName}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="block h-10 w-auto object-contain select-none"
                />
              )}
            </a>
            <p className="mt-5 max-w-[34ch] font-roboto text-[14px] leading-[1.7] text-ivory/72">
              {businessInfo.tagline}
            </p>
            <p className="mt-4 inline-flex items-center gap-2 font-roboto text-[13px] tracking-[0.02em] text-bronze tabular-nums">
              <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{businessInfo.hours}</span>
            </p>
          </div>

          {/* Column 2: Explore Links */}
          <div>
            <h2 className="font-marcellus text-[16px] tracking-[0.06em] text-bronze">
              Explore
            </h2>
            <ul className="mt-5 space-y-2.5">
              {NAV_ITEMS.map((item) => {
                const isActive = currentPath === item.href;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className={`inline-flex py-0.5 font-roboto text-[14px] tracking-[0.02em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A] ${
                        isActive
                          ? 'font-medium text-bronze'
                          : 'text-ivory/78 hover:text-ivory'
                      }`}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
              <li>
                <a
                  href={businessInfo.orderNowUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 py-0.5 font-roboto text-[14px] tracking-[0.02em] text-bronze transition-colors duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
                >
                  <span>Order Now</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Visit & Connect */}
          <div>
            <h2 className="font-marcellus text-[16px] tracking-[0.06em] text-bronze">
              Visit Us
            </h2>
            <ul className="mt-5 space-y-3.5 font-roboto text-[14px] leading-[1.6] text-ivory/78">
              <li className="flex items-start gap-3">
                <MapPin
                  className="mt-1 h-4 w-4 shrink-0 text-bronze"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>{businessInfo.address}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone
                  className="h-4 w-4 shrink-0 text-bronze"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <a
                  href={businessInfo.phoneTel}
                  className="tabular-nums transition-colors duration-200 hover:text-bronze focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
                >
                  {businessInfo.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail
                  className="h-4 w-4 shrink-0 text-bronze"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${businessInfo.email}`}
                  className="transition-colors duration-200 hover:text-bronze focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
                >
                  {businessInfo.email}
                </a>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={businessInfo.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center bg-bronze px-5 py-2 font-marcellus text-[13.5px] tracking-[0.04em] text-plum transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4E9DF]"
              >
                Reserve on WhatsApp
              </a>
              <a
                href={businessInfo.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${businessInfo.brandName} on Instagram`}
                className="inline-flex h-[42px] items-center gap-1.5 font-roboto text-[13px] text-ivory/75 transition-colors hover:text-bronze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
              >
                <Instagram className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Instagram</span>
              </a>
              <a
                href={businessInfo.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[42px] items-center gap-1 font-roboto text-[13px] text-ivory/75 transition-colors hover:text-bronze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A]"
              >
                <span>Facebook</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-bronze/15 pt-7 text-center font-roboto text-[12.5px] text-ivory/55 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} {businessInfo.fullTitle}, Dhanbad. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-end">
            <span>{pages.footerNote}</span>
            <span aria-hidden="true" className="text-bronze/50">·</span>
            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="text-ivory/65 transition-colors duration-200 hover:text-bronze focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
            >
              Admin Panel
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
