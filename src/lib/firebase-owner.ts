'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import {
  BlockedSlotRecord,
  LeaveRecord,
  PricingRule,
  RegisteredTeam,
  Turf,
  TurfBooking,
  TurfDatabaseState,
  calculateDynamicPrice,
  checkConsecutiveAvailability,
  formatHour,
} from './turf-sync';

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyAtAIpTScQx3nu_XMQunrsOqh1KTy-HIUU',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'truff-madurai.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'truff-madurai',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'truff-madurai.firebasestorage.app',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '847555606080',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:847555606080:web:908ae70c649650e8ccd1a5',
};

export const firebaseApp: FirebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const firebaseAuth: Auth = getAuth(firebaseApp);
export const firestoreDb: Firestore = getFirestore(firebaseApp);

export const RAILWAY_TURF_SYNC_URL =
  process.env.NEXT_PUBLIC_TURF_SYNC_URL ||
  'https://truff-backend-production.up.railway.app/api/v1/turf-sync';

export interface OwnerAuthSession {
  uid?: string;
  name: string;
  email: string;
  phone: string;
  brand: string;
}

function parseTurfDoc(raw: Record<string, any>, docId: string): Turf {
  let base: Record<string, any> = raw;
  if (typeof raw.payloadJson === 'string' && raw.payloadJson.trim().startsWith('{')) {
    try {
      base = { ...JSON.parse(raw.payloadJson), ...raw };
    } catch {
      base = raw;
    }
  }
  const openHour =
    typeof base.operatingHours?.openHour === 'number'
      ? base.operatingHours.openHour
      : Number(base.openHour ?? 6);
  const closeHour =
    typeof base.operatingHours?.closeHour === 'number'
      ? base.operatingHours.closeHour
      : Number(base.closeHour ?? 23);

  return {
    id: String(base.id || docId),
    slug: String(base.slug || base.id || docId),
    name: String(base.name || 'Turf Venue'),
    sport: String(base.sport || 'Football'),
    ...(base.ownerId ? { ownerId: String(base.ownerId) } : {}),
    ...(base.ownerEmail ? { ownerEmail: String(base.ownerEmail) } : {}),
    subtitle: base.subtitle,
    badge: base.badge,
    surfaceTag: base.surfaceTag,
    discountOffer: base.discountOffer,
    location: {
      address: String(base.location?.address || base.address || ''),
      area: String(base.location?.area || base.area || 'Madurai'),
      city: String(base.location?.city || base.city || 'Madurai'),
      state: String(base.location?.state || 'Tamil Nadu'),
      lat: Number(base.location?.lat ?? 9.9252),
      lng: Number(base.location?.lng ?? 78.1198),
      googleMapsUrl: String(
        base.location?.googleMapsUrl || 'https://maps.google.com/?q=9.9252,78.1198'
      ),
      distanceKm: base.location?.distanceKm,
      driveMins: base.location?.driveMins,
      parkingNote: base.location?.parkingNote,
    },
    description: String(base.description || ''),
    images:
      Array.isArray(base.images) && base.images.length > 0
        ? base.images
        : ['/images/arena.jpg'],
    gallery: Array.isArray(base.gallery) ? base.gallery : undefined,
    operatingHours: { openHour, closeHour },
    defaultHourlyRate: Number(base.defaultHourlyRate ?? 1000),
    peakPricePerHour: base.peakPricePerHour ? Number(base.peakPricePerHour) : undefined,
    facilities: Array.isArray(base.facilities) ? base.facilities : [],
    tags: Array.isArray(base.tags) ? base.tags : undefined,
    specs: base.specs,
    manager: base.manager,
    pricingRules: Array.isArray(base.pricingRules) ? base.pricingRules : [],
  };
}

