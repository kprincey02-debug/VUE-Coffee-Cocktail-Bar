import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  writeBatch,
  getDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { MENU_CATEGORIES, MENU_ITEMS } from '../data/menu';
import { GALLERY_PHOTOS } from '../data/gallery';
import { ABOUT_CONTENT, SITE_INFO } from '../data/site';

const app = initializeApp(firebaseConfig);

// Pass the provisioned Enterprise database ID explicitly
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;

export async function testConnection(): Promise<{ ok: boolean; offline: boolean }> {
  if (connectionChecked) return { ok: true, offline: false };
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    connectionChecked = true;
    return { ok: true, offline: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return { ok: false, offline: true };
    }
    // Permission denied on default-deny test path still proves server reachability
    connectionChecked = true;
    return { ok: true, offline: false };
  }
}

export interface DatabaseStatusSummary {
  seeded: boolean;
  seededAt: string | null;
  projectId: string;
  databaseId: string;
}

export async function getSeedStatus(): Promise<DatabaseStatusSummary> {
  const path = 'system_meta/init';
  try {
    const snap = await getDoc(doc(db, 'system_meta', 'init'));
    if (!snap.exists()) {
      return {
        seeded: false,
        seededAt: null,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
      };
    }
    const data = snap.data();
    const rawTs = data.seededAt;
    const seededAt =
      rawTs && typeof rawTs.toDate === 'function' ? rawTs.toDate().toISOString() : null;
    return {
      seeded: Boolean(data.seeded),
      seededAt,
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Explicit one-time seed triggered only by an authenticated Google Admin from /admin.
 * Moves current VUÉ content, menu categories, menu items, prices, and gallery photos into Firestore.
 * Guarded by /system_meta/init so existing edits are never overwritten.
 */
export async function seedInitialContent(): Promise<{
  categories: number;
  items: number;
  gallery: number;
  pages: number;
}> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please connect your Admin Google account first to write to the database.');
  }

  const initRef = doc(db, 'system_meta', 'init');
  const existingInit = await getDoc(initRef);
  if (existingInit.exists() && existingInit.data()?.seeded === true) {
    return { categories: 0, items: 0, gallery: 0, pages: 0 };
  }

  try {
    // Batch 1: categories + site_content + system_meta
    const batch1 = writeBatch(db);

    const pageDocs: Array<{ id: string; pageKey: string; title: string; data: Record<string, unknown> }> = [
      {
        id: 'home',
        pageKey: 'home',
        title: 'Home Page',
        data: {
          heroHeading: 'Coffee by Day, Cocktails into the Night',
          heroSubheading: SITE_INFO.tagline,
          heroPrimaryCta: 'Reserve a Table',
          heroPrimaryUrl: SITE_INFO.reserveWhatsappUrl,
          heroSecondaryCta: 'Explore Menu',
          heroSecondaryUrl: '/menu',
          hoursLine: `${SITE_INFO.hours} · ${SITE_INFO.shortAddress}`,
        },
      },
      {
        id: 'about',
        pageKey: 'about',
        title: 'About Page',
        data: {
          heading: ABOUT_CONTENT.heading,
          introText: ABOUT_CONTENT.introText,
          experienceHeading: ABOUT_CONTENT.experienceHeading,
          experienceItems: ABOUT_CONTENT.experienceItems,
          goodToKnow: ABOUT_CONTENT.goodToKnow,
          closingLine: ABOUT_CONTENT.closingLine,
        },
      },
      {
        id: 'business_info',
        pageKey: 'business_info',
        title: 'Business Info',
        data: {
          brandName: SITE_INFO.brandName,
          fullTitle: SITE_INFO.fullTitle,
          address: SITE_INFO.address,
          shortAddress: SITE_INFO.shortAddress,
          hours: SITE_INFO.hours,
          phoneDisplay: SITE_INFO.phoneDisplay,
          email: SITE_INFO.email,
          whatsappUrl: SITE_INFO.whatsappUrl,
          orderNowUrl: SITE_INFO.orderNowUrl,
          directionsUrl: SITE_INFO.directionsUrl,
          instagramUrl: SITE_INFO.instagramUrl,
          facebookUrl: SITE_INFO.facebookUrl,
        },
      },
      {
        id: 'design',
        pageKey: 'design',
        title: 'Design Theme',
        data: {
          primaryBg: '#22141A',
          secondaryBg: '#F4E9DF',
          accentColor: '#CDA67A',
          headingFont: 'Marcellus',
          bodyFont: 'Roboto',
          buttonStyle: 'sharp',
          logoSrc: SITE_INFO.logoSrc,
        },
      },
      {
        id: 'seo',
        pageKey: 'seo',
        title: 'SEO Settings',
        data: {
          siteTitle: SITE_INFO.fullTitle,
          siteDescription: SITE_INFO.tagline,
        },
      },
    ];

    for (const p of pageDocs) {
      batch1.set(doc(db, 'site_content', p.id), {
        pageKey: p.pageKey,
        title: p.title,
        status: 'published',
        data: p.data,
        version: 1,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }

    MENU_CATEGORIES.forEach((cat, idx) => {
      batch1.set(doc(db, 'menu_categories', cat.id), {
        label: cat.label,
        sortOrder: idx,
        hidden: false,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    });

    GALLERY_PHOTOS.forEach((photo, idx) => {
      batch1.set(doc(db, 'gallery_photos', photo.id), {
        src: photo.src,
        alt: photo.alt,
        caption: photo.caption,
        category: photo.category,
        aspectClass: photo.aspectClass ?? 'aspect-[4/3]',
        isIllustrative: Boolean(photo.isIllustrative),
        featuredOnHome: Boolean(photo.featuredOnHome),
        hidden: false,
        sortOrder: idx,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    });

    await batch1.commit();

    // Batch 2: menu items (separate batch so categories already exist for rules exists() check)
    const batch2 = writeBatch(db);
    MENU_ITEMS.forEach((item, idx) => {
      const payload: Record<string, unknown> = {
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        diet: item.diet,
        priceLabel: item.priceLabel,
        soldOut: false,
        hidden: false,
        featuredOnHome: Boolean(item.featuredOnHome),
        sortOrder: idx,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (item.photo) payload.photo = item.photo;
      if (item.photoAlt) payload.photoAlt = item.photoAlt;
      if (typeof item.isIllustrative === 'boolean') payload.isIllustrative = item.isIllustrative;
      if (item.includes && item.includes.length > 0) payload.includes = item.includes;
      batch2.set(doc(db, 'menu_items', item.id), payload);
    });

    batch2.set(initRef, {
      seeded: true,
      seededAt: serverTimestamp(),
      seededBy: uid,
      schemaVersion: 1,
    });

    await batch2.commit();

    return {
      categories: MENU_CATEGORIES.length,
      items: MENU_ITEMS.length,
      gallery: GALLERY_PHOTOS.length,
      pages: pageDocs.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'initial-seed');
  }
}
