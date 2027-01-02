import { MENU_CATEGORIES, MENU_ITEMS, type DietType } from '../data/menu';
import { GALLERY_PHOTOS, type GalleryCategory, type GalleryTeamSlot } from '../data/gallery';
import { ABOUT_CONTENT, SITE_INFO } from '../data/site';

export type ImageAspectOption =
  | 'aspect-[4/3]'
  | 'aspect-[16/9]'
  | 'aspect-square'
  | 'aspect-[4/5]'
  | 'aspect-[3/4]';

export type ImageFitOption = 'cover' | 'contain';

export const IMAGE_ASPECT_OPTIONS: Array<{
  value: ImageAspectOption;
  label: string;
}> = [
  { value: 'aspect-[4/3]', label: '4:3 Wide' },
  { value: 'aspect-[16/9]', label: '16:9 Banner' },
  { value: 'aspect-square', label: '1:1 Square' },
  { value: 'aspect-[4/5]', label: '4:5 Tall' },
  { value: 'aspect-[3/4]', label: '3:4 Taller' },
];

export interface CmsDesign {
  primaryBg: string;
  secondaryBg: string;
  accentColor: string;
  logoSrc: string;
  buttonRadius: 'sharp' | 'soft' | 'rounded';
}

export interface CmsBusinessInfo {
  brandName: string;
  fullTitle: string;
  tagline: string;
  address: string;
  shortAddress: string;
  hours: string;
  phoneDisplay: string;
  phoneTel: string;
  email: string;
  whatsappUrl: string;
  reserveWhatsappUrl: string;
  orderNowUrl: string;
  directionsUrl: string;
  instagramUrl: string;
  facebookUrl: string;
}

export interface CmsHero {
  heading: string;
  subheading: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  secondaryCtaLabel: string;
  secondaryCtaUrl: string;
  hoursLine: string;
  backgroundPhoto: string;
  backgroundPhotoAlt: string;
}

export interface CmsExperienceItem {
  key: 'coffee' | 'cocktails' | 'celebrations';
  index: string;
  title: string;
  text: string;
  placeholderLabel: string;
  imageOnRight: boolean;
  photo: string;
  photoAlt: string;
  photoAspect?: ImageAspectOption;
  photoFit?: ImageFitOption;
}

export interface CmsAbout {
  heading: string;
  introText: string;
  introPhoto: string;
  introPhotoAlt: string;
  introPhotoPlaceholder: string;
  introPhotoAspect?: ImageAspectOption;
  introPhotoFit?: ImageFitOption;
  experienceHeading: string;
  experienceItems: CmsExperienceItem[];
  goodToKnow: string[];
  closingLine: string;
  readMoreLabel: string;
}

export interface CmsFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface CmsPages {
  menuHeading: string;
  homeMenuHeading: string;
  homeMenuSubheading: string;
  galleryHeading: string;
  gallerySubheading: string;
  contactHeading: string;
  contactSubheading: string;
  contactFaq: CmsFaqItem[];
  footerNote: string;
  legalText: string;
}

export interface CmsSeo {
  siteTitle: string;
  siteDescription: string;
}

export interface CmsMenuCategory {
  id: string;
  label: string;
  sortOrder: number;
  hidden: boolean;
}

export interface CmsMenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  diet: DietType;
  priceLabel: string;
  photo?: string;
  photoAlt?: string;
  photoAspect?: ImageAspectOption;
  photoFit?: ImageFitOption;
  isIllustrative?: boolean;
  featuredOnHome: boolean;
  soldOut: boolean;
  hidden: boolean;
  sortOrder: number;
  includes?: string[];
}

export interface CmsGalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: GalleryCategory;
  aspectClass?: 'aspect-[4/3]' | 'aspect-[4/5]' | 'aspect-square' | 'aspect-[3/4]';
  placeholderLabel?: string;
  role?: string;
  teamSlot?: GalleryTeamSlot;
  isFeaturedHero?: boolean;
  isIllustrative?: boolean;
  featuredOnHome: boolean;
  hidden: boolean;
  sortOrder: number;
}

export interface CmsContent {
  design: CmsDesign;
  businessInfo: CmsBusinessInfo;
  hero: CmsHero;
  about: CmsAbout;
  pages: CmsPages;
  seo: CmsSeo;
  menuCategories: CmsMenuCategory[];
  menuItems: CmsMenuItem[];
  galleryPhotos: CmsGalleryPhoto[];
  updatedAt: string;
}