function turfToFirestoreDoc(turf: Turf) {
  return {
    ...turf,
    ...(turf.ownerId ? { ownerId: turf.ownerId } : {}),
    ...(turf.ownerEmail ? { ownerEmail: turf.ownerEmail } : {}),
    area: turf.location?.area || '',
    city: turf.location?.city || '',
    address: turf.location?.address || '',
    openHour: turf.operatingHours?.openHour ?? 6,
    closeHour: turf.operatingHours?.closeHour ?? 23,
    payloadJson: JSON.stringify(turf),
    updatedAt: new Date().toISOString(),
  };
}

export function subscribeOwnerFirestoreState(
  onUpdate: (state: TurfDatabaseState) => void,
  onError?: (err: Error) => void
): () => void {
  const snapshotState: TurfDatabaseState = {
    turfs: [],
    leaves: [],
    blockedSlots: [],
    bookings: [],
    teams: [],
  };
  const loaded = {
    turfs: false,
    bookings: false,
    leaves: false,
    blockedSlots: false,
    teams: false,
  };

  const emitIfReady = () => {
    if (loaded.turfs && loaded.bookings) {
      onUpdate({
        turfs: [...snapshotState.turfs],
        bookings: [...snapshotState.bookings],
        leaves: [...snapshotState.leaves],
        blockedSlots: [...snapshotState.blockedSlots],
        teams: [...(snapshotState.teams || [])],
      });
    }
  };

  const unsubTurfs = onSnapshot(
    collection(firestoreDb, 'turfs'),
    (snap) => {
      snapshotState.turfs = snap.docs.map((d) => parseTurfDoc(d.data(), d.id));
      loaded.turfs = true;
      emitIfReady();
    },
    (e) => onError?.(e)
  );

  const unsubBookings = onSnapshot(
    collection(firestoreDb, 'bookings'),
    (snap) => {
      snapshotState.bookings = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<TurfBooking, 'id'>) }) as TurfBooking)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      loaded.bookings = true;
      emitIfReady();
    },
    (e) => onError?.(e)
  );

  const unsubLeaves = onSnapshot(
    collection(firestoreDb, 'leaves'),
    (snap) => {
      snapshotState.leaves = snap.docs.map((d) => {
        const data = d.data();
        return {
          turfId: String(data.turfId || ''),
          dateStr: String(data.dateStr || ''),
          reason: data.reason ? String(data.reason) : undefined,
        } satisfies LeaveRecord;
      });
      loaded.leaves = true;
      emitIfReady();
    },
    (e) => onError?.(e)
  );

  const unsubBlocked = onSnapshot(
    collection(firestoreDb, 'blockedSlots'),
    (snap) => {
      snapshotState.blockedSlots = snap.docs.map((d) => {
        const data = d.data();
        return {
          turfId: String(data.turfId || ''),
          dateStr: String(data.dateStr || ''),
          hour: Number(data.hour ?? 0),
          reason: data.reason ? String(data.reason) : undefined,
        } satisfies BlockedSlotRecord;
      });
      loaded.blockedSlots = true;
      emitIfReady();
    },
    (e) => onError?.(e)
  );

  const unsubTeams = onSnapshot(
    collection(firestoreDb, 'teams'),
    (snap) => {
      snapshotState.teams = snap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<RegisteredTeam, 'id'>) }) as RegisteredTeam
      );
      loaded.teams = true;
      emitIfReady();
    },
    (e) => onError?.(e)
  );

  return () => {
    unsubTurfs();
    unsubBookings();
    unsubLeaves();
    unsubBlocked();
    unsubTeams();
  };
}

