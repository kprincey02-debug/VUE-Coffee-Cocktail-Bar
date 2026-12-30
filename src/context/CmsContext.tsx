import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { buildDefaultCmsContent, type CmsContent } from '../types/cms';
import { testConnection } from '../lib/firebase';
import { loadPublicCmsFromCloud } from '../lib/cmsCloud';

interface CmsContextValue {
  content: CmsContent;
  isLoaded: boolean;
  refreshContent: () => Promise<void>;
  applyLocalContent: (next: CmsContent) => void;
}

const CmsContext = createContext<CmsContextValue | null>(null);

function mergeWithDefaults(partial: Partial<CmsContent> | null | undefined): CmsContent {
  const defaults = buildDefaultCmsContent();
  if (!partial || typeof partial !== 'object') return defaults;

  return {
    ...defaults,
    ...partial,
    design: { ...defaults.design, ...(partial.design || {}) },
    businessInfo: { ...defaults.businessInfo, ...(partial.businessInfo || {}) },
    hero: { ...defaults.hero, ...(partial.hero || {}) },
    about: {
      ...defaults.about,
      ...(partial.about || {}),
      experienceItems:
        Array.isArray(partial.about?.experienceItems) && partial.about.experienceItems.length > 0
          ? partial.about.experienceItems
          : defaults.about.experienceItems,
      goodToKnow:
        Array.isArray(partial.about?.goodToKnow) && partial.about.goodToKnow.length > 0
          ? partial.about.goodToKnow
          : defaults.about.goodToKnow,
    },
    pages: {
      ...defaults.pages,
      ...(partial.pages || {}),
      contactFaq:
        Array.isArray(partial.pages?.contactFaq) && partial.pages.contactFaq.length > 0
          ? partial.pages.contactFaq
          : defaults.pages.contactFaq,
    },
    seo: { ...defaults.seo, ...(partial.seo || {}) },
    menuCategories: Array.isArray(partial.menuCategories)
      ? partial.menuCategories
      : defaults.menuCategories,
    menuItems: Array.isArray(partial.menuItems) ? partial.menuItems : defaults.menuItems,
    galleryPhotos: Array.isArray(partial.galleryPhotos)
      ? partial.galleryPhotos
      : defaults.galleryPhotos,
  };
}

export function CmsProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<CmsContent>(() => buildDefaultCmsContent());
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshContent = useCallback(async () => {
    try {
      await testConnection();
      const { content: cloudContent } = await loadPublicCmsFromCloud();
      setContent(mergeWithDefaults(cloudContent));
    } catch {
      // Keep bundled defaults seamlessly when offline or cloud has not been published yet
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  // Apply site-wide custom theme colours as CSS variables when changed in /admin
  useEffect(() => {
    const root = document.documentElement;
    if (/^#[0-9a-fA-F]{6}$/.test(content.design.primaryBg)) {
      root.style.setProperty('--color-plum', content.design.primaryBg);
    }
    if (/^#[0-9a-fA-F]{6}$/.test(content.design.secondaryBg)) {
      root.style.setProperty('--color-ivory', content.design.secondaryBg);
    }
    if (/^#[0-9a-fA-F]{6}$/.test(content.design.accentColor)) {
      root.style.setProperty('--color-bronze', content.design.accentColor);
    }
  }, [content.design.primaryBg, content.design.secondaryBg, content.design.accentColor]);

  const applyLocalContent = useCallback((next: CmsContent) => {
    setContent(mergeWithDefaults(next));
  }, []);

  const value = useMemo(
    () => ({ content, isLoaded, refreshContent, applyLocalContent }),
    [content, isLoaded, refreshContent, applyLocalContent]
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCms must be used inside CmsProvider');
  }
  return ctx;
}
