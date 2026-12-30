import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Menu } from './components/Menu';
import { Gallery } from './components/Gallery';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Admin } from './components/Admin';
import {
  AboutPreview,
  ContactPreview,
  GalleryPreview,
  MenuPreview,
} from './components/HomeSections';
import { CmsProvider, useCms } from './context/CmsContext';

type AppRoute = '/' | '/about' | '/menu' | '/gallery' | '/contact' | '/admin';

function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (cleaned === '/about') return '/about';
  if (cleaned === '/menu') return '/menu';
  if (cleaned === '/gallery') return '/gallery';
  if (cleaned === '/contact') return '/contact';
  if (cleaned === '/admin') return '/admin';
  return '/';
}

function getCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return '/';
  return normalizeRoute(window.location.pathname);
}

function AppShell() {
  const { content } = useCms();
  const [route, setRoute] = useState<AppRoute>(getCurrentRoute);

  useEffect(() => {
    const baseTitle = content.seo.siteTitle || content.businessInfo.fullTitle;
    const map: Record<AppRoute, string> = {
      '/': baseTitle,
      '/about': `About | ${baseTitle}`,
      '/menu': `Menu | ${baseTitle}`,
      '/gallery': `Gallery | ${baseTitle}`,
      '/contact': `Contact | ${baseTitle}`,
      '/admin': `Admin Panel | ${baseTitle}`,
    };
    document.title = map[route];
  }, [route, content.seo.siteTitle, content.businessInfo.fullTitle]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getCurrentRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = useCallback((path: string) => {
    const nextRoute = normalizeRoute(path);
    if (window.location.pathname !== nextRoute || window.location.hash) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (route === '/admin') {
    return <Admin onNavigate={handleNavigate} />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-white">
      <Header currentPath={route} onNavigate={handleNavigate} />

      <main className="flex-1">
        {route === '/about' ? (
          <About />
        ) : route === '/menu' ? (
          <Menu />
        ) : route === '/gallery' ? (
          <Gallery />
        ) : route === '/contact' ? (
          <Contact />
        ) : (
          <>
            <Hero onNavigate={handleNavigate} />
            <AboutPreview onNavigate={handleNavigate} />
            <MenuPreview onNavigate={handleNavigate} />
            <GalleryPreview onNavigate={handleNavigate} />
            <ContactPreview onNavigate={handleNavigate} />
          </>
        )}
      </main>

      <Footer currentPath={route} onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <CmsProvider>
      <AppShell />
    </CmsProvider>
  );
}
