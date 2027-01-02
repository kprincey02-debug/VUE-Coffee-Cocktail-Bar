import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildDefaultCmsContent,
  isSafeHref,
  type CmsAbout,
  type CmsBusinessInfo,
  type CmsContent,
  type CmsDesign,
  type CmsEnquiry,
  type CmsGalleryPhoto,
  type CmsHero,
  type CmsMenuCategory,
  type CmsMenuItem,
  type CmsPages,
  type CmsSeo,
  type CmsVersionSummary,
} from '../types/cms';
import type { GalleryCategory, GalleryTeamSlot } from '../data/gallery';

const ADMIN_EMAIL = 'kprincey02@gmail.com';
const MAX_BATCH_OPS = 400;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function sanitizeDocId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/(^-+|-+$)/g, '')
    .slice(0, 120);
  if (cleaned && SAFE_ID_RE.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizeSafeUrl(raw: string | undefined, maxLen: number): string {
  if (!raw) return '';
  const trimmed = raw.trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (trimmed === '/') return '/';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return '';
}

function clampStr(raw: unknown, maxLen: number, fallback = ''): string {
  const s = typeof raw === 'string' ? raw.trim() : fallback;
  return s.slice(0, maxLen);
}

function clampNonEmptyStr(raw: unknown, maxLen: number, fallback: string): string {
  const s = clampStr(raw, maxLen);
  return s.length > 0 ? s : fallback.slice(0, maxLen);
}

function toIsoString(val: unknown): string {
  if (val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  return stripUndefinedDeep(obj);
}

function normalizeUrlForRule(val: unknown, maxLen: number): string {
  const s = clampStr(val, maxLen);
  return isSafeHref(s) ? sanitizeSafeUrl(s, maxLen) : '';
}

export async function isCurrentUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function mergeSiteDocsIntoContent(
  defaults: CmsContent,
  siteDocs: Map<string, Record<string, unknown>>
): CmsContent {
  const heroData = siteDocs.get('home') as Partial<CmsHero> | undefined;
  const aboutData = siteDocs.get('about') as Partial<CmsAbout> | undefined;
  const pagesData = siteDocs.get('pages') as Partial<CmsPages> | undefined;
  const bizData = siteDocs.get('business_info') as Partial<CmsBusinessInfo> | undefined;
  const designData = siteDocs.get('design') as Partial<CmsDesign> | undefined;
  const seoData = siteDocs.get('seo') as Partial<CmsSeo> | undefined;

  return {
    ...defaults,
    design: { ...defaults.design, ...(designData || {}) },
    businessInfo: { ...defaults.businessInfo, ...(bizData || {}) },
    hero: { ...defaults.hero, ...(heroData || {}) },
    about: {
      ...defaults.about,
      ...(aboutData || {}),
      experienceItems:
        Array.isArray(aboutData?.experienceItems) && aboutData.experienceItems.length > 0
          ? aboutData.experienceItems
          : defaults.about.experienceItems,
      goodToKnow:
        Array.isArray(aboutData?.goodToKnow) && aboutData.goodToKnow.length > 0
          ? aboutData.goodToKnow
          : defaults.about.goodToKnow,
    },
    pages: {
      ...defaults.pages,
      ...(pagesData || {}),
      contactFaq:
        Array.isArray(pagesData?.contactFaq) && pagesData.contactFaq.length > 0
          ? pagesData.contactFaq
          : defaults.pages.contactFaq,
    },
    seo: { ...defaults.seo, ...(seoData || {}) },
  };
}

function mapCategoryDoc(id: string, data: Record<string, unknown>): CmsMenuCategory {
  return {
    id,
    label: clampNonEmptyStr(data.label, 80, 'Category'),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    hidden: Boolean(data.hidden),
  };
}

function mapMenuItemDoc(id: string, data: Record<string, unknown>): CmsMenuItem {
  const validAspect =
    data.photoAspect === 'aspect-[4/3]' ||
    data.photoAspect === 'aspect-[16/9]' ||
    data.photoAspect === 'aspect-square' ||
    data.photoAspect === 'aspect-[4/5]' ||
    data.photoAspect === 'aspect-[3/4]'
      ? data.photoAspect
      : undefined;
  const validFit =
    data.photoFit === 'contain' || data.photoFit === 'cover' ? data.photoFit : undefined;
  return {
    id,
    categoryId: clampNonEmptyStr(data.categoryId, 128, 'new-dishes'),
    name: clampNonEmptyStr(data.name, 120, 'Dish'),
    description: clampNonEmptyStr(data.description, 500, ''),
    diet: data.diet === 'non-veg' ? 'non-veg' : 'veg',
    priceLabel: clampNonEmptyStr(data.priceLabel, 40, 'Price on request'),
    photo: typeof data.photo === 'string' ? data.photo : '',
    photoAlt: typeof data.photoAlt === 'string' ? data.photoAlt : '',
    photoAspect: validAspect,
    photoFit: validFit,
    isIllustrative: Boolean(data.isIllustrative),
    featuredOnHome: Boolean(data.featuredOnHome),
    soldOut: Boolean(data.soldOut),
    hidden: Boolean(data.hidden),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    includes: Array.isArray(data.includes)
      ? data.includes.filter((x): x is string => typeof x === 'string')
      : undefined,
  };
}

function mapGalleryPhotoDoc(id: string, data: Record<string, unknown>): CmsGalleryPhoto | null {
  if (
    data.category !== 'Exterior' &&
    data.category !== 'Interior' &&
    data.category !== 'Our Team'
  ) {
    // Exclude legacy Food/Drinks/Ambience/Events entries from Gallery
    return null;
  }
  const validCat = data.category as GalleryCategory;
  const validAspect =
    data.aspectClass === 'aspect-[4/3]' ||
    data.aspectClass === 'aspect-[4/5]' ||
    data.aspectClass === 'aspect-square' ||
    data.aspectClass === 'aspect-[3/4]'
      ? data.aspectClass
      : 'aspect-[4/3]';
  const validTeamSlot: GalleryTeamSlot =
    data.teamSlot === 'owner' || data.teamSlot === 'manager' || data.teamSlot === 'staff'
      ? data.teamSlot
      : 'none';
  return {
    id,
    src: clampStr(data.src, 500),
    alt: clampNonEmptyStr(data.alt, 240, 'VUÉ Gallery Photo'),
    caption: clampNonEmptyStr(data.caption, 160, 'VUÉ'),
    category: validCat,
    aspectClass: validAspect,
    placeholderLabel: clampStr(data.placeholderLabel, 120),
    role: clampStr(data.role, 80),
    teamSlot: validTeamSlot,
    isFeaturedHero: Boolean(data.isFeaturedHero),
    isIllustrative: Boolean(data.isIllustrative),
    featuredOnHome: Boolean(data.featuredOnHome),
    hidden: Boolean(data.hidden),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
  };
}

/**
 * Loads published website content directly from Firestore Cloud for public visitors.
 * Gracefully falls back to bundled defaults for any section not yet published to the cloud.
 */
export async function loadPublicCmsFromCloud(): Promise<{
  content: CmsContent;
  hasCloudData: boolean;
}> {
  const defaults = buildDefaultCmsContent();
  try {
    const [siteSnap, catSnap, itemSnap, galSnap] = await Promise.all([
      getDocs(query(collection(db, 'site_content'), where('status', '==', 'published'), limit(20))),
      getDocs(query(collection(db, 'menu_categories'), where('hidden', '==', false), limit(100))),
      getDocs(query(collection(db, 'menu_items'), where('hidden', '==', false), limit(500))),
      getDocs(query(collection(db, 'gallery_photos'), where('hidden', '==', false), limit(200))),
    ]);

    const siteDocs = new Map<string, Record<string, unknown>>();
    let latestUpdated = '';
    siteSnap.forEach((d) => {
      const docData = d.data() as { data?: Record<string, unknown>; updatedAt?: unknown };
      if (docData.data && typeof docData.data === 'object') {
        siteDocs.set(d.id, docData.data);
      }
      const ts = toIsoString(docData.updatedAt);
      if (ts > latestUpdated) latestUpdated = ts;
    });

    const hasCloudData =
      !siteSnap.empty || !catSnap.empty || !itemSnap.empty || !galSnap.empty;

    const merged = mergeSiteDocsIntoContent(defaults, siteDocs);
    if (!catSnap.empty) {
      merged.menuCategories = catSnap.docs
        .map((d) => mapCategoryDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!itemSnap.empty) {
      merged.menuItems = itemSnap.docs
        .map((d) => mapMenuItemDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!galSnap.empty) {
      const mapped = galSnap.docs
        .map((d) => mapGalleryPhotoDoc(d.id, d.data() as Record<string, unknown>))
        .filter((p): p is CmsGalleryPhoto => p !== null)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      if (mapped.length > 0) {
        merged.galleryPhotos = mapped;
      }
    }
    if (latestUpdated) {
      merged.updatedAt = latestUpdated;
    }

    return { content: merged, hasCloudData };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'public-cms');
  }
}

/**
 * Loads ALL website content (including hidden items), enquiries, and version history for the authenticated Admin.
 */
export async function loadAdminCmsFromCloud(): Promise<{
  content: CmsContent;
  hasCloudData: boolean;
  enquiries: CmsEnquiry[];
  versions: CmsVersionSummary[];
}> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in with your admin Google account first.');

  const defaults = buildDefaultCmsContent();
  try {
    const [siteSnap, catSnap, itemSnap, galSnap, enqSnap, verSnap] = await Promise.all([
      getDocs(query(collection(db, 'site_content'), limit(30))),
      getDocs(query(collection(db, 'menu_categories'), limit(100))),
      getDocs(query(collection(db, 'menu_items'), limit(500))),
      getDocs(query(collection(db, 'gallery_photos'), limit(200))),
      getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'versions'), orderBy('createdAt', 'desc'), limit(25))),
    ]);

    const siteDocs = new Map<string, Record<string, unknown>>();
    let latestUpdated = '';
    siteSnap.forEach((d) => {
      const docData = d.data() as { data?: Record<string, unknown>; updatedAt?: unknown };
      if (docData.data && typeof docData.data === 'object') {
        siteDocs.set(d.id, docData.data);
      }
      const ts = toIsoString(docData.updatedAt);
      if (ts > latestUpdated) latestUpdated = ts;
    });

    const hasCloudData =
      !siteSnap.empty || !catSnap.empty || !itemSnap.empty || !galSnap.empty;

    const merged = mergeSiteDocsIntoContent(defaults, siteDocs);
    if (!catSnap.empty) {
      merged.menuCategories = catSnap.docs
        .map((d) => mapCategoryDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!itemSnap.empty) {
      merged.menuItems = itemSnap.docs
        .map((d) => mapMenuItemDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (!galSnap.empty) {
      const mapped = galSnap.docs
        .map((d) => mapGalleryPhotoDoc(d.id, d.data() as Record<string, unknown>))
        .filter((p): p is CmsGalleryPhoto => p !== null)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      if (mapped.length > 0) {
        merged.galleryPhotos = mapped;
      }
    }
    if (latestUpdated) {
      merged.updatedAt = latestUpdated;
    }

    const enquiries: CmsEnquiry[] = enqSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const status =
        data.status === 'confirmed' || data.status === 'completed' || data.status === 'cancelled'
          ? data.status
          : 'new';
      return {
        id: d.id,
        name: clampStr(data.name, 120),
        phone: clampStr(data.phone, 24),
        date: clampStr(data.date, 16),
        time: clampStr(data.time, 20),
        guests: clampStr(data.guests, 30),
        occasion: clampStr(data.occasion, 60),
        message: clampStr(data.message, 1000),
        status,
        createdAt: toIsoString(data.createdAt),
      };
    });

    const versions: CmsVersionSummary[] = verSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        label: clampNonEmptyStr(data.label, 160, 'Saved changes'),
        createdAt: toIsoString(data.createdAt),
      };
    });

    return { content: merged, hasCloudData, enquiries, versions };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-cms');
  }
}

