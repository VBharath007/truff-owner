export interface PricingRule {
  id: string;
  durationHours: number; // 1, 2, 3
  membersCount: number; // e.g. 3, 5, 10
  priceRupees: number; // e.g. 200, 500, 1000
}

export interface TurfGalleryEntry {
  src: string;
  alt: string;
  thumbLabel: string;
}

export interface TurfSpecs {
  dimensions: string;
  dimensionsSub: string;
  pileHeight: string;
  pileHeightSub: string;
  lightingLux: string;
  lightingSub: string;
  infillCushion: string;
  infillSub: string;
}

export interface TurfManagerInfo {
  name: string;
  role?: string;
  responseTime: string;
  phone?: string;
}

export interface Turf {
  id: string;
  slug: string;
  name: string;
  sport: string;
  ownerId?: string;
  ownerEmail?: string;
  subtitle?: string;
  badge?: string;
  surfaceTag?: string;
  discountOffer?: string;
  location: {
    address: string;
    area: string;
    city: string;
    state: string;
    lat: number;
    lng: number;
    googleMapsUrl: string;
    distanceKm?: number;
    driveMins?: number;
    parkingNote?: string;
  };
  description: string;
  images: string[];
  gallery?: TurfGalleryEntry[];
  operatingHours: {
    openHour: number; // e.g. 6 (6 AM)
    closeHour: number; // e.g. 23 (11 PM)
  };
  defaultHourlyRate: number;
  peakPricePerHour?: number;
  facilities: string[];
  tags?: string[];
  specs?: TurfSpecs;
  manager?: TurfManagerInfo;
  pricingRules: PricingRule[];
}

export interface LeaveRecord {
  turfId: string;
  dateStr: string; // YYYY-MM-DD
  reason?: string;
}

export interface BlockedSlotRecord {
  turfId: string;
  dateStr: string; // YYYY-MM-DD
  hour: number; // 24-hr format (e.g. 13 for 1 PM)
  reason?: string;
}

export interface TurfBooking {
  id: string;
  turfId: string;
  turfName: string;
  turfLocation: string;
  dateStr: string; // YYYY-MM-DD
  startTime: string; // "06:00 PM"
  endTime: string; // "09:00 PM"
  startHour: number;
  endHour: number;
  durationHours: number;
  membersCount: number;
  totalPriceRupees: number;
  status: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled';
  customerName: string;
  customerPhone: string;
  customerTeam?: string;
  notes?: string;
  createdAt: string;
}

export interface HourlySlot {
  id: string;
  turfId: string;
  dateStr: string;
  timeRange: string;
  startHour: number;
  endHour: number;
  status: 'available' | 'booked' | 'leave' | 'blocked';
  bookingId?: string;
  playerName?: string;
  teamName?: string;
  phone?: string;
  membersCount?: number;
  durationHours?: number;
  amountRupees?: number;
  note?: string;
}

export interface MonthInfo {
  year: number;
  monthIndex: number; // 0..11
  monthName: string;
  yearMonthKey: string; // "2026-11"
}

export interface RegisteredTeam {
  id: string;
  name: string;
  captain: string;
  phone: string;
  sport: string;
  preferredTurfId?: string;
  tier?: 'VIP MEMBER' | 'PRO CAPTAIN' | 'REGULAR' | 'NEW SQUAD';
  avatarBg?: string;
  notes?: string;
  createdAt: string;
}

export interface TurfDatabaseState {
  turfs: Turf[];
  leaves: LeaveRecord[];
  blockedSlots: BlockedSlotRecord[];
  bookings: TurfBooking[];
  teams?: RegisteredTeam[];
}

// Format hour (e.g. 7 -> "07:00 AM", 17 -> "05:00 PM", 0/24 -> "12:00 AM")
export function formatHour(hour: number): string {
  if (hour === 24 || hour === 0) {
    return '12:00 AM';
  }
  const period = hour >= 12 && hour < 24 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const padH = displayHour < 10 ? `0${displayHour}` : `${displayHour}`;
  return `${padH}:00 ${period}`;
}

export function formatTurfHours(openHour: number, closeHour: number): string {
  if (openHour === 0 && (closeHour === 24 || closeHour === 0)) {
    return 'Open 24 Hours (24/7)';
  }
  if (closeHour === 24) {
    return `${formatHour(openHour)} – 12:00 AM Midnight`;
  }
  return `${formatHour(openHour)} – ${formatHour(closeHour)}`;
}

export function formatTimeRange(startHour: number, durationHours: number): string {
  return `${formatHour(startHour)} – ${formatHour(startHour + durationHours)}`;
}