function mirrorLocalApi(action: string, payload: unknown) {
  if (typeof window === 'undefined') return;
  const host = window.location.hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') return;
  void fetch('/api/turf-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  }).catch(() => {});
}

export async function fetchRailwayOwnerState(ownerFilter?: {
  ownerId?: string;
  ownerEmail?: string;
}): Promise<TurfDatabaseState | null> {
  try {
    const params = new URLSearchParams();
    if (ownerFilter?.ownerId?.trim()) {
      params.set('ownerId', ownerFilter.ownerId.trim());
    }
    if (ownerFilter?.ownerEmail?.trim()) {
      params.set('ownerEmail', ownerFilter.ownerEmail.trim());
    }
    const url = params.toString()
      ? `${RAILWAY_TURF_SYNC_URL}?${params.toString()}`
      : RAILWAY_TURF_SYNC_URL;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.data || json;
    if (raw && Array.isArray(raw.turfs)) {
      return {
        turfs: raw.turfs,
        leaves: Array.isArray(raw.leaves) ? raw.leaves : [],
        blockedSlots: Array.isArray(raw.blockedSlots) ? raw.blockedSlots : [],
        bookings: Array.isArray(raw.bookings) ? raw.bookings : [],
        teams: Array.isArray(raw.teams) ? raw.teams : [],
      };
    }
  } catch {}
  return null;
}

export async function dispatchOwnerAction(
  action: string,
  payload: Record<string, any>,
  currentDb: TurfDatabaseState | null
): Promise<{
  success: boolean;
  error?: string;
  booking?: TurfBooking;
  turf?: Turf;
  team?: RegisteredTeam;
}> {
  try {
    const apiRes = await fetch(RAILWAY_TURF_SYNC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
    if (apiRes.ok) {
      const apiJson = await apiRes.json();
      if (apiJson?.success) {
        mirrorLocalApi(action, payload);
        return apiJson;
      }
      if (apiJson?.error) {
        return { success: false, error: String(apiJson.error) };
      }
    }
  } catch {}

  const db: TurfDatabaseState = currentDb || {
    turfs: [],
    leaves: [],
    blockedSlots: [],
    bookings: [],
    teams: [],
  };

  try {
    switch (action) {
      case 'CREATE_TURF': {
        const turf = payload.turf as Turf;
        if (!turf || !turf.name) {
          return { success: false, error: 'Invalid turf data' };
        }
        await setDoc(doc(firestoreDb, 'turfs', turf.id), turfToFirestoreDoc(turf), {
          merge: true,
        });
        mirrorLocalApi(action, payload);
        return { success: true, turf };
      }

      case 'UPDATE_TURF': {
        const { turfId, updates } = payload as { turfId: string; updates: Partial<Turf> };
        const existing = db.turfs.find((t) => t.id === turfId);
        if (!existing) return { success: false, error: 'Turf not found' };
        const updated: Turf = { ...existing, ...updates };
        await setDoc(doc(firestoreDb, 'turfs', turfId), turfToFirestoreDoc(updated), {
          merge: true,
        });
        mirrorLocalApi(action, payload);
        return { success: true, turf: updated };
      }

      case 'ADD_PRICING_RULE': {
        const { turfId, durationHours, membersCount, priceRupees } = payload;
        const existing = db.turfs.find((t) => t.id === turfId);
        if (!existing) return { success: false, error: 'Turf not found' };
        const rules = [...(existing.pricingRules || [])];
        const idx = rules.findIndex(
          (r) =>
            r.durationHours === Number(durationHours) &&
            r.membersCount === Number(membersCount)
        );
        const newRule: PricingRule = {
          id: idx !== -1 ? rules[idx].id : `pr-${Date.now()}`,
          durationHours: Number(durationHours),
          membersCount: Number(membersCount),
          priceRupees: Number(priceRupees),
        };
        if (idx !== -1) rules[idx] = newRule;
        else rules.push(newRule);
        const updated: Turf = { ...existing, pricingRules: rules };
        await setDoc(doc(firestoreDb, 'turfs', turfId), turfToFirestoreDoc(updated), {
          merge: true,
        });
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      case 'DELETE_PRICING_RULE': {
        const { turfId, ruleId } = payload;
        const existing = db.turfs.find((t) => t.id === turfId);
        if (!existing) return { success: false, error: 'Turf not found' };
        const updated: Turf = {
          ...existing,
          pricingRules: existing.pricingRules.filter((r) => r.id !== ruleId),
        };
        await setDoc(doc(firestoreDb, 'turfs', turfId), turfToFirestoreDoc(updated), {
          merge: true,
        });
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      case 'SET_LEAVE': {
        const { turfId, dateStr, isLeave, reason } = payload;
        const docId = `${turfId}__${dateStr}`;
        if (isLeave) {
          await setDoc(doc(firestoreDb, 'leaves', docId), {
            id: docId,
            turfId,
            dateStr,
            reason: reason || 'Turf Closed / Owner Leave',
          });
        } else {
          await deleteDoc(doc(firestoreDb, 'leaves', docId));
        }
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      case 'TOGGLE_SLOT_BLOCK': {
        const { turfId, dateStr, hour, reason } = payload;
        const docId = `${turfId}__${dateStr}__${Number(hour)}`;
        const exists = db.blockedSlots.some(
          (b) => b.turfId === turfId && b.dateStr === dateStr && b.hour === Number(hour)
        );
        if (exists) {
          await deleteDoc(doc(firestoreDb, 'blockedSlots', docId));
        } else {
          await setDoc(doc(firestoreDb, 'blockedSlots', docId), {
            id: docId,
            turfId,
            dateStr,
            hour: Number(hour),
            reason: reason || 'Turf Maintenance / Slot Off',
          });
        }
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      case 'CREATE_BOOKING': {
        const {
          turfId,
          dateStr,
          startHour,
          durationHours,
          membersCount,
          customerName,
          customerPhone,
          customerTeam,
          notes,
          totalPriceRupees: customTotalPrice,
        } = payload;
        const turf = db.turfs.find((t) => t.id === turfId);
        if (!turf) return { success: false, error: 'Turf not found' };
        const isLeave = db.leaves.some(
          (l) => l.turfId === turfId && l.dateStr === dateStr
        );
        const check = checkConsecutiveAvailability(
          turf,
          dateStr,
          Number(startHour),
          Number(durationHours),
          db.bookings,
          db.blockedSlots,
          isLeave
        );
        if (!check.isAvailable) {
          return {
            success: false,
            error: check.conflictReason || 'Selected slots are not available',
          };
        }
        const priceInfo = calculateDynamicPrice(
          turf,
          Number(durationHours),
          Number(membersCount)
        );
        const endHour = Number(startHour) + Number(durationHours);
        const booking: TurfBooking = {
          id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
          turfId,
          turfName: turf.name,
          turfLocation: `${turf.location.area}, ${turf.location.city}`,
          dateStr,
          startTime: formatHour(Number(startHour)),
          endTime: formatHour(endHour),
          startHour: Number(startHour),
          endHour,
          durationHours: Number(durationHours),
          membersCount: Number(membersCount),
          totalPriceRupees:
            typeof customTotalPrice === 'number' && customTotalPrice > 0
              ? customTotalPrice
              : priceInfo.price,
          status: 'Confirmed',
          customerName: customerName || 'Walk-in Player',
          customerPhone: customerPhone || '+91 00000 00000',
          customerTeam: customerTeam || 'Independent Squad',
          notes: notes || '',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(firestoreDb, 'bookings', booking.id), booking);
        mirrorLocalApi(action, payload);
        return { success: true, booking };
      }

      case 'UPDATE_BOOKING_STATUS': {
        const { bookingId, status } = payload;
        const existing = db.bookings.find((b) => b.id === bookingId);
        if (!existing) return { success: false, error: 'Booking not found' };
        await setDoc(
          doc(firestoreDb, 'bookings', bookingId),
          { ...existing, status },
          { merge: true }
        );
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      case 'SAVE_TEAM': {
        const { id, name, captain, phone, sport, preferredTurfId, tier, avatarBg, notes } =
          payload;
        if (!captain || !String(captain).trim()) {
          return { success: false, error: 'Captain name is required' };
        }
        const teamId = id || `team-${Date.now()}`;
        const team: RegisteredTeam = {
          id: teamId,
          name: String(name || `${captain} Squad`).trim(),
          captain: String(captain).trim(),
          phone: String(phone || '+91 90000 00000').trim(),
          sport: String(sport || 'Football'),
          preferredTurfId: preferredTurfId || undefined,
          tier: tier || 'REGULAR',
          avatarBg: avatarBg || '#355A48',
          notes: notes ? String(notes) : '',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(firestoreDb, 'teams', teamId), team, { merge: true });
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      case 'DELETE_TEAM': {
        const { teamId } = payload;
        await deleteDoc(doc(firestoreDb, 'teams', String(teamId)));
        mirrorLocalApi(action, payload);
        return { success: true };
      }

      default:
        return { success: false, error: `Unknown action: ${action}` };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Firestore write failed' };
  }
}

export async function ownerLoginFirebase(
  email: string,
  password: string
): Promise<{ ok: boolean; session?: OwnerAuthSession; error?: string }> {
  const cleanEmail = email.trim();
  try {
    let cred;
    try {
      cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);
    } catch (err: any) {
      if (
        cleanEmail.toLowerCase() === 'bharath@turfarena.in' &&
        (err?.code === 'auth/user-not-found' || err?.code === 'auth/invalid-credential')
      ) {
        cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: 'Lena / Bharath' });
      } else {
        throw err;
      }
    }
    const u = cred.user;
    let stored: Partial<OwnerAuthSession> = {};
    try {
      const snap = await getDoc(doc(firestoreDb, 'owners', u.uid));
      if (snap.exists()) {
        stored = snap.data() as Partial<OwnerAuthSession>;
      }
    } catch {}
    const namePart = cleanEmail.split('@')[0];
    const session: OwnerAuthSession = {
      uid: u.uid,
      name:
        stored.name ||
        u.displayName ||
        namePart.charAt(0).toUpperCase() + namePart.slice(1) + ' (Owner)',
      email: u.email || cleanEmail,
      phone: stored.phone || '+91 98421 23456',
      brand: stored.brand || 'Madurai Arena Pro Hub',
    };
    await setDoc(
      doc(firestoreDb, 'owners', u.uid),
      { ...session, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return { ok: true, session };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Firebase owner sign in failed' };
  }
}

export async function ownerRegisterFirebase(params: {
  name: string;
  email: string;
  phone: string;
  brand: string;
  password: string;
}): Promise<{ ok: boolean; session?: OwnerAuthSession; error?: string }> {
  try {
    const cred = await createUserWithEmailAndPassword(
      firebaseAuth,
      params.email.trim(),
      params.password
    );
    await updateProfile(cred.user, { displayName: params.name.trim() });
    const session: OwnerAuthSession = {
      uid: cred.user.uid,
      name: params.name.trim(),
      email: params.email.trim(),
      phone: params.phone.trim(),
      brand: params.brand.trim() || `${params.name.trim()}'s Sports Arena`,
    };
    await setDoc(
      doc(firestoreDb, 'owners', cred.user.uid),
      { ...session, createdAt: new Date().toISOString() },
      { merge: true }
    );
    return { ok: true, session };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Firebase owner registration failed' };
  }
}

export function subscribeOwnerFirebaseAuth(
  onSession: (session: OwnerAuthSession | null) => void
): () => void {
  return onAuthStateChanged(firebaseAuth, async (user) => {
    if (!user) return;
    let stored: Partial<OwnerAuthSession> = {};
    try {
      const snap = await getDoc(doc(firestoreDb, 'owners', user.uid));
      if (snap.exists()) stored = snap.data() as Partial<OwnerAuthSession>;
    } catch {}
    onSession({
      uid: user.uid,
      name: stored.name || user.displayName || user.email?.split('@')[0] || 'Owner',
      email: user.email || stored.email || '',
      phone: stored.phone || '+91 98421 23456',
      brand: stored.brand || 'Madurai Arena Pro Hub',
    });
  });
}

export async function ownerSignOutFirebase(): Promise<void> {
  try {
    await signOut(firebaseAuth);
  } catch {}
}
