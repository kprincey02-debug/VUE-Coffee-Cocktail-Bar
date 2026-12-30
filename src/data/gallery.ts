export type GalleryCategory = 'Exterior' | 'Interior' | 'Our Team';
export type GalleryTeamSlot = 'none' | 'owner' | 'manager' | 'staff';

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: GalleryCategory;
  /** Optional aspect ratio class to create an editorial masonry rhythm */
  aspectClass?: 'aspect-[4/3]' | 'aspect-[4/5]' | 'aspect-square' | 'aspect-[3/4]';
  /** Optional label shown on empty placeholders until a real photo is uploaded */
  placeholderLabel?: string;
  /** Optional team role (used under Our Team cards) */
  role?: string;
  /** Optional slot layout hint for Our Team ('owner', 'manager', 'staff') */
  teamSlot?: GalleryTeamSlot;
  /** Marks the large featured hero photo on the Gallery page */
  isFeaturedHero?: boolean;
  /** Set to false when real venue photography is uploaded */
  isIllustrative?: boolean;
  /** Set to true to feature this Exterior or Interior photo on Home (up to 6 shown) */
  featuredOnHome?: boolean;
}

export const GALLERY_CATEGORIES: ReadonlyArray<'All' | GalleryCategory> = [
  'All',
  'Exterior',
  'Interior',
  'Our Team',
];

/**
 * Gallery slots for Inside VUÉ.
 * No AI or stock images are used — upload real venue, owner, manager, and staff photos
 * via /admin (or paste permanent HTTPS image links).
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  // ---------- Exterior ----------
  {
    id: 'ext-entrance',
    src: '',
    alt: 'VUÉ entrance photo',
    caption: 'Entrance',
    placeholderLabel: 'Entrance photo',
    category: 'Exterior',
    aspectClass: 'aspect-[4/3]',
    isFeaturedHero: true,
    featuredOnHome: true,
  },
  {
    id: 'ext-signboard',
    src: '',
    alt: 'VUÉ signboard photo',
    caption: 'Signboard',
    placeholderLabel: 'Signboard photo',
    category: 'Exterior',
    aspectClass: 'aspect-[4/5]',
    featuredOnHome: true,
  },
  {
    id: 'ext-mall-front',
    src: '',
    alt: 'Center Point Mall front photo',
    caption: 'Mall Front',
    placeholderLabel: 'Mall front photo',
    category: 'Exterior',
    aspectClass: 'aspect-square',
    featuredOnHome: true,
  },
  {
    id: 'ext-4th-floor-entry',
    src: '',
    alt: 'VUÉ 4th floor entry photo',
    caption: '4th Floor Entry',
    placeholderLabel: '4th floor entry photo',
    category: 'Exterior',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'ext-night-view',
    src: '',
    alt: 'VUÉ night view photo',
    caption: 'Night View',
    placeholderLabel: 'Night view photo',
    category: 'Exterior',
    aspectClass: 'aspect-[3/4]',
  },

  // ---------- Interior ----------
  {
    id: 'int-reception',
    src: '',
    alt: 'VUÉ reception photo',
    caption: 'Reception',
    placeholderLabel: 'Reception photo',
    category: 'Interior',
    aspectClass: 'aspect-[4/3]',
    featuredOnHome: true,
  },
  {
    id: 'int-main-seating',
    src: '',
    alt: 'VUÉ main seating photo',
    caption: 'Main Seating',
    placeholderLabel: 'Main seating photo',
    category: 'Interior',
    aspectClass: 'aspect-[4/5]',
    featuredOnHome: true,
  },
  {
    id: 'int-bar-counter',
    src: '',
    alt: 'VUÉ bar counter photo',
    caption: 'Bar Counter',
    placeholderLabel: 'Bar counter photo',
    category: 'Interior',
    aspectClass: 'aspect-square',
    featuredOnHome: true,
  },
  {
    id: 'int-coffee-counter',
    src: '',
    alt: 'VUÉ coffee counter photo',
    caption: 'Coffee Counter',
    placeholderLabel: 'Coffee counter photo',
    category: 'Interior',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'int-private-corners',
    src: '',
    alt: 'VUÉ private corners photo',
    caption: 'Private Corners',
    placeholderLabel: 'Private corners photo',
    category: 'Interior',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'int-lighting-decor',
    src: '',
    alt: 'VUÉ lighting and décor photo',
    caption: 'Lighting & Décor',
    placeholderLabel: 'Lighting & décor photo',
    category: 'Interior',
    aspectClass: 'aspect-[4/3]',
  },

  // ---------- Our Team ----------
  {
    id: 'team-owner',
    src: '',
    alt: 'Owner portrait photo',
    caption: 'Owner Name',
    role: 'Owner',
    teamSlot: 'owner',
    placeholderLabel: 'Owner photo',
    category: 'Our Team',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'team-manager',
    src: '',
    alt: 'Manager portrait photo',
    caption: 'Manager Name',
    role: 'Manager',
    teamSlot: 'manager',
    placeholderLabel: 'Manager photo',
    category: 'Our Team',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'team-staff-group',
    src: '',
    alt: 'VUÉ staff group photo',
    caption: 'The VUÉ Team',
    role: 'Staff Group Photo',
    teamSlot: 'staff',
    placeholderLabel: 'Staff group photo',
    category: 'Our Team',
    aspectClass: 'aspect-[4/3]',
  },
];

export const CATEGORY_PLACEHOLDERS: Record<GalleryCategory, { title: string; subtitle: string }> = {
  Exterior: {
    title: 'Exterior photos',
    subtitle: 'Entrance, signboard, mall front, 4th floor entry, and evening view.',
  },
  Interior: {
    title: 'Interior photos',
    subtitle: 'Reception, main seating, bar counter, coffee counter, private corners, lighting and décor.',
  },
  'Our Team': {
    title: 'Our Team',
    subtitle: 'Meet the people behind VUÉ.',
  },
};