// Generate the next 12 dynamic months based on current real-time date
export function getNext12Months(baseDate = new Date()): MonthInfo[] {
  const months: MonthInfo[] = [];
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  let currentYear = baseDate.getFullYear();
  let currentMonth = baseDate.getMonth();

  for (let i = 0; i < 12; i++) {
    const yearMonthKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    months.push({
      year: currentYear,
      monthIndex: currentMonth,
      monthName: monthNames[currentMonth],
      yearMonthKey
    });

    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
  }

  return months;
}

// Format Date to YYYY-MM-DD
export function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Check if a date string (YYYY-MM-DD) is in the past (before today's midnight)
export function isDateInPast(dateStr: string, baseDate = new Date()): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const targetDate = new Date(y, m - 1, d, 23, 59, 59, 999);
  const todayMidnight = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);
  return targetDate.getTime() < todayMidnight.getTime();
}

// Check if a specific hour slot on dateStr is in the past compared to real-time now
export function isSlotInPast(dateStr: string, hour: number, baseDate = new Date()): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  // Slot starts at hour:00:00. If slot start time has already passed now, it cannot be booked.
  const slotStartTime = new Date(y, m - 1, d, hour, 0, 0, 0);
  return slotStartTime.getTime() <= baseDate.getTime();
}

// Check if a date is in the past (before today's midnight)
export function isPastDate(year: number, monthIndex: number, dayNumber: number, baseDate = new Date()): boolean {
  const checkDate = new Date(year, monthIndex, dayNumber, 23, 59, 59, 999);
  const todayMidnight = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);
  return checkDate.getTime() < todayMidnight.getTime();
}

// Calculate dynamic price based on configured rules or base rate
export function isShuttleCourtTurf(turf: Pick<Turf, 'sport' | 'name'>): boolean {
  const s = `${turf.sport || ''} ${turf.name || ''}`.toLowerCase();
  return s.includes('badminton') || s.includes('shuttle') || s.includes('settel');
}

function resolveShuttleMemberPriceForRules(
  rules: PricingRule[],
  membersCount: number,
  multiplier: number
): { price: number; ruleExplanation: string } | null {
  if (rules.length === 0) return null;
  const sortedAsc = [...rules].sort((a, b) => a.membersCount - b.membersCount);
  const exactRule = sortedAsc.find(r => r.membersCount === membersCount);
  if (exactRule) {
    const price = Math.round(exactRule.priceRupees * multiplier);
    const baseNote = `Owner rule: ${exactRule.membersCount} players = ₹${exactRule.priceRupees}/hr`;
    return {
      price,
      ruleExplanation: multiplier === 1 ? baseNote : `${multiplier} hrs × (${baseNote})`
    };
  }
  const firstRule = sortedAsc[0];
  if (membersCount < firstRule.membersCount) {
    const perPlayer = firstRule.priceRupees / Math.max(1, firstRule.membersCount);
    const price = Math.max(1, Math.round(perPlayer * membersCount * multiplier));
    return {
      price,
      ruleExplanation: `${membersCount} players · ₹${Math.round(perPlayer)}/player (from ${firstRule.membersCount}p ₹${firstRule.priceRupees} owner rate)`
    };
  }
  for (let i = 0; i < sortedAsc.length - 1; i++) {
    const low = sortedAsc[i];
    const high = sortedAsc[i + 1];
    if (membersCount > low.membersCount && membersCount < high.membersCount) {
      const t = (membersCount - low.membersCount) / Math.max(1, high.membersCount - low.membersCount);
      const basePrice = low.priceRupees + t * (high.priceRupees - low.priceRupees);
      return {
        price: Math.round(basePrice * multiplier),
        ruleExplanation: `${membersCount} players · ${multiplier} hr${multiplier > 1 ? 's' : ''} (between ${low.membersCount}p–${high.membersCount}p owner tiers)`
      };
    }
  }
  const maxRule = sortedAsc[sortedAsc.length - 1];
  const extraMembers = Math.max(0, membersCount - maxRule.membersCount);
  const perHr = maxRule.priceRupees + extraMembers * (maxRule.priceRupees / Math.max(1, maxRule.membersCount)) * 0.5;
  const price = Math.round(perHr * multiplier);
  return {
    price,
    ruleExplanation: `Scaled ${multiplier} hr${multiplier > 1 ? 's' : ''} from ${maxRule.membersCount}-player owner rule (₹${maxRule.priceRupees})`
  };
}

