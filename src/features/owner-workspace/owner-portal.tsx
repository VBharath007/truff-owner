"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import { GlassyDashboard } from '../../components/TurfGlassyDashboard';
import {
  IconWaveLogo,
  IconGridSquircle,
  IconCalendarSquircle,
  IconUsersSquircle,
  IconTurfMapSquircle,
  IconChartSquircle,
  IconSettingsSquircle,
  IconSearch,
  IconBell
} from '../../components/ui/icons';
import {
  Turf,
  PricingRule,
  TurfBooking,
  LeaveRecord,
  BlockedSlotRecord,
  TurfDatabaseState,
  getNext12Months,
  MonthInfo,
  formatHour,
  formatTurfHours,
  formatTimeRange,
  formatDateStr,
  isPastDate,
  isDateInPast,
  isSlotInPast,
  isShuttleCourtTurf,
  calculateDynamicPrice,
  RegisteredTeam
} from '../../lib/turf-sync';
import {
  dispatchOwnerAction,
  fetchRailwayOwnerState,
  ownerLoginFirebase,
  ownerRegisterFirebase,
  ownerSignOutFirebase,
  subscribeOwnerFirebaseAuth,
  subscribeOwnerFirestoreState,
} from '../../lib/firebase-owner';

export type TurfMapPin = {
  id: string;
  name: string;
  label: string;
  sport: string;
  rateText: string;
  status: 'booked' | 'active' | 'available';
  xPercent: number;
  yPercent: number;
  rating: string;
  specs: string;
  image: string;
  todayBookingsCount: number;
  turf: Turf;
};

const PIN_COORDINATES = [
  { xPercent: 34, yPercent: 64 },
  { xPercent: 56, yPercent: 48 },
  { xPercent: 82, yPercent: 68 },
  { xPercent: 46, yPercent: 78 },
  { xPercent: 74, yPercent: 42 },
  { xPercent: 88, yPercent: 82 }
];

export interface DynamicTeamPlayer {
  id: string;
  name: string;
  captain: string;
  phone: string;
  sport: string;
  tier: string;
  avatarBg: string;
  matchesPlayed: number;
  totalSpentNum: number;
  totalSpent: string;
  lastActive: string;
  turfs: string[];
  bookings: TurfBooking[];
  isRegistered?: boolean;
  notes?: string;
}