export interface CmsEnquiry {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  occasion: string;
  message: string;
  status: 'new' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface CmsVersionSummary {
  id: string;
  label: string;
  createdAt: string;
}

export const DEFAULT_DESIGN: CmsDesign = {
  primaryBg: '#22141A',
  secondaryBg: '#F4E9DF',
  accentColor: '#CDA67A',
  logoSrc: SITE_INFO.logoSrc,
  buttonRadius: 'sharp',
};

export const DEFAULT_FAQ: CmsFaqItem[] = [
  {
    id: 'reservations',
    question: 'Are reservations required?',
    answer:
      'Yes, reservations are required. Send us an enquiry on WhatsApp or call us directly and our team will confirm your table.',
  },
  {
    id: 'hours',
    question: 'What are your opening hours?',
    answer:
      'VUÉ is open daily from 1 PM to 11 PM, with table reservation slots available between 1 PM and 10:30 PM.',
  },
  {
    id: 'happy-hour',
    question: 'Do you serve happy-hour food?',
    answer:
      'Yes, happy-hour food is available along with crafted coffee, cocktails, mocktails, and dishes from dimsums and sizzlers to sushi and pizza. Ask our team on WhatsApp or in person for current details.',
  },
];

export function buildDefaultCmsContent(): CmsContent {
  return {
    design: { ...DEFAULT_DESIGN },
    businessInfo: {
      brandName: SITE_INFO.brandName,
      fullTitle: SITE_INFO.fullTitle,
      tagline: SITE_INFO.tagline,
      address: SITE_INFO.address,
      shortAddress: SITE_INFO.shortAddress,
      hours: SITE_INFO.hours,
      phoneDisplay: SITE_INFO.phoneDisplay,
      phoneTel: SITE_INFO.phoneTel,
      email: SITE_INFO.email,
      whatsappUrl: SITE_INFO.whatsappUrl,
      reserveWhatsappUrl: SITE_INFO.reserveWhatsappUrl,
      orderNowUrl: SITE_INFO.orderNowUrl,
      directionsUrl: SITE_INFO.directionsUrl,
      instagramUrl: SITE_INFO.instagramUrl,
      facebookUrl: SITE_INFO.facebookUrl,
    },
    hero: {
      heading: 'Coffee by Day, Cocktails into the Night',
      subheading: SITE_INFO.tagline,
      primaryCtaLabel: 'Reserve a Table',
      primaryCtaUrl: SITE_INFO.reserveWhatsappUrl,
      secondaryCtaLabel: 'Explore Menu',
      secondaryCtaUrl: '/menu',
      hoursLine: `${SITE_INFO.hours} · ${SITE_INFO.shortAddress}`,
      backgroundPhoto: '',
      backgroundPhotoAlt: 'VUÉ Coffee and Cocktail Bar ambience',
    },
    about: {
      heading: ABOUT_CONTENT.heading,
      introText: ABOUT_CONTENT.introText,
      introPhoto: '',
      introPhotoAlt: 'VUÉ interior at Center Point Mall, Dhanbad',
      introPhotoPlaceholder: ABOUT_CONTENT.introPhotoPlaceholder,
      introPhotoAspect: 'aspect-[4/5]',
      introPhotoFit: 'contain',
      experienceHeading: ABOUT_CONTENT.experienceHeading,
      experienceItems: ABOUT_CONTENT.experienceItems.map((item) => ({
        ...item,
        photo: '',
        photoAlt: `${item.title} at VUÉ`,
        photoAspect: 'aspect-[4/3]',
        photoFit: 'cover',
      })),
      goodToKnow: [...ABOUT_CONTENT.goodToKnow],
      closingLine: ABOUT_CONTENT.closingLine,
      readMoreLabel: 'Read More',
    },
    pages: {
      menuHeading: 'Our Menu',
      homeMenuHeading: 'Signature Dishes',
      homeMenuSubheading: 'A handpicked selection of favourites from our kitchen.',
      galleryHeading: 'Inside VUÉ',
      gallerySubheading: 'Take a look around our space and meet the people behind it.',
      contactHeading: 'Get in Touch',
      contactSubheading:
        'Reservations, celebrations or a quick question, we would love to hear from you.',
      contactFaq: DEFAULT_FAQ.map((item) => ({ ...item })),
      footerNote: 'Reservations required',
      legalText: 'All prices are subject to applicable taxes. Please inform our team of any allergies before ordering.',
    },
    seo: {
      siteTitle: SITE_INFO.fullTitle,
      siteDescription: SITE_INFO.tagline,
    },
    menuCategories: MENU_CATEGORIES.map((cat, idx) => ({
      id: cat.id,
      label: cat.label,
      sortOrder: idx,
      hidden: false,
    })),
    menuItems: MENU_ITEMS.map((item, idx) => ({
      id: item.id,
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      diet: item.diet,
      priceLabel: item.priceLabel,
      photo: item.photo ?? '',
      photoAlt: item.photoAlt ?? item.name,
      isIllustrative: Boolean(item.isIllustrative),
      featuredOnHome: Boolean(item.featuredOnHome),
      soldOut: false,
      hidden: false,
      sortOrder: idx,
      includes: item.includes ? [...item.includes] : undefined,
    })),
    galleryPhotos: GALLERY_PHOTOS.map((photo, idx) => ({
      id: photo.id,
      src: photo.src,
      alt: photo.alt,
      caption: photo.caption,
      category: photo.category,
      aspectClass: photo.aspectClass ?? 'aspect-[4/3]',
      placeholderLabel: photo.placeholderLabel ?? '',
      role: photo.role ?? '',
      teamSlot: photo.teamSlot ?? 'none',
      isFeaturedHero: Boolean(photo.isFeaturedHero),
      isIllustrative: Boolean(photo.isIllustrative),
      featuredOnHome: Boolean(photo.featuredOnHome),
      hidden: false,
      sortOrder: idx,
    })),
    updatedAt: new Date().toISOString(),
  };
}

/** Validate URL safely in UI (single-slash relative path, https://, http://, tel:, mailto:) */
export function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed === '/') return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('mailto:')
  );
}

/** Compute relative luminance contrast ratio between two hex colours */
export function contrastRatio(hexA: string, hexB: string): number | null {
  const parse = (hex: string): [number, number, number] | null => {
    const clean = hex.trim().replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return [lin(r), lin(g), lin(b)];
  };
  const a = parse(hexA);
  const b = parse(hexB);
  if (!a || !b) return null;
  const lum = ([r, g, bl]: [number, number, number]) => 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
