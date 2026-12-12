import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
import {
  TurfDatabaseState,
  Turf,
  PricingRule,
  checkConsecutiveAvailability,
  calculateDynamicPrice,
  formatHour,
  TurfBooking,
  RegisteredTeam
} from '@turf/contracts/turf-sync';

// Find project root data/turf-db.json
async function getDbFilePath(): Promise<string> {
  const candidates = [
    path.resolve(process.cwd(), 'data', 'turf-db.json'),
    path.resolve(process.cwd(), '..', '..', 'data', 'turf-db.json'),
    path.resolve(process.cwd(), '..', 'data', 'turf-db.json')
  ];

  for (const c of candidates) {
    try {
      await fs.access(c);
      return c;
    } catch {}
  }
  return candidates[0];
}

async function readDb(): Promise<TurfDatabaseState> {
  const targetPath = await getDbFilePath();
  try {
    const content = await fs.readFile(/*turbopackIgnore: true*/ targetPath, 'utf-8');
    return JSON.parse(content) as TurfDatabaseState;
  } catch (e) {
    console.warn('Could not read db from disk, using fallback initial data', e);
    return {
      turfs: [
        {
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
        }
      ],
      leaves: [],
      blockedSlots: [],
      bookings: []
    };
  }
}

async function writeDb(state: TurfDatabaseState): Promise<void> {
  const targetPath = await getDbFilePath();
  try {
    await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(targetPath), { recursive: true });
    await fs.writeFile(/*turbopackIgnore: true*/ targetPath, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write db to disk:', err);
  }
}