export function calculateDynamicPrice(
  turf: Turf,
  durationHours: number,
  membersCount: number
): { price: number; isConfiguredRule: boolean; ruleExplanation: string } {
  // Member-based pricing applies ONLY to Shuttle / Badminton courts
  if (!isShuttleCourtTurf(turf)) {
    const standardPrice = Math.round(turf.defaultHourlyRate * durationHours);
    return {
      price: standardPrice,
      isConfiguredRule: false,
      ruleExplanation: `Standard court rate: ${durationHours} hr × ₹${turf.defaultHourlyRate}/hr`
    };
  }

  // 1. Look for exact match (duration and members)
  const exactRule = turf.pricingRules.find(
    r => r.durationHours === durationHours && r.membersCount === membersCount
  );
  if (exactRule) {
    return {
      price: exactRule.priceRupees,
      isConfiguredRule: true,
      ruleExplanation: `Owner rule: ${durationHours} hr, ${membersCount} players = ₹${exactRule.priceRupees}`
    };
  }

  // 2. Look for duration match with ceiling tier (e.g. 2->300, 5->400) or scale above max
  const durationRules = turf.pricingRules.filter(r => r.durationHours === durationHours);
  const durResolved = resolveShuttleMemberPriceForRules(durationRules, membersCount, 1);
  if (durResolved) {
    return {
      ...durResolved,
      isConfiguredRule: true
    };
  }

  // 3. If duration > 1 has no explicit rule, scale from 1-hour shuttle member rules
  if (durationHours !== 1) {
    const oneHrRules = turf.pricingRules.filter(r => r.durationHours === 1);
    const oneHrResolved = resolveShuttleMemberPriceForRules(oneHrRules, membersCount, durationHours);
    if (oneHrResolved) {
      return {
        ...oneHrResolved,
        isConfiguredRule: true
      };
    }
  }

  // 4. Fallback based on default hourly rate
  const fallbackPrice = Math.round(turf.defaultHourlyRate * durationHours);
  return {
    price: fallbackPrice,
    isConfiguredRule: false,
    ruleExplanation: `Standard shuttle rate: ${durationHours} hr × ₹${turf.defaultHourlyRate}/hr`
  };
}

// Validate that all consecutive slots are available
export function checkConsecutiveAvailability(
  turf: Turf,
  dateStr: string,
  startHour: number,
  durationHours: number,
  bookings: TurfBooking[],
  blockedSlots: BlockedSlotRecord[],
  isLeave: boolean,
  baseDate = new Date()
): { isAvailable: boolean; conflictReason?: string; conflictHour?: number } {
  if (isLeave) {
    return { isAvailable: false, conflictReason: 'Turf is closed for leave/holiday on this date' };
  }

  // Prevent booking past dates
  if (isDateInPast(dateStr, baseDate)) {
    return {
      isAvailable: false,
      conflictReason: 'Selected date has already passed. Please select today or an upcoming date.'
    };
  }

  // Prevent booking past hours
  if (isSlotInPast(dateStr, startHour, baseDate)) {
    return {
      isAvailable: false,
      conflictReason: `Slot ${formatHour(startHour)} has already passed. Bookings can only be made from present time onwards.`
    };
  }

  const is24Hours = turf.operatingHours.openHour === 0 && (turf.operatingHours.closeHour === 24 || turf.operatingHours.closeHour === 0);
  const endHour = startHour + durationHours;

  if (is24Hours) {
    if (endHour > 24) {
      return {
        isAvailable: false,
        conflictReason: 'Booking crosses midnight into the next operating day'
      };
    }
  } else {
    if (startHour < turf.operatingHours.openHour) {
      return {
        isAvailable: false,
        conflictReason: `Start time before opening hour of ${formatHour(turf.operatingHours.openHour)}`
      };
    }
    if (endHour > turf.operatingHours.closeHour) {
      return {
        isAvailable: false,
        conflictReason: `End time exceeds closing hour of ${turf.operatingHours.closeHour === 24 ? '12:00 AM Midnight' : formatHour(turf.operatingHours.closeHour)}`
      };
    }
  }

  for (let h = startHour; h < endHour; h++) {
    // Check if blocked
    const blocked = blockedSlots.find(
      b => b.turfId === turf.id && b.dateStr === dateStr && b.hour === h
    );
    if (blocked) {
      return {
        isAvailable: false,
        conflictHour: h,
        conflictReason: `Slot ${formatTimeRange(h, 1)} is blocked (${blocked.reason || 'Maintenance'})`
      };
    }

    // Check if already booked
    const booked = bookings.find(
      b => b.turfId === turf.id &&
           b.dateStr === dateStr &&
           b.status !== 'Cancelled' &&
           b.status !== 'Rejected' &&
           h >= b.startHour &&
           h < b.endHour
    );
    if (booked) {
      return {
        isAvailable: false,
        conflictHour: h,
        conflictReason: `Slot ${formatTimeRange(h, 1)} is already booked by ${booked.customerName}`
      };
    }
  }

  return { isAvailable: true };
}