async function commitOperations(
  ops: Array<{ type: 'set'; path: [string, string]; data: Record<string, unknown> } | { type: 'delete'; path: [string, string] }>,
  chunkSize = MAX_BATCH_OPS
): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const chunk = ops.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const ref = doc(db, op.path[0], op.path[1]);
      if (op.type === 'set') {
        batch.set(ref, op.data);
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
}

/**
 * Permanently saves and publishes the entire website state to Firebase Firestore.
 * Guarantees categories exist before menu items are written so security rules pass.
 * Creates an immutable version snapshot for one-click restore.
 */
export async function saveCmsToCloud(
  draft: CmsContent,
  label: string
): Promise<{ savedContent: CmsContent; versions: CmsVersionSummary[] }> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with your admin Google account before saving.');
  }

  // Allow empty src for un-uploaded placeholder slots; only validate non-empty URLs strictly
  const invalidGalleryPhoto = draft.galleryPhotos.find((p) => {
    const trimmed = p.src.trim();
    if (!trimmed) return false;
    return trimmed.length > 500 || !sanitizeSafeUrl(trimmed, 500);
  });
  if (invalidGalleryPhoto) {
    throw new Error(
      `Gallery photo "${invalidGalleryPhoto.caption}" has an invalid or overly long URL (max 500 characters). Upload a photo or use a shorter https:// link.`
    );
  }

  // Normalize IDs to satisfy Firestore path regex ^[a-zA-Z0-9_-]{1,128}$
  const categoryIdMap = new Map<string, string>();
  const normalizedCategories: CmsMenuCategory[] = draft.menuCategories.map((cat, idx) => {
    const cleanId = sanitizeDocId(cat.id, 'cat');
    categoryIdMap.set(cat.id, cleanId);
    return {
      id: cleanId,
      label: clampNonEmptyStr(cat.label, 80, 'Category'),
      sortOrder: Math.min(10000, Math.max(0, idx)),
      hidden: Boolean(cat.hidden),
    };
  });

  if (normalizedCategories.length === 0) {
    throw new Error('Please keep at least one menu category before publishing.');
  }

  const fallbackCatId = normalizedCategories[0].id;
  const normalizedItems: CmsMenuItem[] = draft.menuItems.map((item, idx) => {
    const cleanId = sanitizeDocId(item.id, 'dish');
    const mappedCat = categoryIdMap.get(item.categoryId) || sanitizeDocId(item.categoryId, 'cat');
    const validCatId = normalizedCategories.some((c) => c.id === mappedCat)
      ? mappedCat
      : fallbackCatId;
    const cleanIncludes = Array.isArray(item.includes)
      ? item.includes
          .map((s) => clampStr(s, 80))
          .filter(Boolean)
          .slice(0, 15)
      : [];
    const validItemAspect =
      item.photoAspect === 'aspect-[4/3]' ||
      item.photoAspect === 'aspect-[16/9]' ||
      item.photoAspect === 'aspect-square' ||
      item.photoAspect === 'aspect-[4/5]' ||
      item.photoAspect === 'aspect-[3/4]'
        ? item.photoAspect
        : undefined;
    const validItemFit =
      item.photoFit === 'contain' || item.photoFit === 'cover' ? item.photoFit : undefined;
    const base: CmsMenuItem = {
      id: cleanId,
      categoryId: validCatId,
      name: clampNonEmptyStr(item.name, 120, 'Dish'),
      description: clampNonEmptyStr(item.description, 500, 'Prepared fresh at VUÉ.'),
      diet: item.diet === 'non-veg' ? 'non-veg' : 'veg',
      priceLabel: clampNonEmptyStr(item.priceLabel, 40, 'Price on request'),
      photo: normalizeUrlForRule(item.photo, 500),
      photoAlt: clampStr(item.photoAlt, 200),
      isIllustrative: Boolean(item.isIllustrative),
      featuredOnHome: Boolean(item.featuredOnHome),
      soldOut: Boolean(item.soldOut),
      hidden: Boolean(item.hidden),
      sortOrder: Math.min(10000, Math.max(0, idx)),
    };
    if (validItemAspect) base.photoAspect = validItemAspect;
    if (validItemFit) base.photoFit = validItemFit;
    if (cleanIncludes.length > 0) {
      base.includes = cleanIncludes;
    }
    return base;
  });

  const validAspectClasses = new Set<string>([
    'aspect-[4/3]',
    'aspect-[4/5]',
    'aspect-square',
    'aspect-[3/4]',
  ]);
  const validGalleryCategories = new Set<GalleryCategory>(['Exterior', 'Interior', 'Our Team']);
  const normalizedGallery: CmsGalleryPhoto[] = draft.galleryPhotos
    .filter((photo) => validGalleryCategories.has(photo.category))
    .map((photo, idx) => {
      const cleanId = sanitizeDocId(photo.id, 'photo');
      const aspectClass =
        photo.aspectClass && validAspectClasses.has(photo.aspectClass)
          ? photo.aspectClass
          : 'aspect-[4/3]';
      return {
        id: cleanId,
        src: photo.src.trim() ? sanitizeSafeUrl(photo.src, 500) : '',
        alt: clampNonEmptyStr(photo.alt, 240, photo.placeholderLabel || 'VUÉ Gallery Photo'),
        caption: clampNonEmptyStr(photo.caption, 160, 'VUÉ'),
        category: photo.category,
        aspectClass,
        placeholderLabel: clampStr(photo.placeholderLabel, 120),
        role: clampStr(photo.role, 80),
        teamSlot:
          photo.teamSlot === 'owner' || photo.teamSlot === 'manager' || photo.teamSlot === 'staff'
            ? photo.teamSlot
            : 'none',
        isFeaturedHero: Boolean(photo.isFeaturedHero),
        isIllustrative: Boolean(photo.isIllustrative),
        featuredOnHome: Boolean(photo.featuredOnHome),
        hidden: Boolean(photo.hidden),
        sortOrder: Math.min(10000, Math.max(0, idx)),
      };
    });

  const nowIso = new Date().toISOString();
  const savedContent: CmsContent = {
    ...draft,
    menuCategories: normalizedCategories,
    menuItems: normalizedItems,
    galleryPhotos: normalizedGallery,
    updatedAt: nowIso,
  };

  try {
    // Read existing doc IDs so removed items/categories/photos are deleted from Cloud
    const [existingSite, existingCats, existingItems, existingGallery] = await Promise.all([
      getDocs(query(collection(db, 'site_content'), limit(30))),
      getDocs(query(collection(db, 'menu_categories'), limit(100))),
      getDocs(query(collection(db, 'menu_items'), limit(500))),
      getDocs(query(collection(db, 'gallery_photos'), limit(200))),
    ]);

    const versionByKey = new Map<string, number>();
    existingSite.forEach((d) => {
      const v = (d.data() as { version?: unknown }).version;
      versionByKey.set(d.id, typeof v === 'number' ? v : 0);
    });

    const siteEntries: Array<{ key: string; title: string; data: Record<string, unknown> }> = [
      { key: 'home', title: 'Home Hero', data: stripUndefined(draft.hero as unknown as Record<string, unknown>) },
      { key: 'about', title: 'About Page', data: stripUndefined(draft.about as unknown as Record<string, unknown>) },
      { key: 'pages', title: 'Pages & FAQs', data: stripUndefined(draft.pages as unknown as Record<string, unknown>) },
      { key: 'business_info', title: 'Business Info', data: stripUndefined(draft.businessInfo as unknown as Record<string, unknown>) },
      { key: 'design', title: 'Design Theme', data: stripUndefined(draft.design as unknown as Record<string, unknown>) },
      { key: 'seo', title: 'SEO Settings', data: stripUndefined(draft.seo as unknown as Record<string, unknown>) },
    ];

    // Batch 1: site_content + menu_categories + system_meta/init
    const phase1Ops: Array<
      | { type: 'set'; path: [string, string]; data: Record<string, unknown> }
      | { type: 'delete'; path: [string, string] }
    > = [];

    for (const entry of siteEntries) {
      const prevVer = versionByKey.get(entry.key) ?? 0;
      phase1Ops.push({
        type: 'set',
        path: ['site_content', entry.key],
        data: {
          pageKey: entry.key,
          title: entry.title,
          status: 'published',
          data: entry.data,
          version: prevVer + 1,
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        },
      });
    }

    for (const cat of normalizedCategories) {
      phase1Ops.push({
        type: 'set',
        path: ['menu_categories', cat.id],
        data: {
          label: cat.label,
          sortOrder: cat.sortOrder,
          hidden: cat.hidden,
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        },
      });
    }

    phase1Ops.push({
      type: 'set',
      path: ['system_meta', 'init'],
      data: {
        seeded: true,
        seededAt: serverTimestamp(),
        seededBy: uid,
        schemaVersion: 1,
      },
    });

    await commitOperations(phase1Ops);

    // Batch 2: menu_items + gallery_photos + deletes of removed items/photos
    const nextCatIds = new Set(normalizedCategories.map((c) => c.id));
    const nextItemIds = new Set(normalizedItems.map((i) => i.id));
    const nextGalleryIds = new Set(normalizedGallery.map((g) => g.id));

    const phase2Ops: Array<
      | { type: 'set'; path: [string, string]; data: Record<string, unknown> }
      | { type: 'delete'; path: [string, string] }
    > = [];

    for (const item of normalizedItems) {
      const payload: Record<string, unknown> = {
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        diet: item.diet,
        priceLabel: item.priceLabel,
        soldOut: item.soldOut,
        hidden: item.hidden,
        featuredOnHome: item.featuredOnHome,
        sortOrder: item.sortOrder,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (item.photo !== undefined) payload.photo = item.photo;
      if (item.photoAlt !== undefined) payload.photoAlt = item.photoAlt;
      if (item.photoAspect !== undefined) payload.photoAspect = item.photoAspect;
      if (item.photoFit !== undefined) payload.photoFit = item.photoFit;
      if (typeof item.isIllustrative === 'boolean') payload.isIllustrative = item.isIllustrative;
      if (item.includes && item.includes.length > 0) payload.includes = item.includes;
      phase2Ops.push({ type: 'set', path: ['menu_items', item.id], data: payload });
    }

    for (const photo of normalizedGallery) {
      const payload: Record<string, unknown> = {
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
        featuredOnHome: photo.featuredOnHome,
        hidden: photo.hidden,
        sortOrder: photo.sortOrder,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      phase2Ops.push({ type: 'set', path: ['gallery_photos', photo.id], data: payload });
    }

    existingItems.forEach((d) => {
      if (!nextItemIds.has(d.id)) {
        phase2Ops.push({ type: 'delete', path: ['menu_items', d.id] });
      }
    });
    existingGallery.forEach((d) => {
      if (!nextGalleryIds.has(d.id)) {
        phase2Ops.push({ type: 'delete', path: ['gallery_photos', d.id] });
      }
    });
    existingCats.forEach((d) => {
      if (!nextCatIds.has(d.id)) {
        phase2Ops.push({ type: 'delete', path: ['menu_categories', d.id] });
      }
    });

    // Commit in smaller chunks (15 ops) so Firestore rules' per-batch exists() limit is never exceeded
    await commitOperations(phase2Ops, 15);

    // Save compact version snapshot (deeply stripped of undefined so Firestore never rejects it)
    const snapshotPayload = stripUndefinedDeep({
      design: savedContent.design,
      businessInfo: savedContent.businessInfo,
      hero: savedContent.hero,
      about: savedContent.about,
      pages: savedContent.pages,
      seo: savedContent.seo,
      menuCategories: savedContent.menuCategories,
      menuItems: savedContent.menuItems,
      galleryPhotos: savedContent.galleryPhotos,
    });
    const serializedSize = new Blob([JSON.stringify(snapshotPayload)]).size;
    if (serializedSize < 850_000) {
      try {
        await addDoc(collection(db, 'versions'), {
          scope: 'site_content',
          label: clampNonEmptyStr(label, 160, 'Saved changes'),
          payload: snapshotPayload,
          createdAt: serverTimestamp(),
          createdBy: uid,
        });
      } catch (snapErr) {
        console.warn('Could not save version history snapshot:', snapErr);
      }
    }

    const verSnap = await getDocs(
      query(collection(db, 'versions'), orderBy('createdAt', 'desc'), limit(25))
    );
    const versions: CmsVersionSummary[] = verSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        label: clampNonEmptyStr(data.label, 160, 'Saved changes'),
        createdAt: toIsoString(data.createdAt),
      };
    });

    return { savedContent, versions };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'save-cms-cloud');
  }
}