export async function GET() {
  try {
    const db = await readDb();
    return NextResponse.json({ success: true, data: db, ...db });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, payload } = body;
    const db = await readDb();

    switch (action) {
      // 0. CREATE NEW TURF
      case 'CREATE_TURF': {
        const { turf } = payload as { turf: Turf };
        if (!turf || !turf.name) {
          return NextResponse.json({ success: false, error: 'Invalid turf payload' }, { status: 400 });
        }
        const exists = db.turfs.some(t => t.id === turf.id);
        if (exists) {
          db.turfs = db.turfs.map(t => (t.id === turf.id ? { ...t, ...turf } : t));
        } else {
          db.turfs.unshift(turf);
        }
        await writeDb(db);
        return NextResponse.json({ success: true, turf });
      }

      // 1. UPDATE TURF DETAILS
      case 'UPDATE_TURF': {
        const { turfId, updates } = payload;
        const index = db.turfs.findIndex(t => t.id === turfId);
        if (index === -1) {
          return NextResponse.json({ success: false, error: 'Turf not found' }, { status: 404 });
        }
        db.turfs[index] = { ...db.turfs[index], ...updates };
        await writeDb(db);
        return NextResponse.json({ success: true, turf: db.turfs[index] });
      }

      // 2. ADD PRICING RULE
      case 'ADD_PRICING_RULE': {
        const { turfId, durationHours, membersCount, priceRupees } = payload;
        const turf = db.turfs.find(t => t.id === turfId);
        if (!turf) {
          return NextResponse.json({ success: false, error: 'Turf not found' }, { status: 404 });
        }
        const newRule: PricingRule = {
          id: `pr-${turfId}-${durationHours}-${membersCount}-${Date.now()}`,
          durationHours: Number(durationHours),
          membersCount: Number(membersCount),
          priceRupees: Number(priceRupees)
        };
        turf.pricingRules.push(newRule);
        await writeDb(db);
        return NextResponse.json({ success: true, rule: newRule });
      }

      // 3. DELETE PRICING RULE
      case 'DELETE_PRICING_RULE': {
        const { turfId, ruleId } = payload;
        const turf = db.turfs.find(t => t.id === turfId);
        if (!turf) {
          return NextResponse.json({ success: false, error: 'Turf not found' }, { status: 404 });
        }
        turf.pricingRules = turf.pricingRules.filter(r => r.id !== ruleId);
        await writeDb(db);
        return NextResponse.json({ success: true });
      }

      // 4. TOGGLE / SET LEAVE FOR DATE OR RANGE
      case 'SET_LEAVE': {
        const { turfId, dateStr, reason, isLeave } = payload;
        if (isLeave) {
          // Add leave if not already present
          if (!db.leaves.some(l => l.turfId === turfId && l.dateStr === dateStr)) {
            db.leaves.push({ turfId, dateStr, reason: reason || 'Turf Closed / Owner Leave' });
          }
        } else {
          // Remove leave
          db.leaves = db.leaves.filter(l => !(l.turfId === turfId && l.dateStr === dateStr));
        }
        await writeDb(db);
        return NextResponse.json({ success: true });
      }

      // 5. TOGGLE INDIVIDUAL SLOT BLOCK / OFF
      case 'TOGGLE_SLOT_BLOCK': {
        const { turfId, dateStr, hour, reason } = payload;
        const existingIdx = db.blockedSlots.findIndex(
          b => b.turfId === turfId && b.dateStr === dateStr && b.hour === hour
        );
        if (existingIdx !== -1) {
          // Unblock
          db.blockedSlots.splice(existingIdx, 1);
        } else {
          // Block
          db.blockedSlots.push({
            turfId,
            dateStr,
            hour,
            reason: reason || 'Turf Maintenance / Slot Off'
          });
        }
        await writeDb(db);
        return NextResponse.json({ success: true });
      }

      // 6. CREATE BOOKING (CRITICAL: Validates consecutive slots availability!)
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
          totalPriceRupees: customTotalPrice
        } = payload;

        const turf = db.turfs.find(t => t.id === turfId);
        if (!turf) {
          return NextResponse.json({ success: false, error: 'Turf not found' }, { status: 404 });
        }

        const isLeave = db.leaves.some(l => l.turfId === turfId && l.dateStr === dateStr);

        // Check backend-side consecutive slots availability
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
          return NextResponse.json(
            { success: false, error: check.conflictReason || 'Selected slots are not available' },
            { status: 400 }
          );
        }

        // Calculate dynamic price
        const priceInfo = calculateDynamicPrice(turf, Number(durationHours), Number(membersCount));

        const endHour = Number(startHour) + Number(durationHours);
        const newBooking: TurfBooking = {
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
          totalPriceRupees: typeof customTotalPrice === 'number' && customTotalPrice > 0 ? customTotalPrice : priceInfo.price,
          status: 'Confirmed',
          customerName: customerName || 'Web Player',
          customerPhone: customerPhone || '+91 98765 43210',
          customerTeam: customerTeam || 'Player Squad',
          notes: notes || '',
          createdAt: new Date().toISOString()
        };

        db.bookings.push(newBooking);
        await writeDb(db);

        return NextResponse.json({
          success: true,
          booking: newBooking,
          ruleExplanation: priceInfo.ruleExplanation
        });
      }

      // 7. UPDATE BOOKING STATUS
      case 'UPDATE_BOOKING_STATUS': {
        const { bookingId, status } = payload;
        const booking = db.bookings.find(b => b.id === bookingId);
        if (!booking) {
          return NextResponse.json({ success: false, error: 'Booking not found' }, { status: 404 });
        }
        booking.status = status;
        await writeDb(db);
        return NextResponse.json({ success: true, booking });
      }

      // 8. SAVE / UPDATE REGISTERED TEAM
      case 'SAVE_TEAM': {
        const { id, name, captain, phone, sport, preferredTurfId, notes, tier, avatarBg } = payload;
        if (!db.teams) {
          db.teams = [];
        }

        const cleanCaptain = (captain || '').trim();
        const cleanPhone = (phone || '').replace(/\D/g, '');

        let existingIdx = -1;
        if (id) {
          existingIdx = db.teams.findIndex(t => t.id === id);
        } else if (cleanCaptain) {
          existingIdx = db.teams.findIndex(t => t.captain.toLowerCase().trim() === cleanCaptain.toLowerCase());
        }

        const teamData: RegisteredTeam = {
          id: existingIdx !== -1 ? db.teams[existingIdx].id : (id || `team-${Date.now()}`),
          name: (name || `${cleanCaptain} Squad`).trim(),
          captain: cleanCaptain,
          phone: phone || '',
          sport: sport || 'Football',
          preferredTurfId: preferredTurfId || '',
          notes: notes || '',
          tier: tier || 'REGULAR',
          avatarBg: avatarBg || (sport === 'Cricket' ? '#e07a5f' : sport === 'Badminton' ? '#38d9a9' : '#2ec4b6'),
          createdAt: existingIdx !== -1 ? db.teams[existingIdx].createdAt : new Date().toISOString()
        };

        if (existingIdx !== -1) {
          db.teams[existingIdx] = { ...db.teams[existingIdx], ...teamData };
        } else {
          db.teams.push(teamData);
        }

        await writeDb(db);
        return NextResponse.json({ success: true, team: teamData });
      }

      // 9. DELETE REGISTERED TEAM
      case 'DELETE_TEAM': {
        const { teamId } = payload;
        if (!db.teams) {
          db.teams = [];
        }
        db.teams = db.teams.filter(t => t.id !== teamId);
        await writeDb(db);
        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