function formatRelativeLastActive(bookings: TurfBooking[], todayDateStr: string): string {
  if (!bookings || bookings.length === 0) {
    return '🌱 Newly registered';
  }

  const sorted = [...bookings].sort((a, b) => {
    return `${b.dateStr} ${b.startTime}`.localeCompare(`${a.dateStr} ${a.startTime}`);
  });

  const now = new Date();
  const currentHour = now.getHours();

  const upcoming = sorted.find(b => {
    if (b.status === 'Cancelled' || b.status === 'Rejected') return false;
    if (b.dateStr > todayDateStr) return true;
    if (b.dateStr === todayDateStr && b.startHour >= currentHour) return true;
    return false;
  });

  if (upcoming) {
    if (upcoming.dateStr === todayDateStr) {
      return `📅 Today ${upcoming.startTime}`;
    }
    return `📅 Next: ${upcoming.dateStr}`;
  }

  const last = sorted[0];
  if (last.dateStr === todayDateStr) {
    return `🟢 Played today (${last.startTime})`;
  }

  const [ty, tm, td] = todayDateStr.split('-').map(Number);
  const [ly, lm, ld] = last.dateStr.split('-').map(Number);
  const diffDays = Math.round((new Date(ty, tm - 1, td).getTime() - new Date(ly, lm - 1, ld).getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    return `⚪ Played yesterday`;
  }
  if (diffDays > 1 && diffDays <= 7) {
    return `⚪ Played ${diffDays} days ago`;
  }
  return `⚪ Booked ${last.dateStr}`;
}

export function OwnerPortalDashboard({
  initialTab = 'dashboard',
  initialTurfSlug
}: {
  initialTab?: 'dashboard' | 'calendar' | 'players' | 'turfs' | 'analytics' | 'settings' | 'bookings' | 'earnings' | 'requests' | 'arenas';
  initialTurfSlug?: string;
}) {
  const normalizedInitial: 'dashboard' | 'calendar' | 'players' | 'turfs' | 'analytics' | 'settings' =
    initialTab === 'bookings' ? 'calendar' :
      initialTab === 'earnings' ? 'analytics' :
        initialTab === 'requests' ? 'players' :
          initialTab === 'arenas' ? 'turfs' : initialTab;

  const [portalViewMode, setPortalViewMode] = useState<'liquid-glass' | 'classic'>('liquid-glass');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('turf_portal_theme') as 'dark' | 'light' | null;
      if (saved) setTheme(saved);
    } catch {}
  }, []);

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('turf_portal_theme', nextTheme);
    } catch {}
  }

  const isLight = theme === 'light';
  const accentHex = isLight ? '#355A48' : '#2ec4b6';
  const coralHex = isLight ? '#F18C79' : '#e07a5f';
  const mutedHex = isLight ? '#78877C' : '#8ea89d';
  const softInkHex = isLight ? '#283B32' : '#ffffff';
  const successHex = isLight ? '#4E9A70' : '#38d9a9';

  // Owner Authentication State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authViewMode, setAuthViewMode] = useState<'profile' | 'form'>('profile');
  const [ownerSession, setOwnerSession] = useState<{
    uid?: string;
    name: string;
    email: string;
    phone: string;
    brand: string;
  } | null>({
    name: 'Lena / Bharath',
    email: 'bharath@turfarena.in',
    phone: '+91 98421 23456',
    brand: 'Madurai Arena Pro Hub'
  });
  const ownerSessionRef = React.useRef(ownerSession);
  ownerSessionRef.current = ownerSession;
  const [authEmailInput, setAuthEmailInput] = useState('');
  const [authPassInput, setAuthPassInput] = useState('');
  const [authNameInput, setAuthNameInput] = useState('');
  const [authPhoneInput, setAuthPhoneInput] = useState('');
  const [authBrandInput, setAuthBrandInput] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authErrorMsg, setAuthErrorMsg] = useState('');

  function scopeStateForOwner(
    state: TurfDatabaseState,
    session: { uid?: string; email: string } | null
  ): TurfDatabaseState {
    if (!session?.uid) return state;
    const uid = session.uid.trim();
    const email = session.email.trim().toLowerCase();
    const ownedTurfs = state.turfs.filter((t) => {
      const idMatch = Boolean(uid) && Boolean(t.ownerId) && t.ownerId === uid;
      const emailMatch =
        Boolean(email) &&
        Boolean(t.ownerEmail) &&
        t.ownerEmail!.trim().toLowerCase() === email;
      return idMatch || emailMatch;
    });
    const ownedIds = new Set(ownedTurfs.map((t) => t.id));
    return {
      turfs: ownedTurfs,
      leaves: state.leaves.filter((l) => ownedIds.has(l.turfId)),
      blockedSlots: state.blockedSlots.filter((b) => ownedIds.has(b.turfId)),
      bookings: state.bookings.filter((b) => ownedIds.has(b.turfId)),
      teams: (state.teams || []).filter(
        (t) => Boolean(t.preferredTurfId) && ownedIds.has(t.preferredTurfId || '')
      ),
    };
  }

  useEffect(() => {
    const unsubAuth = subscribeOwnerFirebaseAuth((session) => {
      if (session) {
        setOwnerSession(session);
        setSelectedTurfId('');
        void fetchDb(session);
      }
    });
    return () => unsubAuth();
  }, []);

  async function handleOwnerLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!authEmailInput.includes('@')) {
      setAuthErrorMsg('Please enter a valid owner email');
      return;
    }
    if (!authPassInput || authPassInput.length < 6) {
      setAuthErrorMsg('Password must be at least 6 characters');
      return;
    }
    const res = await ownerLoginFirebase(authEmailInput, authPassInput);
    if (res.ok && res.session) {
      setOwnerSession(res.session);
      setSelectedTurfId('');
      setDbState({ turfs: [], leaves: [], blockedSlots: [], bookings: [], teams: [] });
      setAuthViewMode('profile');
      setAuthModalOpen(false);
      setAuthErrorMsg('');
      void fetchDb(res.session);
      showToast(`✓ Signed in as ${res.session.name} (Firebase Live)`);
      return;
    }
    setAuthErrorMsg(res.error || 'Could not sign in with Firebase');
  }

  async function handleOwnerRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!authNameInput.trim()) {
      setAuthErrorMsg('Please enter your full name');
      return;
    }
    if (!authEmailInput.includes('@')) {
      setAuthErrorMsg('Please enter a valid email address');
      return;
    }
    if (authPhoneInput.length < 10) {
      setAuthErrorMsg('Please enter a valid 10-digit mobile number');
      return;
    }
    if (authPassInput.length < 6) {
      setAuthErrorMsg('Password must be at least 6 characters');
      return;
    }
    const res = await ownerRegisterFirebase({
      name: authNameInput,
      email: authEmailInput,
      phone: authPhoneInput,
      brand: authBrandInput,
      password: authPassInput,
    });
    if (res.ok && res.session) {
      setOwnerSession(res.session);
      setSelectedTurfId('');
      setDbState({ turfs: [], leaves: [], blockedSlots: [], bookings: [], teams: [] });
      setAuthViewMode('profile');
      setAuthModalOpen(false);
      setAuthErrorMsg('');
      void fetchDb(res.session);
      showToast(`🎉 Welcome, ${res.session.name}! Owner account synced on Firebase.`);
      return;
    }
    setAuthErrorMsg(res.error || 'Could not register owner on Firebase');
  }

  // Create Turf State
  const [createTurfModalOpen, setCreateTurfModalOpen] = useState(false);
  const [newTurfName, setNewTurfName] = useState('');
  const [newTurfSport, setNewTurfSport] = useState<'Football' | 'Cricket' | 'Badminton' | 'Tennis'>('Football');
  const [newTurfSubtitle, setNewTurfSubtitle] = useState('Tournament Ready · 7-a-Side Full Size');
  const [newTurfBadge, setNewTurfBadge] = useState('Verified Listing');
  const [newTurfSurfaceTag, setNewTurfSurfaceTag] = useState('High Performance All-Weather AstroTurf');
  const [newTurfCity, setNewTurfCity] = useState<'Madurai' | 'Bengaluru'>('Madurai');
  const [newTurfArea, setNewTurfArea] = useState('');
  const [newTurfDistanceKm, setNewTurfDistanceKm] = useState(1.8);
  const [newTurfDriveMins, setNewTurfDriveMins] = useState(6);
  const [newTurfParkingNote, setNewTurfParkingNote] = useState('Free Valet & Bike Stand');
  const [newTurfMapsUrl, setNewTurfMapsUrl] = useState('');
  const [newTurfRate, setNewTurfRate] = useState(1200);
  const [newTurfPeakRate, setNewTurfPeakRate] = useState(1400);
  const [newTurfDiscountOffer, setNewTurfDiscountOffer] = useState('15% OFF for morning matches');
  const [newTurfOpenHour, setNewTurfOpenHour] = useState(6);
  const [newTurfCloseHour, setNewTurfCloseHour] = useState(24);
  const [newTurfImage, setNewTurfImage] = useState('https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?q=80&w=1200&auto=format&fit=crop');
  const [newTurfDescription, setNewTurfDescription] = useState('Certified 5-a-side and 6-a-side dimensions, engineered using imported 55 mm diamond-shaped monofilament synthetic yarn with high-resilience SBR rubber pellets and silica sand layer.');
  const [newTurfDimensions, setNewTurfDimensions] = useState('130 × 85 ft');
  const [newTurfDimensionsSub, setNewTurfDimensionsSub] = useState('7v7 Full Tournament');
  const [newTurfPileHeight, setNewTurfPileHeight] = useState('55 mm');
  const [newTurfPileHeightSub, setNewTurfPileHeightSub] = useState('FIFA Quality Pro Yarn');
  const [newTurfLightingLux, setNewTurfLightingLux] = useState('600 Lux');
  const [newTurfLightingSub, setNewTurfLightingSub] = useState('Broadcast Grade LED');
  const [newTurfInfillCushion, setNewTurfInfillCushion] = useState('15 mm');
  const [newTurfInfillSub, setNewTurfInfillSub] = useState('Pro ShockPad Underlay');
  const [newTurfSupportedFormats, setNewTurfSupportedFormats] = useState('5-a-Side & 6-a-Side Football, Box Cricket with Net Ceiling, Athletic Conditioning & Agility Drills, Corporate Weekend Tournaments');
  const [newTurfManagerName, setNewTurfManagerName] = useState('Vikram (Director)');
  const [newTurfManagerResponse, setNewTurfManagerResponse] = useState('Replies within 4 mins');
  const [newTurfManagerPhone, setNewTurfManagerPhone] = useState('+91 98421 23456');
  const [newTurfAmenities, setNewTurfAmenities] = useState<string[]>([
    'Pro LED',
    'Lockers',
    'Physio Kit',
    'Valet Parking',
    'FIFA Balls',
    'Gallery',
  ]);
  const [createTurfError, setCreateTurfError] = useState('');

  async function handleCreateTurfSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newTurfName.trim()) {
      setCreateTurfError('Please enter a turf name');
      return;
    }
    if (!newTurfArea.trim()) {
      setCreateTurfError('Please enter location/area');
      return;
    }
    if (newTurfRate <= 0) {
      setCreateTurfError('Hourly price must be greater than ₹0');
      return;
    }

    const newId = `turf-${Date.now()}`;
    const newSlug = newTurfName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const mainImg =
      newTurfImage.trim() ||
      'https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?q=80&w=1200&auto=format&fit=crop';
    const parsedTags = newTurfSupportedFormats
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const createdTurf: Turf = {
      id: newId,
      name: newTurfName.trim(),
      slug: newSlug || newId,
      sport: newTurfSport,
      ...(ownerSession?.uid ? { ownerId: ownerSession.uid } : {}),
      ...(ownerSession?.email ? { ownerEmail: ownerSession.email } : {}),
      subtitle: newTurfSubtitle.trim() || `Tournament Ready · ${newTurfSport}`,
      badge: newTurfBadge.trim() || 'Verified Listing',
      surfaceTag: newTurfSurfaceTag.trim() || 'High Performance All-Weather AstroTurf',
      discountOffer: newTurfDiscountOffer.trim() || '15% OFF for morning matches',
      location: {
        address: `${newTurfArea.trim()}, ${newTurfCity}`,
        area: newTurfArea.trim(),
        city: newTurfCity,
        state: newTurfCity === 'Bengaluru' ? 'Karnataka' : 'Tamil Nadu',
        lat: newTurfCity === 'Bengaluru' ? 12.9716 : 9.9252,
        lng: newTurfCity === 'Bengaluru' ? 77.5946 : 78.1198,
        googleMapsUrl:
          newTurfMapsUrl.trim() ||
          `https://maps.google.com/?q=${encodeURIComponent(newTurfName.trim() + ' ' + newTurfArea.trim() + ' ' + newTurfCity)}`,
        distanceKm: Number(newTurfDistanceKm) || 1.8,
        driveMins: Number(newTurfDriveMins) || 6,
        parkingNote: newTurfParkingNote.trim() || 'Free Valet & Bike Stand',
      },
      description:
        newTurfDescription.trim() ||
        `${newTurfName.trim()} is a premium ${newTurfSport} arena situated in ${newTurfArea.trim()}, ${newTurfCity}.`,
      images: [mainImg],
      gallery: [
        { src: mainImg, alt: `${newTurfName.trim()} Main Pitch`, thumbLabel: 'Main Pitch' },
        { src: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80', alt: 'Aerial View', thumbLabel: 'Aerial' },
        { src: 'https://images.unsplash.com/photo-1518605368461-1ee7e3c6b532?auto=format&fit=crop&w=1200&q=80', alt: 'Dugout Area', thumbLabel: 'Dugout' },
        { src: 'https://images.unsplash.com/photo-1526232761682-d26e03ac148e?auto=format&fit=crop&w=1200&q=80', alt: 'Arena Entrance', thumbLabel: 'Entrance' },
      ],
      operatingHours: {
        openHour: newTurfOpenHour,
        closeHour: newTurfCloseHour,
      },
      defaultHourlyRate: newTurfRate,
      peakPricePerHour: Number(newTurfPeakRate) || Math.round(newTurfRate * 1.15),
      facilities: newTurfAmenities,
      tags: parsedTags.length > 0 ? parsedTags : [`${newTurfSport} Arena`, 'Floodlit Play'],
      specs: {
        dimensions: newTurfDimensions.trim() || '130 × 85 ft',
        dimensionsSub: newTurfDimensionsSub.trim() || '7v7 Full Tournament',
        pileHeight: newTurfPileHeight.trim() || '55 mm',
        pileHeightSub: newTurfPileHeightSub.trim() || 'FIFA Quality Pro Yarn',
        lightingLux: newTurfLightingLux.trim() || '600 Lux',
        lightingSub: newTurfLightingSub.trim() || 'Broadcast Grade LED',
        infillCushion: newTurfInfillCushion.trim() || '15 mm',
        infillSub: newTurfInfillSub.trim() || 'Pro ShockPad Underlay',
      },
      manager: {
        name: newTurfManagerName.trim() || 'Vikram (Director)',
        role: 'Director',
        responseTime: newTurfManagerResponse.trim() || 'Replies within 4 mins',
        phone: newTurfManagerPhone.trim() || '+91 98421 23456',
      },
      pricingRules:
        newTurfSport === 'Badminton' ||
        newTurfName.toLowerCase().includes('shuttle') ||
        newTurfName.toLowerCase().includes('settel')
          ? [
              {
                id: `rule-${Date.now()}-1`,
                durationHours: 1,
                membersCount: 4,
                priceRupees: newTurfRate,
              },
            ]
          : [],
    };

    setDbState(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        turfs: [createdTurf, ...prev.turfs],
      };
    });

    const result = await dispatchOwnerAction(
      'CREATE_TURF',
      {
        turf: createdTurf,
        ...(ownerSession?.uid ? { ownerId: ownerSession.uid } : {}),
        ...(ownerSession?.email ? { ownerEmail: ownerSession.email } : {}),
      },
      dbState
    );
    if (!result.success) {
      setCreateTurfError(result.error || 'Failed to sync turf to Firebase');
      return;
    }

    setSelectedTurfId(newId);
    setCreateTurfModalOpen(false);
    setCreateTurfError('');
    setToastMsg(`🎉 "${createdTurf.name}" created & synced live to Firebase!`);
  }
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar' | 'players' | 'turfs' | 'analytics' | 'settings'>(normalizedInitial);
  const [dbState, setDbState] = useState<TurfDatabaseState | null>(null);
  const [selectedTurfId, setSelectedTurfId] = useState<string>('turf-1');

  useEffect(() => {
    if (initialTurfSlug && dbState?.turfs) {
      const match = dbState.turfs.find(t => t.slug === initialTurfSlug || t.id === initialTurfSlug);
      if (match) setSelectedTurfId(match.id);
    }
  }, [initialTurfSlug, dbState]);
  const [toastMsg, setToastMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // 12-Month Real-Time Calendar State
  const next12Months = useMemo(() => getNext12Months(), []);
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(0);
  const currentMonth = next12Months[activeMonthIdx] || next12Months[0];

  // Default to today's date formatted as YYYY-MM-DD
  const todayStr = useMemo(() => formatDateStr(new Date()), []);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  // Modals
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveStartDay, setLeaveStartDay] = useState(25);
  const [leaveEndDay, setLeaveEndDay] = useState(26);
  const [customLeaveReason, setCustomLeaveReason] = useState('Ground Maintenance & Staff Leave');

  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [ruleDuration, setRuleDuration] = useState(1);
  const [ruleMembers, setRuleMembers] = useState(3);
  const [rulePrice, setRulePrice] = useState(200);

  const [editTurfModalOpen, setEditTurfModalOpen] = useState(false);
  const [turfNameInput, setTurfNameInput] = useState('');
  const [turfDescInput, setTurfDescInput] = useState('');
  const [turfAddressInput, setTurfAddressInput] = useState('');
  const [turfOpenHour, setTurfOpenHour] = useState(6);
  const [turfCloseHour, setTurfCloseHour] = useState(23);

  const [bookingFilter, setBookingFilter] = useState<'All' | 'Confirmed' | 'Pending' | 'Cancelled'>('All');
  const [newWalkinModalOpen, setNewWalkinModalOpen] = useState(false);
  const [walkinPlayer, setWalkinPlayer] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinStartHour, setWalkinStartHour] = useState(18);
  const [walkinDuration, setWalkinDuration] = useState(1);
  const [walkinMembers, setWalkinMembers] = useState(5);

  // Directory & Teams State (100% Dynamic)
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [playerTurfFilter, setPlayerTurfFilter] = useState<'all' | 'current'>('all');
  const [playerTierFilter, setPlayerTierFilter] = useState<'all' | 'vip' | 'regular'>('all');
  const [selectedTeamHistory, setSelectedTeamHistory] = useState<DynamicTeamPlayer | null>(null);

  // Register Team Modal State
  const [registerTeamModalOpen, setRegisterTeamModalOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newCaptainName, setNewCaptainName] = useState('');
  const [newCaptainPhone, setNewCaptainPhone] = useState('');
  const [newTeamSport, setNewTeamSport] = useState('Football');
  const [newTeamNotes, setNewTeamNotes] = useState('');

  // Interactive Chart Scrubber State (Drag & Move along curve)
  const [chartScrubX, setChartScrubX] = useState<number | null>(null);
  const [isChartScrubbing, setIsChartScrubbing] = useState(false);
  const chartSvgRef = useRef<SVGSVGElement>(null);

  const [mapFilter, setMapFilter] = useState<string>('All');

  // Notifications Popover State
  const [notifsOpen, setNotifsOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifsOpen(false);
      }
    }
    if (notifsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [notifsOpen]);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  }

  // Live Railway API + real-time Firestore subscription (shared across Web, Owner Web & Mobile)
  // with local /api/turf-sync + localStorage fallback when offline
  async function fetchDb(sessionOverride?: { uid?: string; email: string } | null) {
    const activeSession =
      sessionOverride !== undefined ? sessionOverride : ownerSessionRef.current;
    const railwayState = await fetchRailwayOwnerState(
      activeSession?.uid
        ? { ownerId: activeSession.uid, ownerEmail: activeSession.email }
        : undefined
    );
    if (railwayState && (railwayState.turfs.length > 0 || activeSession?.uid)) {
      const scoped = scopeStateForOwner(railwayState, activeSession);
      setDbState(scoped);
      try {
        localStorage.setItem('turf_owner_static_db', JSON.stringify(scoped));
      } catch {}
      return;
    }
    try {
      const res = await fetch('/api/turf-sync', {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.success && json.data) {
        const scoped = scopeStateForOwner(json.data, activeSession);
        setDbState((prev) => prev || scoped);
      }
    } catch {}
  }

  useEffect(() => {
    try {
      const cached = localStorage.getItem('turf_owner_static_db');
      if (cached) {
        const parsed = JSON.parse(cached) as TurfDatabaseState;
        if (parsed?.turfs?.length && !ownerSessionRef.current?.uid) {
          setDbState(parsed);
        }
      }
    } catch {}

    void fetchDb();

    const unsub = subscribeOwnerFirestoreState(
      (liveState) => {
        const activeSession = ownerSessionRef.current;
        if (liveState.turfs.length > 0 || liveState.bookings.length > 0 || activeSession?.uid) {
          const scoped = scopeStateForOwner(liveState, activeSession);
          setDbState(scoped);
          try {
            localStorage.setItem('turf_owner_static_db', JSON.stringify(scoped));
          } catch {}
        } else {
          void fetchDb(activeSession);
        }
      },
      () => {
        void fetchDb();
      }
    );
    return () => unsub();
  }, []);

  // Active turf object
  const activeTurf: Turf = useMemo(() => {
    if (!dbState?.turfs?.length) {
      if (ownerSession?.uid) {
        return {
          id: '',
          slug: '',
          name: 'No Turf Created Yet',
          sport: 'Football',
          ownerId: ownerSession.uid,
          ownerEmail: ownerSession.email,
          location: {
            address: 'Create your first turf arena',
            area: '',
            city: '',
            state: 'Tamil Nadu',
            lat: 9.9252,
            lng: 78.1198,
            googleMapsUrl: ''
          },
          description: 'No turfs added under your owner account yet.',
          images: ['/images/arena.jpg'],
          operatingHours: { openHour: 6, closeHour: 23 },
          defaultHourlyRate: 0,
          facilities: [],
          pricingRules: []
        };
      }
      return {
        id: 'turf-1',
        slug: 'madurai-arena-pro',
        name: 'Madurai Arena Pro FIFA Pitch',
        sport: 'Football',
        location: {
          address: 'KK Nagar Main Road',
          area: 'KK Nagar',
          city: 'Madurai',
          state: 'Tamil Nadu',
          lat: 9.9252,
          lng: 78.1198,
          googleMapsUrl: 'https://maps.google.com/?q=9.9252,78.1198'
        },
        description: 'Official 7-a-side & 5-a-side FIFA approved shock-absorbing turf with German floodlights.',
        images: ['/images/arena.jpg'],
        operatingHours: { openHour: 6, closeHour: 23 },
        defaultHourlyRate: 1200,
        facilities: ['Floodlights', 'FIFA Grade Synthetic Turf', 'Dressing Rooms', 'Water Station', 'Parking'],
        pricingRules: [
          { id: 'pr-1', durationHours: 1, membersCount: 3, priceRupees: 200 },
          { id: 'pr-2', durationHours: 1, membersCount: 5, priceRupees: 500 },
          { id: 'pr-3', durationHours: 2, membersCount: 5, priceRupees: 1000 }
        ]
      };
    }
    return dbState.turfs.find(t => t.id === selectedTurfId) || dbState.turfs[0];
  }, [dbState, selectedTurfId, ownerSession]);

  // Sync edit turf inputs when active turf changes
  useEffect(() => {
    if (activeTurf) {
      setTurfNameInput(activeTurf.name);
      setTurfDescInput(activeTurf.description);
      setTurfAddressInput(activeTurf.location.address);
      setTurfOpenHour(activeTurf.operatingHours.openHour);
      setTurfCloseHour(activeTurf.operatingHours.closeHour);
    }
  }, [activeTurf]);

  const turfsList = useMemo<Turf[]>(() => {
    if (dbState?.turfs?.length) return dbState.turfs;
    return ownerSession?.uid ? [] : [activeTurf];
  }, [dbState?.turfs, activeTurf, ownerSession]);

  const activeTurfIndex = useMemo(() => {
    const idx = turfsList.findIndex(t => t.id === activeTurf.id);
    return idx >= 0 ? idx : 0;
  }, [turfsList, activeTurf.id]);

  // Live real-time clock
  const [currentTime, setCurrentTime] = useState<string>('');
  useEffect(() => {
    function updateClock() {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }));
    }
    updateClock();
    const interval = setInterval(updateClock, 30000);
    return () => clearInterval(interval);
  }, []);

  // Today's dynamic occupancy gauge
  const todayOccupancy = useMemo(() => {
    const is24H = activeTurf.operatingHours.openHour === 0 && (activeTurf.operatingHours.closeHour === 24 || activeTurf.operatingHours.closeHour === 0);
    const totalOperatingHours = is24H ? 24 : Math.max(1, activeTurf.operatingHours.closeHour - activeTurf.operatingHours.openHour);
    const turfBookings = (dbState?.bookings || []).filter(
      b => b.turfId === activeTurf.id && b.dateStr === selectedDateStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
    );
    const bookedHours = turfBookings.reduce((sum, b) => sum + b.durationHours, 0);
    const pct = Math.min(100, Math.round((bookedHours / totalOperatingHours) * 100));

    const lastBooking = turfBookings[turfBookings.length - 1];
    const lastNotice = lastBooking
      ? `Latest: ${lastBooking.customerName.split(' ')[0]} (${lastBooking.durationHours}h)`
      : 'All slots open today';

    return {
      bookedHours,
      totalOperatingHours,
      pct,
      statusLabel: pct >= 80 ? 'Peak Rush' : pct >= 40 ? 'Moderate' : pct > 0 ? 'Active Slots' : 'Available',
      lastNotice
    };
  }, [dbState?.bookings, activeTurf, selectedDateStr]);

  // Dynamic turf pins on aerial pitch
  const allTurfPins = useMemo<TurfMapPin[]>(() => {
    return turfsList.map((t, idx) => {
      const coords = PIN_COORDINATES[idx % PIN_COORDINATES.length];
      const todayBookings = (dbState?.bookings || []).filter(
        b => b.turfId === t.id && b.dateStr === selectedDateStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
      );
      const isSelected = t.id === activeTurf.id;
      const shortName = t.name.split(' ')[0] || t.name;
      const label = isSelected
        ? `${shortName} · ₹${t.defaultHourlyRate}/hr`
        : todayBookings.length > 0
          ? `${shortName} · ${todayBookings.length} Booked`
          : `${shortName} · ₹${t.defaultHourlyRate}/hr`;

      return {
        id: t.id,
        name: t.name,
        label,
        sport: t.sport,
        rateText: `₹${t.defaultHourlyRate}/hr`,
        status: isSelected ? 'active' : (todayBookings.length > 0 ? 'booked' : 'available'),
        xPercent: coords.xPercent,
        yPercent: coords.yPercent,
        rating: '4.95',
        specs: `${t.sport} · ${t.location.area}`,
        image: t.images[0] || '/images/arena.jpg',
        todayBookingsCount: todayBookings.length,
        turf: t
      };
    });
  }, [turfsList, dbState?.bookings, activeTurf.id, selectedDateStr]);

  const availableSports = useMemo(() => {
    const sports = Array.from(new Set(turfsList.map(t => t.sport)));
    return ['All', ...sports];
  }, [turfsList]);

  const displayedTurfPins = useMemo(() => {
    if (mapFilter === 'All') return allTurfPins;
    return allTurfPins.filter(p => p.sport.toLowerCase() === mapFilter.toLowerCase());
  }, [allTurfPins, mapFilter]);

  const activePin = useMemo(() => {
    return allTurfPins.find(p => p.id === activeTurf.id) || allTurfPins[0] || {
      xPercent: 34,
      yPercent: 64
    };
  }, [allTurfPins, activeTurf.id]);

  // Dynamic 7-day timeline window around selectedDateStr
  const timelineDays = useMemo(() => {
    const base = new Date(selectedDateStr + 'T12:00:00');
    const days = [];
    const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    for (let offset = -2; offset <= 4; offset++) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      const dateStr = formatDateStr(d);
      days.push({
        dateStr,
        dayName: dayNames[d.getDay()],
        dayNum: d.getDate(),
        isCurrentDay: dateStr === todayStr,
        isSelected: dateStr === selectedDateStr
      });
    }
    return days;
  }, [selectedDateStr, todayStr]);

  function handleShiftTimeline(daysOffset: number) {
    const base = new Date(selectedDateStr + 'T12:00:00');
    base.setDate(base.getDate() + daysOffset);
    setSelectedDateStr(formatDateStr(base));
  }

  function getSportIcon(sport: string) {
    const s = (sport || '').toLowerCase();
    if (s.includes('cricket')) return '🏏';
    if (s.includes('badminton')) return '🏸';
    if (s.includes('tennis')) return '🎾';
    return '⚽';
  }

  const [timelineMode, setTimelineMode] = useState<'hourly' | 'week'>('hourly');
  const [timeWindowFilter, setTimeWindowFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'overnight'>('all');

  const visibleHours = useMemo(() => {
    switch (timeWindowFilter) {
      case 'morning':
        return [6, 7, 8, 9, 10, 11]; // 6 AM - 12 PM
      case 'afternoon':
        return [12, 13, 14, 15, 16]; // 12 PM - 5 PM
      case 'evening':
        return [17, 18, 19, 20, 21, 22, 23]; // 5 PM - 12 AM Midnight
      case 'overnight':
        return [0, 1, 2, 3, 4, 5]; // 12 AM - 6 AM
      case 'all':
      default:
        return Array.from({ length: 24 }, (_, i) => i); // 0 to 23 (All 24 Hours)
    }
  }, [timeWindowFilter]);

  function isHourInOperatingHours(turf: Turf, h: number): boolean {
    const { openHour, closeHour } = turf.operatingHours;
    if (openHour === 0 && (closeHour === 24 || closeHour === 0)) return true; // 24 hours open
    if (closeHour >= openHour) {
      return h >= openHour && h < closeHour;
    } else {
      // Crosses midnight, e.g. 18 to 6
      return h >= openHour || h < closeHour;
    }
  }

  type HourlyTimelineBlock =
    | { type: 'booking'; booking: TurfBooking; startHour: number; duration: number; isPast: boolean }
    | { type: 'blocked'; startHour: number; duration: number; reason: string }
    | { type: 'available'; startHour: number; duration: number }
    | { type: 'past'; startHour: number; duration: number }
    | { type: 'closed'; startHour: number; duration: number };

  function getTurfDayTimelineBlocks(
    turf: Turf,
    dateStr: string,
    hours: number[]
  ): HourlyTimelineBlock[] {
    const isLeave = (dbState?.leaves || []).some(l => l.turfId === turf.id && l.dateStr === dateStr);
    if (isLeave) {
      return [{ type: 'blocked', startHour: hours[0] ?? 0, duration: hours.length, reason: 'Ground Closed / Leave' }];
    }

    const turfBookings = (dbState?.bookings || []).filter(
      b => b.turfId === turf.id && b.dateStr === dateStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
    );
    const blockedSlots = (dbState?.blockedSlots || []).filter(s => s.turfId === turf.id && s.dateStr === dateStr);

    const blocks: HourlyTimelineBlock[] = [];
    let i = 0;

    while (i < hours.length) {
      const h = hours[i];

      // Check if turf is closed at this hour
      if (!isHourInOperatingHours(turf, h)) {
        blocks.push({ type: 'closed', startHour: h, duration: 1 });
        i += 1;
        continue;
      }

      // Check if a booking starts at this hour or is ongoing
      const booking = turfBookings.find(b => b.startHour === h || (i === 0 && h > b.startHour && h < b.endHour));
      if (booking) {
        let dur = 0;
        for (let j = i; j < hours.length; j++) {
          if (hours[j] < booking.endHour) {
            dur += 1;
          } else {
            break;
          }
        }
        dur = Math.max(1, dur);
        const isPastBooking = isSlotInPast(dateStr, booking.endHour - 1);
        blocks.push({ type: 'booking', booking, startHour: h, duration: dur, isPast: isPastBooking });
        i += dur;
        continue;
      }

      const blocked = blockedSlots.find(s => s.hour === h);
      if (blocked) {
        blocks.push({ type: 'blocked', startHour: h, duration: 1, reason: blocked.reason || 'Maintenance' });
        i += 1;
        continue;
      }

      // Past slot check (cannot be booked)
      if (isSlotInPast(dateStr, h)) {
        blocks.push({ type: 'past', startHour: h, duration: 1 });
        i += 1;
        continue;
      }

      blocks.push({ type: 'available', startHour: h, duration: 1 });
      i += 1;
    }

    return blocks;
  }

  // Dynamic registered teams & captains - 100% database driven
  const dynamicPlayers = useMemo<DynamicTeamPlayer[]>(() => {
    const map = new Map<string, DynamicTeamPlayer>();

    // 1. Seed from registered teams in dbState
    (dbState?.teams || []).forEach(t => {
      const key = t.captain.toLowerCase().trim();
      map.set(key, {
        id: t.id,
        name: t.name,
        captain: t.captain,
        phone: t.phone,
        sport: t.sport || 'Football',
        tier: t.tier || 'REGULAR',
        avatarBg: t.avatarBg || (t.sport === 'Cricket' ? '#e07a5f' : t.sport === 'Badminton' ? '#38d9a9' : '#2ec4b6'),
        matchesPlayed: 0,
        totalSpentNum: 0,
        totalSpent: '₹0',
        lastActive: '🌱 Newly registered',
        turfs: t.preferredTurfId ? [t.preferredTurfId] : [],
        bookings: [],
        isRegistered: true,
        notes: t.notes
      });
    });

    // 2. Aggregate all real bookings
    (dbState?.bookings || []).forEach(b => {
      if (b.status === 'Cancelled' || b.status === 'Rejected') return;
      const capName = (b.customerName || '').trim();
      if (!capName) return;

      const key = capName.toLowerCase();
      let player = map.get(key);

      // Also try matching by phone if key wasn't found
      if (!player && b.customerPhone) {
        const cleanPhone = b.customerPhone.replace(/\D/g, '');
        for (const p of map.values()) {
          if (p.phone && p.phone.replace(/\D/g, '') === cleanPhone) {
            player = p;
            break;
          }
        }
      }

      if (!player) {
        const defaultSport = activeTurf.sport || 'Football';
        player = {
          id: `pl-${b.id}`,
          name: (b.customerTeam && b.customerTeam !== 'Walk-in Squad' && b.customerTeam !== 'Player Squad')
            ? b.customerTeam
            : `${capName} XI`,
          captain: capName,
          phone: b.customerPhone,
          sport: defaultSport,
          tier: 'REGULAR',
          avatarBg: defaultSport === 'Cricket' ? '#e07a5f' : defaultSport === 'Badminton' ? '#38d9a9' : '#2ec4b6',
          matchesPlayed: 0,
          totalSpentNum: 0,
          totalSpent: '₹0',
          lastActive: '🌱 Newly registered',
          turfs: [],
          bookings: [],
          isRegistered: false
        };
        map.set(key, player);
      }

      player.matchesPlayed += 1;
      player.totalSpentNum += b.totalPriceRupees;
      player.bookings.push(b);
      if (b.turfName && !player.turfs.includes(b.turfName)) {
        player.turfs.push(b.turfName);
      }
    });

    // 3. Finalize tier, spent formatting, and relative last active
    return Array.from(map.values()).map(p => {
      let calculatedTier = p.tier;
      if (p.matchesPlayed >= 4 || p.totalSpentNum >= 4000) {
        calculatedTier = 'VIP MEMBER';
      } else if (p.matchesPlayed >= 2 || p.totalSpentNum >= 2000) {
        calculatedTier = 'PRO CAPTAIN';
      } else if (p.matchesPlayed >= 1) {
        calculatedTier = 'REGULAR';
      } else {
        calculatedTier = 'NEW SQUAD';
      }

      return {
        ...p,
        tier: calculatedTier,
        totalSpent: `₹${p.totalSpentNum.toLocaleString('en-IN')}`,
        lastActive: formatRelativeLastActive(p.bookings, todayStr)
      };
    }).sort((a, b) => b.matchesPlayed - a.matchesPlayed || b.totalSpentNum - a.totalSpentNum);
  }, [dbState?.teams, dbState?.bookings, todayStr, activeTurf.sport]);

  const filteredPlayers = useMemo(() => {
    return dynamicPlayers.filter(p => {
      if (playerSearchQuery.trim()) {
        const q = playerSearchQuery.toLowerCase();
        const matchName = p.name.toLowerCase().includes(q);
        const matchCap = p.captain.toLowerCase().includes(q);
        const matchPhone = p.phone.toLowerCase().includes(q);
        if (!matchName && !matchCap && !matchPhone) return false;
      }

      if (playerTurfFilter === 'current') {
        const hasTurf = p.turfs.some(t =>
          t.toLowerCase().includes(activeTurf.name.toLowerCase()) ||
          activeTurf.name.toLowerCase().includes(t.toLowerCase()) ||
          t === activeTurf.id
        );
        if (!hasTurf && p.turfs.length > 0) return false;
      }

      if (playerTierFilter === 'vip') {
        if (!p.tier.includes('VIP') && !p.tier.includes('PRO')) return false;
      } else if (playerTierFilter === 'regular') {
        if (p.tier.includes('VIP') || p.tier.includes('PRO')) return false;
      }

      return true;
    });
  }, [dynamicPlayers, playerSearchQuery, playerTurfFilter, playerTierFilter, activeTurf.name, activeTurf.id]);

  // Dynamic Revenue & Financial Trend for active turf in selected month
  const revenueWidgetData = useMemo(() => {
    const currentMonthPrefix = `${currentMonth.year}-${String(currentMonth.monthIndex + 1).padStart(2, '0')}`;
    const monthBookings = (dbState?.bookings || []).filter(b => {
      const matchTurf = b.turfId === activeTurf.id;
      const matchMonth = b.dateStr.startsWith(currentMonthPrefix);
      const notCancelled = b.status !== 'Cancelled' && b.status !== 'Rejected';
      return matchTurf && matchMonth && notCancelled;
    });

    const totalRevenue = monthBookings.reduce((sum, b) => sum + b.totalPriceRupees, 0);
    const totalMatches = monthBookings.length;
    const avgPerMatch = totalMatches > 0 ? Math.round(totalRevenue / totalMatches) : activeTurf.defaultHourlyRate;

    // Weekly breakdown
    let w1 = 0, w2 = 0, w3 = 0, w4 = 0;
    let w1Count = 0, w2Count = 0, w3Count = 0, w4Count = 0;

    monthBookings.forEach(b => {
      const day = parseInt(b.dateStr.split('-')[2], 10);
      if (day <= 7) {
        w1 += b.totalPriceRupees;
        w1Count += 1;
      } else if (day <= 14) {
        w2 += b.totalPriceRupees;
        w2Count += 1;
      } else if (day <= 21) {
        w3 += b.totalPriceRupees;
        w3Count += 1;
      } else {
        w4 += b.totalPriceRupees;
        w4Count += 1;
      }
    });

    // All turfs total for context
    const allTurfsMonthRevenue = (dbState?.bookings || [])
      .filter(b => b.dateStr.startsWith(currentMonthPrefix) && b.status !== 'Cancelled' && b.status !== 'Rejected')
      .reduce((sum, b) => sum + b.totalPriceRupees, 0);

    const venueSharePct = allTurfsMonthRevenue > 0 ? Math.round((totalRevenue / allTurfsMonthRevenue) * 100) : 100;

    // SVG coordinates for W1 (x:20), W2 (x:100), W3 (x:180), W4 (x:260), End (x:310)
    // Normalized Y range: from 20 (high peak) to 95 (baseline)
    const maxVal = Math.max(w1, w2, w3, w4, 2500);
    const getY = (val: number) => Math.round(95 - (val / maxVal) * 75);

    const y1 = getY(w1);
    const y2 = getY(w2);
    const y3 = getY(w3);
    const y4 = getY(w4);
    const yEnd = Math.round(Math.min(105, y4 + 18));

    const curvePath = `M 20 ${y1} C 60 ${y1}, 60 ${y2}, 100 ${y2} C 140 ${y2}, 140 ${y3}, 180 ${y3} C 220 ${y3}, 220 ${y4}, 260 ${y4} Q 285 ${y4}, 310 ${yEnd}`;
    const areaPath = `M 20 ${y1} C 60 ${y1}, 60 ${y2}, 100 ${y2} C 140 ${y2}, 140 ${y3}, 180 ${y3} C 220 ${y3}, 220 ${y4}, 260 ${y4} Q 285 ${y4}, 310 ${yEnd} L 310 120 L 20 120 Z`;

    const weeks = [
      { id: 'W1', label: 'W1 (1–7)', amount: w1, count: w1Count, x: 20, y: y1 },
      { id: 'W2', label: 'W2 (8–14)', amount: w2, count: w2Count, x: 100, y: y2 },
      { id: 'W3', label: 'W3 (15–21)', amount: w3, count: w3Count, x: 180, y: y3 },
      { id: 'W4', label: 'W4 (22+)', amount: w4, count: w4Count, x: 260, y: y4 }
    ];

    const pts = [
      { x: 20, y: y1, amount: w1, label: 'W1', fullLabel: 'Week 1 (Nov 1–7)', count: w1Count },
      { x: 100, y: y2, amount: w2, label: 'W2', fullLabel: 'Week 2 (Nov 8–14)', count: w2Count },
      { x: 180, y: y3, amount: w3, label: 'W3', fullLabel: 'Week 3 (Nov 15–21)', count: w3Count },
      { x: 260, y: y4, amount: w4, label: 'W4', fullLabel: 'Week 4 (Nov 22+)', count: w4Count },
      { x: 310, y: yEnd, amount: w4, label: 'W4', fullLabel: 'Week 4 (Nov 22+)', count: w4Count }
    ];

    const peakWeek = [...weeks].sort((a, b) => b.amount - a.amount)[0];

    return {
      totalRevenue,
      totalMatches,
      avgPerMatch,
      allTurfsMonthRevenue,
      venueSharePct,
      weeks,
      pts,
      peakWeek,
      curvePath,
      areaPath
    };
  }, [dbState?.bookings, activeTurf.id, activeTurf.defaultHourlyRate, currentMonth.year, currentMonth.monthIndex]);

  // Active Scrubbing Point on the curve (user can drag/move across x)
  const activeScrubPoint = useMemo(() => {
    const pts = revenueWidgetData.pts;
    const targetX = chartScrubX !== null ? chartScrubX : revenueWidgetData.peakWeek.x;
    const [p1, p2, p3, p4, pEnd] = pts;

    let y = p1.y, amount = p1.amount, label = p1.label, fullLabel = p1.fullLabel, count = p1.count;
    if (targetX <= 20) {
      y = p1.y;
      amount = p1.amount;
      label = p1.label;
      fullLabel = p1.fullLabel;
      count = p1.count;
    } else if (targetX <= 100) {
      const t = (targetX - 20) / 80;
      const s = t * t * (3 - 2 * t);
      y = p1.y + (p2.y - p1.y) * s;
      amount = Math.round(p1.amount + (p2.amount - p1.amount) * t);
      label = t < 0.5 ? p1.label : p2.label;
      fullLabel = t < 0.5 ? p1.fullLabel : p2.fullLabel;
      count = t < 0.5 ? p1.count : p2.count;
    } else if (targetX <= 180) {
      const t = (targetX - 100) / 80;
      const s = t * t * (3 - 2 * t);
      y = p2.y + (p3.y - p2.y) * s;
      amount = Math.round(p2.amount + (p3.amount - p2.amount) * t);
      label = t < 0.5 ? p2.label : p3.label;
      fullLabel = t < 0.5 ? p2.fullLabel : p3.fullLabel;
      count = t < 0.5 ? p2.count : p3.count;
    } else if (targetX <= 260) {
      const t = (targetX - 180) / 80;
      const s = t * t * (3 - 2 * t);
      y = p3.y + (p4.y - p3.y) * s;
      amount = Math.round(p3.amount + (p4.amount - p3.amount) * t);
      label = t < 0.5 ? p3.label : p4.label;
      fullLabel = t < 0.5 ? p3.fullLabel : p4.fullLabel;
      count = t < 0.5 ? p3.count : p4.count;
    } else {
      const t = (targetX - 260) / 50;
      const s = t * t * (3 - 2 * t);
      y = p4.y + (pEnd.y - p4.y) * s;
      amount = p4.amount;
      label = p4.label;
      fullLabel = p4.fullLabel;
      count = p4.count;
    }

    return {
      x: targetX,
      y: Math.round(y),
      amount,
      label,
      fullLabel,
      count
    };
  }, [chartScrubX, revenueWidgetData]);

  function handleChartPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!chartSvgRef.current) return;
    const rect = chartSvgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 320;
    const clampedX = Math.max(20, Math.min(310, Math.round(relX)));
    setChartScrubX(clampedX);
  }

  function handleChartPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    setIsChartScrubbing(true);
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {}
    handleChartPointerMove(e);
  }

  function handleChartPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    setIsChartScrubbing(false);
  }

  // Dynamic Turf Operations Hub data
  const turfOpsHubData = useMemo(() => {
    const now = new Date();
    const currentHour = now.getHours();
    const isOpenHours = isHourInOperatingHours(activeTurf, currentHour);
    const isTodayLeave = (dbState?.leaves || []).some(
      l => l.turfId === activeTurf.id && l.dateStr === todayStr
    );

    const todayBookings = (dbState?.bookings || []).filter(
      b => b.turfId === activeTurf.id && b.dateStr === todayStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
    ).sort((a, b) => a.startHour - b.startHour);

    const todayRevenue = todayBookings.reduce((sum, b) => sum + b.totalPriceRupees, 0);
    const todayHours = todayBookings.reduce((sum, b) => sum + b.durationHours, 0);

    // Next upcoming booking today
    const nextBooking = todayBookings.find(b => b.startHour >= currentHour);

    let statusText = 'Live & Ready';
    let statusClass = 'status-open';
    if (isTodayLeave) {
      statusText = 'Turf On Leave';
      statusClass = 'status-leave';
    } else if (!isOpenHours) {
      statusText = `Closed · Opens ${formatHour(activeTurf.operatingHours.openHour)}`;
      statusClass = 'status-closed';
    }

    return {
      now,
      currentHour,
      isOpenHours,
      isTodayLeave,
      todayBookings,
      todayRevenue,
      todayHours,
      nextBooking,
      statusText,
      statusClass
    };
  }, [activeTurf, dbState?.bookings, dbState?.leaves, todayStr]);

  const notificationsList = useMemo(() => {
    const list: Array<{
      id: string;
      icon: string;
      title: string;
      desc: string;
      time: string;
      targetTab: 'dashboard' | 'calendar' | 'players' | 'turfs' | 'analytics' | 'settings';
    }> = [];

    // Real-time bookings from dbState
    if (dbState?.bookings && dbState.bookings.length > 0) {
      const recent = dbState.bookings.slice(0, 3);
      recent.forEach((b) => {
        list.push({
          id: `book-${b.id}`,
          icon: '⚽',
          title: `Match: ${b.customerName}`,
          desc: `${b.turfName || activeTurf.name} · ${b.dateStr} (${formatTimeRange(b.startHour, b.durationHours)}) · ₹${b.totalPriceRupees}`,
          time: '10m ago',
          targetTab: 'calendar'
        });
      });
    } else {
      list.push({
        id: 'book-sample-1',
        icon: '⚽',
        title: 'Match Reserved: Karthik Raja',
        desc: `${activeTurf.name} · Today 06:00 PM – 08:00 PM · ₹2,400`,
        time: '15m ago',
        targetTab: 'calendar'
      });
    }

    list.push({
      id: 'sync-status',
      icon: '🌐',
      title: 'Real-Time Sync Active',
      desc: 'Owner Panel (3001) is synchronized live with User Discovery (3000).',
      time: 'Live',
      targetTab: 'dashboard'
    });

    list.push({
      id: 'hours-alert',
      icon: '⏰',
      title: `${activeTurf.name} Timings`,
      desc: `Open hours: ${formatHour(activeTurf.operatingHours.openHour)} to ${formatHour(activeTurf.operatingHours.closeHour)}.`,
      time: 'Today',
      targetTab: 'turfs'
    });

    list.push({
      id: 'leave-info',
      icon: '🏖️',
      title: 'Holiday Schedule Ready',
      desc: 'Dec 25 marked as holiday for venue maintenance.',
      time: 'Upcoming',
      targetTab: 'calendar'
    });

    return list;
  }, [dbState?.bookings, activeTurf]);

  const unreadCount = useMemo(() => {
    return notificationsList.filter(n => !readNotifIds.includes(n.id)).length;
  }, [notificationsList, readNotifIds]);

  // Days in selected calendar month
  const daysInCurrentMonth = useMemo(() => {
    const daysInMonth = new Date(currentMonth.year, currentMonth.monthIndex + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [currentMonth]);

  // First day offset (0 = Monday, 6 = Sunday)
  const firstWeekdayOffset = useMemo(() => {
    const firstDay = new Date(currentMonth.year, currentMonth.monthIndex, 1).getDay();
    // JS getDay(): 0 is Sunday, 1 is Monday ... 6 is Saturday
    // Convert to Monday=0, Sunday=6
    return firstDay === 0 ? 6 : firstDay - 1;
  }, [currentMonth]);

  // Check if current selected date is marked as Leave
  const isSelectedDateLeave = useMemo(() => {
    return (dbState?.leaves || []).some(
      l => l.turfId === activeTurf.id && l.dateStr === selectedDateStr
    );
  }, [dbState, activeTurf.id, selectedDateStr]);

  const selectedDateLeaveReason = useMemo(() => {
    const l = (dbState?.leaves || []).find(
      x => x.turfId === activeTurf.id && x.dateStr === selectedDateStr
    );
    return l?.reason || 'Turf Closed / Owner Leave';
  }, [dbState, activeTurf.id, selectedDateStr]);

  // Selected date active bookings for active turf
  const activeTurfSelectedBookings = useMemo(() => {
    return (dbState?.bookings || []).filter(
      b => b.turfId === activeTurf.id && b.dateStr === selectedDateStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
    );
  }, [dbState?.bookings, activeTurf.id, selectedDateStr]);

  // Tab switcher
  function handleTabChange(tab: 'dashboard' | 'calendar' | 'players' | 'turfs' | 'analytics' | 'settings') {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Toggle single slot maintenance / block
  async function handleToggleSlot(hour: number) {
    const data = await dispatchOwnerAction(
      'TOGGLE_SLOT_BLOCK',
      {
        turfId: activeTurf.id,
        dateStr: selectedDateStr,
        hour,
        reason: 'Turf Maintenance / Slot Off',
      },
      dbState
    );
    if (data.success) {
      showToast(`✓ Updated slot ${formatHour(hour)} for ${activeTurf.name}`);
    } else {
      showToast(`❌ ${data.error || 'Error updating slot'}`);
    }
  }

  // Toggle entire day leave
  async function handleToggleDayLeave() {
    const newLeave = !isSelectedDateLeave;
    const data = await dispatchOwnerAction(
      'SET_LEAVE',
      {
        turfId: activeTurf.id,
        dateStr: selectedDateStr,
        isLeave: newLeave,
        reason: 'Turf Closed / Owner Leave',
      },
      dbState
    );
    if (data.success) {
      showToast(newLeave ? `🏖️ Marked ${selectedDateStr} as Leave!` : `✓ Re-opened ${selectedDateStr} for matches!`);
    } else {
      showToast(`❌ ${data.error || 'Error setting leave'}`);
    }
  }

  // Apply leave range
  async function handleApplyLeaveRange(e: React.FormEvent) {
    e.preventDefault();
    const start = Math.min(leaveStartDay, leaveEndDay);
    const end = Math.max(leaveStartDay, leaveEndDay);

    for (let d = start; d <= end; d++) {
      const dateStr = `${currentMonth.year}-${String(currentMonth.monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      await dispatchOwnerAction(
        'SET_LEAVE',
        {
          turfId: activeTurf.id,
          dateStr,
          isLeave: true,
          reason: customLeaveReason,
        },
        dbState
      );
    }

    setLeaveModalOpen(false);
    showToast(`✓ Applied leave from day ${start} to ${end} (${customLeaveReason})`);
  }

  // Add pricing rule
  async function handleAddPricingRule(e: React.FormEvent) {
    e.preventDefault();
    const data = await dispatchOwnerAction(
      'ADD_PRICING_RULE',
      {
        turfId: activeTurf.id,
        durationHours: ruleDuration,
        membersCount: ruleMembers,
        priceRupees: rulePrice,
      },
      dbState
    );
    if (data.success) {
      showToast(`✓ Added pricing rule: ${ruleDuration}h, ${ruleMembers} players = ₹${rulePrice}`);
      setPricingModalOpen(false);
    } else {
      showToast(`❌ ${data.error || 'Error adding pricing rule'}`);
    }
  }

  // Delete pricing rule
  async function handleDeletePricingRule(ruleId: string) {
    const data = await dispatchOwnerAction(
      'DELETE_PRICING_RULE',
      { turfId: activeTurf.id, ruleId },
      dbState
    );
    if (data.success) {
      showToast('✓ Deleted pricing rule');
    } else {
      showToast(`❌ ${data.error || 'Error deleting pricing rule'}`);
    }
  }

  // Update turf details
  async function handleSaveTurfDetails(e: React.FormEvent) {
    e.preventDefault();
    const data = await dispatchOwnerAction(
      'UPDATE_TURF',
      {
        turfId: activeTurf.id,
        updates: {
          name: turfNameInput,
          description: turfDescInput,
          location: {
            ...activeTurf.location,
            address: turfAddressInput,
          },
          operatingHours: {
            openHour: Number(turfOpenHour),
            closeHour: Number(turfCloseHour),
          },
        },
      },
      dbState
    );
    if (data.success) {
      showToast(`✓ Updated details for ${turfNameInput}`);
      setEditTurfModalOpen(false);
    } else {
      showToast(`❌ ${data.error || 'Error updating turf'}`);
    }
  }

  // Update booking status
  async function handleUpdateBookingStatus(bookingId: string, status: 'Confirmed' | 'Rejected' | 'Cancelled') {
    const data = await dispatchOwnerAction(
      'UPDATE_BOOKING_STATUS',
      { bookingId, status },
      dbState
    );
    if (data.success) {
      showToast(`✓ Booking ${bookingId} marked as ${status}`);
    } else {
      showToast(`❌ ${data.error || 'Error updating booking'}`);
    }
  }

  function openNewBookingModal(hourPrefill?: number) {
    if (isDateInPast(selectedDateStr)) {
      showToast('⚠️ Switched to today because past dates cannot be booked.');
      setSelectedDateStr(todayStr);
    }
    if (hourPrefill !== undefined && !isSlotInPast(selectedDateStr, hourPrefill)) {
      setWalkinStartHour(hourPrefill);
    } else {
      const nowHour = new Date().getHours();
      let found = -1;
      for (let h = nowHour + 1; h < 24; h++) {
        if (isHourInOperatingHours(activeTurf, h) && !isSlotInPast(selectedDateStr, h)) {
          found = h;
          break;
        }
      }
      setWalkinStartHour(found !== -1 ? found : activeTurf.operatingHours.openHour);
    }
    setNewWalkinModalOpen(true);
  }

  // Submit quick walk-in booking by owner
  async function handleCreateWalkinBooking(e: React.FormEvent) {
    e.preventDefault();
    if (isDateInPast(selectedDateStr)) {
      showToast('❌ Cannot create bookings for past dates. Please select today or an upcoming date.');
      return;
    }
    if (isSlotInPast(selectedDateStr, walkinStartHour)) {
      showToast('❌ Selected time has already passed. Please select a current or upcoming hour.');
      return;
    }
    const data = await dispatchOwnerAction(
      'CREATE_BOOKING',
      {
        turfId: activeTurf.id,
        dateStr: selectedDateStr,
        startHour: walkinStartHour,
        durationHours: walkinDuration,
        membersCount: walkinMembers,
        customerName: walkinPlayer || 'Walk-in Player',
        customerPhone: walkinPhone || '+91 98421 00000',
        customerTeam: 'Walk-in Squad',
        notes: 'Booked directly by Owner',
      },
      dbState
    );
    if (data.success) {
      showToast(`✓ Booked ${walkinDuration} hrs for ${walkinPlayer || 'Player'} (Synced Live)`);
      setNewWalkinModalOpen(false);
      setWalkinPlayer('');
      setWalkinPhone('');
    } else {
      showToast(`❌ ${data.error || 'Conflict in slots'}`);
    }
  }

  // Register or update team & captain in directory
  async function handleRegisterTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!newCaptainName.trim()) {
      showToast('⚠️ Captain name is required');
      return;
    }
    const data = await dispatchOwnerAction(
      'SAVE_TEAM',
      {
        name: newTeamName.trim() || `${newCaptainName.trim()} Squad`,
        captain: newCaptainName.trim(),
        phone: newCaptainPhone.trim(),
        sport: newTeamSport,
        preferredTurfId: activeTurf.id,
        notes: newTeamNotes.trim(),
      },
      dbState
    );
    if (data.success) {
      showToast(`✓ Registered team "${newTeamName || newCaptainName}" (Synced Live)`);
      setRegisterTeamModalOpen(false);
      setNewTeamName('');
      setNewCaptainName('');
      setNewCaptainPhone('');
      setNewTeamNotes('');
      void fetchDb();
    } else {
      showToast(`❌ ${data.error || 'Failed to save team'}`);
    }
  }

  // Delete registered team
  async function handleDeleteTeam(teamId: string) {
    if (!confirm('Are you sure you want to remove this team?')) return;
    const data = await dispatchOwnerAction(
      'DELETE_TEAM',
      { teamId },
      dbState
    );
    if (data.success) {
      showToast('✓ Team removed');
      setSelectedTeamHistory(null);
      void fetchDb();
    } else {
      showToast(`❌ ${data.error || 'Error deleting team'}`);
    }
  }

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    const list = dbState?.bookings || [];
    return list.filter(b => {
      const matchTurf = b.turfId === activeTurf.id;
      const matchStatus = bookingFilter === 'All' ? true : b.status === bookingFilter;
      const matchSearch = searchQuery
        ? b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.customerPhone.includes(searchQuery)
        : true;
      return matchTurf && matchStatus && matchSearch;
    });
  }, [dbState?.bookings, activeTurf.id, bookingFilter, searchQuery]);

  return (
    <div className="felvra-root-viewport" data-theme={theme}>
      {/* Toast Notification */}
      {toastMsg && (
        <div className="luxury-toast-banner" role="alert">
          <span className="toast-icon">⚡</span>
          <span className="toast-text">{toastMsg}</span>
          <button type="button" className="toast-close-btn" onClick={() => setToastMsg('')}>✕</button>
        </div>
      )}

      {/* SLIM LUXURY DARK TEAL DOCKED FIXED SIDEBAR */}
      <aside className="felvra-slim-sidebar">
        <div
          className="sidebar-brand-squircle"
          onClick={() => handleTabChange('dashboard')}
          title="Turf Arena · Back to Dashboard"
          style={{ background: 'transparent', padding: 0, overflow: 'hidden' }}
        >
          <img
            src="/turf-arena-logo.svg"
            alt="Turf Arena Logo"
            style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '12px' }}
          />
        </div>

        <nav className="sidebar-nav-stack" aria-label="Owner workspace navigation">
          {/* 1. Dashboard */}
          <button
            type="button"
            className={`sidebar-icon-btn ${activeTab === 'dashboard' ? 'active-icon' : ''}`}
            onClick={() => handleTabChange('dashboard')}
            title="Executive Dashboard"
            aria-label="Dashboard"
          >
            <IconGridSquircle size={22} />
            <span className="sidebar-tooltip">Dashboard</span>
          </button>

          {/* 2. Calendar / Bookings */}
          <button
            type="button"
            className={`sidebar-icon-btn ${activeTab === 'calendar' ? 'active-icon' : ''}`}
            onClick={() => handleTabChange('calendar')}
            title="Bookings & Reservations"
            aria-label="Reservations"
          >
            <IconCalendarSquircle size={22} />
            <span className="sidebar-tooltip">Bookings</span>
          </button>

          {/* 3. Players */}
          <button
            type="button"
            className={`sidebar-icon-btn ${activeTab === 'players' ? 'active-icon' : ''}`}
            onClick={() => handleTabChange('players')}
            title="Player & Team Directory"
            aria-label="Players"
          >
            <IconUsersSquircle size={22} />
            <span className="sidebar-tooltip">Players</span>
          </button>

          {/* 4. Facilities & Pricing */}
          <button
            type="button"
            className={`sidebar-icon-btn ${activeTab === 'turfs' ? 'active-icon' : ''}`}
            onClick={() => handleTabChange('turfs')}
            title="Turf & Pricing Management"
            aria-label="Facilities"
          >
            <IconTurfMapSquircle size={22} />
            <span className="sidebar-tooltip">Turfs &amp; Pricing</span>
          </button>

          {/* 5. Analytics */}
          <button
            type="button"
            className={`sidebar-icon-btn ${activeTab === 'analytics' ? 'active-icon' : ''}`}
            onClick={() => handleTabChange('analytics')}
            title="Revenue Intelligence"
            aria-label="Analytics"
          >
            <IconChartSquircle size={22} />
            <span className="sidebar-tooltip">Analytics</span>
          </button>
        </nav>

        {/* Bottom Settings Squircle */}
        <div className="sidebar-bottom-stack">
          <button
            type="button"
            className={`sidebar-icon-btn ${activeTab === 'settings' ? 'active-icon' : ''}`}
            onClick={() => handleTabChange('settings')}
            title="Arena Settings"
            aria-label="Settings"
          >
            <IconSettingsSquircle size={22} />
            <span className="sidebar-tooltip">Settings</span>
          </button>
        </div>
      </aside>

      {/* MAIN LUXURY CANVAS */}
      <main className="felvra-main-canvas">
        {/* TOPBAR */}
        <header className="felvra-topbar">
          <div className="topbar-brand-meta">
            <span className="brand-primary-text" title={activeTurf.name}>{activeTurf.name}</span>
            <span className="brand-secondary-text">OWNER PANEL</span>
          </div>

          <div className="topbar-search-box">
            <IconSearch size={16} />
            <input
              type="text"
              placeholder="Search bookings, players, phones, turfs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="topbar-right-controls">
            {/* Liquid-Glass Theme Toggle Button */}
            <button
              type="button"
              className="topbar-theme-toggle"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Liquid Glass Light Mode' : 'Switch to Liquid Glass Dark Mode'}
            >
              <span className="theme-toggle-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
              <span className="theme-toggle-label">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            {/* Glowing Prominent Create Turf Action */}
            <button
              type="button"
              className="create-turf-highlight-btn"
              onClick={() => setCreateTurfModalOpen(true)}
              title="Create a New Turf Venue"
            >
              <span className="plus-symbol">＋</span>
              <span>Create Turf</span>
            </button>

            <div
              className="date-range-pill"
              onClick={() => handleTabChange('calendar')}
              style={{ cursor: 'pointer' }}
              title="Click to view Calendar"
            >
              <span>📅 {selectedDateStr}</span>
            </div>

            <div className="topbar-bell-wrapper" ref={notifRef}>
              <button
                type="button"
                className={`topbar-bell-btn ${notifsOpen ? 'active-bell' : ''}`}
                aria-label="Notifications"
                onClick={() => setNotifsOpen((prev) => !prev)}
                title="Notifications"
              >
                <IconBell size={18} />
                {unreadCount > 0 && <span className="bell-cyan-dot"></span>}
              </button>

              {notifsOpen && (
                <div className="topbar-notifications-dropdown" onClick={(e) => e.stopPropagation()}>
                  <div className="notifications-header">
                    <div className="notifications-title">
                      <IconBell size={16} />
                      <h4>Notifications</h4>
                      {unreadCount > 0 && (
                        <span className="notif-count-badge">{unreadCount} new</span>
                      )}
                    </div>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        className="notif-clear-btn"
                        onClick={() => {
                          setReadNotifIds(notificationsList.map((n) => n.id));
                          showToast('✓ All notifications marked as read');
                        }}
                      >
                        Mark all as read
                      </button>
                    ) : (
                      <span style={{ fontSize: '11px', color: mutedHex }}>All caught up ✓</span>
                    )}
                  </div>

                  <div className="notifications-list">
                    {notificationsList.map((notif) => {
                      const isUnread = !readNotifIds.includes(notif.id);
                      return (
                        <div
                          key={notif.id}
                          className={`notification-item ${isUnread ? 'unread' : ''}`}
                          onClick={() => {
                            if (isUnread) {
                              setReadNotifIds((prev) => [...prev, notif.id]);
                            }
                            handleTabChange(notif.targetTab);
                            setNotifsOpen(false);
                          }}
                        >
                          <div className="notification-item-icon">{notif.icon}</div>
                          <div className="notification-item-content">
                            <div className="notification-item-title-row">
                              <span className="notification-item-title">{notif.title}</span>
                              <span className="notification-item-time">{notif.time}</span>
                            </div>
                            <p className="notification-item-desc">{notif.desc}</p>
                          </div>
                          {isUnread && <span className="notification-unread-dot"></span>}
                        </div>
                      );
                    })}
                  </div>

                  <div className="notifications-footer">
                    <button
                      type="button"
                      className="notif-view-all-btn"
                      onClick={() => {
                        handleTabChange('calendar');
                        setNotifsOpen(false);
                      }}
                    >
                      View All Bookings &amp; Schedules →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div
              className="user-profile-pill auth-pill"
              onClick={() => {
                setAuthViewMode(ownerSession ? 'profile' : 'form');
                setAuthModalOpen(true);
              }}
              title="Owner Profile & Authentication"
              style={{ cursor: 'pointer' }}
            >
              <span className="avatar-letter">
                {ownerSession ? ownerSession.name.slice(0, 2).toUpperCase() : 'LK'}
              </span>
              <div className="avatar-info-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
                <span className="avatar-name">
                  {ownerSession ? ownerSession.name.split(' ')[0] : 'Owner'}
                </span>
                <span className="avatar-role-label" style={{ fontSize: '9px', opacity: 0.75, letterSpacing: '0.4px' }}>
                  {ownerSession ? 'Owner ▾' : 'Sign In ▾'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* VIEW CONTAINER */}
        <div className="felvra-view-container">
          {/* ==========================================================================
              TURF SELECTOR STRIP (2-3 TURFS MAXIMUM)
              ========================================================================== */}
          <div className="turf-selector-bar">
            <div className="turf-tabs-cluster">
              <span style={{ fontSize: '11px', fontWeight: 800, color: mutedHex, letterSpacing: '1px' }}>
                ACTIVE TURF:
              </span>
              {(dbState?.turfs || [activeTurf]).map(t => (
                <button
                  key={t.id}
                  type="button"
                  className={`turf-tab-btn ${t.id === activeTurf.id ? 'active-turf-tab' : ''}`}
                  onClick={() => setSelectedTurfId(t.id)}
                >
                  <span>{t.sport === 'Football' ? '⚽' : t.sport === 'Cricket' ? '🏏' : '🏸'}</span>
                  <span>{t.name}</span>
                </button>
              ))}
            </div>

            <div className="turf-actions-cluster">
              <button
                type="button"
                className="button secondary glass-btn"
                onClick={() => setEditTurfModalOpen(true)}
              >
                ✏️ Edit Turf Info
              </button>
              <a
                href={activeTurf.location.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="button secondary glass-btn"
                style={{ color: accentHex }}
              >
                📍 Google Maps ↗
              </a>
            </div>
          </div>

          {/* ==========================================================================
              TAB 1: DASHBOARD VIEW
              ========================================================================== */}
          {activeTab === 'dashboard' && (
            <section id="section-dashboard" className="section-block">
              {/* Aerial Pitch Map Card */}
              <div className="felvra-aerial-map-card">
                <div className="aerial-media-holder">
                  <Image
                    src="/images/arena.jpg"
                    alt="Aerial view of sports resort and turfs"
                    fill
                    priority
                    loading="eager"
                    sizes="100vw"
                    className="aerial-img"
                  />
                  <div className="aerial-vignette-overlay"></div>
                </div>

                {/* Top Badge Overlay */}
                <div className="aerial-top-overlay">
                  <span className="tag-map-pill">
                    <span className="green-pulse-dot"></span> {activeTurf.name.toUpperCase()} · LIVE GROUNDS
                  </span>
                  <span className="counter-pill">
                    {String(activeTurfIndex + 1).padStart(2, '0')} / {String(turfsList.length).padStart(2, '0')}
                  </span>
                </div>

                {/* Weather Widget (Top Right) */}
                <div className="weather-floating-pill">
                  <span>🌤️ 31°C · {activeTurf.location.city}, TN</span>
                  <span className="weather-time">{currentTime || '06:30 PM'}</span>
                </div>

                {/* Circular Gauge Meter (Top Right below weather) */}
                <div className="gauge-floating-card">
                  <small className="gauge-event-tag">
                    {selectedDateStr === todayStr ? "TODAY'S SCHEDULE" : selectedDateStr}
                  </small>
                  <div className="gauge-meter-row">
                    <div
                      className="gauge-circle-ring"
                      style={{
                        borderColor: todayOccupancy.pct >= 80 ? coralHex : accentHex,
                        boxShadow: todayOccupancy.pct >= 80 ? '0 0 18px rgba(241, 140, 121, 0.35)' : isLight ? '0 4px 12px rgba(53, 90, 72, 0.16)' : '0 0 18px rgba(46, 196, 182, 0.45)'
                      }}
                    >
                      <span className="gauge-ratio">{todayOccupancy.bookedHours}/{todayOccupancy.totalOperatingHours}h</span>
                    </div>
                    <div className="gauge-text">
                      <strong>{todayOccupancy.pct}%</strong>
                      <small>{todayOccupancy.statusLabel}</small>
                    </div>
                  </div>
                  <span className="gauge-sub-notice">{todayOccupancy.lastNotice}</span>
                </div>

                {/* Interactive Pinned Turfs on Map */}
                <div className="aerial-pins-layer">
                  {displayedTurfPins.map((pin) => (
                    <button
                      key={pin.id}
                      type="button"
                      className={`map-pin-badge ${pin.id === activeTurf.id ? 'pin-active-cyan' : 'pin-booked'}`}
                      style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                      onClick={() => {
                        setSelectedTurfId(pin.id);
                        showToast(`Switched to ${pin.name}`);
                      }}
                    >
                      <span className="pin-indicator-dot"></span>
                      <span>{pin.label}</span>
                    </button>
                  ))}
                </div>

                {/* Dashed trajectory line from Preview Card to Active Turf Pin */}
                <svg className="pin-trajectory-svg" aria-hidden="true">
                  <line
                    x1="328"
                    y1="200"
                    x2={`${activePin.xPercent}%`}
                    y2={`${activePin.yPercent}%`}
                    stroke={accentHex}
                    strokeWidth="2"
                    strokeDasharray="5 5"
                    opacity="0.8"
                  />
                </svg>

                {/* Floating Preview Card for Active Turf (Left) */}
                <div className="floating-court-preview-card glass-panel">
                  <div className="preview-card-media">
                    <Image
                      src={activeTurf.images[0] || '/images/arena.jpg'}
                      alt={activeTurf.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 300px"
                      className="preview-card-img"
                    />
                  </div>
                  <div className="preview-card-info">
                    <div className="preview-card-head">
                      <div>
                        <h3>{activeTurf.name}</h3>
                        <p>📍 {activeTurf.location.address}, {activeTurf.location.city}</p>
                      </div>
                      <span className="star-rating">★ 4.95</span>
                    </div>

                    <div className="preview-card-pills-row">
                      <div className="stat-pill-box">
                        <small>BASE RATE</small>
                        <strong>₹{activeTurf.defaultHourlyRate}/hr</strong>
                      </div>
                      <div className="stat-pill-box highlight-pill">
                        <small>HOURS</small>
                        <strong>{formatHour(activeTurf.operatingHours.openHour)} – {formatHour(activeTurf.operatingHours.closeHour)}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Filter Pills Overlay */}
                <div className="aerial-bottom-filter-bar">
                  <div className="filter-capsules-group">
                    {availableSports.map(tab => (
                      <button
                        key={tab}
                        type="button"
                        className={`filter-capsule ${mapFilter === tab ? 'capsule-active' : ''}`}
                        onClick={() => setMapFilter(tab)}
                      >
                        {tab === 'All' ? 'All Turfs / Grounds' : tab}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reservations Timeline Card */}
              <section className="felvra-reservations-card glass-panel" style={{ marginTop: '24px' }}>
                <div className="reservations-header-row">
                  <div className="res-title-group">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="green-pulse-dot"></span>
                      <h2>Reservations</h2>
                    </div>
                    <span className="res-week-sub">
                      📅 {selectedDateStr} · {timelineMode === 'hourly' ? 'TIME-WISE HOURLY SCHEDULE' : 'WEEK OVERVIEW'} · {turfsList.length} TURFS
                    </span>
                  </div>

                  <div className="res-controls-group">
                    {/* View Mode Toggle: Time-Wise Hourly vs 7-Day Overview */}
                    <div className="timeline-mode-toggle-group">
                      <button
                        type="button"
                        className={`timeline-mode-btn ${timelineMode === 'hourly' ? 'active-mode' : ''}`}
                        onClick={() => setTimelineMode('hourly')}
                      >
                        ⏰ Time-Wise (Hourly)
                      </button>
                      <button
                        type="button"
                        className={`timeline-mode-btn ${timelineMode === 'week' ? 'active-mode' : ''}`}
                        onClick={() => setTimelineMode('week')}
                      >
                        📅 7-Day Overview
                      </button>
                    </div>

                    <div className="legend-pills-row">
                      <span className="res-legend-pill legend-coral">
                        <span className="legend-dot-coral"></span> Booked
                      </span>
                      <span className="res-legend-pill legend-mint">
                        <span className="legend-dot-mint"></span> Active Turf
                      </span>
                      <span className="res-legend-pill">
                        <span className="legend-dot-open"></span> Open Slot
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`button ${isSelectedDateLeave ? 'panel-btn-reopen' : 'secondary glass-btn'}`}
                      onClick={handleToggleDayLeave}
                      style={{ fontSize: '12px', padding: '6px 14px' }}
                      title="Click to toggle leave/closure for this entire day"
                    >
                      {isSelectedDateLeave ? '✓ Re-open Day' : '🏖️ Set Day Leave'}
                    </button>

                    <button
                      type="button"
                      className="button secondary glass-btn"
                      onClick={() => setLeaveModalOpen(true)}
                      style={{ fontSize: '12px', padding: '6px 14px' }}
                      title="Set multiple days as holiday/leave"
                    >
                      🏖️ Set Leave Range
                    </button>

                    <button
                      type="button"
                      className="button secondary glass-btn pill-btn-icon"
                      onClick={() => handleTabChange('turfs')}
                      style={{ fontSize: '12px', padding: '6px 14px' }}
                    >
                      Pricing Rules
                    </button>
                    <button
                      type="button"
                      className="button primary-cta mint-btn"
                      onClick={() => openNewBookingModal()}
                      style={{ fontSize: '12px', padding: '6px 16px' }}
                    >
                      + New booking
                    </button>
                  </div>
                </div>

                {/* 7-Day Quick Date Picker Strip */}
                <div className="timeline-datepicker-strip">
                  <button
                    type="button"
                    className="strip-nav-btn"
                    onClick={() => handleShiftTimeline(-1)}
                    title="Previous Day"
                  >
                    ◀
                  </button>

                  {timelineDays.map(d => {
                    const dayMatches = (dbState?.bookings || []).filter(
                      b => b.dateStr === d.dateStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
                    ).length;
                    const isSel = d.dateStr === selectedDateStr;

                    return (
                      <div
                        key={d.dateStr}
                        className={`strip-date-card ${isSel ? 'active-date-card' : ''}`}
                        onClick={() => setSelectedDateStr(d.dateStr)}
                        title={`View ${d.dateStr} (${dayMatches} matches booked)`}
                      >
                        <small>{d.dayName}</small>
                        <strong>{d.dayNum}</strong>
                        {dayMatches > 0 ? (
                          <span className="strip-match-badge badge-has-matches">{dayMatches} Booked</span>
                        ) : d.isCurrentDay ? (
                          <span className="strip-match-badge badge-is-today">Today</span>
                        ) : null}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    className="strip-nav-btn"
                    onClick={() => handleShiftTimeline(1)}
                    title="Next Day"
                  >
                    ▶
                  </button>
                </div>

                {/* VIEW 1: TIME-WISE HOURLY GANTT (Default) */}
                {timelineMode === 'hourly' && (
                  <div className="hourly-gantt-container">
                    {/* Time Window Quick Filters */}
                    <div className="time-window-filter-bar">
                      <div className="filter-title-label">HOURS VIEW:</div>
                      <button
                        type="button"
                        className={`window-filter-btn ${timeWindowFilter === 'all' ? 'active' : ''}`}
                        onClick={() => setTimeWindowFilter('all')}
                      >
                        ⚡ All 24 Hours
                      </button>
                      <button
                        type="button"
                        className={`window-filter-btn ${timeWindowFilter === 'morning' ? 'active' : ''}`}
                        onClick={() => setTimeWindowFilter('morning')}
                      >
                        🌅 Morning (6 AM – 12 PM)
                      </button>
                      <button
                        type="button"
                        className={`window-filter-btn ${timeWindowFilter === 'afternoon' ? 'active' : ''}`}
                        onClick={() => setTimeWindowFilter('afternoon')}
                      >
                        ☀️ Afternoon (12 PM – 5 PM)
                      </button>
                      <button
                        type="button"
                        className={`window-filter-btn ${timeWindowFilter === 'evening' ? 'active' : ''}`}
                        onClick={() => setTimeWindowFilter('evening')}
                      >
                        🌙 Evening & Night (5 PM – 12 AM)
                      </button>
                      <button
                        type="button"
                        className={`window-filter-btn ${timeWindowFilter === 'overnight' ? 'active' : ''}`}
                        onClick={() => setTimeWindowFilter('overnight')}
                      >
                        🌌 Overnight (12 AM – 6 AM)
                      </button>
                    </div>

                    {/* Mobile Swipe Hint */}
                    <div className="mobile-gantt-scroll-hint">
                      <span></span>
                    </div>

                    <div
                      className="hourly-gantt-header"
                      style={{
                        gridTemplateColumns: `var(--gantt-court-col, 250px) repeat(${visibleHours.length}, var(--gantt-hour-col, 96px))`,
                        width: 'max-content',
                        minWidth: '100%'
                      }}
                    >
                      <div className="gantt-spacer-cell">TURF / GROUND</div>
                      {visibleHours.map(h => (
                        <div key={h} className="hourly-time-header-cell">
                          <span>{formatHour(h).replace(':00', '')}</span>
                        </div>
                      ))}
                    </div>

                    <div
                      className="hourly-gantt-rows"
                      style={{
                        width: 'max-content',
                        minWidth: '100%'
                      }}
                    >
                      {turfsList.map((turf) => {
                        const isCurrentTurf = turf.id === activeTurf.id;
                        const blocks = getTurfDayTimelineBlocks(turf, selectedDateStr, visibleHours);

                        return (
                          <div
                            key={turf.id}
                            className={`hourly-turf-row ${isCurrentTurf ? 'active-turf-row' : ''}`}
                            style={{
                              gridTemplateColumns: `var(--gantt-court-col, 250px) repeat(${visibleHours.length}, var(--gantt-hour-col, 96px))`,
                              width: 'max-content',
                              minWidth: '100%'
                            }}
                          >
                            {/* Left Turf Header Cell (250px) */}
                            <div
                              className="court-label-cell"
                              onClick={() => {
                                setSelectedTurfId(turf.id);
                                showToast(`Switched to ${turf.name}`);
                              }}
                              title={`Select ${turf.name}`}
                            >
                              <div className="court-sport-tag">
                                <span>{getSportIcon(turf.sport)} {turf.sport}</span>
                                {isCurrentTurf && <span className="court-active-badge">ACTIVE</span>}
                              </div>
                              <strong className="court-name-title" title={turf.name}>{turf.name}</strong>
                              <span className="court-rate-sub">
                                ₹{turf.defaultHourlyRate}/hr · {formatTurfHours(turf.operatingHours.openHour, turf.operatingHours.closeHour)}
                              </span>
                            </div>

                            {/* Time-Wise Blocks Across Visible Hours */}
                            {blocks.map((b, idx) => {
                              if (b.type === 'booking') {
                                return (
                                  <div
                                    key={`bk-${b.booking.id}-${idx}`}
                                    className={`hourly-booking-pill ${isCurrentTurf ? 'pill-mint' : 'pill-coral'} ${b.isPast ? 'pill-past-booking' : ''}`}
                                    style={{ gridColumn: `span ${b.duration}` }}
                                    onClick={() => {
                                      setSelectedTurfId(turf.id);
                                      showToast(`📋 #${b.booking.id}: ${b.booking.customerName} (${b.booking.startTime} - ${b.booking.endTime}) · ₹${b.booking.totalPriceRupees}${b.isPast ? ' (Completed Match)' : ''}`);
                                    }}
                                    title={`Booking #${b.booking.id}: ${b.booking.customerName} (${b.booking.startTime} - ${b.booking.endTime}) · ${b.booking.customerTeam || 'Team'} · ₹${b.booking.totalPriceRupees}${b.isPast ? ' (Completed Match)' : ''}`}
                                  >
                                    <div className="hourly-pill-title-row">
                                      <span className="hourly-pill-name" title={b.booking.customerName}>
                                        {getSportIcon(turf.sport)} {b.booking.customerName}
                                      </span>
                                      <span className="hourly-pill-price">₹{b.booking.totalPriceRupees}</span>
                                    </div>
                                    <div className="hourly-pill-meta-row">
                                      <span className="hourly-pill-time">
                                        {b.booking.startTime.replace(':00 ', '')}–{b.booking.endTime.replace(':00 ', '')}
                                      </span>
                                      <span className="hourly-pill-team" title={b.booking.customerTeam || 'Squad'}>
                                        {b.isPast ? '✓ Completed' : `${b.duration}h · ${b.booking.customerTeam || 'Squad'}`}
                                      </span>
                                    </div>
                                  </div>
                                );
                              }

                              if (b.type === 'past') {
                                return (
                                  <div
                                    key={`past-${b.startHour}`}
                                    className="hourly-past-slot"
                                    style={{ gridColumn: `span ${b.duration}` }}
                                    onClick={() => showToast(`⚠️ Past timing (${formatHour(b.startHour)}) cannot be booked.`)}
                                    title={`Past Timing (${formatHour(b.startHour)}) — Not available for booking`}
                                  >
                                    <span className="past-slot-tag">Past</span>
                                  </div>
                                );
                              }

                              if (b.type === 'available') {
                                return (
                                  <div
                                    key={`avail-${b.startHour}`}
                                    className="hourly-open-slot"
                                    style={{ gridColumn: `span ${b.duration}` }}
                                    onClick={() => {
                                      setSelectedTurfId(turf.id);
                                      openNewBookingModal(b.startHour);
                                    }}
                                    title={`Click to book ${turf.name} at ${formatHour(b.startHour)}`}
                                  >
                                    <span className="open-slot-hover-text">+ Book</span>
                                    <span className="open-slot-base-icon">+</span>
                                    <span className="open-rate-tag">₹{turf.defaultHourlyRate}</span>
                                  </div>
                                );
                              }

                              if (b.type === 'closed') {
                                return (
                                  <div
                                    key={`closed-${b.startHour}`}
                                    className="hourly-closed-slot"
                                    style={{ gridColumn: `span ${b.duration}` }}
                                    title={`Closed (Operating: ${formatTurfHours(turf.operatingHours.openHour, turf.operatingHours.closeHour)})`}
                                  >
                                    <span>Closed</span>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={`blocked-${b.startHour}`}
                                  className="hourly-blocked-slot"
                                  style={{ gridColumn: `span ${b.duration}`, cursor: 'pointer' }}
                                  onClick={() => handleToggleSlot(b.startHour)}
                                  title={`${b.reason} — Click to Re-open slot`}
                                >
                                  🏖️ {b.reason} (Click to Re-open)
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* VIEW 2: 7-DAY WEEK OVERVIEW */}
                {timelineMode === 'week' && (
                  <div className="gantt-timeline-container">
                    <div className="gantt-days-row">
                      <div className="gantt-spacer-cell">TURF / PITCH</div>
                      {timelineDays.map(d => (
                        <div
                          key={d.dateStr}
                          className={`gantt-day-col ${d.isSelected ? 'active-day-col' : ''}`}
                          onClick={() => setSelectedDateStr(d.dateStr)}
                          title={`Click to select ${d.dateStr}`}
                        >
                          <small>{d.dayName}</small>
                          <strong>{d.dayNum}</strong>
                          {d.isCurrentDay && <span className="today-dot-pill">TODAY</span>}
                        </div>
                      ))}
                    </div>

                    <div className="gantt-court-rows">
                      {turfsList.map((turf) => {
                        const isCurrentTurf = turf.id === activeTurf.id;

                        return (
                          <div
                            key={turf.id}
                            className={`gantt-court-row ${isCurrentTurf ? 'active-court-row' : ''}`}
                          >
                            <div
                              className="court-label-cell"
                              onClick={() => {
                                setSelectedTurfId(turf.id);
                                showToast(`Switched to ${turf.name}`);
                              }}
                              title={`Select ${turf.name}`}
                            >
                              <div className="court-sport-tag">
                                <span>{getSportIcon(turf.sport)} {turf.sport}</span>
                                {isCurrentTurf && <span className="court-active-badge">ACTIVE</span>}
                              </div>
                              <strong className="court-name-title" title={turf.name}>{turf.name}</strong>
                              <span className="court-rate-sub">
                                ₹{turf.defaultHourlyRate}/hr · {formatTurfHours(turf.operatingHours.openHour, turf.operatingHours.closeHour)}
                              </span>
                            </div>

                            {timelineDays.map(d => {
                              const isSelectedCol = d.dateStr === selectedDateStr;
                              const dayBookings = (dbState?.bookings || []).filter(
                                b => b.turfId === turf.id && b.dateStr === d.dateStr && b.status !== 'Cancelled' && b.status !== 'Rejected'
                              );
                              const isLeave = (dbState?.leaves || []).some(
                                l => l.turfId === turf.id && l.dateStr === d.dateStr
                              );

                              return (
                                <div
                                  key={d.dateStr}
                                  className={`track-day-cell ${isSelectedCol ? 'active-day-track' : ''}`}
                                >
                                  {isLeave ? (
                                    <div className="gantt-slot-leave" title="Turf Closed / Leave">
                                      🏖️ Closed
                                    </div>
                                  ) : dayBookings.length > 0 ? (
                                    dayBookings.map((b) => (
                                      <div
                                        key={b.id}
                                        className={`gantt-booking-chip ${isCurrentTurf ? 'chip-mint' : 'chip-coral'}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedTurfId(turf.id);
                                          setSelectedDateStr(b.dateStr);
                                          showToast(`📋 #${b.id}: ${b.customerName} (${b.startTime} - ${b.endTime}) · ₹${b.totalPriceRupees}`);
                                        }}
                                        title={`Match #${b.id}: ${b.customerName} (${b.startTime} - ${b.endTime}) · ₹${b.totalPriceRupees}`}
                                      >
                                        <div className="booking-chip-top">
                                          <span style={{ fontSize: '11px' }}>{getSportIcon(turf.sport)}</span>
                                          <strong className="booking-chip-name">{b.customerName}</strong>
                                        </div>
                                        <div className="booking-chip-sub">
                                          <span>{b.startTime.replace(':00 ', ' ')}–{b.endTime.replace(':00 ', ' ')}</span>
                                          <strong>₹{b.totalPriceRupees}</strong>
                                        </div>
                                      </div>
                                    ))
                                  ) : isDateInPast(d.dateStr) ? (
                                    <div
                                      className="gantt-slot-past"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        showToast('⚠️ Past dates cannot be booked.');
                                      }}
                                      title={`Past Date (${d.dateStr})`}
                                    >
                                      <span>Past</span>
                                    </div>
                                  ) : (
                                    <div
                                      className="gantt-slot-available"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedTurfId(turf.id);
                                        setSelectedDateStr(d.dateStr);
                                        openNewBookingModal();
                                      }}
                                      title={`Click to book ${turf.name} on ${d.dateStr}`}
                                    >
                                      <span className="slot-open-icon">+</span>
                                      <span>Available</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* 3 BOTTOM LUXURY WIDGETS (COMPACT, ZERO VOID) */}
              <div className="felvra-widgets-triad" style={{ marginTop: '24px' }}>
                {/* WIDGET 1: 12-MONTH REAL-TIME DYNAMIC CALENDAR */}
                <div className="felvra-widget-card glass-panel" style={{ gridColumn: 'span 1' }}>
                  <div className="widget-header-meta">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="widget-eyebrow">
                        OCCUPANCY · {currentMonth.monthName.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        className="leave-shortcut-btn"
                        onClick={() => setLeaveModalOpen(true)}
                        title="Set date range as leave/holiday"
                      >
                        🏖️ Set Leave
                      </button>
                    </div>
                    <div className="widget-stat-headline">
                      <h2>94%</h2>
                      <span className="trend-mint-pill">
                        ▲ 6 pts
                      </span>
                    </div>
                  </div>

                  {/* 12-Month Navigator */}
                  <div className="calendar-matrix-container">
                    <div className="month-navigator-bar">
                      <button
                        type="button"
                        className="month-nav-btn"
                        disabled={activeMonthIdx === 0}
                        onClick={() => setActiveMonthIdx(prev => Math.max(0, prev - 1))}
                        title="Previous Month (Past months hidden)"
                      >
                        ◀
                      </button>
                      <span className="month-title">
                        📅 {currentMonth.monthName} {currentMonth.year}
                      </span>
                      <button
                        type="button"
                        className="month-nav-btn"
                        disabled={activeMonthIdx === 11}
                        onClick={() => setActiveMonthIdx(prev => Math.min(11, prev + 1))}
                        title="Next Month (Up to 12 Months)"
                      >
                        ▶
                      </button>
                    </div>

                    {/* Monday Dayswise Header: M T W T F S S */}
                    <div className="matrix-days-header">
                      <span>M</span>
                      <span>T</span>
                      <span>W</span>
                      <span>T</span>
                      <span>F</span>
                      <span>S</span>
                      <span>S</span>
                    </div>

                    {/* Dynamic Days Grid */}
                    <div className="matrix-cells-grid">
                      {Array.from({ length: firstWeekdayOffset }).map((_, idx) => (
                        <div key={`spacer-${idx}`} style={{ height: '25px', visibility: 'hidden' }} />
                      ))}

                      {daysInCurrentMonth.map(dayNum => {
                        const dateStr = `${currentMonth.year}-${String(currentMonth.monthIndex + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                        const isPast = isPastDate(currentMonth.year, currentMonth.monthIndex, dayNum);
                        const isSelected = dateStr === selectedDateStr;
                        const isLeave = (dbState?.leaves || []).some(
                          l => l.turfId === activeTurf.id && l.dateStr === dateStr
                        );
                        const bookedCount = (dbState?.bookings || []).filter(
                          b => b.turfId === activeTurf.id && b.dateStr === dateStr && b.status !== 'Cancelled'
                        ).length;

                        return (
                          <button
                            key={dayNum}
                            type="button"
                            disabled={isPast}
                            className={`matrix-date-btn ${isSelected ? 'is-active-day' : ''} ${isLeave ? 'is-leave-day' : ''} ${isPast ? 'is-past-day' : ''}`}
                            onClick={() => !isPast && setSelectedDateStr(dateStr)}
                            title={isPast ? `${dayNum} is in the past` : `${dateStr}: ${isLeave ? 'Turf Leave/Holiday' : `${bookedCount} matches booked`}`}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                      <span style={{ fontSize: '11px', color: accentHex, fontWeight: 700 }}>
                        📅 Selected: {selectedDateStr}
                      </span>
                      <span style={{ fontSize: '10.5px', color: mutedHex }}>
                        {isSelectedDateLeave ? '🏖️ Leave Active' : `${activeTurfSelectedBookings.length} Bookings`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* WIDGET 2: DYNAMIC REVENUE & FINANCIAL PERFORMANCE */}
                <div className="felvra-widget-card glass-panel revenue-widget-card">
                  <div className="widget-header-meta">
                    <span className="widget-eyebrow">
                      FINANCIAL PERFORMANCE · {currentMonth.monthName.toUpperCase()}
                    </span>
                    <div className="revenue-headline-group">
                      <h2 className="revenue-big-number">
                        ₹{revenueWidgetData.totalRevenue.toLocaleString('en-IN')}
                      </h2>
                      <span className="revenue-confirmed-badge">
                        ✦ {revenueWidgetData.totalMatches} Matches Confirmed
                      </span>
                    </div>
                  </div>

                  {/* Real Dynamic Smooth Curve SVG */}
                  <div className="bezier-chart-container">
                    <svg
                      ref={chartSvgRef}
                      viewBox="0 0 320 120"
                      className="bezier-chart-svg"
                      onPointerDown={handleChartPointerDown}
                      onPointerMove={handleChartPointerMove}
                      onPointerUp={handleChartPointerUp}
                      onPointerLeave={handleChartPointerUp}
                    >
                      <defs>
                        <linearGradient id="mintDynamicGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={accentHex} stopOpacity={isLight ? '0.26' : '0.45'} />
                          <stop offset="100%" stopColor={accentHex} stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Subtle Guideline lines */}
                      <line x1="10" y1="35" x2="310" y2="35" className="chart-grid-line" />
                      <line x1="10" y1="65" x2="310" y2="65" className="chart-grid-line" />
                      <line x1="10" y1="95" x2="310" y2="95" className="chart-grid-line" />

                      {/* Area Fill under curve */}
                      <path d={revenueWidgetData.areaPath} fill="url(#mintDynamicGrad)" />

                      {/* Solid Mint Dynamic Curve */}
                      <path
                        d={revenueWidgetData.curvePath}
                        fill="none"
                        stroke={accentHex}
                        strokeWidth="3"
                        strokeLinecap="round"
                      />

                      {/* Vertical Dashed Tracking Drop Line */}
                      <line
                        x1={activeScrubPoint.x}
                        y1={activeScrubPoint.y}
                        x2={activeScrubPoint.x}
                        y2="115"
                        stroke={accentHex}
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        opacity={0.85}
                      />

                      {/* Concentric Draggable / Hover Pointer Target */}
                      <circle
                        cx={activeScrubPoint.x}
                        cy={activeScrubPoint.y}
                        r="11"
                        fill={isLight ? 'rgba(53, 90, 72, 0.16)' : 'rgba(46, 196, 182, 0.25)'}
                        stroke={accentHex}
                        strokeWidth="1.5"
                        className="scrub-handle-glow"
                        style={{ cursor: isChartScrubbing ? 'grabbing' : 'grab' }}
                      />
                      <circle
                        cx={activeScrubPoint.x}
                        cy={activeScrubPoint.y}
                        r="5.5"
                        fill={accentHex}
                        stroke={isLight ? '#FFFFFF' : '#061412'}
                        strokeWidth="2.5"
                      />
                      <circle
                        cx={activeScrubPoint.x}
                        cy={activeScrubPoint.y}
                        r="2"
                        fill="#ffffff"
                      />

                      {/* Interactive Floating Tooltip Pill */}
                      {(() => {
                        const ttW = 98;
                        const ttH = 30;
                        const ttX = Math.max(10, Math.min(320 - ttW - 10, activeScrubPoint.x - ttW / 2));
                        const ttY = activeScrubPoint.y > 45 ? activeScrubPoint.y - ttH - 10 : activeScrubPoint.y + 14;

                        return (
                          <g className="chart-tooltip-group" style={{ pointerEvents: 'none', transition: 'all 0.08s ease-out' }}>
                            <rect
                              x={ttX}
                              y={ttY}
                              width={ttW}
                              height={ttH}
                              rx={8}
                              fill={isLight ? '#FFFFFF' : 'rgba(5, 18, 15, 0.95)'}
                              stroke={isLight ? '#DDE7DD' : '#2ec4b6'}
                              strokeWidth={1.2}
                            />
                            <text
                              x={ttX + ttW / 2}
                              y={ttY + 11.5}
                              textAnchor="middle"
                              fill={mutedHex}
                              fontSize="8"
                              fontWeight="700"
                              letterSpacing="0.4"
                            >
                              {activeScrubPoint.label} · {activeScrubPoint.count} Match{activeScrubPoint.count === 1 ? '' : 'es'}
                            </text>
                            <text
                              x={ttX + ttW / 2}
                              y={ttY + 23.5}
                              textAnchor="middle"
                              fill={accentHex}
                              fontSize="11"
                              fontWeight="900"
                            >
                              ₹{activeScrubPoint.amount.toLocaleString('en-IN')}
                            </text>
                          </g>
                        );
                      })()}
                    </svg>

                    {/* Interactive 4-Week Breakdown Cards */}
                    <div className="revenue-weeks-grid">
                      {revenueWidgetData.weeks.map(w => {
                        const isCurrent = activeScrubPoint.label === w.id;
                        const isPeak = w.id === revenueWidgetData.peakWeek.id && w.amount > 0;
                        return (
                          <div
                            key={w.id}
                            className={`revenue-week-chip ${isCurrent ? 'is-active-scrub' : isPeak ? 'is-peak-week' : ''}`}
                            onClick={() => setChartScrubX(w.x)}
                            title={`Click to snap to ${w.label}: ₹${w.amount.toLocaleString('en-IN')}`}
                          >
                            <small>{w.id}</small>
                            <strong>₹{w.amount.toLocaleString('en-IN')}</strong>
                          </div>
                        );
                      })}
                    </div>

                    {/* Micro Footer Analytics Strip */}
                    <div className="revenue-micro-footer">
                      <span>Avg: ₹{revenueWidgetData.avgPerMatch.toLocaleString('en-IN')}/match</span>
                      <span>Peak: {revenueWidgetData.peakWeek.id}</span>
                      <span>Share: {revenueWidgetData.venueSharePct}%</span>
                    </div>
                  </div>
                </div>

                {/* WIDGET 3: OWNER OPERATIONS & TURF COMMAND HUB */}
                <div className="felvra-widget-card glass-panel ops-hub-widget">
                  {/* Executive Header */}
                  <div className="ops-hub-header">
                    <div className="ops-hub-header-left">
                      <div className="ops-hub-icon-squircle">
                        {getSportIcon(activeTurf.sport)}
                      </div>
                      <div className="ops-hub-meta">
                        <span className="ops-hub-title">Owner Quick Hub</span>
                        <span className="ops-hub-subtitle">
                          {activeTurf.name} · {activeTurf.location.area}
                        </span>
                      </div>
                    </div>
                    <span className={`ops-status-pill ${turfOpsHubData.statusClass}`}>
                      {turfOpsHubData.statusText}
                    </span>
                  </div>

                  {/* Vitals Row */}
                  <div className="ops-vitals-row">
                    <div className="ops-vital-box">
                      <small>TODAY&apos;S MATCHES</small>
                      <strong>
                        {turfOpsHubData.todayBookings.length} Match{turfOpsHubData.todayBookings.length === 1 ? '' : 'es'} ({turfOpsHubData.todayHours}h booked)
                      </strong>
                    </div>
                    <div className="ops-vital-box">
                      <small>HOURLY RATE &amp; RULES</small>
                      <strong>
                        ₹{activeTurf.defaultHourlyRate}/hr · {activeTurf.pricingRules.length} Rules
                      </strong>
                    </div>
                  </div>

                  {/* Next Match / Turf Status Card */}
                  <div className="ops-next-match-card">
                    {turfOpsHubData.nextBooking ? (
                      <>
                        <div className="ops-next-match-info">
                          <span className="ops-next-label">⏳ UPCOMING MATCH TODAY</span>
                          <span className="ops-next-title">
                            {turfOpsHubData.nextBooking.customerName} ({turfOpsHubData.nextBooking.customerTeam || 'Squad'})
                          </span>
                          <span className="ops-next-time">
                            ⏰ {turfOpsHubData.nextBooking.startTime} – {turfOpsHubData.nextBooking.endTime} ({turfOpsHubData.nextBooking.durationHours} hrs) · ₹{turfOpsHubData.nextBooking.totalPriceRupees}
                          </span>
                        </div>
                        <a
                          href={`https://wa.me/${turfOpsHubData.nextBooking.customerPhone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(turfOpsHubData.nextBooking.customerName)},%20confirming%20your%20match%20at%20${encodeURIComponent(activeTurf.name)}%20today%20at%20${encodeURIComponent(turfOpsHubData.nextBooking.startTime)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ops-quick-btn wa-btn"
                          title="Chat with Captain on WhatsApp"
                        >
                          💬 WhatsApp
                        </a>
                      </>
                    ) : (
                      <div className="ops-next-match-info">
                        <span className="ops-next-label">✨ TURF READY FOR PLAY</span>
                        <span className="ops-next-title">
                          Operating: {formatHour(activeTurf.operatingHours.openHour)} to {formatHour(activeTurf.operatingHours.closeHour)}
                        </span>
                        <span className="ops-next-time">
                          {turfOpsHubData.isTodayLeave ? 'Turf is currently marked on leave for today.' : 'Open for walk-ins and direct user reservations.'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick Action Toolbar */}
                  <div className="ops-actions-toolbar">
                    <button
                      type="button"
                      className="ops-action-btn-pill primary"
                      onClick={() => openNewBookingModal()}
                    >
                      + Add Booking
                    </button>
                    <button
                      type="button"
                      className="ops-action-btn-pill"
                      onClick={handleToggleDayLeave}
                    >
                      {isSelectedDateLeave ? '✓ Reopen Turf' : '🏖️ Set Day Leave'}
                    </button>
                    <button
                      type="button"
                      className="ops-action-btn-pill"
                      onClick={() => handleTabChange('turfs')}
                    >
                      ⚙️ Rules
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ==========================================================================
              TAB 2: BOOKINGS / CALENDAR VIEW
              ========================================================================== */}
          {activeTab === 'calendar' && (
            <section id="section-calendar" className="section-block">
              <div className="view-subhead-banner glass-panel" style={{ marginBottom: '20px' }}>
                <div>
                  <span className="badge-mint-sub">RESERVATIONS MASTER VIEW</span>
                  <h2>User Bookings &amp; Schedules</h2>
                  <p>All bookings submitted through the User Panel appear here in real-time.</p>
                </div>

                <div className="turf-actions-cluster" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {(['All', 'Confirmed', 'Pending', 'Cancelled'] as const).map(tab => (
                    <button
                      key={tab}
                      type="button"
                      className={`filter-capsule ${bookingFilter === tab ? 'capsule-active' : ''}`}
                      onClick={() => setBookingFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {filteredBookings.length === 0 ? (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: '#8ea89d' }}>
                  <p style={{ fontSize: '16px' }}>No {bookingFilter.toLowerCase()} bookings found for {activeTurf.name}.</p>
                  <button
                    type="button"
                    className="button primary-cta mint-btn"
                    style={{ marginTop: '14px' }}
                    onClick={() => openNewBookingModal()}
                  >
                    + Add Walk-In Booking
                  </button>
                </div>
              ) : (
                <div className="bookings-luxury-grid">
                  {filteredBookings.map(b => (
                    <div key={b.id} className="owner-booking-card">
                      <div className="booking-header-row">
                        <span className="booking-id-tag">#{b.id}</span>
                        <span className={`booking-status-chip ${b.status === 'Confirmed' ? 'status-confirmed' : b.status === 'Pending' ? 'status-pending' : 'status-cancelled'}`}>
                          {b.status}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <strong style={{ fontSize: '16px' }} className="booking-customer-name">👤 {b.customerName}</strong>
                        <span style={{ fontSize: '12px' }} className="booking-team-sub">
                          Team: {b.customerTeam || 'Squad'} · {b.membersCount} Players
                        </span>
                        <span style={{ fontSize: '12.5px', fontWeight: 700 }} className="booking-datetime-tag">
                          📅 {b.dateStr} · {b.startTime} → {b.endTime} ({b.durationHours} hrs)
                        </span>
                        <span style={{ fontSize: '14px', fontWeight: 800, marginTop: '4px' }} className="booking-total-price">
                          Total: ₹{b.totalPriceRupees}
                        </span>
                      </div>

                      <div className="booking-card-actions">
                        <a
                          href={`https://wa.me/${b.customerPhone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="slot-card-wa-btn"
                        >
                          💬 WhatsApp
                        </a>

                        <div className="booking-status-actions-group">
                          {b.status !== 'Confirmed' && (
                            <button
                              type="button"
                              className="slot-card-book-btn"
                              onClick={() => handleUpdateBookingStatus(b.id, 'Confirmed')}
                            >
                              Confirm
                            </button>
                          )}
                          {b.status !== 'Cancelled' && (
                            <button
                              type="button"
                              className="slot-card-off-btn"
                              onClick={() => handleUpdateBookingStatus(b.id, 'Cancelled')}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==========================================================================
              TAB 3: PLAYERS & TEAMS ROSTER (100% Dynamic Database Driven)
              ========================================================================== */}
          {activeTab === 'players' && (
            <section id="section-players" className="section-block">
              <div className="view-subhead-banner glass-panel" style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <span className="badge-mint-sub">TEAM &amp; PLAYER DIRECTORY</span>
                    <h2>Registered Teams &amp; Captains</h2>
                    <p>Direct WhatsApp integration, match frequency, and verified team contacts.</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <span className="stat-pill-box" style={{ padding: '8px 16px' }}>
                        <small>TOTAL TEAMS</small>
                        <strong style={{ color: accentHex }}>{dynamicPlayers.length} Active</strong>
                      </span>
                      <span className="stat-pill-box" style={{ padding: '8px 16px' }}>
                        <small>VIP CAPTAINS</small>
                        <strong style={{ color: coralHex }}>
                          {dynamicPlayers.filter(p => p.tier.includes('VIP') || p.tier.includes('PRO')).length} Verified
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="button primary-cta mint-btn"
                      onClick={() => setRegisterTeamModalOpen(true)}
                      style={{ padding: '8px 16px', fontSize: '13px' }}
                    >
                      + Register Team
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic Toolbar: Search & Filters */}
              <div className="directory-toolbar">
                <div className="directory-search-wrapper">
                  <span style={{ color: accentHex }}>🔍</span>
                  <input
                    type="text"
                    placeholder="Search by team, captain name, or phone..."
                    value={playerSearchQuery}
                    onChange={(e) => setPlayerSearchQuery(e.target.value)}
                  />
                  {playerSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setPlayerSearchQuery('')}
                      style={{ background: 'transparent', border: 'none', color: '#8ea89d', cursor: 'pointer', padding: 0 }}
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="directory-filter-group">
                  <button
                    type="button"
                    className={`directory-filter-chip ${playerTurfFilter === 'all' && playerTierFilter === 'all' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerTurfFilter('all');
                      setPlayerTierFilter('all');
                    }}
                  >
                    All Teams ({dynamicPlayers.length})
                  </button>
                  <button
                    type="button"
                    className={`directory-filter-chip ${playerTurfFilter === 'current' ? 'active' : ''}`}
                    onClick={() => setPlayerTurfFilter(prev => prev === 'current' ? 'all' : 'current')}
                    title={`Filter teams that played at ${activeTurf.name}`}
                  >
                    🏟️ {activeTurf.name.split(' ')[0]} Teams
                  </button>
                  <button
                    type="button"
                    className={`directory-filter-chip ${playerTierFilter === 'vip' ? 'active' : ''}`}
                    onClick={() => setPlayerTierFilter(prev => prev === 'vip' ? 'all' : 'vip')}
                  >
                    👑 VIP &amp; Pro
                  </button>
                </div>
              </div>

              {/* Luxury Teams Grid */}
              {filteredPlayers.length === 0 ? (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: '#8ea89d' }}>
                  <p style={{ fontSize: '16px' }}>No teams or captains found matching your filters.</p>
                  <button
                    type="button"
                    className="button primary-cta mint-btn"
                    onClick={() => setRegisterTeamModalOpen(true)}
                    style={{ marginTop: '12px' }}
                  >
                    + Register Team
                  </button>
                </div>
              ) : (
                <div className="players-luxury-grid">
                  {filteredPlayers.map((p) => {
                    const initials = p.name.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || p.name.slice(0, 2).toUpperCase();
                    const isVip = p.tier.includes('VIP');
                    const isPro = p.tier.includes('PRO');
                    const tierClass = isVip ? 'tier-vip' : isPro ? 'tier-pro' : p.tier.includes('NEW') ? 'tier-new' : 'tier-regular';

                    return (
                      <div
                        key={p.id}
                        className="player-luxury-card glass-panel"
                        onClick={() => setSelectedTeamHistory(p)}
                        style={{ cursor: 'pointer' }}
                        title="Click to view full match history & manage team"
                      >
                        {/* Top Row: Avatar Squircle + Names + Tier */}
                        <div className="player-card-top-row">
                          <div
                            className="player-avatar-squircle"
                            style={{
                              background: `linear-gradient(135deg, ${p.avatarBg}33, ${p.avatarBg}88)`,
                              borderColor: p.avatarBg,
                              color: p.avatarBg
                            }}
                          >
                            <span>{initials}</span>
                          </div>
                          <div className="player-identity-col">
                            <h4>{p.name}</h4>
                            <span className="captain-sub">
                              <span className="captain-crown-icon">👑</span> Capt. {p.captain}
                            </span>
                          </div>
                          <span className={`loyalty-tier-badge ${tierClass}`}>
                            {p.tier}
                          </span>
                        </div>

                        {/* Middle Row: Metrics (Matches, Total Spent) */}
                        <div className="player-card-metrics-row">
                          <div className="player-metric-box">
                            <small>MATCHES PLAYED</small>
                            <strong>{p.matchesPlayed} Matches</strong>
                          </div>
                          <div className="player-metric-box highlight-metric">
                            <small>TOTAL SPENT</small>
                            <strong className="spent-val">{p.totalSpent}</strong>
                          </div>
                        </div>

                        {/* Bottom Row: WhatsApp CTA + Last Active */}
                        <div className="player-card-footer">
                          <a
                            href={`https://wa.me/${p.phone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(p.captain)},%20regarding%20your%20booking%20at%20${encodeURIComponent(activeTurf.name)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="player-wa-action-btn"
                            onClick={(e) => e.stopPropagation()}
                            title={`Chat with Capt. ${p.captain}`}
                          >
                            <span className="wa-icon-glow">💬</span>
                            <span>WhatsApp {p.phone}</span>
                          </a>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
                            <span className="player-last-seen-badge">
                              <span className="activity-pulse-dot"></span>
                              {p.lastActive}
                            </span>
                            <span className="player-card-history-link">
                              Match History ➔
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ==========================================================================
              TAB 4: TURF & PRICING RULES MANAGEMENT
              ========================================================================== */}
          {activeTab === 'turfs' && (
            <section id="section-turfs" className="section-block">
              <div className="view-subhead-banner glass-panel" style={{ marginBottom: '20px' }}>
                <div>
                  <span className="badge-mint-sub">TURF &amp; PRICING RULES MATRIX</span>
                  <h2>{activeTurf.name} · Configuration</h2>
                  <p>Configure pricing rules per duration and player count. User bookings calculate prices from these exact rules.</p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {isShuttleCourtTurf(activeTurf) && (
                    <button
                      type="button"
                      className="button primary-cta mint-btn"
                      onClick={() => setPricingModalOpen(true)}
                    >
                      + Add Pricing Rule
                    </button>
                  )}
                  <button
                    type="button"
                    className="button secondary glass-btn"
                    onClick={() => setEditTurfModalOpen(true)}
                  >
                    ✏️ Edit Turf Info
                  </button>
                </div>
              </div>

              {/* Pricing Rules Table (Shuttle / Badminton ONLY) vs Per-Hour Rate Info */}
              {isShuttleCourtTurf(activeTurf) ? (
              <div className="pricing-matrix-card">
                <div className="pricing-matrix-header">
                  <div>
                    <h3 style={{ margin: 0, fontSize: '18px' }} className="rules-section-title">
                      Configured Pricing Rules for {activeTurf.name}
                    </h3>
                    <span style={{ fontSize: '11.5px', color: isShuttleCourtTurf(activeTurf) ? successHex : mutedHex, fontWeight: 600 }}>
                      {isShuttleCourtTurf(activeTurf)
                        ? '🏸 Shuttle Court: Member-based pricing active (e.g. 2 players = ₹300, 5 players = ₹400)'
                        : '⚽ Standard Turf: Priced per court hour (member rules apply to Shuttle courts only)'}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px' }} className="rules-fallback-tag">
                    Base rate fallback: ₹{activeTurf.defaultHourlyRate}/hour
                  </span>
                </div>

                {/* Desktop/Tablet View: Full Table */}
                <div className="pricing-table-wrap desktop-only-table">
                  <table className="pricing-table">
                    <thead>
                      <tr>
                        <th>Booking Duration</th>
                        <th>Group Size (Members)</th>
                        <th>Configured Price (₹)</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeTurf.pricingRules.length === 0 ? (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', color: '#8ea89d' }}>
                            No custom pricing rules yet. Click &quot;+ Add Pricing Rule&quot; to configure duration and member prices.
                          </td>
                        </tr>
                      ) : (
                        activeTurf.pricingRules.map(r => (
                          <tr key={r.id}>
                            <td><strong>{r.durationHours} Hour{r.durationHours > 1 ? 's' : ''}</strong></td>
                            <td><strong>{r.membersCount} Members</strong></td>
                            <td style={{ color: accentHex, fontSize: '15px', fontWeight: 800 }}>₹{r.priceRupees}</td>
                            <td>
                              <button
                                type="button"
                                className="rule-delete-btn"
                                onClick={() => handleDeletePricingRule(r.id)}
                              >
                                ✕ Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View: High-Density Rules Cards */}
                <div className="mobile-rules-cards-list">
                  {activeTurf.pricingRules.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#8ea89d', padding: '16px' }}>
                      No custom pricing rules yet. Click &quot;+ Add Pricing Rule&quot;.
                    </div>
                  ) : (
                    activeTurf.pricingRules.map(r => (
                      <div key={`m-rule-${r.id}`} className="mobile-rule-card">
                        <div className="mobile-rule-info">
                          <strong className="mobile-rule-dur">{r.durationHours} Hour{r.durationHours > 1 ? 's' : ''}</strong>
                          <span className="mobile-rule-members">👥 {r.membersCount} Members</span>
                        </div>
                        <div className="mobile-rule-action-col">
                          <span className="mobile-rule-price">₹{r.priceRupees}</span>
                          <button
                            type="button"
                            className="rule-delete-btn"
                            onClick={() => handleDeletePricingRule(r.id)}
                          >
                            ✕ Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              ) : (
                <div className="pricing-matrix-card">
                  <div className="pricing-matrix-header">
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px' }} className="rules-section-title">
                        Per-Hour Court Rate for {activeTurf.name} ({activeTurf.sport})
                      </h3>
                      <span style={{ fontSize: '12px', color: mutedHex, fontWeight: 600 }}>
                        Cricket &amp; Football venues charge strictly per hour (₹{activeTurf.defaultHourlyRate}/hr). Per-person rates apply only to Shuttle / Badminton courts.
                      </span>
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: accentHex }} className="rules-fallback-tag">
                      ₹{activeTurf.defaultHourlyRate}/hour
                    </span>
                  </div>
                </div>
              )}

              {/* All Turfs Specs Grid */}
              <div style={{ marginTop: '30px' }}>
                <h3 style={{ fontSize: '18px', marginBottom: '14px' }} className="turfs-managed-title">
                  Managed Turfs (Max 3)
                </h3>
                <div className="courts-spec-grid">
                  {(dbState?.turfs || [activeTurf]).map(t => (
                    <div
                      key={t.id}
                      className={`court-spec-card glass-panel ${t.id === activeTurf.id ? 'spec-card-highlight' : ''}`}
                      onClick={() => setSelectedTurfId(t.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="court-spec-media">
                        <Image
                          src={t.images[0] || '/images/arena.jpg'}
                          alt={t.name}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 380px"
                          className="spec-img"
                        />
                        <span className="court-num-tag">{t.sport}</span>
                        <span className="court-star-tag">★ 4.95</span>
                      </div>

                      <div className="court-spec-body">
                        <h4 style={{ margin: 0, fontSize: '16px' }} className="spec-turf-name">{t.name}</h4>
                        <p className="spec-desc" style={{ margin: '4px 0 8px', fontSize: '12px', color: '#8ea89d' }}>
                          📍 {t.location.address}, {t.location.city}
                        </p>
                        <p style={{ fontSize: '12px', color: '#a4c4bb', margin: '4px 0 10px', lineHeight: 1.4 }}>
                          {t.description}
                        </p>
                        <div className="spec-pills-row">
                          <span className="spec-chip">⏰ {formatHour(t.operatingHours.openHour)} – {formatHour(t.operatingHours.closeHour)}</span>
                          <span className="spec-chip">⚡ ₹{t.defaultHourlyRate}/hr</span>
                          <span className="spec-chip">📋 {t.pricingRules.length} Rules</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ==========================================================================
              TAB 5: REVENUE ANALYTICS
              ========================================================================== */}
          {activeTab === 'analytics' && (
            <section id="section-analytics" className="section-block">
              <div className="view-subhead-banner glass-panel" style={{ marginBottom: '20px' }}>
                <div>
                  <span className="badge-mint-sub">FINANCIAL INTELLIGENCE</span>
                  <h2>Revenue Analytics &amp; Instant Settlements</h2>
                  <p>Track performance across all managed turfs in real-time.</p>
                </div>
                <button
                  type="button"
                  className="button primary-cta mint-btn"
                  onClick={() => showToast('✓ Instant Payout initiated to Bank Account')}
                >
                  ⚡ Request Payout
                </button>
              </div>

              <div className="felvra-widgets-triad analytics-kpi-triad">
                <div className="felvra-widget-card glass-panel analytics-kpi-card">
                  <div className="analytics-kpi-head">
                    <span className="widget-eyebrow">TOTAL REVENUE</span>
                    <div className="analytics-kpi-icon-squircle">💰</div>
                  </div>
                  <h2 className="analytics-kpi-val">
                    ₹{(dbState?.bookings || []).reduce((s, b) => s + b.totalPriceRupees, 0).toLocaleString('en-IN')}
                  </h2>
                  <div className="analytics-kpi-footer">
                    <span className="trend-mint-pill">▲ 18% vs last month</span>
                    <span className="analytics-sub-note">Instant Payouts Active</span>
                  </div>
                </div>

                <div className="felvra-widget-card glass-panel analytics-kpi-card">
                  <div className="analytics-kpi-head">
                    <span className="widget-eyebrow">CONFIRMED BOOKINGS</span>
                    <div className="analytics-kpi-icon-squircle">🎯</div>
                  </div>
                  <h2 className="analytics-kpi-val">
                    {(dbState?.bookings || []).filter(b => b.status === 'Confirmed').length} Matches
                  </h2>
                  <div className="analytics-kpi-footer">
                    <span className="trend-mint-pill">🟢 100% Slot Accuracy</span>
                    <span className="analytics-sub-note">0 Cancellations</span>
                  </div>
                </div>

                <div className="felvra-widget-card glass-panel analytics-kpi-card">
                  <div className="analytics-kpi-head">
                    <span className="widget-eyebrow">ACTIVE TURFS</span>
                    <div className="analytics-kpi-icon-squircle">🏟️</div>
                  </div>
                  <h2 className="analytics-kpi-val">
                    {(dbState?.turfs || []).length} Turfs
                  </h2>
                  <div className="analytics-kpi-footer">
                    <span className="trend-mint-pill">✨ Ready for Bookings</span>
                    <span className="analytics-sub-note">{activeTurf.name.split(' ')[0]} Hub</span>
                  </div>
                </div>
              </div>

              {/* Comprehensive Revenue Breakdown by Turf */}
              <div className="pricing-matrix-card" style={{ marginTop: '24px' }}>
                <div className="pricing-matrix-header">
                  <div>
                    <h3 style={{ margin: 0, fontSize: '18px' }} className="rules-section-title">
                      Revenue Breakdown by Arena Venue
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: '12px' }} className="rules-fallback-tag">
                      Detailed income share across all managed grounds for November 2026.
                    </p>
                  </div>
                  <span className="trend-mint-pill">✓ 100% Reconciled</span>
                </div>

                {/* Desktop/Tablet View: Full 5-Column Table */}
                <div className="pricing-table-wrap desktop-only-table">
                  <table className="pricing-table">
                    <thead>
                      <tr>
                        <th>Ground Name</th>
                        <th>Sport</th>
                        <th>Matches Hosted</th>
                        <th>Total Earnings (₹)</th>
                        <th>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dbState?.turfs || [activeTurf]).map(t => {
                        const turfBookings = (dbState?.bookings || []).filter(b => b.turfId === t.id && b.status !== 'Cancelled');
                        const turfRevenue = turfBookings.reduce((sum, b) => sum + b.totalPriceRupees, 0);
                        const totalRev = (dbState?.bookings || []).reduce((sum, b) => sum + b.totalPriceRupees, 0) || 1;
                        const sharePct = Math.round((turfRevenue / totalRev) * 100);

                        return (
                          <tr key={t.id}>
                            <td><strong>{getSportIcon(t.sport)} {t.name}</strong></td>
                            <td><span className="court-num-tag">{t.sport}</span></td>
                            <td><strong>{turfBookings.length} Matches</strong></td>
                            <td style={{ color: accentHex, fontSize: '15px', fontWeight: 800 }}>
                              ₹{turfRevenue.toLocaleString('en-IN')}
                            </td>
                            <td>
                              <div className="turf-actions-cluster" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ flex: 1, height: '6px', background: isLight ? '#EAF1E9' : 'rgba(13, 148, 136, 0.15)', borderRadius: '999px', overflow: 'hidden', minWidth: '60px' }}>
                                  <div style={{ width: `${Math.max(5, sharePct)}%`, height: '100%', background: isLight ? `linear-gradient(90deg, ${accentHex}, ${successHex})` : 'linear-gradient(90deg, #0d9488, #2ec4b6)', borderRadius: '999px' }} />
                                </div>
                                <span style={{ fontSize: '12px', fontWeight: 700, minWidth: '32px' }}>{sharePct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View: High-Density Rich Cards (All stats visible without scroll) */}
                <div className="mobile-revenue-cards-list">
                  {(dbState?.turfs || [activeTurf]).map(t => {
                    const turfBookings = (dbState?.bookings || []).filter(b => b.turfId === t.id && b.status !== 'Cancelled');
                    const turfRevenue = turfBookings.reduce((sum, b) => sum + b.totalPriceRupees, 0);
                    const totalRev = (dbState?.bookings || []).reduce((sum, b) => sum + b.totalPriceRupees, 0) || 1;
                    const sharePct = Math.round((turfRevenue / totalRev) * 100);

                    return (
                      <div key={`m-rev-${t.id}`} className="mobile-venue-revenue-card">
                        <div className="mobile-venue-head">
                          <div className="mobile-venue-name-group">
                            <span className="mobile-venue-icon">{getSportIcon(t.sport)}</span>
                            <div className="mobile-venue-name-col">
                              <strong className="mobile-venue-title" title={t.name}>{t.name}</strong>
                              <div className="mobile-venue-tags">
                                <span className="court-num-tag">{t.sport}</span>
                                <span className="mobile-venue-matches">· {turfBookings.length} Matches</span>
                              </div>
                            </div>
                          </div>
                          <div className="mobile-venue-rev-badge">
                            <span className="mobile-venue-amount">₹{turfRevenue.toLocaleString('en-IN')}</span>
                            <span className="mobile-venue-share-tag">{sharePct}% share</span>
                          </div>
                        </div>
                        <div className="mobile-venue-bar-track">
                          <div className="mobile-venue-bar-fill" style={{ width: `${Math.max(5, sharePct)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* ==========================================================================
              TAB 6: SETTINGS
              ========================================================================== */}
          {activeTab === 'settings' && (
            <section id="section-settings" className="section-block">
              <div className="view-subhead-banner glass-panel" style={{ marginBottom: '20px' }}>
                <div>
                  <span className="badge-mint-sub">WORKSPACE PREFERENCES</span>
                  <h2>Owner &amp; Arena Settings</h2>
                  <p>Configure turf operating settings and notification preferences.</p>
                </div>
              </div>

              <div className="settings-section glass-panel">
                <h3>📍 Active Turf: {activeTurf.name}</h3>
                <p>Location: {activeTurf.location.address}, {activeTurf.location.city}</p>
                <p>Operating Timings: {formatHour(activeTurf.operatingHours.openHour)} to {formatHour(activeTurf.operatingHours.closeHour)}</p>
                <button
                  type="button"
                  className="button primary-cta mint-btn"
                  style={{ marginTop: '14px' }}
                  onClick={() => setEditTurfModalOpen(true)}
                >
                  ✏️ Edit This Turf
                </button>
              </div>
            </section>
          )}

          {/* Bottom Brand Mark */}
          <footer className="felvra-footer-strip">
            <span className="brand-wordmark">FELVRA · TURF ARENA</span>
            <span className="author-handle">Production Owner &amp; User Booking System</span>
          </footer>
        </div>
      </main>

      {/* MODAL 1: SET LEAVE RANGE */}
      {leaveModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setLeaveModalOpen(false)}>
          <div className="dark-modal-card glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dark-modal-header">
              <div>
                <span className="modal-mint-eyebrow">TURF HOLIDAYS &amp; LEAVE</span>
                <h3>Set Leave / Closed Period</h3>
              </div>
              <button type="button" className="dark-modal-close" onClick={() => setLeaveModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleApplyLeaveRange} className="dark-modal-body">
              <div className="dark-modal-fields">
                <p style={{ fontSize: '13px', color: '#a4c4bb' }}>
                  Setting leave for <strong>{activeTurf.name}</strong> during <strong>{currentMonth.monthName} {currentMonth.year}</strong>.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="modal-field">
                    <label>Start Day ({currentMonth.monthName})</label>
                    <input
                      type="number"
                      min="1"
                      max={daysInCurrentMonth.length}
                      value={leaveStartDay}
                      onChange={(e) => setLeaveStartDay(parseInt(e.target.value) || 1)}
                      required
                    />
                  </div>
                  <div className="modal-field">
                    <label>End Day ({currentMonth.monthName})</label>
                    <input
                      type="number"
                      min={leaveStartDay}
                      max={daysInCurrentMonth.length}
                      value={leaveEndDay}
                      onChange={(e) => setLeaveEndDay(parseInt(e.target.value) || daysInCurrentMonth.length)}
                      required
                    />
                  </div>
                </div>

                <div className="modal-field">
                  <label>Leave Reason (Shown to Users)</label>
                  <input
                    type="text"
                    value={customLeaveReason}
                    onChange={(e) => setCustomLeaveReason(e.target.value)}
                    placeholder="e.g. Turf Resurfacing / Staff Holiday"
                    required
                  />
                </div>
              </div>

              <div className="dark-modal-footer">
                <button type="button" className="button secondary glass-btn" onClick={() => setLeaveModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="button primary-cta mint-btn" style={{ background: coralHex, borderColor: coralHex, color: '#fff' }}>
                  🏖️ Confirm &amp; Mark Leave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD PRICING RULE */}
      {pricingModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setPricingModalOpen(false)}>
          <div className="dark-modal-card glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dark-modal-header">
              <div>
                <span className="modal-mint-eyebrow">DYNAMIC PRICING ENGINE</span>
                <h3>Add Pricing Rule for {activeTurf.name}</h3>
              </div>
              <button type="button" className="dark-modal-close" onClick={() => setPricingModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleAddPricingRule} className="dark-modal-body">
              <div className="dark-modal-fields">
                <div className="modal-field">
                  <label>Booking Duration</label>
                  <select
                    value={ruleDuration}
                    onChange={(e) => setRuleDuration(Number(e.target.value))}
                    style={{ padding: '10px', borderRadius: '8px', background: isLight ? '#FFFFFF' : '#09241f', color: softInkHex, border: `1px solid ${isLight ? '#DDE7DD' : '#2ec4b6'}` }}
                  >
                    <option value={1}>1 Hour</option>
                    <option value={2}>2 Hours</option>
                    <option value={3}>3 Hours</option>
                    <option value={4}>4 Hours</option>
                  </select>
                </div>

                <div className="modal-field">
                  <label>Group Size / Member Count</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={ruleMembers}
                    onChange={(e) => setRuleMembers(Number(e.target.value))}
                    placeholder="e.g. 3, 5, 10"
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>Price (₹ Indian Rupees)</label>
                  <input
                    type="number"
                    min="50"
                    step="50"
                    value={rulePrice}
                    onChange={(e) => setRulePrice(Number(e.target.value))}
                    placeholder="e.g. 200, 500, 1000"
                    required
                  />
                </div>
              </div>

              <div className="dark-modal-footer">
                <button type="button" className="button secondary glass-btn" onClick={() => setPricingModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="button primary-cta mint-btn">
                  💾 Save Pricing Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT TURF DETAILS */}
      {editTurfModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setEditTurfModalOpen(false)}>
          <div className="dark-modal-card glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dark-modal-header">
              <div>
                <span className="modal-mint-eyebrow">TURF MANAGEMENT</span>
                <h3>Edit {activeTurf.name}</h3>
              </div>
              <button type="button" className="dark-modal-close" onClick={() => setEditTurfModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleSaveTurfDetails} className="dark-modal-body">
              <div className="dark-modal-fields">
                <div className="modal-field">
                  <label>Turf Commercial Name</label>
                  <input
                    type="text"
                    value={turfNameInput}
                    onChange={(e) => setTurfNameInput(e.target.value)}
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>Turf Description</label>
                  <textarea
                    rows={3}
                    value={turfDescInput}
                    onChange={(e) => setTurfDescInput(e.target.value)}
                    style={{ padding: '10px', borderRadius: '8px', background: '#09241f', color: '#fff', border: '1px solid rgba(46,196,182,0.3)', width: '100%' }}
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>Street Address / Location</label>
                  <input
                    type="text"
                    value={turfAddressInput}
                    onChange={(e) => setTurfAddressInput(e.target.value)}
                    required
                  />
                </div>

                <div className="modal-field" style={{ marginTop: '4px' }}>
                  <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span>Operating Timings (Manual 12h & Presets)</span>
                    <span className="time-live-badge">
                      {turfOpenHour === 0 && turfCloseHour === 24
                        ? '⚡ 24 Hours (Open 24/7)'
                        : `${formatHour(turfOpenHour)} to ${turfCloseHour === 24 ? '12:00 AM (Midnight)' : formatHour(turfCloseHour)}`}
                    </span>
                  </label>

                  {/* Quick Operating Presets */}
                  <div className="preset-timings-strip">
                    <button
                      type="button"
                      className={`timing-preset-pill ${turfOpenHour === 0 && turfCloseHour === 24 ? 'active-preset' : ''}`}
                      onClick={() => {
                        setTurfOpenHour(0);
                        setTurfCloseHour(24);
                      }}
                    >
                      ⚡ 24 Hours (Open 24/7)
                    </button>
                    <button
                      type="button"
                      className={`timing-preset-pill ${turfOpenHour === 6 && turfCloseHour === 24 ? 'active-preset' : ''}`}
                      onClick={() => {
                        setTurfOpenHour(6);
                        setTurfCloseHour(24);
                      }}
                    >
                      🌙 Till Midnight (06:00 AM – 12:00 AM)
                    </button>
                    <button
                      type="button"
                      className={`timing-preset-pill ${turfOpenHour === 6 && turfCloseHour === 23 ? 'active-preset' : ''}`}
                      onClick={() => {
                        setTurfOpenHour(6);
                        setTurfCloseHour(23);
                      }}
                    >
                      🌆 Standard (06:00 AM – 11:00 PM)
                    </button>
                    <button
                      type="button"
                      className={`timing-preset-pill ${turfOpenHour === 6 && turfCloseHour === 18 ? 'active-preset' : ''}`}
                      onClick={() => {
                        setTurfOpenHour(6);
                        setTurfCloseHour(18);
                      }}
                    >
                      ☀️ Daytime (06:00 AM – 06:00 PM)
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: '12px' }}>
                    {/* Opening Time (12h AM/PM) */}
                    <div className="time-12h-control-group">
                      <label className="time-control-label">
                        <span>Opening Time</span>
                        <span className="time-live-badge">{formatHour(turfOpenHour)}</span>
                      </label>
                      <div className="time-input-row">
                        <select
                          value={turfOpenHour}
                          onChange={(e) => setTurfOpenHour(Number(e.target.value))}
                          className="time-select-dropdown"
                        >
                          {Array.from({ length: 24 }).map((_, h) => (
                            <option key={h} value={h}>
                              {h === 0 ? '12:00 AM (Midnight Start)' : formatHour(h)}
                            </option>
                          ))}
                        </select>
                        <div className="ampm-toggle-cluster">
                          <button
                            type="button"
                            className={`ampm-btn ${turfOpenHour < 12 ? 'active-ampm' : ''}`}
                            onClick={() => {
                              if (turfOpenHour >= 12) setTurfOpenHour(turfOpenHour - 12);
                            }}
                          >
                            AM
                          </button>
                          <button
                            type="button"
                            className={`ampm-btn ${turfOpenHour >= 12 ? 'active-ampm' : ''}`}
                            onClick={() => {
                              if (turfOpenHour < 12) setTurfOpenHour(turfOpenHour + 12);
                            }}
                          >
                            PM
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Closing Time (12h AM/PM) */}
                    <div className="time-12h-control-group">
                      <label className="time-control-label">
                        <span>Closing Time</span>
                        <span className="time-live-badge">{turfCloseHour === 24 ? '12:00 AM (Midnight)' : formatHour(turfCloseHour)}</span>
                      </label>
                      <div className="time-input-row">
                        <select
                          value={turfCloseHour}
                          onChange={(e) => setTurfCloseHour(Number(e.target.value))}
                          className="time-select-dropdown"
                        >
                          {Array.from({ length: 25 }).map((_, h) => {
                            if (h === 0) return null;
                            return (
                              <option key={h} value={h}>
                                {h === 24 ? '12:00 AM (Midnight)' : formatHour(h)}
                              </option>
                            );
                          })}
                        </select>
                        <div className="ampm-toggle-cluster">
                          <button
                            type="button"
                            className={`ampm-btn ${turfCloseHour < 12 || turfCloseHour === 24 ? 'active-ampm' : ''}`}
                            onClick={() => {
                              if (turfCloseHour >= 12 && turfCloseHour < 24) setTurfCloseHour(turfCloseHour - 12);
                            }}
                          >
                            AM
                          </button>
                          <button
                            type="button"
                            className={`ampm-btn ${turfCloseHour >= 12 && turfCloseHour < 24 ? 'active-ampm' : ''}`}
                            onClick={() => {
                              if (turfCloseHour < 12) setTurfCloseHour(turfCloseHour + 12);
                            }}
                          >
                            PM
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="dark-modal-footer">
                <button type="button" className="button secondary glass-btn" onClick={() => setEditTurfModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="button primary-cta mint-btn">
                  💾 Update Turf Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: ADD WALKIN BOOKING */}
      {newWalkinModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setNewWalkinModalOpen(false)}>
          <div className="dark-modal-card glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dark-modal-header">
              <div>
                <span className="modal-mint-eyebrow">NEW WALK-IN MATCH</span>
                <h3>Add Booking for {activeTurf.name}</h3>
              </div>
              <button type="button" className="dark-modal-close" onClick={() => setNewWalkinModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateWalkinBooking} className="dark-modal-body">
              <div className="dark-modal-fields">
                <p style={{ fontSize: '13px', color: accentHex }}>
                  Date: <strong>{selectedDateStr}</strong>
                </p>

                <div className="modal-field">
                  <label>Player / Captain Name</label>
                  <input
                    type="text"
                    value={walkinPlayer}
                    onChange={(e) => setWalkinPlayer(e.target.value)}
                    placeholder="e.g. Vignesh K"
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>Player Phone (WhatsApp)</label>
                  <input
                    type="tel"
                    value={walkinPhone}
                    onChange={(e) => setWalkinPhone(e.target.value)}
                    placeholder="+91 98421 23456"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div className="modal-field">
                    <label>Start Hour</label>
                    <select
                      value={walkinStartHour}
                      onChange={(e) => setWalkinStartHour(Number(e.target.value))}
                      style={{ width: '100%' }}
                    >
                      {Array.from({ length: 24 }).map((_, h) => {
                        const isOpen = isHourInOperatingHours(activeTurf, h);
                        const isPast = isSlotInPast(selectedDateStr, h);
                        if (!isOpen || isPast) return null;
                        return (
                          <option key={h} value={h}>
                            {formatHour(h)}
                          </option>
                        );
                      })}
                      {Array.from({ length: 24 }).filter((_, h) => isHourInOperatingHours(activeTurf, h) && !isSlotInPast(selectedDateStr, h)).length === 0 && (
                        <option disabled value="">⚠️ All hours have passed on this date</option>
                      )}
                    </select>
                  </div>
                  <div className="modal-field">
                    <label>Duration</label>
                    <select
                      value={walkinDuration}
                      onChange={(e) => setWalkinDuration(Number(e.target.value))}
                      style={{ width: '100%' }}
                    >
                      <option value={1}>1 Hour</option>
                      <option value={2}>2 Hours</option>
                      <option value={3}>3 Hours</option>
                    </select>
                  </div>
                  {isShuttleCourtTurf(activeTurf) && (
                    <div className="modal-field">
                      <label>Shuttle Players (Person Rate)</label>
                      <input
                        type="number"
                        min="1"
                        max="25"
                        value={walkinMembers}
                        onChange={(e) => setWalkinMembers(Number(e.target.value))}
                        required
                      />
                    </div>
                  )}
                </div>

                {(() => {
                  const walkinQuote = calculateDynamicPrice(activeTurf, walkinDuration, walkinMembers);
                  return (
                    <div className="walkin-quote-box">
                      <span className="walkin-quote-desc">{walkinQuote.ruleExplanation}</span>
                      <strong className="walkin-quote-price">
                        ₹{walkinQuote.price.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  );
                })()}
              </div>

              <div className="dark-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="button secondary glass-btn"
                  style={{ borderColor: 'rgba(217, 119, 6, 0.45)', color: '#d97706', fontSize: '12px', fontWeight: 700, padding: '8px 14px' }}
                  onClick={() => {
                    handleToggleSlot(walkinStartHour);
                    setNewWalkinModalOpen(false);
                  }}
                  title="Mark this slot for maintenance / slot off"
                >
                  🏖️ Mark Slot Off
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="button secondary glass-btn" onClick={() => setNewWalkinModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button primary-cta mint-btn">
                    ✓ Confirm &amp; Reserve Slots
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: REGISTER NEW TEAM & CAPTAIN */}
      {registerTeamModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setRegisterTeamModalOpen(false)}>
          <div className="dark-modal-card glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="dark-modal-header">
              <div>
                <span className="modal-mint-eyebrow">TEAM &amp; PLAYER DIRECTORY</span>
                <h3>Register Team &amp; Captain</h3>
              </div>
              <button type="button" className="dark-modal-close" onClick={() => setRegisterTeamModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleRegisterTeam} className="dark-modal-body">
              <div className="dark-modal-fields">
                <div className="modal-field">
                  <label>Captain / Contact Person Name *</label>
                  <input
                    type="text"
                    value={newCaptainName}
                    onChange={(e) => setNewCaptainName(e.target.value)}
                    placeholder="e.g. Karthik Raja"
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>Team / Squad Name</label>
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="e.g. Madurai Strikers FC"
                  />
                </div>

                <div className="modal-field">
                  <label>WhatsApp Phone Number *</label>
                  <input
                    type="tel"
                    value={newCaptainPhone}
                    onChange={(e) => setNewCaptainPhone(e.target.value)}
                    placeholder="e.g. +91 98421 23456"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="modal-field">
                    <label>Sport</label>
                    <select
                      value={newTeamSport}
                      onChange={(e) => setNewTeamSport(e.target.value)}
                      style={{ padding: '10px', borderRadius: '8px', background: isLight ? '#FFFFFF' : '#09241f', color: softInkHex, border: `1px solid ${isLight ? '#DDE7DD' : '#2ec4b6'}`, width: '100%' }}
                    >
                      <option value="Football">⚽ Football</option>
                      <option value="Cricket">🏏 Cricket</option>
                      <option value="Badminton">🏸 Badminton</option>
                    </select>
                  </div>
                  <div className="modal-field">
                    <label>Preferred Turf</label>
                    <input
                      type="text"
                      disabled
                      value={activeTurf.name}
                      style={{ padding: '10px', borderRadius: '8px', background: 'rgba(5, 18, 15, 0.6)', color: '#8ea89d', border: '1px solid rgba(46,196,182,0.2)' }}
                    />
                  </div>
                </div>

                <div className="modal-field">
                  <label>Notes / Schedule Preferences</label>
                  <input
                    type="text"
                    value={newTeamNotes}
                    onChange={(e) => setNewTeamNotes(e.target.value)}
                    placeholder="e.g. Weekend evening slots, leather ball match squad"
                  />
                </div>
              </div>

              <div className="dark-modal-footer">
                <button type="button" className="button secondary glass-btn" onClick={() => setRegisterTeamModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="button primary-cta mint-btn">
                  ✓ Save Team to Directory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: TEAM & CAPTAIN MATCH HISTORY */}
      {selectedTeamHistory && (
        <div className="dark-modal-backdrop" onClick={() => setSelectedTeamHistory(null)}>
          <div className="dark-modal-card glass-panel" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="dark-modal-header">
              <div>
                <span className="modal-mint-eyebrow">TEAM PROFILE &amp; MATCH RECORDS</span>
                <h3>{selectedTeamHistory.name}</h3>
                <span style={{ fontSize: '13px', color: '#8ea89d' }}>
                  👑 Capt. {selectedTeamHistory.captain} · {selectedTeamHistory.phone}
                </span>
              </div>
              <button type="button" className="dark-modal-close" onClick={() => setSelectedTeamHistory(null)}>✕</button>
            </div>

            <div className="dark-modal-body">
              {/* Metrics Triad */}
              <div className="team-history-stats-triad">
                <div className="player-metric-box">
                  <small>MATCHES PLAYED</small>
                  <strong>{selectedTeamHistory.matchesPlayed} Matches</strong>
                </div>
                <div className="player-metric-box highlight-metric">
                  <small>TOTAL SPENT</small>
                  <strong className="spent-val">{selectedTeamHistory.totalSpent}</strong>
                </div>
                <div className="player-metric-box">
                  <small>LOYALTY TIER</small>
                  <strong style={{ color: selectedTeamHistory.tier.includes('VIP') ? accentHex : selectedTeamHistory.tier.includes('PRO') ? (isLight ? '#E5B94F' : '#f4a261') : softInkHex }}>
                    {selectedTeamHistory.tier}
                  </strong>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <a
                  href={`https://wa.me/${selectedTeamHistory.phone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(selectedTeamHistory.captain)},%20regarding%20your%20next%20match%20at%20${encodeURIComponent(activeTurf.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="player-wa-action-btn"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <span className="wa-icon-glow">💬</span>
                  <span>WhatsApp Captain</span>
                </a>
                <button
                  type="button"
                  className="button primary-cta mint-btn"
                  style={{ flex: 1, fontSize: '12.5px' }}
                  onClick={() => {
                    setWalkinPlayer(selectedTeamHistory.captain);
                    setWalkinPhone(selectedTeamHistory.phone);
                    setSelectedTeamHistory(null);
                    openNewBookingModal();
                  }}
                >
                  + Book Match for This Team
                </button>
              </div>

              {/* Match History List */}
              <h4 style={{ fontSize: '14px', color: accentHex, margin: '0 0 10px 0', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                Confirmed Match Records ({selectedTeamHistory.bookings.length})
              </h4>

              {selectedTeamHistory.bookings.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', background: 'rgba(5,18,15,0.5)', borderRadius: '10px', color: '#8ea89d', fontSize: '13px' }}>
                  No matches recorded yet for this team. Click &quot;+ Book Match for This Team&quot; above to schedule one.
                </div>
              ) : (
                <div className="team-matches-list">
                  {selectedTeamHistory.bookings.map((b) => (
                    <div key={b.id} className="team-match-item-row">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <span style={{ fontWeight: 800 }} className="team-history-datetime">
                          📅 {b.dateStr} · {b.startTime} → {b.endTime}
                        </span>
                        <span style={{ fontSize: '11px', color: '#8ea89d' }}>
                          🏟️ {b.turfName} · {b.durationHours} hr match ({b.membersCount} players)
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontWeight: 800, color: accentHex, fontSize: '13.5px' }}>
                          ₹{b.totalPriceRupees}
                        </span>
                        <span className="booking-status-chip status-confirmed" style={{ fontSize: '10px', padding: '2px 8px' }}>
                          {b.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Delete / Remove Team option if registered */}
              {selectedTeamHistory.isRegistered && (
                <div style={{ marginTop: '20px', borderTop: '1px solid rgba(224,122,95,0.2)', paddingTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => handleDeleteTeam(selectedTeamHistory.id)}
                    style={{ background: 'transparent', border: 'none', color: coralHex, fontSize: '12px', cursor: 'pointer' }}
                  >
                    🗑️ Remove Team from Directory
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==========================================================================
          MODAL 7: CREATE TURF ARENA MODAL (ULTRA-LUXURY LIQUID GLASS & DYNAMIC LIVE PREVIEW)
          ========================================================================== */}
      {createTurfModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setCreateTurfModalOpen(false)}>
          <div
            className="dark-modal-card glass-panel liquid-modal-card"
            style={{
              maxWidth: '680px',
              width: '94%',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* PINNED STICKY HEADER */}
            <div className="liquid-modal-header" style={{ flexShrink: 0 }}>
              <div className="liquid-modal-title-group">
                <span className="liquid-modal-icon-badge" style={{ fontSize: '24px' }}>
                  {getSportIcon(newTurfSport)}
                </span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                    <span className="modal-mint-eyebrow">✨ NEW VENUE LISTING</span>
                    <span className="modal-dynamic-badge">DYNAMIC SYNC</span>
                  </div>
                  <h3 className="liquid-modal-title">Create New Turf Arena</h3>
                  <p className="liquid-modal-subtitle">
                    Configure ground specs, sport rules, hourly rates &amp; instant live slots
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="liquid-modal-close-btn"
                onClick={() => setCreateTurfModalOpen(false)}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* FORM WRAPPER WITH SCROLLABLE BODY & PINNED FOOTER */}
            <form
              onSubmit={handleCreateTurfSubmit}
              className="liquid-modal-form-wrap"
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: '1 1 auto',
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              {/* SCROLLABLE BODY */}
              <div
                className="liquid-modal-body"
                style={{
                  flex: '1 1 auto',
                  overflowY: 'auto',
                  minHeight: 0,
                  padding: '18px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px'
                }}
              >
                {createTurfError && (
                  <div className="liquid-error-banner">
                    ⚠️ {createTurfError}
                  </div>
                )}

                {/* LIVE REAL-TIME CARD PREVIEW */}
                <div className="turf-live-preview-box">
                  <div className="live-preview-box-badge">
                    <span className="pulse-dot"></span> LIVE VENUE CARD PREVIEW
                  </div>
                  <div className="turf-preview-compact-card">
                    <div className="preview-media-col">
                      <img
                        src={newTurfImage || 'https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?auto=format&fit=crop&w=800&q=80'}
                        alt="Turf preview"
                        className="preview-media-img"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                      <span className="preview-sport-pill">
                        {getSportIcon(newTurfSport)} {newTurfSport}
                      </span>
                    </div>
                    <div className="preview-info-col">
                      <div className="preview-top-row">
                        <h4 className="preview-turf-heading">
                          {newTurfName.trim() || 'Madurai Champions Turf Arena'}
                        </h4>
                        <div className="preview-rate-badge">
                          ₹{newTurfRate}<small>/hr</small>
                        </div>
                      </div>
                      <div className="preview-meta-row">
                        <span>📍 {newTurfArea.trim() || 'KK Nagar'}, Madurai</span>
                        <span>⏰ {formatHour(newTurfOpenHour)} – {formatHour(newTurfCloseHour)}</span>
                      </div>
                      <div className="preview-amenities-pills">
                        {newTurfAmenities.slice(0, 3).map(a => (
                          <span key={a} className="preview-tiny-pill">✓ {a}</span>
                        ))}
                        {newTurfAmenities.length > 3 && (
                          <span className="preview-tiny-pill">+{newTurfAmenities.length - 3} more</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 1: BASIC VENUE INFO */}
                <div className="liquid-section-divider">
                  <span>01. BASIC VENUE &amp; WEB LISTING SPECS</span>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '14px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Turf Arena Name *</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">🏟️</span>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Royal Striker Pitch"
                        value={newTurfName}
                        onChange={(e) => setNewTurfName(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Primary Sport</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">{getSportIcon(newTurfSport)}</span>
                      <select
                        value={newTurfSport}
                        onChange={(e) => {
                          const sport = e.target.value as 'Football' | 'Cricket' | 'Badminton' | 'Tennis';
                          setNewTurfSport(sport);
                          if (sport === 'Football') {
                            setNewTurfImage('https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?auto=format&fit=crop&w=1200&q=80');
                          } else if (sport === 'Cricket') {
                            setNewTurfImage('https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80');
                          } else if (sport === 'Badminton') {
                            setNewTurfImage('https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80');
                          } else if (sport === 'Tennis') {
                            setNewTurfImage('https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80');
                          }
                        }}
                        className="liquid-input-field"
                      >
                        <option value="Football">⚽ Football</option>
                        <option value="Cricket">🏏 Cricket</option>
                        <option value="Badminton">🏸 Badminton</option>
                        <option value="Tennis">🎾 Tennis</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Format / Subtitle</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">🏅</span>
                      <input
                        type="text"
                        placeholder="e.g. Tournament Ready · 7-a-Side Full Size"
                        value={newTurfSubtitle}
                        onChange={(e) => setNewTurfSubtitle(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Surface Tag &amp; Badge</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">✨</span>
                      <input
                        type="text"
                        placeholder="e.g. High Performance All-Weather AstroTurf"
                        value={newTurfSurfaceTag}
                        onChange={(e) => setNewTurfSurfaceTag(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: LOCATION, PARKING & PRICING */}
                <div className="liquid-section-divider">
                  <span>02. LOCATION, PARKING &amp; PRICING</span>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '14px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">City</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">🌆</span>
                      <select
                        value={newTurfCity}
                        onChange={(e) => setNewTurfCity(e.target.value as 'Madurai' | 'Bengaluru')}
                        className="liquid-input-field"
                      >
                        <option value="Madurai">Madurai</option>
                        <option value="Bengaluru">Bengaluru</option>
                      </select>
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Location / Area *</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${newTurfName || 'Turf'} ${newTurfArea} ${newTurfCity}`.trim())}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: '11px', color: accentHex, fontWeight: 700, textDecoration: 'underline' }}
                      >
                        📍 Mark on Google Maps (GMB) ↗
                      </a>
                    </label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">📍</span>
                      <input
                        type="text"
                        required
                        placeholder="e.g. KK Nagar, Anna Nagar"
                        value={newTurfArea}
                        onChange={(e) => setNewTurfArea(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Distance (km)</label>
                    <div className="liquid-input-wrap">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={newTurfDistanceKm}
                        onChange={(e) => setNewTurfDistanceKm(Number(e.target.value))}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Drive Time (mins)</label>
                    <div className="liquid-input-wrap">
                      <input
                        type="number"
                        min="1"
                        value={newTurfDriveMins}
                        onChange={(e) => setNewTurfDriveMins(Number(e.target.value))}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Parking Note</label>
                    <div className="liquid-input-wrap">
                      <input
                        type="text"
                        placeholder="Free Valet & Bike Stand"
                        value={newTurfParkingNote}
                        onChange={(e) => setNewTurfParkingNote(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Base Rate (₹/hr) *</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">₹</span>
                      <input
                        type="number"
                        min="100"
                        step="50"
                        required
                        value={newTurfRate}
                        onChange={(e) => setNewTurfRate(Number(e.target.value))}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Peak Rate (₹/hr)</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">⚡</span>
                      <input
                        type="number"
                        min="100"
                        step="50"
                        value={newTurfPeakRate}
                        onChange={(e) => setNewTurfPeakRate(Number(e.target.value))}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Morning / Promo Offer</label>
                    <div className="liquid-input-wrap">
                      <input
                        type="text"
                        placeholder="15% OFF for morning matches"
                        value={newTurfDiscountOffer}
                        onChange={(e) => setNewTurfDiscountOffer(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 3: OPERATING SCHEDULE */}
                <div className="liquid-section-divider">
                  <span>03. OPERATING SCHEDULE</span>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Opening Hour</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">⏰</span>
                      <select
                        value={newTurfOpenHour}
                        onChange={(e) => setNewTurfOpenHour(Number(e.target.value))}
                        className="liquid-input-field"
                      >
                        <option value={0}>12:00 AM Midnight (24/7)</option>
                        <option value={5}>05:00 AM Early Bird</option>
                        <option value={6}>06:00 AM Standard</option>
                        <option value={7}>07:00 AM</option>
                        <option value={8}>08:00 AM</option>
                        <option value={9}>09:00 AM</option>
                      </select>
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Closing Hour</label>
                    <div className="liquid-input-wrap">
                      <span className="liquid-input-icon">🌙</span>
                      <select
                        value={newTurfCloseHour}
                        onChange={(e) => setNewTurfCloseHour(Number(e.target.value))}
                        className="liquid-input-field"
                      >
                        <option value={24}>12:00 AM Midnight (24/7)</option>
                        <option value={23}>11:00 PM Standard</option>
                        <option value={22}>10:00 PM</option>
                        <option value={21}>09:00 PM</option>
                        <option value={20}>08:00 PM</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* SECTION 4: COVER IMAGE & PRESETS */}
                <div className="liquid-section-divider">
                  <span>04. TURF COVER IMAGE &amp; PRESETS</span>
                </div>

                <div className="liquid-field-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="liquid-label">Turf Photo URL</label>
                    <span className="liquid-sub-label">Choose a preset or paste custom photo link</span>
                  </div>
                  
                  {/* Instant Preset Buttons */}
                  <div className="photo-presets-cloud">
                    {[
                      { label: '⚽ FIFA Pitch', url: 'https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?auto=format&fit=crop&w=1200&q=80' },
                      { label: '🏏 Cricket Arena', url: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80' },
                      { label: '🏸 Badminton Court', url: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80' },
                      { label: '🎾 Tennis Hardcourt', url: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80' },
                    ].map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        className={`photo-preset-chip ${newTurfImage === preset.url ? 'active-preset' : ''}`}
                        onClick={() => setNewTurfImage(preset.url)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '6px' }}>
                    <div className="liquid-input-wrap" style={{ flex: 1 }}>
                      <span className="liquid-input-icon">🖼️</span>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/..."
                        value={newTurfImage}
                        onChange={(e) => setNewTurfImage(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                    <div className="liquid-image-preview-thumb">
                      <img
                        src={newTurfImage || 'https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?auto=format&fit=crop&w=800&q=80'}
                        alt="Turf thumbnail"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 5: AMENITIES & FACILITIES */}
                <div className="liquid-section-divider">
                  <span>05. AMENITIES &amp; FACILITIES</span>
                  <span className="amenities-badge-count">{newTurfAmenities.length} SELECTED</span>
                </div>

                <div className="liquid-field-group">
                  <div className="amenities-chip-cloud">
                    {[
                      { name: 'Pro LED', icon: '⚡' },
                      { name: 'Lockers', icon: '🔐' },
                      { name: 'Physio Kit', icon: '🩹' },
                      { name: 'Valet Parking', icon: '🅿️' },
                      { name: 'FIFA Balls', icon: '⚽' },
                      { name: 'Gallery', icon: '🏟️' },
                      { name: 'Floodlights', icon: '💡' },
                      { name: 'Changing Room', icon: '🚿' },
                      { name: 'Water Dispenser', icon: '💧' },
                      { name: 'Sports Cafe', icon: '☕' },
                    ].map(amenity => {
                      const isSelected = newTurfAmenities.includes(amenity.name);
                      return (
                        <button
                          key={amenity.name}
                          type="button"
                          onClick={() => {
                            setNewTurfAmenities(prev =>
                              isSelected ? prev.filter(a => a !== amenity.name) : [...prev, amenity.name]
                            );
                          }}
                          className={`amenity-chip-btn ${isSelected ? 'active-chip' : ''}`}
                        >
                          <span className="amenity-chip-icon">{amenity.icon}</span>
                          <span>{amenity.name}</span>
                          <span className="amenity-chip-check">{isSelected ? '✓' : '+'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 6: PITCH DIMENSIONS & SURFACE ENGINEERING */}
                <div className="liquid-section-divider">
                  <span>06. PITCH SPECS &amp; SURFACE ENGINEERING</span>
                </div>

                <div className="liquid-field-group">
                  <label className="liquid-label">About Pitch &amp; Surface Engineering</label>
                  <textarea
                    rows={3}
                    placeholder="Describe turf yarn, shock absorption, bounce & tournament readiness..."
                    value={newTurfDescription}
                    onChange={(e) => setNewTurfDescription(e.target.value)}
                    className="liquid-input-field"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', resize: 'vertical' }}
                  />
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Dimensions &amp; Sub-label</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <input
                        type="text"
                        placeholder="130 × 85 ft"
                        value={newTurfDimensions}
                        onChange={(e) => setNewTurfDimensions(e.target.value)}
                        className="liquid-input-field"
                      />
                      <input
                        type="text"
                        placeholder="7v7 Full Tournament"
                        value={newTurfDimensionsSub}
                        onChange={(e) => setNewTurfDimensionsSub(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Pile Height &amp; Sub-label</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <input
                        type="text"
                        placeholder="55 mm"
                        value={newTurfPileHeight}
                        onChange={(e) => setNewTurfPileHeight(e.target.value)}
                        className="liquid-input-field"
                      />
                      <input
                        type="text"
                        placeholder="FIFA Quality Pro Yarn"
                        value={newTurfPileHeightSub}
                        onChange={(e) => setNewTurfPileHeightSub(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Lighting Lux &amp; Sub-label</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <input
                        type="text"
                        placeholder="600 Lux"
                        value={newTurfLightingLux}
                        onChange={(e) => setNewTurfLightingLux(e.target.value)}
                        className="liquid-input-field"
                      />
                      <input
                        type="text"
                        placeholder="Broadcast Grade LED"
                        value={newTurfLightingSub}
                        onChange={(e) => setNewTurfLightingSub(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Infill Cushion &amp; Sub-label</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <input
                        type="text"
                        placeholder="15 mm"
                        value={newTurfInfillCushion}
                        onChange={(e) => setNewTurfInfillCushion(e.target.value)}
                        className="liquid-input-field"
                      />
                      <input
                        type="text"
                        placeholder="Pro ShockPad Underlay"
                        value={newTurfInfillSub}
                        onChange={(e) => setNewTurfInfillSub(e.target.value)}
                        className="liquid-input-field"
                      />
                    </div>
                  </div>
                </div>

                <div className="liquid-field-group">
                  <label className="liquid-label">Supported Sports &amp; Formats (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="5-a-Side & 6-a-Side Football, Box Cricket with Net Ceiling..."
                    value={newTurfSupportedFormats}
                    onChange={(e) => setNewTurfSupportedFormats(e.target.value)}
                    className="liquid-input-field"
                  />
                </div>

                {/* SECTION 7: DIRECTOR / MANAGER CONTACT & MAPS */}
                <div className="liquid-section-divider">
                  <span>07. DIRECTOR CONTACT &amp; GOOGLE MAPS</span>
                </div>

                <div className="form-group-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Director / Manager Name</label>
                    <input
                      type="text"
                      placeholder="Vikram (Director)"
                      value={newTurfManagerName}
                      onChange={(e) => setNewTurfManagerName(e.target.value)}
                      className="liquid-input-field"
                    />
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Response SLA</label>
                    <input
                      type="text"
                      placeholder="Replies within 4 mins"
                      value={newTurfManagerResponse}
                      onChange={(e) => setNewTurfManagerResponse(e.target.value)}
                      className="liquid-input-field"
                    />
                  </div>
                  <div className="liquid-field-group">
                    <label className="liquid-label">Contact Phone</label>
                    <input
                      type="text"
                      placeholder="+91 98421 23456"
                      value={newTurfManagerPhone}
                      onChange={(e) => setNewTurfManagerPhone(e.target.value)}
                      className="liquid-input-field"
                    />
                  </div>
                </div>
                <div className="liquid-field-group">
                  <label className="liquid-label">Google Maps / GMB Place Link (auto-syncs Turf Name)</label>
                  <input
                    type="url"
                    placeholder="https://www.google.com/maps/place/Your+Turf+Name/@..."
                    value={newTurfMapsUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewTurfMapsUrl(val);
                      const placeMatch = val.match(/\/maps\/place\/([^/@?#]+)/i);
                      if (placeMatch?.[1]) {
                        const decoded = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
                        if (decoded) setNewTurfName(decoded);
                      }
                    }}
                    className="liquid-input-field"
                  />
                </div>
              </div>

              {/* PINNED STICKY FOOTER ACTIONS - ALWAYS VISIBLE */}
              <div className="liquid-modal-footer" style={{ flexShrink: 0 }}>
                <button
                  type="button"
                  className="liquid-btn-cancel"
                  onClick={() => setCreateTurfModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="create-turf-highlight-btn"
                  style={{ padding: '12px 28px', fontSize: '13.5px' }}
                >
                  ✨ Publish New Turf
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================================================
          MODAL 8: OWNER AUTHENTICATION & PROFILE MODAL (PREMIUM LIQUID GLASS)
          ========================================================================== */}
      {authModalOpen && (
        <div className="dark-modal-backdrop" onClick={() => setAuthModalOpen(false)}>
          <div
            className="dark-modal-card glass-panel liquid-modal-card"
            style={{ maxWidth: '540px', width: '92%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="liquid-modal-header">
              <div className="liquid-modal-title-group">
                <span className="liquid-modal-icon-badge">
                  👑
                </span>
                <div>
                  <span className="modal-mint-eyebrow">
                    {ownerSession && authViewMode === 'profile' ? 'VERIFIED OWNER PROFILE' : 'TURF OWNER PORTAL'}
                  </span>
                  <h3 className="liquid-modal-title">
                    {ownerSession && authViewMode === 'profile' ? ownerSession.brand : 'Owner Portal Sign In'}
                  </h3>
                  <p className="liquid-modal-subtitle">
                    {ownerSession && authViewMode === 'profile'
                      ? `Signed in as ${ownerSession.name}`
                      : 'Login or register your sports arena to start managing'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="liquid-modal-close-btn"
                onClick={() => setAuthModalOpen(false)}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* TAB CONTENT: PROFILE VS AUTH FORM */}
            {ownerSession && authViewMode === 'profile' ? (
              <div className="liquid-modal-body">
                {/* Profile Hero Card */}
                <div className="liquid-profile-hero">
                  <div className="profile-hero-avatar-wrap">
                    <div className="profile-avatar-squircle">
                      <span>{ownerSession.name.slice(0, 2).toUpperCase()}</span>
                    </div>
                    <span className="profile-verified-badge" title="Verified Owner">👑</span>
                  </div>
                  <div className="profile-hero-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 className="profile-owner-name">{ownerSession.name}</h3>
                      <span className="profile-status-chip">✓ Verified Partner</span>
                    </div>
                    <span className="profile-venue-brand">{ownerSession.brand}</span>
                    <span className="profile-location-sub">📍 Madurai, Tamil Nadu</span>
                  </div>
                </div>

                {/* Metrics Triad */}
                <div className="liquid-profile-stats-grid">
                  <div className="liquid-stat-card">
                    <small>MANAGED TURFS</small>
                    <strong>{(dbState?.turfs || [activeTurf]).length} Venues</strong>
                  </div>
                  <div className="liquid-stat-card highlight-card">
                    <small>PORTAL STATUS</small>
                    <strong style={{ color: successHex }}>🟢 Live 24/7</strong>
                  </div>
                  <div className="liquid-stat-card">
                    <small>CUSTOMER RATING</small>
                    <strong>⭐ 4.95 / 5</strong>
                  </div>
                </div>

                {/* Contact Badges */}
                <div className="profile-contacts-box">
                  <div className="contact-pill-item">
                    <span className="contact-icon">📧</span>
                    <span className="contact-text">{ownerSession.email}</span>
                  </div>
                  <div className="contact-pill-item">
                    <span className="contact-icon">📞</span>
                    <span className="contact-text">{ownerSession.phone}</span>
                  </div>
                </div>

                {/* Actions Grid */}
                <div className="profile-actions-grid">
                  <button
                    type="button"
                    className="create-turf-highlight-btn"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => {
                      setAuthModalOpen(false);
                      setCreateTurfModalOpen(true);
                    }}
                  >
                    <span className="plus-symbol">＋</span>
                    <span>Create New Turf</span>
                  </button>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <button
                      type="button"
                      className="liquid-btn-secondary"
                      onClick={() => {
                        setAuthModalOpen(false);
                        handleTabChange('turfs');
                      }}
                    >
                      🏟️ Manage Turfs
                    </button>
                    <button
                      type="button"
                      className="liquid-btn-secondary"
                      onClick={() => {
                        setAuthModalOpen(false);
                        handleTabChange('calendar');
                      }}
                    >
                      📅 View Schedule
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px', borderTop: '1px solid rgba(46, 196, 182, 0.16)', marginTop: '6px' }}>
                    <button
                      type="button"
                      className="liquid-text-btn"
                      onClick={() => setAuthViewMode('form')}
                    >
                      🔄 Switch / Add Account
                    </button>
                    <button
                      type="button"
                      className="liquid-signout-btn"
                      onClick={() => {
                        void ownerSignOutFirebase();
                        setOwnerSession(null);
                        setAuthViewMode('form');
                        setToastMsg('Signed out of owner portal');
                      }}
                    >
                      🚪 Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="liquid-modal-body">
                {ownerSession && (
                  <div style={{ marginBottom: '14px' }}>
                    <button
                      type="button"
                      className="liquid-text-btn"
                      onClick={() => setAuthViewMode('profile')}
                    >
                      ← Back to Current Profile ({ownerSession.name.split(' ')[0]})
                    </button>
                  </div>
                )}

                {/* Segmented Liquid Glass Tabs */}
                <div className="liquid-auth-tabs">
                  <button
                    type="button"
                    className={`liquid-auth-tab-btn ${authTab === 'login' ? 'active-tab' : ''}`}
                    onClick={() => { setAuthTab('login'); setAuthErrorMsg(''); }}
                  >
                    🔑 Owner Sign In
                  </button>
                  <button
                    type="button"
                    className={`liquid-auth-tab-btn ${authTab === 'register' ? 'active-tab' : ''}`}
                    onClick={() => { setAuthTab('register'); setAuthErrorMsg(''); }}
                  >
                    ✨ Register Venue
                  </button>
                </div>

                {authErrorMsg && (
                  <div className="liquid-error-banner">
                    ⚠️ {authErrorMsg}
                  </div>
                )}

                {/* LOGIN FORM */}
                {authTab === 'login' && (
                  <form onSubmit={handleOwnerLoginSubmit} className="liquid-form-stack">
                    <div className="liquid-field-group">
                      <label className="liquid-label">Owner Email Address</label>
                      <div className="liquid-input-wrap">
                        <span className="liquid-input-icon">✉️</span>
                        <input
                          type="email"
                          required
                          placeholder="e.g. owner@turfarena.in"
                          value={authEmailInput}
                          onChange={(e) => setAuthEmailInput(e.target.value)}
                          className="liquid-input-field"
                        />
                      </div>
                    </div>

                    <div className="liquid-field-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label className="liquid-label">Password</label>
                        <button
                          type="button"
                          className="liquid-toggle-pass-btn"
                          onClick={() => setShowAuthPassword(!showAuthPassword)}
                        >
                          {showAuthPassword ? 'Hide 👁️' : 'Show 👁️'}
                        </button>
                      </div>
                      <div className="liquid-input-wrap">
                        <span className="liquid-input-icon">🔒</span>
                        <input
                          type={showAuthPassword ? 'text' : 'password'}
                          required
                          placeholder="Enter your owner password"
                          value={authPassInput}
                          onChange={(e) => setAuthPassInput(e.target.value)}
                          className="liquid-input-field"
                        />
                      </div>
                    </div>

                    {/* Quick Demo Fill */}
                    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                      <button
                        type="button"
                        className="demo-quick-pill"
                        onClick={() => {
                          setAuthEmailInput('bharath@turfarena.in');
                          setAuthPassInput('turfowner123');
                        }}
                      >
                        ⚡ <span>Demo Quick Fill:</span> <strong>bharath@turfarena.in</strong>
                      </button>
                    </div>

                    <div className="liquid-modal-footer">
                      <button
                        type="button"
                        className="liquid-btn-cancel"
                        onClick={() => setAuthModalOpen(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="create-turf-highlight-btn"
                        style={{ padding: '10px 24px', fontSize: '13px' }}
                      >
                        🔐 Sign In to Portal
                      </button>
                    </div>
                  </form>
                )}

                {/* REGISTER FORM */}
                {authTab === 'register' && (
                  <form onSubmit={handleOwnerRegisterSubmit} className="liquid-form-stack">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="liquid-field-group">
                        <label className="liquid-label">Your Full Name *</label>
                        <div className="liquid-input-wrap">
                          <span className="liquid-input-icon">👤</span>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Bharath / Lena"
                            value={authNameInput}
                            onChange={(e) => setAuthNameInput(e.target.value)}
                            className="liquid-input-field"
                          />
                        </div>
                      </div>
                      <div className="liquid-field-group">
                        <label className="liquid-label">Venue Brand Name *</label>
                        <div className="liquid-input-wrap">
                          <span className="liquid-input-icon">🏟️</span>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Apex Sports Club"
                            value={authBrandInput}
                            onChange={(e) => setAuthBrandInput(e.target.value)}
                            className="liquid-input-field"
                          />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="liquid-field-group">
                        <label className="liquid-label">Email Address *</label>
                        <div className="liquid-input-wrap">
                          <span className="liquid-input-icon">✉️</span>
                          <input
                            type="email"
                            required
                            placeholder="owner@domain.com"
                            value={authEmailInput}
                            onChange={(e) => setAuthEmailInput(e.target.value)}
                            className="liquid-input-field"
                          />
                        </div>
                      </div>
                      <div className="liquid-field-group">
                        <label className="liquid-label">Phone (Mobile) *</label>
                        <div className="liquid-input-wrap">
                          <span className="liquid-input-icon">📞</span>
                          <input
                            type="tel"
                            required
                            placeholder="+91 98765 43210"
                            value={authPhoneInput}
                            onChange={(e) => setAuthPhoneInput(e.target.value)}
                            className="liquid-input-field"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="liquid-field-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label className="liquid-label">Password (min 6 chars) *</label>
                        <button
                          type="button"
                          className="liquid-toggle-pass-btn"
                          onClick={() => setShowAuthPassword(!showAuthPassword)}
                        >
                          {showAuthPassword ? 'Hide 👁️' : 'Show 👁️'}
                        </button>
                      </div>
                      <div className="liquid-input-wrap">
                        <span className="liquid-input-icon">🔒</span>
                        <input
                          type={showAuthPassword ? 'text' : 'password'}
                          required
                          placeholder="Create a strong password"
                          value={authPassInput}
                          onChange={(e) => setAuthPassInput(e.target.value)}
                          className="liquid-input-field"
                        />
                      </div>
                    </div>

                    <div className="liquid-modal-footer">
                      <button
                        type="button"
                        className="liquid-btn-cancel"
                        onClick={() => setAuthModalOpen(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="create-turf-highlight-btn"
                        style={{ padding: '10px 24px', fontSize: '13px' }}
                      >
                        🚀 Register &amp; Start Managing
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