export async function restoreVersionFromCloud(
  versionId: string
): Promise<{ savedContent: CmsContent; versions: CmsVersionSummary[] }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in with your admin Google account first.');
  if (!SAFE_ID_RE.test(versionId)) throw new Error('Invalid version ID.');

  try {
    const snap = await getDoc(doc(db, 'versions', versionId));
    if (!snap.exists()) {
      throw new Error('Selected version snapshot was not found.');
    }
    const data = snap.data() as { payload?: Partial<CmsContent>; label?: string };
    const defaults = buildDefaultCmsContent();
    const restoredDraft: CmsContent = {
      ...defaults,
      ...(data.payload || {}),
      design: { ...defaults.design, ...(data.payload?.design || {}) },
      businessInfo: { ...defaults.businessInfo, ...(data.payload?.businessInfo || {}) },
      hero: { ...defaults.hero, ...(data.payload?.hero || {}) },
      about: { ...defaults.about, ...(data.payload?.about || {}) },
      pages: { ...defaults.pages, ...(data.payload?.pages || {}) },
      seo: { ...defaults.seo, ...(data.payload?.seo || {}) },
      menuCategories: Array.isArray(data.payload?.menuCategories)
        ? data.payload.menuCategories
        : defaults.menuCategories,
      menuItems: Array.isArray(data.payload?.menuItems)
        ? data.payload.menuItems
        : defaults.menuItems,
      galleryPhotos: Array.isArray(data.payload?.galleryPhotos)
        ? data.payload.galleryPhotos
        : defaults.galleryPhotos,
      updatedAt: new Date().toISOString(),
    };

    return await saveCmsToCloud(restoredDraft, `Restored: ${data.label || 'Previous version'}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `versions/${versionId}`);
  }
}

/** Public create-only submission matching firestore.rules isValidEnquiry */
export async function submitEnquiryToCloud(input: {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  occasion?: string;
  message?: string;
}): Promise<void> {
  const payload: Record<string, unknown> = {
    name: clampNonEmptyStr(input.name, 120, 'Guest'),
    phone: clampNonEmptyStr(input.phone, 24, '0000000000'),
    date: clampNonEmptyStr(input.date, 16, new Date().toISOString().slice(0, 10)),
    time: clampNonEmptyStr(input.time, 20, '7:30 PM'),
    guests: clampNonEmptyStr(input.guests, 30, '2 Guests'),
    status: 'new',
    createdAt: serverTimestamp(),
  };
  const occasion = clampStr(input.occasion, 60);
  const message = clampStr(input.message, 1000);
  if (occasion) payload.occasion = occasion;
  if (message) payload.message = message;

  try {
    await addDoc(collection(db, 'enquiries'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'enquiries');
  }
}

export async function listEnquiriesFromCloud(): Promise<CmsEnquiry[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first.');
  try {
    const snap = await getDocs(
      query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(200))
    );
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const status =
        data.status === 'confirmed' || data.status === 'completed' || data.status === 'cancelled'
          ? data.status
          : 'new';
      return {
        id: d.id,
        name: clampStr(data.name, 120),
        phone: clampStr(data.phone, 24),
        date: clampStr(data.date, 16),
        time: clampStr(data.time, 20),
        guests: clampStr(data.guests, 30),
        occasion: clampStr(data.occasion, 60),
        message: clampStr(data.message, 1000),
        status,
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function updateEnquiryStatusInCloud(
  id: string,
  status: CmsEnquiry['status']
): Promise<void> {
  if (!SAFE_ID_RE.test(id)) throw new Error('Invalid enquiry ID.');
  try {
    await updateDoc(doc(db, 'enquiries', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function deleteEnquiryInCloud(id: string): Promise<void> {
  if (!SAFE_ID_RE.test(id)) throw new Error('Invalid enquiry ID.');
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`);
  }
}
