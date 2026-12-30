import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_ITEMS, isPlainLeftClick } from '../data/site';
import { CloudImg } from './CloudImg';
import { useCms } from '../context/CmsContext';

interface HeaderProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export function Header({ currentPath = '/', onNavigate }: HeaderProps) {
  const { content } = useCms();
  const { design, businessInfo } = content;

  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [logoFailed, setLogoFailed] = useState<boolean>(false);

  const headerRef = useRef<HTMLElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setLogoFailed(false);
  }, [design.logoSrc]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 4);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isMobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setIsMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleResize);
    firstMobileLinkRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMobileOpen]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    setIsMobileOpen(false);
    if (onNavigate && isPlainLeftClick(event)) {
      event.preventDefault();
      onNavigate(href);
    }
  };

  const buttonRadiusClass =
    design.buttonRadius === 'rounded'
      ? 'rounded-full'
      : design.buttonRadius === 'soft'
      ? 'rounded-md'
      : 'rounded-none';

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-50 w-full bg-white transition-shadow duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isScrolled
          ? 'shadow-[0_4px_24px_-4px_rgba(34,20,26,0.10)] border-b border-transparent'
          : 'border-b border-[#22141A]/[0.06]'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 md:h-20 md:gap-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-12">
        {/* Left: Brand Logo */}
        <div className="flex items-center justify-start shrink-0">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label={`${businessInfo.fullTitle}, Home`}
            className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A]"
          >
            {logoFailed ? (
              <span className="font-marcellus text-2xl tracking-[0.12em] text-bronze whitespace-nowrap">
                {businessInfo.brandName}
              </span>
            ) : (
              <CloudImg
                src={design.logoSrc}
                alt={businessInfo.brandName}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="block h-8 w-auto object-contain select-none md:h-9 lg:h-10"
              />
            )}
          </a>
        </div>

        {/* Centre: Primary Navigation (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex md:items-center md:justify-center md:gap-5 lg:gap-9"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPath === item.href;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.href)}
                className={`group relative shrink-0 whitespace-nowrap py-2 font-roboto text-[14px] lg:text-[15px] tracking-[0.02em] transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CDA67A] rounded-xs ${
                  isActive
                    ? 'font-medium text-plum'
                    : 'font-normal text-plum/75 hover:text-plum'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-bronze origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    isActive
                      ? 'scale-x-100'
                      : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Right: Primary Action (Desktop) */}
        <div className="hidden md:flex md:items-center md:justify-end shrink-0">
          <a
            href={businessInfo.orderNowUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsMobileOpen(false)}
            className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap cursor-pointer bg-bronze px-5 py-2.5 lg:px-7 lg:py-3 font-marcellus text-[14px] lg:text-[15px] tracking-[0.04em] text-plum transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#22141A] ${buttonRadiusClass}`}
          >
            Order Now
          </a>
        </div>

        {/* Right: Mobile Hamburger Toggle */}
        <button
          ref={toggleButtonRef}
          type="button"
          aria-expanded={isMobileOpen}
          aria-controls="mobile-navigation"
          aria-label={isMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-plum transition-colors duration-200 hover:text-bronze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A] md:hidden"
        >
          {isMobileOpen ? (
            <X className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Dropdown Navigation */}
      {isMobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full border-t border-[#22141A]/[0.08] bg-white shadow-[0_12px_28px_-8px_rgba(34,20,26,0.12)] md:hidden"
        >
          <div className="mx-auto flex max-w-[1440px] flex-col px-5 pt-3 pb-6 sm:px-8">
            <ul className="flex flex-col divide-y divide-[#22141A]/[0.06]">
              {NAV_ITEMS.map((item, index) => {
                const isActive = currentPath === item.href;
                return (
                  <li key={item.id}>
                    <a
                      ref={index === 0 ? firstMobileLinkRef : undefined}
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className={`group flex min-h-[48px] w-full items-center justify-between py-3 font-roboto text-[16px] tracking-[0.02em] transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CDA67A] ${
                        isActive
                          ? 'font-medium text-plum'
                          : 'font-normal text-plum/75 hover:text-plum'
                      }`}
                    >
                      <span className="relative inline-block py-0.5">
                        {item.label}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-bronze origin-left transition-transform duration-200 motion-reduce:transition-none ${
                            isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                          }`}
                        />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <a
              href={businessInfo.orderNowUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileOpen(false)}
              className={`mt-5 flex min-h-[48px] w-full cursor-pointer items-center justify-center bg-bronze px-6 py-3 font-marcellus text-[16px] tracking-[0.04em] text-plum transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22141A] ${buttonRadiusClass}`}
            >
              Order Now
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
