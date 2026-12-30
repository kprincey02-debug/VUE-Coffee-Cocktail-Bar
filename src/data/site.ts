import type { MouseEvent } from 'react';

export interface NavItem {
  id: 'home' | 'about' | 'menu' | 'gallery' | 'contact';
  label: string;
  href: '/' | '/about' | '/menu' | '/gallery' | '/contact';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'about', label: 'About', href: '/about' },
  { id: 'menu', label: 'Menu', href: '/menu' },
  { id: 'gallery', label: 'Gallery', href: '/gallery' },
  { id: 'contact', label: 'Contact', href: '/contact' },
];

export const SITE_INFO = {
  brandName: 'VUÉ',
  fullTitle: 'VUÉ – Coffee & Cocktail Bar',
  logoSrc: '/assets/aistudio/vue_41f6f5ec.png',
  tagline: 'Crafted coffee, cocktails and great food at Center Point Mall, Bank More, Dhanbad.',
  address: '4th Floor, Center Point Mall, Bank More, Dhanbad, Jharkhand 826007',
  shortAddress: '4th Floor, Center Point Mall',
  hours: 'Open daily, 1 PM – 11 PM',
  phoneDisplay: '+91 72501 80888',
  phoneTel: 'tel:+917250180888',
  email: 'info@vuedhanbad.com',
  whatsappUrl: 'https://wa.me/917250180888',
  reserveWhatsappUrl:
    'https://wa.me/917250180888?text=Hello%20VU%C3%89,%20I%20would%20like%20to%20reserve%20a%20table.',
  orderNowUrl: 'https://vuedhanbad.com/onlineorder/',
  directionsUrl:
    'https://www.google.com/maps/search/?api=1&query=VUE+Coffee+Cocktail+Bar+Center+Point+Mall+Dhanbad',
  instagramUrl: 'https://www.instagram.com/vue_dhanbad/',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61551858096557',
} as const;

export const ABOUT_CONTENT = {
  heading: 'Our Story',
  introText:
    'Nestled in the heart of Dhanbad, VUÉ is a coffee and cocktail bar on the 4th floor of Center Point Mall, Bank More. It is a place to slow down, share good food and make an ordinary day feel special.',
  introPhotoPlaceholder: 'VUÉ Interior Photo',
  experienceHeading: 'The VUÉ Experience',
  experienceItems: [
    {
      key: 'coffee',
      index: '01',
      title: 'Coffee Afternoons',
      text: 'Unhurried conversations over a warm cup, with something delicious on the side.',
      placeholderLabel: 'Coffee Afternoons Photo',
      imageOnRight: false,
    },
    {
      key: 'cocktails',
      index: '02',
      title: 'Cocktail Evenings',
      text: 'Cocktails and mocktails, sizzlers and starters, and a table full of friends.',
      placeholderLabel: 'Cocktail Evenings Photo',
      imageOnRight: true,
    },
    {
      key: 'celebrations',
      index: '03',
      title: 'Celebrations',
      text: 'Birthdays, dates and family get-togethers. Tell us the occasion when you reserve.',
      placeholderLabel: 'Celebrations Photo',
      imageOnRight: false,
    },
  ],
  goodToKnow: [
    'Open daily 1 PM – 11 PM',
    'Happy-hour food',
    'All you can eat',
    'Reservations required',
  ],
  closingLine: 'Your table is waiting.',
} as const;

/**
 * Shared navigation helper: lets normal modified/middle clicks behave like standard links
 * while routing plain left-clicks smoothly inside the SPA.
 */
export function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
