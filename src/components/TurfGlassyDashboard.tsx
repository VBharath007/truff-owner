"use client";

import React, {
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  type MouseEvent,
  useMemo,
} from "react";

/**
 * TURF ARENA - LIQUID GLASS OWNER WORKSPACE PORTAL
 * Complete light and dark liquid-glass themes with full state,
 * owner auth, turf management, bookings, revenue, and SVG charts.
 */

// ==========================================
// TYPES & INTERFACES
// ==========================================

export interface TurfOwner {
  id: string;
  name: string;
  email: string;
  phone: string;
  venueBrand: string;
  avatar?: string;
}

export type SportType = "Football" | "Cricket" | "Badminton" | "Tennis" | "Pickleball";

export interface TurfEntity {
  id: string;
  name: string;
  sport: SportType;
  area: string;
  city: string;
  hourlyRateRupees: number;
  openTime: string;
  closeTime: string;
  description: string;
  imageUrl: string;
  amenities: string[];
  isActive: boolean;
  totalMatchesHosted: number;
}

export type BookingStatus = "Confirmed" | "Walk-in" | "Pending" | "Cancelled";

export interface BookingEntity {
  id: string;
  turfId: string;
  turfName: string;
  sport: SportType;
  customerName: string;
  customerPhone: string;
  dateStr: string;
  slotTime: string;
  startHour: number;
  durationHours: number;
  totalPriceRupees: number;
  status: BookingStatus;
  paymentMethod: "UPI" | "Cash" | "Card";
  createdAt: string;
}

export type ViewType = "dashboard" | "turfs" | "bookings" | "revenue" | "settings";
export type PeriodType = "7 days" | "30 days" | "90 days";

export interface TurfGlassyDashboardProps {
  backgroundImage?: string;
  workspaceName?: string;
  panelFrost?: number;
  initialTheme?: "light" | "dark";
}

// ==========================================
// SAMPLE DATA & CONSTANTS
// ==========================================

const defaultBackground =
  "https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?q=80&w=2000&auto=format&fit=crop";

const sampleTurfs: TurfEntity[] = [
  {
    id: "turf-01",
    name: "Madurai Arena Pro FIFA Pitch",
    sport: "Football",
    area: "KK Nagar Main Road",
    city: "Madurai",
    hourlyRateRupees: 1200,
    openTime: "06:00 AM",
    closeTime: "11:00 PM",
    description: "Professional 7v7 / 5v5 FIFA certified AstroTurf with 4K floodlighting and dugout benches.",
    imageUrl: "https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?q=80&w=1200&auto=format&fit=crop",
    amenities: ["Floodlights", "Changing Room", "Parking", "Water Dispenser", "Turf Shoes"],
    isActive: true,
    totalMatchesHosted: 148,
  },
  {
    id: "turf-02",
    name: "Lakeside Box Cricket Stadium",
    sport: "Cricket",
    area: "Vandiyur Lake View",
    city: "Madurai",
    hourlyRateRupees: 1000,
    openTime: "06:00 AM",
    closeTime: "12:00 AM",
    description: "Enclosed box cricket arena with high-tension nylon netting, bowling machine and live score board.",
    imageUrl: "https://images.unsplash.com/photo-1531415074868-036b1c5d53ec?q=80&w=1200&auto=format&fit=crop",
    amenities: ["Floodlights", "Cricket Bats & Balls", "Digital Scoreboard", "Parking", "Dugout Seating"],
    isActive: true,
    totalMatchesHosted: 112,
  },
  {
    id: "turf-03",
    name: "Smash Point Badminton Arena",
    sport: "Badminton",
    area: "Anna Nagar East",
    city: "Madurai",
    hourlyRateRupees: 500,
    openTime: "05:00 AM",
    closeTime: "10:00 PM",
    description: "Air-conditioned 3-court synthetic BWF standard wooden sprung vinyl badminton complex.",
    imageUrl: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?q=80&w=1200&auto=format&fit=crop",
    amenities: ["Air Conditioning", "Wooden Sprung Floor", "Locker Room", "Racquet Stringing", "Parking"],
    isActive: true,
    totalMatchesHosted: 89,
  },
];

const sampleBookings: BookingEntity[] = [
  {
    id: "BK-901",
    turfId: "turf-01",
    turfName: "Madurai Arena Pro FIFA Pitch",
    sport: "Football",
    customerName: "Karthik Raja (Madurai Strikers)",
    customerPhone: "+91 98421 23456",
    dateStr: "Today",
    slotTime: "06:00 AM - 07:00 AM",
    startHour: 6,
    durationHours: 1,
    totalPriceRupees: 1200,
    status: "Confirmed",
    paymentMethod: "UPI",
    createdAt: "10 mins ago",
  },
  {
    id: "BK-902",
    turfId: "turf-01",
    turfName: "Madurai Arena Pro FIFA Pitch",
    sport: "Football",
    customerName: "R. Praveen",
    customerPhone: "+91 97890 12345",
    dateStr: "Today",
    slotTime: "07:00 AM - 09:00 AM",
    startHour: 7,
    durationHours: 2,
    totalPriceRupees: 2000,
    status: "Confirmed",
    paymentMethod: "UPI",
    createdAt: "1 hour ago",
  },
  {
    id: "BK-903",
    turfId: "turf-02",
    turfName: "Lakeside Box Cricket Stadium",
    sport: "Cricket",
    customerName: "Suresh Kumar (Walk-in Squad)",
    customerPhone: "+91 94432 10987",
    dateStr: "Today",
    slotTime: "09:00 AM - 10:00 AM",
    startHour: 9,
    durationHours: 1,
    totalPriceRupees: 1000,
    status: "Walk-in",
    paymentMethod: "Cash",
    createdAt: "2 hours ago",
  },
  {
    id: "BK-904",
    turfId: "turf-03",
    turfName: "Smash Point Badminton Arena",
    sport: "Badminton",
    customerName: "Arun & Friends",
    customerPhone: "+91 98940 76543",
    dateStr: "Today",
    slotTime: "05:00 PM - 06:00 PM",
    startHour: 17,
    durationHours: 1,
    totalPriceRupees: 500,
    status: "Confirmed",
    paymentMethod: "UPI",
    createdAt: "3 hours ago",
  },
  {
    id: "BK-905",
    turfId: "turf-01",
    turfName: "Madurai Arena Pro FIFA Pitch",
    sport: "Football",
    customerName: "Vignesh K",
    customerPhone: "+91 98425 66778",
    dateStr: "Today",
    slotTime: "07:00 PM - 09:00 PM",
    startHour: 19,
    durationHours: 2,
    totalPriceRupees: 2400,
    status: "Confirmed",
    paymentMethod: "UPI",
    createdAt: "4 hours ago",
  },
  {
    id: "BK-906",
    turfId: "turf-02",
    turfName: "Lakeside Box Cricket Stadium",
    sport: "Cricket",
    customerName: "Captain Deepan",
    customerPhone: "+91 97910 88990",
    dateStr: "Tomorrow",
    slotTime: "06:00 AM - 08:00 AM",
    startHour: 6,
    durationHours: 2,
    totalPriceRupees: 2000,
    status: "Pending",
    paymentMethod: "UPI",
    createdAt: "5 hours ago",
  },
];

const availableAmenities = [
  "Floodlights",
  "Changing Room",
  "Parking",
  "Water Dispenser",
  "Turf Shoes",
  "Digital Scoreboard",
  "Air Conditioning",
  "Locker Room",
  "First Aid Kit",
  "Cafeteria",
];

// ==========================================
// LIQUID GLASS STYLES (Light & Dark)
// ==========================================

const dashboardStyles = `
.gd-app {
  /* LIGHT THEME (Default): Frosted pearl glass, crisp dark forest ink, emerald glow */
  --gd-surface: #edf3f0;
  --gd-ink: #0c1f17;
  --gd-muted: #3a5347;
  --gd-line: rgba(16, 185, 129, 0.18);
  --gd-grid: rgba(16, 185, 129, 0.12);
  --gd-rim: rgba(255, 255, 255, 0.88);
  --gd-edge-light: rgba(255, 255, 255, 0.95);
  --gd-edge-shade: rgba(14, 46, 33, 0.14);
  --gd-gloss: rgba(255, 255, 255, 0.65);
  --gd-frame: rgba(240, 248, 244, 0.55);
  --gd-rail: rgba(255, 255, 255, 0.72);
  --gd-card: rgba(255, 255, 255, 0.64);
  --gd-card-light: rgba(255, 255, 255, 0.82);
  --gd-raised: rgba(255, 255, 255, 0.92);
  --gd-inner: rgba(235, 245, 240, 0.65);
  --gd-track: rgba(16, 185, 129, 0.14);
  --gd-primary: #059669;
  --gd-primary-ink: #ffffff;
  --gd-pick: #ffffff;
  --gd-pick-ink: #064e3b;
  --gd-coral: #e11d48;
  --gd-teal: #0d9488;
  --gd-emerald: #059669;
  --gd-amber: #d97706;
  --gd-graph-ink: #1f3b2f;
  --gd-focus: #059669;
  --gd-shadow: rgba(8, 38, 26, 0.09);
  --gd-backdrop-overlay: linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(230, 244, 238, 0.65) 100%);

  inline-size: 100%;
  min-inline-size: 0;
  flex: 1 1 100%;
  position: relative;
  isolation: isolate;
  min-block-size: 100svh;
  background: var(--gd-surface);
  color: var(--gd-ink);
  color-scheme: light;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
  font-size: 13px;
  font-weight: 550;
  font-variant-numeric: tabular-nums;
  transition: background-color 0.3s ease, color 0.3s ease;
}

.gd-app[data-theme="dark"] {
  /* DARK THEME: Deep obsidian emerald smoked-glass, electric teal/emerald edge highlights */
  --gd-surface: #040e0b;
  --gd-ink: #f2fbf7;
  --gd-muted: #84a596;
  --gd-line: rgba(52, 211, 153, 0.18);
  --gd-grid: rgba(52, 211, 153, 0.12);
  --gd-rim: rgba(52, 211, 153, 0.28);
  --gd-edge-light: rgba(52, 211, 153, 0.42);
  --gd-edge-shade: rgba(0, 0, 0, 0.55);
  --gd-gloss: rgba(255, 255, 255, 0.08);
  --gd-frame: rgba(7, 22, 17, 0.72);
  --gd-rail: rgba(9, 28, 22, 0.75);
  --gd-card: rgba(10, 29, 23, 0.65);
  --gd-card-light: rgba(18, 51, 40, 0.52);
  --gd-raised: rgba(14, 42, 33, 0.88);
  --gd-inner: rgba(6, 18, 14, 0.65);
  --gd-track: rgba(52, 211, 153, 0.16);
  --gd-primary: #10b981;
  --gd-primary-ink: #02241b;
  --gd-pick: #10b981;
  --gd-pick-ink: #02241b;
  --gd-coral: #fb7185;
  --gd-teal: #2dd4bf;
  --gd-emerald: #34d399;
  --gd-amber: #fbbf24;
  --gd-graph-ink: #e6f7ef;
  --gd-focus: #34d399;
  --gd-shadow: rgba(0, 0, 0, 0.45);
  --gd-backdrop-overlay: linear-gradient(135deg, rgba(4, 14, 11, 0.78) 0%, rgba(2, 8, 6, 0.88) 100%);
  color-scheme: dark;
}

.gd-app *, .gd-app *::before, .gd-app *::after { box-sizing: border-box; }
.gd-app :where(button, input, select, textarea) { color: inherit; font: inherit; }
.gd-app :where(button, a, input, select, textarea):focus-visible { outline: 2px solid var(--gd-focus); outline-offset: 3px; }
.gd-app a { color: inherit; text-decoration: none; }
.gd-app button { cursor: pointer; border: 0; background: transparent; }
.gd-app :where(h1, h2, h3, h4, p, figure) { margin: 0; }
.gd-app svg { flex: none; }
.gd-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Backdrop & Glass Atmosphere */
.gd-background, .gd-app::before {
  position: fixed;
  z-index: -2;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  pointer-events: none;
}
.gd-background {
  object-fit: cover;
  object-position: center 40%;
  filter: saturate(0.85) brightness(0.88);
  transition: filter 0.4s ease;
}
.gd-app[data-theme="dark"] .gd-background {
  filter: saturate(0.7) brightness(0.42);
}
.gd-app::before {
  content: "";
  z-index: -1;
  background: var(--gd-backdrop-overlay);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.gd-surround {
  inline-size: min(calc(100% - 64px), 1360px);
  margin-inline: auto;
  padding-block: 20px 16px;
}

/* Liquid Glass Top Header */
.gd-top {
  display: grid;
  grid-template-columns: auto minmax(200px, 360px) auto;
  align-items: center;
  gap: 16px;
  min-block-size: 64px;
  border-radius: 999px;
  padding: 6px 14px 6px 16px;
  border: 1px solid var(--gd-rim);
  background: linear-gradient(165deg, var(--gd-gloss), transparent 32% 75%, var(--gd-gloss)), var(--gd-rail);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade),
    inset 0 -2px 6px var(--gd-gloss), 0 10px 28px var(--gd-shadow);
  backdrop-filter: blur(var(--gd-panel-frost, 18px)) saturate(1.35);
  -webkit-backdrop-filter: blur(var(--gd-panel-frost, 18px)) saturate(1.35);
  transition: all 0.3s ease;
}

.gd-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  min-inline-size: 0;
}
.gd-brand-icon {
  inline-size: 38px;
  block-size: 38px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981 0%, #047857 100%);
  color: #ffffff;
  box-shadow: 0 0 16px rgba(16, 185, 129, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.7);
}
.gd-brand strong {
  display: block;
  font-size: 13px;
  letter-spacing: 0.12em;
  font-weight: 850;
  line-height: 1.1;
  color: var(--gd-ink);
}
.gd-brand small {
  display: block;
  margin-top: 2px;
  font-size: 10.5px;
  color: var(--gd-muted);
  font-weight: 650;
}

/* Ask / Search pill */
.gd-ask {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-block-size: 42px;
  max-inline-size: 100%;
  border: 1px solid var(--gd-line);
  border-radius: 999px;
  background: var(--gd-inner);
  box-shadow: inset 0 1px 1px var(--gd-gloss);
  padding: 4px 14px 4px 10px;
  text-align: start;
  transition: all 0.2s ease;
}
.gd-ask:hover { background: var(--gd-raised); border-color: var(--gd-primary); }
.gd-orb {
  flex: none;
  inline-size: 22px;
  block-size: 22px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #a7f3d0 0%, #10b981 60%, #064e3b 100%);
  box-shadow: 0 0 10px rgba(16, 185, 129, 0.5), inset 0 1px 2px rgba(255, 255, 255, 0.8);
}
.gd-prompt {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  font-weight: 700;
  color: var(--gd-ink);
}
.gd-ask-search { margin-inline-start: auto; width: 15px; height: 15px; color: var(--gd-muted); }

/* Header Top Actions */
.gd-top-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

/* Primary + Create Turf Action */
.gd-btn-create-turf {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-block-size: 42px;
  padding: 0 16px;
  border-radius: 999px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff !important;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.02em;
  border: 1px solid rgba(255, 255, 255, 0.4);
  box-shadow: 0 4px 16px rgba(16, 185, 129, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.65);
  transition: all 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  white-space: nowrap;
}
.gd-btn-create-turf:hover {
  transform: translateY(-2px) scale(1.02);
  box-shadow: 0 7px 22px rgba(16, 185, 129, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.85);
  filter: brightness(1.08);
}
.gd-btn-create-turf:active {
  transform: translateY(0) scale(0.98);
}
.gd-btn-create-turf svg {
  width: 16px;
  height: 16px;
  stroke-width: 2.8;
}

.gd-icon-button {
  position: relative;
  min-inline-size: 42px;
  min-block-size: 42px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  border: 1px solid var(--gd-line);
  padding: 0;
  background: var(--gd-inner);
  color: var(--gd-ink);
  transition: all 0.2s ease;
}
.gd-icon-button:hover { background: var(--gd-raised); border-color: var(--gd-rim); }
.gd-icon-button svg { width: 17px; height: 17px; stroke-width: 2; }
.gd-notices-badge {
  position: absolute;
  block-size: 7px;
  inline-size: 7px;
  inset: 10px 10px auto auto;
  border-radius: 50%;
  background: var(--gd-coral);
  box-shadow: 0 0 0 2px var(--gd-surface);
}

/* Stage Wrap & Main Glass Frame */
.gd-stage-wrap {
  position: relative;
  margin-block: 16px 0;
}
.gd-stage {
  color: var(--gd-ink);
  border: 1px solid var(--gd-rim);
  border-radius: 32px;
  background: linear-gradient(155deg, var(--gd-gloss), transparent 22% 78%, var(--gd-gloss)), var(--gd-frame);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade),
    inset 0 0 8px var(--gd-gloss), 0 20px 60px var(--gd-shadow);
  backdrop-filter: blur(var(--gd-panel-frost, 18px)) saturate(1.35);
  -webkit-backdrop-filter: blur(var(--gd-panel-frost, 18px)) saturate(1.35);
  transition: all 0.3s ease;
}
.gd-stage-scroll {
  block-size: max(620px, min(890px, calc(100svh - 155px)));
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--gd-line) transparent;
  border-radius: inherit;
  padding: clamp(20px, 2.5vw, 36px) clamp(24px, 3.2vw, 48px) 44px;
}

/* Stage View Head */
.gd-view-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-block-end: 22px;
}
.gd-view-head h1 {
  font-size: clamp(28px, 3.2vw, 44px);
  font-weight: 820;
  line-height: 1.05;
  letter-spacing: -0.04em;
  color: var(--gd-ink);
}
.gd-view-head p {
  color: var(--gd-muted);
  font-size: 13px;
  margin-block-start: 6px;
  font-weight: 600;
}
.gd-view-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

/* Period Switcher */
.gd-period {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--gd-rim);
  background: var(--gd-inner);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
}
.gd-period button {
  min-block-size: 34px;
  min-inline-size: 64px;
  border-radius: 999px;
  padding: 0 12px;
  font-size: 11px;
  font-weight: 750;
  color: var(--gd-muted);
  transition: all 0.2s ease;
}
.gd-period button[aria-pressed="true"] {
  background: var(--gd-primary);
  color: var(--gd-primary-ink);
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);
}

.gd-primary, .gd-secondary {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 7px;
  min-block-size: 38px;
  padding: 7px 14px;
  font-size: 11.5px;
  font-weight: 800;
  border-radius: 999px;
  transition: all 0.2s ease;
}
.gd-primary {
  background: var(--gd-primary);
  color: var(--gd-primary-ink);
  box-shadow: 0 2px 10px rgba(16, 185, 129, 0.35);
}
.gd-primary:hover { filter: brightness(1.12); transform: translateY(-1px); }
.gd-secondary {
  background: var(--gd-raised);
  border: 1px solid var(--gd-rim);
  color: var(--gd-ink);
}
.gd-secondary:hover { background: var(--gd-card-light); }

/* Grid Layouts */
.gd-dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.8fr) minmax(0, 1.2fr);
  gap: 16px;
  align-items: start;
}
.gd-metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

/* Glass Panels & Metrics */
.gd-panel, .gd-metric {
  border: 1px solid var(--gd-rim);
  border-radius: 22px;
  background: linear-gradient(145deg, var(--gd-card-light), transparent 70%), var(--gd-card);
  box-shadow: inset 0 1px 1px var(--gd-edge-light), inset 0 -1px 1px var(--gd-edge-shade), 0 8px 24px var(--gd-shadow);
  backdrop-filter: blur(var(--gd-panel-frost, 16px));
  -webkit-backdrop-filter: blur(var(--gd-panel-frost, 16px));
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.gd-panel { padding: 18px 20px; }
.gd-panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-block-end: 14px;
}
.gd-panel-head h2 { font-size: 15px; font-weight: 820; letter-spacing: -0.02em; color: var(--gd-ink); }
.gd-panel-head p { font-size: 11.5px; color: var(--gd-muted); margin-top: 2px; }

.gd-metric {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-block-size: 118px;
  padding: 14px 16px;
}
.gd-metric:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px var(--gd-shadow);
}
.gd-metric-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11.5px;
  font-weight: 750;
  color: var(--gd-muted);
}
.gd-metric-icon {
  display: grid;
  place-items: center;
  inline-size: 32px;
  block-size: 32px;
  border-radius: 10px;
  background: var(--gd-inner);
  color: var(--gd-primary);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
}
.gd-metric-icon svg { width: 16px; height: 16px; stroke-width: 2.2; }
.gd-metric-value {
  display: block;
  font-size: clamp(24px, 2.4vw, 36px);
  font-weight: 850;
  letter-spacing: -0.04em;
  color: var(--gd-ink);
  line-height: 1.05;
  margin-block: 4px 6px;
}
.gd-metric-caption {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--gd-muted);
}
.gd-delta {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: var(--gd-emerald);
  font-weight: 850;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(16, 185, 129, 0.12);
}

/* Timeline & Hourly Slot Pills */
.gd-timeline-strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 6px;
  scrollbar-width: thin;
}
.gd-slot-card {
  flex: 0 0 115px;
  border-radius: 14px;
  border: 1px solid var(--gd-line);
  background: var(--gd-inner);
  padding: 10px;
  text-align: center;
  transition: all 0.2s ease;
}
.gd-slot-card.is-booked {
  border-color: var(--gd-primary);
  background: rgba(16, 185, 129, 0.15);
  box-shadow: 0 0 12px rgba(16, 185, 129, 0.2);
}
.gd-slot-time { font-size: 11px; font-weight: 800; color: var(--gd-ink); display: block; }
.gd-slot-status { font-size: 10px; font-weight: 750; margin-top: 4px; display: block; }
.gd-slot-card.is-booked .gd-slot-status { color: var(--gd-primary); }
.gd-slot-card:not(.is-booked) .gd-slot-status { color: var(--gd-muted); }

/* Turf Cards Grid */
.gd-turfs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}
.gd-turf-card {
  position: relative;
  border-radius: 24px;
  overflow: hidden;
  border: 1px solid var(--gd-rim);
  background: var(--gd-card);
  box-shadow: 0 10px 30px var(--gd-shadow), inset 0 1px 1px var(--gd-edge-light);
  display: flex;
  flex-direction: column;
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}
.gd-turf-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 36px var(--gd-shadow);
}
.gd-turf-thumb {
  position: relative;
  block-size: 165px;
  inline-size: 100%;
  overflow: hidden;
}
.gd-turf-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}
.gd-turf-card:hover .gd-turf-thumb img { transform: scale(1.05); }
.gd-turf-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
  color: #ffffff;
  background: rgba(6, 20, 16, 0.85);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.gd-turf-rate-tag {
  position: absolute;
  bottom: 12px;
  right: 12px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 850;
  color: #ffffff;
  background: var(--gd-primary);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
}
.gd-turf-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
}
.gd-turf-title {
  font-size: 16px;
  font-weight: 820;
  color: var(--gd-ink);
  line-height: 1.2;
}
.gd-turf-loc {
  font-size: 11px;
  color: var(--gd-muted);
  display: flex;
  align-items: center;
  gap: 4px;
}
.gd-turf-desc {
  font-size: 11.5px;
  color: var(--gd-muted);
  line-height: 1.4;
}
.gd-amenity-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 4px;
}
.gd-amenity-chip {
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 9.5px;
  font-weight: 700;
  background: var(--gd-inner);
  color: var(--gd-muted);
  border: 1px solid var(--gd-line);
}
.gd-turf-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--gd-line);
}

/* Empty State Card */
.gd-empty-card {
  border: 2px dashed var(--gd-line);
  border-radius: 28px;
  background: var(--gd-inner);
  padding: 48px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-block: 16px;
}
.gd-empty-card h3 { font-size: 20px; font-weight: 820; color: var(--gd-ink); }
.gd-empty-card p { font-size: 13px; color: var(--gd-muted); max-inline-size: 440px; }

/* Table Styles */
.gd-table-scroll { max-inline-size: 100%; overflow: auto; scrollbar-width: thin; }
.gd-table-scroll table { inline-size: 100%; border-spacing: 0; text-align: start; }
.gd-table-scroll th, .gd-table-scroll td { padding: 10px 12px; text-align: start; }
.gd-table-scroll th { background: var(--gd-inner); font-size: 10.5px; color: var(--gd-muted); font-weight: 800; }
.gd-table-scroll th:first-child { border-radius: 8px 0 0 8px; }
.gd-table-scroll th:last-child { border-radius: 0 8px 8px 0; }
.gd-table-scroll td { white-space: nowrap; font-size: 11.5px; color: var(--gd-ink); }
.gd-table-scroll tr + tr td { border-top: 1px solid var(--gd-line); }
.gd-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 800;
}
.gd-status-pill.confirmed { background: rgba(16, 185, 129, 0.16); color: var(--gd-emerald); }
.gd-status-pill.walk-in { background: rgba(13, 148, 136, 0.16); color: var(--gd-teal); }
.gd-status-pill.pending { background: rgba(217, 119, 6, 0.16); color: var(--gd-amber); }
.gd-status-pill.cancelled { background: rgba(225, 29, 72, 0.16); color: var(--gd-coral); }

/* Navigation Dock */
.gd-dock {
  position: absolute;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px;
  border-radius: 999px;
  border: 1px solid var(--gd-rim);
  background: linear-gradient(165deg, var(--gd-gloss), transparent 30% 75%, var(--gd-gloss)), var(--gd-rail);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), 0 8px 24px var(--gd-shadow);
  backdrop-filter: blur(16px) saturate(1.35);
  -webkit-backdrop-filter: blur(16px) saturate(1.35);
}
.gd-dock-side {
  flex-direction: column;
  left: -24px;
  top: clamp(60px, 14vh, 140px);
}
.gd-dock-bottom {
  left: 50%;
  bottom: -22px;
  translate: -50% 0;
}
.gd-dock a, .gd-dock button {
  position: relative;
  display: flex;
  gap: 7px;
  justify-content: center;
  align-items: center;
  min-inline-size: 44px;
  min-block-size: 44px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--gd-muted);
  transition: all 0.2s ease;
}
.gd-dock-side a, .gd-dock-side button { padding: 0; }
.gd-dock a[aria-current="page"] {
  background: var(--gd-pick);
  color: var(--gd-pick-ink);
  box-shadow: 0 2px 10px rgba(16, 185, 129, 0.25);
}
.gd-dock a:hover:not([aria-current="page"]) {
  background: var(--gd-inner);
  color: var(--gd-ink);
}
.gd-dock-btn-turf {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 2px 10px rgba(16, 185, 129, 0.4);
}

/* Auth Screens */
.gd-auth-wrap {
  display: grid;
  place-items: center;
  min-block-size: calc(100svh - 180px);
  padding: 20px;
}
.gd-auth-card {
  inline-size: min(100%, 460px);
  border-radius: 28px;
  border: 1px solid var(--gd-rim);
  background: linear-gradient(145deg, var(--gd-card-light), transparent 75%), var(--gd-card);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade), 0 24px 64px var(--gd-shadow);
  backdrop-filter: blur(24px) saturate(1.4);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  padding: 32px 30px;
}
.gd-auth-head {
  text-align: center;
  margin-bottom: 24px;
}
.gd-auth-head h2 { font-size: 24px; font-weight: 850; letter-spacing: -0.03em; color: var(--gd-ink); }
.gd-auth-head p { font-size: 12px; color: var(--gd-muted); margin-top: 4px; }
.gd-auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  background: var(--gd-inner);
  padding: 4px;
  border-radius: 999px;
  border: 1px solid var(--gd-line);
  margin-bottom: 20px;
}
.gd-auth-tab {
  min-block-size: 36px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--gd-muted);
  transition: all 0.2s ease;
}
.gd-auth-tab.active {
  background: var(--gd-primary);
  color: var(--gd-primary-ink);
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);
}
.gd-form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}
.gd-form-label {
  font-size: 11px;
  font-weight: 800;
  color: var(--gd-muted);
}
.gd-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  border: 1px solid var(--gd-line);
  border-radius: 12px;
  background: var(--gd-inner);
  padding: 0 12px;
  min-block-size: 42px;
  transition: border-color 0.2s ease;
}
.gd-input-wrap:focus-within {
  border-color: var(--gd-focus);
  outline: 2px solid var(--gd-focus);
  outline-offset: 1px;
}
.gd-input-wrap input, .gd-input-wrap select, .gd-input-wrap textarea {
  inline-size: 100%;
  border: 0;
  background: transparent;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--gd-ink);
}
.gd-input-wrap input:focus, .gd-input-wrap select:focus, .gd-input-wrap textarea:focus { outline: none; }
.gd-form-submit {
  inline-size: 100%;
  min-block-size: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  font-size: 13px;
  font-weight: 850;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);
  margin-top: 8px;
  transition: all 0.2s ease;
}
.gd-form-submit:hover { filter: brightness(1.08); transform: translateY(-1px); }

/* Dialog Styles */
.gd-dialog {
  max-inline-size: min(calc(100% - 32px), 540px);
  inline-size: 100%;
  border-radius: 26px;
  border: 1px solid var(--gd-rim);
  color: var(--gd-ink);
  padding: 0;
  background: var(--gd-card-light);
  box-shadow: 0 24px 80px var(--gd-shadow);
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
}
.gd-dialog::backdrop {
  background: rgba(4, 18, 14, 0.65);
  backdrop-filter: blur(8px);
}
.gd-dialog-inner { padding: 24px; }
.gd-dialog-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}
.gd-dialog-head h2 { font-size: 20px; font-weight: 850; color: var(--gd-ink); }

/* SVG Revenue Chart */
.gd-chart-svg {
  width: 100%;
  height: 200px;
  overflow: visible;
}

@media (max-width: 1024px) {
  .gd-dashboard-grid { grid-template-columns: 1fr; }
  .gd-metric-grid { grid-template-columns: repeat(2, 1fr); }
  .gd-dock-side { display: none; }
}
@media (max-width: 768px) {
  .gd-surround { inline-size: calc(100% - 24px); padding-block-start: 10px; }
  .gd-top { grid-template-columns: 1fr auto; padding: 6px 10px; border-radius: 20px; }
  .gd-ask { display: none; }
  .gd-metric-grid { grid-template-columns: 1fr; }
  .gd-view-head { flex-direction: column; align-items: flex-start; }
}
`;

// ==========================================
// INLINE LUCIDE-STYLE SVG ICONS
// ==========================================

export interface IconProps {
  className?: string;
  size?: number;
  style?: CSSProperties;
}

export function IconPlus({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function IconDashboard({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

export function IconTurf({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

export function IconCalendar({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

export function IconTrendingUp({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}

export function IconSettings({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function IconSun({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

export function IconMoon({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export function IconBell({ className = "w-4 h-4", size = 18, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export function IconSearch({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export function IconDownload({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export function IconX({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function IconMapPin({ className = "w-4 h-4", size = 14, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function IconDollarSign({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

export function IconUsers({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function IconActivity({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

export function IconEye({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconEyeOff({ className = "w-4 h-4", size = 16, style }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

// ==========================================
// CSV EXPORT HELPER
// ==========================================

function exportToCsv(filename: string, rows: (string | number)[][]) {
  const csvContent = rows
    .map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ==========================================
// MAIN COMPONENT: GlassyDashboard
// ==========================================

export function GlassyDashboard({
  backgroundImage = defaultBackground,
  workspaceName = "TURF ARENA",
  panelFrost = 18,
  initialTheme = "light",
}: TurfGlassyDashboardProps) {
  // Theme state with localStorage persistence
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("turf_owner_theme") as "light" | "dark" | null;
      if (saved) setTheme(saved);
    } catch { }
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    try {
      localStorage.setItem("turf_owner_theme", nextTheme);
    } catch { }
  }

  // Authentication state (Demo Mode)
  const [owner, setOwner] = useState<TurfOwner | null>({
    id: "owner-01",
    name: "Bharath R",
    email: "bharath@turfarena.in",
    phone: "+91 98421 00000",
    venueBrand: "Madurai Arena Pro Hub",
  });
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authName, setAuthName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");

  // Core Data State
  const [turfs, setTurfs] = useState<TurfEntity[]>(sampleTurfs);
  const [bookings, setBookings] = useState<BookingEntity[]>(sampleBookings);
  const [activeView, setActiveView] = useState<ViewType>("dashboard");
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>("30 days");

  // Modals
  type ModalType = "create-turf" | "edit-turf" | "booking-detail" | "search" | "notifications" | null;
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [editingTurf, setEditingTurf] = useState<TurfEntity | null>(null);
  const [inspectingBooking, setInspectingBooking] = useState<BookingEntity | null>(null);

  // Form State for Create/Edit Turf
  const [formName, setFormName] = useState("");
  const [formSport, setFormSport] = useState<SportType>("Football");
  const [formArea, setFormArea] = useState("");
  const [formCity, setFormCity] = useState("Madurai");
  const [formRate, setFormRate] = useState<number>(1200);
  const [formOpen, setFormOpen] = useState("06:00 AM");
  const [formClose, setFormClose] = useState("11:00 PM");
  const [formDesc, setFormDesc] = useState("");
  const [formImage, setFormImage] = useState(
    "https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?q=80&w=1200&auto=format&fit=crop"
  );
  const [formAmenities, setFormAmenities] = useState<string[]>([
    "Floodlights",
    "Changing Room",
    "Parking",
  ]);
  const [formError, setFormError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [sportFilter, setSportFilter] = useState<string>("All");
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>("All");

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  }

  // Pre-fill form for Create Turf
  function openCreateTurfModal() {
    setEditingTurf(null);
    setFormName("");
    setFormSport("Football");
    setFormArea("");
    setFormCity("Madurai");
    setFormRate(1200);
    setFormOpen("06:00 AM");
    setFormClose("11:00 PM");
    setFormDesc("Professional arena with high-grade artificial grass and optimal floodlighting.");
    setFormImage(
      "https://images.unsplash.com/photo-1529900241929-5ed53a0f33dd?q=80&w=1200&auto=format&fit=crop"
    );
    setFormAmenities(["Floodlights", "Changing Room", "Parking"]);
    setFormError("");
    setActiveModal("create-turf");
  }

  // Pre-fill form for Edit Turf
  function openEditTurfModal(turf: TurfEntity) {
    setEditingTurf(turf);
    setFormName(turf.name);
    setFormSport(turf.sport);
    setFormArea(turf.area);
    setFormCity(turf.city);
    setFormRate(turf.hourlyRateRupees);
    setFormOpen(turf.openTime);
    setFormClose(turf.closeTime);
    setFormDesc(turf.description);
    setFormImage(turf.imageUrl);
    setFormAmenities(turf.amenities);
    setFormError("");
    setActiveModal("edit-turf");
  }

  function handleSaveTurf() {
    if (!formName.trim()) {
      setFormError("Please enter a valid turf name");
      return;
    }
    if (!formArea.trim()) {
      setFormError("Please enter area/locality");
      return;
    }
    if (formRate <= 0) {
      setFormError("Hourly rate must be greater than ₹0");
      return;
    }

    if (editingTurf) {
      // Update existing
      setTurfs(prev =>
        prev.map(t =>
          t.id === editingTurf.id
            ? {
              ...t,
              name: formName.trim(),
              sport: formSport,
              area: formArea.trim(),
              city: formCity.trim(),
              hourlyRateRupees: formRate,
              openTime: formOpen,
              closeTime: formClose,
              description: formDesc.trim(),
              imageUrl: formImage,
              amenities: formAmenities,
            }
            : t
        )
      );
      showToast(`Turf "${formName}" updated successfully!`);
    } else {
      // Create new
      const newTurf: TurfEntity = {
        id: `turf-${Date.now()}`,
        name: formName.trim(),
        sport: formSport,
        area: formArea.trim(),
        city: formCity.trim(),
        hourlyRateRupees: formRate,
        openTime: formOpen,
        closeTime: formClose,
        description: formDesc.trim(),
        imageUrl: formImage,
        amenities: formAmenities,
        isActive: true,
        totalMatchesHosted: 0,
      };
      setTurfs(prev => [newTurf, ...prev]);
      showToast(`🎉 "${formName}" created and listed on portal!`);
    }

    setActiveModal(null);
  }

  function toggleTurfActive(turfId: string) {
    setTurfs(prev =>
      prev.map(t => (t.id === turfId ? { ...t, isActive: !t.isActive } : t))
    );
    showToast("Turf status updated!");
  }

  // Auth Submit Handlers
  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!authEmail.includes("@")) {
      setAuthError("Please enter a valid owner email");
      return;
    }
    if (!authPassword || authPassword.length < 6) {
      setAuthError("Password must be at least 6 characters");
      return;
    }

    setOwner({
      id: "owner-demo",
      name: authEmail.split("@")[0].toUpperCase() + " (Owner)",
      email: authEmail,
      phone: "+91 98421 00000",
      venueBrand: "Sports Arena Group",
    });
    setAuthError("");
    showToast("Welcome back, Owner!");
  }

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!authName.trim()) {
      setAuthError("Please enter your name");
      return;
    }
    if (!authEmail.includes("@")) {
      setAuthError("Please enter a valid email");
      return;
    }
    if (authPhone.length < 10) {
      setAuthError("Please enter a 10-digit mobile number");
      return;
    }
    if (authPassword.length < 6) {
      setAuthError("Password must be at least 6 characters");
      return;
    }

    setOwner({
      id: `owner-${Date.now()}`,
      name: authName.trim(),
      email: authEmail.trim(),
      phone: authPhone.trim(),
      venueBrand: `${authName.trim()}'s Turf Arena`,
    });
    setAuthError("");
    showToast("Owner account created successfully!");
  }

  // Calculated Metrics Derived from Real State
  const totalTurfsCount = turfs.length;
  const activeTurfsCount = turfs.filter(t => t.isActive).length;
  const todayBookingsCount = bookings.filter(b => b.dateStr === "Today").length;
  const totalRevenue = bookings.reduce((sum, b) => (b.status !== "Cancelled" ? sum + b.totalPriceRupees : sum), 0);
  const occupancyPct = Math.round((todayBookingsCount / Math.max(1, totalTurfsCount * 8)) * 100);

  // Filtered lists
  const filteredTurfs = useMemo(() => {
    return turfs.filter(t => {
      const matchSport = sportFilter === "All" || t.sport === sportFilter;
      const matchSearch =
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.area.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSport && matchSearch;
    });
  }, [turfs, sportFilter, searchQuery]);

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchStatus = bookingStatusFilter === "All" || b.status === bookingStatusFilter;
      const matchSearch =
        b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.turfName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [bookings, bookingStatusFilter, searchQuery]);

  // Export Bookings CSV
  function handleExportBookingsCsv() {
    const rows = [
      ["Booking ID", "Turf Name", "Sport", "Customer Name", "Customer Phone", "Slot Time", "Amount (INR)", "Status", "Payment"],
      ...bookings.map(b => [
        b.id,
        b.turfName,
        b.sport,
        b.customerName,
        b.customerPhone,
        b.slotTime,
        b.totalPriceRupees,
        b.status,
        b.paymentMethod,
      ]),
    ];
    exportToCsv("turf-arena-bookings.csv", rows);
    showToast("Bookings CSV exported!");
  }

  // Export Revenue Report CSV
  function handleExportRevenueCsv() {
    const rows = [
      ["Turf Name", "Sport", "Matches Hosted", "Hourly Rate (INR)", "Estimated Revenue (INR)"],
      ...turfs.map(t => [
        t.name,
        t.sport,
        t.totalMatchesHosted,
        t.hourlyRateRupees,
        t.totalMatchesHosted * t.hourlyRateRupees,
      ]),
    ];
    exportToCsv(`turf-revenue-${selectedPeriod.replace(" ", "-")}.csv`, rows);
    showToast("Revenue Report CSV exported!");
  }

  return (
    <div
      className="gd-app"
      data-theme={theme}
      style={{ "--gd-panel-frost": `${Math.max(0, Math.min(36, panelFrost))}px` } as CSSProperties}
    >
      <style>{dashboardStyles}</style>

      {/* Layered Liquid-Glass Background */}
      <img className="gd-background" src={backgroundImage} alt="" aria-hidden="true" fetchPriority="high" />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            top: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9999,
            background: "rgba(16, 185, 129, 0.95)",
            color: "#ffffff",
            padding: "10px 22px",
            borderRadius: "999px",
            boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
            fontWeight: 800,
            fontSize: "12.5px",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,0.4)",
          }}
        >
          {toastMessage}
        </div>
      )}

      <div className="gd-surround">
        {/* TOP BAR / HEADER */}
        <header className="gd-top">
          <div className="gd-brand">
            <img
              src="/turf-arena-logo.svg"
              alt="Turf Arena Logo"
              style={{ width: "36px", height: "36px", borderRadius: "10px", objectFit: "contain" }}
            />
            <div>
              <strong>{workspaceName}</strong>
              <small>{owner ? owner.name : "Owner Workspace"}</small>
            </div>
          </div>

          {/* Quick Search Bar */}
          <button
            type="button"
            className="gd-ask"
            aria-label="Search turfs, slots and bookings"
            onClick={() => setActiveModal("search")}
          >
            <span className="gd-orb" aria-hidden="true" />
            <span className="gd-prompt">
              {activeView === "turfs"
                ? "Search turfs, sports & amenities..."
                : activeView === "bookings"
                  ? "Search bookings by name or phone..."
                  : "Type to search turfs or view schedules..."}
            </span>
            <IconSearch className="gd-ask-search" />
          </button>

          {/* Top Actions: Prominent + Create Turf & Theme Switcher */}
          <div className="gd-top-actions">
            {owner && (
              <button
                type="button"
                className="gd-btn-create-turf"
                onClick={openCreateTurfModal}
                title="Create a new turf listing"
              >
                <IconPlus />
                <span>+ Create Turf</span>
              </button>
            )}

            <button
              title={theme === "light" ? "Switch to Dark Smoked-Glass" : "Switch to Light Frosted-Glass"}
              type="button"
              className="gd-icon-button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
            >
              {theme === "light" ? <IconMoon /> : <IconSun />}
            </button>

            {owner && (
              <button
                type="button"
                className="gd-icon-button"
                aria-label="Notifications"
                onClick={() => setActiveModal("notifications")}
              >
                <IconBell />
                <i className="gd-notices-badge" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {/* AUTHENTICATION SCREEN IF NOT SIGNED IN */}
        {!owner ? (
          <div className="gd-auth-wrap">
            <div className="gd-auth-card">
              <div className="gd-auth-head">
                <img
                  src="/turf-arena-logo.svg"
                  alt="Turf Arena Logo"
                  style={{ margin: "0 auto 12px", width: "48px", height: "48px", borderRadius: "14px", objectFit: "contain", display: "block" }}
                />
                <h2>Turf Owner Portal</h2>
                <p>Sign in to manage your arenas, bookings, pricing and daily revenues</p>
              </div>

              <div className="gd-auth-tabs">
                <button
                  type="button"
                  className={`gd-auth-tab ${authMode === "login" ? "active" : ""}`}
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                >
                  Owner Login
                </button>
                <button
                  type="button"
                  className={`gd-auth-tab ${authMode === "register" ? "active" : ""}`}
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                  }}
                >
                  Register Venue
                </button>
              </div>

              {authError && (
                <div
                  style={{
                    background: "rgba(225, 29, 72, 0.15)",
                    border: "1px solid var(--gd-coral)",
                    color: "var(--gd-coral)",
                    padding: "8px 12px",
                    borderRadius: "10px",
                    fontSize: "11.5px",
                    fontWeight: 750,
                    marginBottom: "14px",
                  }}
                >
                  ⚠️ {authError}
                </div>
              )}

              {authMode === "login" ? (
                <form onSubmit={handleLogin}>
                  <div className="gd-form-group">
                    <label className="gd-form-label">Email Address</label>
                    <div className="gd-input-wrap">
                      <input
                        type="email"
                        placeholder="owner@turfarena.in"
                        value={authEmail}
                        onChange={e => setAuthEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="gd-form-group">
                    <label className="gd-form-label">Password</label>
                    <div className="gd-input-wrap">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={authPassword}
                        onChange={e => setAuthPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        style={{ padding: "4px" }}
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <IconEyeOff /> : <IconEye />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="gd-form-submit">
                    Sign In to Owner Workspace
                  </button>

                  {/* Demo Quick Login */}
                  <button
                    type="button"
                    style={{
                      marginTop: "12px",
                      width: "100%",
                      fontSize: "11px",
                      color: "var(--gd-emerald)",
                      fontWeight: 750,
                    }}
                    onClick={() => {
                      setAuthEmail("bharath@turfarena.in");
                      setAuthPassword("password123");
                    }}
                  >
                    ⚡ Fill Demo Credentials (bharath@turfarena.in)
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister}>
                  <div className="gd-form-group">
                    <label className="gd-form-label">Owner Full Name</label>
                    <div className="gd-input-wrap">
                      <input
                        type="text"
                        placeholder="Bharath R"
                        value={authName}
                        onChange={e => setAuthName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="gd-form-group">
                    <label className="gd-form-label">Email Address</label>
                    <div className="gd-input-wrap">
                      <input
                        type="email"
                        placeholder="bharath@turfarena.in"
                        value={authEmail}
                        onChange={e => setAuthEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="gd-form-group">
                    <label className="gd-form-label">Phone Number (10 Digits)</label>
                    <div className="gd-input-wrap">
                      <input
                        type="tel"
                        placeholder="9842100000"
                        value={authPhone}
                        onChange={e => setAuthPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="gd-form-group">
                    <label className="gd-form-label">Create Password</label>
                    <div className="gd-input-wrap">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="At least 6 characters"
                        value={authPassword}
                        onChange={e => setAuthPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="gd-form-submit">
                    Create Owner Account
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* AUTHENTICATED OWNER WORKSPACE STAGE */
          <div className="gd-stage-wrap">
            {/* Left Side Dock */}
            <nav className="gd-dock gd-dock-side" aria-label="Owner shortcuts">
              <button
                type="button"
                aria-current={activeView === "dashboard" ? "page" : undefined}
                onClick={() => setActiveView("dashboard")}
                title="Command Center"
              >
                <IconDashboard />
              </button>
              <button
                type="button"
                aria-current={activeView === "turfs" ? "page" : undefined}
                onClick={() => setActiveView("turfs")}
                title="My Turfs"
              >
                <IconTurf />
              </button>
              <button
                type="button"
                aria-current={activeView === "bookings" ? "page" : undefined}
                onClick={() => setActiveView("bookings")}
                title="Bookings & Schedule"
              >
                <IconCalendar />
              </button>
              <button
                type="button"
                aria-current={activeView === "revenue" ? "page" : undefined}
                onClick={() => setActiveView("revenue")}
                title="Revenue & Analytics"
              >
                <IconTrendingUp />
              </button>
              <button
                type="button"
                className="gd-dock-btn-turf"
                onClick={openCreateTurfModal}
                title="Create Turf"
              >
                <IconPlus size={20} />
              </button>
              <button
                type="button"
                aria-current={activeView === "settings" ? "page" : undefined}
                onClick={() => setActiveView("settings")}
                title="Settings & Profile"
              >
                <IconSettings />
              </button>
            </nav>

            {/* Main Stage Glass Area */}
            <main className="gd-stage">
              <div className="gd-stage-scroll">
                {/* View Header */}
                <header className="gd-view-head">
                  <div>
                    <h1>
                      {activeView === "dashboard" && "Owner Command Center"}
                      {activeView === "turfs" && "My Managed Turfs"}
                      {activeView === "bookings" && "Bookings & Slot Calendar"}
                      {activeView === "revenue" && "Financial Performance"}
                      {activeView === "settings" && "Owner Settings"}
                    </h1>
                    <p>
                      {activeView === "dashboard" &&
                        `Welcome back, ${owner.name}! Real-time pitch occupancy and operational overview.`}
                      {activeView === "turfs" &&
                        `Manage your ${turfs.length} listed arenas, pricing, sports, and live active statuses.`}
                      {activeView === "bookings" &&
                        "Monitor slot confirmations, walk-in entries, and customer payment details."}
                      {activeView === "revenue" &&
                        "Analyze hourly revenues, sport distributions, and export official CSV reports."}
                      {activeView === "settings" &&
                        "Configure profile preferences, business hours, and account security."}
                    </p>
                  </div>

                  {/* Header Actions depending on view */}
                  <div className="gd-view-actions">
                    {activeView === "revenue" && (
                      <>
                        <div className="gd-period">
                          {(["7 days", "30 days", "90 days"] as PeriodType[]).map(p => (
                            <button
                              key={p}
                              type="button"
                              aria-pressed={p === selectedPeriod}
                              onClick={() => setSelectedPeriod(p)}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                        <button type="button" className="gd-primary" onClick={handleExportRevenueCsv}>
                          <IconDownload /> Export Revenue CSV
                        </button>
                      </>
                    )}

                    {activeView === "bookings" && (
                      <button type="button" className="gd-secondary" onClick={handleExportBookingsCsv}>
                        <IconDownload /> Download Bookings
                      </button>
                    )}

                    {activeView === "turfs" && (
                      <button type="button" className="gd-btn-create-turf" onClick={openCreateTurfModal}>
                        <IconPlus /> Create Turf
                      </button>
                    )}
                  </div>
                </header>

                {/* 1. VIEW: DASHBOARD (COMMAND CENTER) */}
                {activeView === "dashboard" && (
                  <div>
                    {/* Top 4 Real Key Metrics */}
                    <div className="gd-metric-grid">
                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Total Managed Turfs</span>
                          <span className="gd-metric-icon">
                            <IconTurf />
                          </span>
                        </div>
                        <strong className="gd-metric-value">{totalTurfsCount}</strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">✦ {activeTurfsCount} Active</span>
                          <span>across {turfs.reduce((acc, t) => acc.add(t.city), new Set()).size} cities</span>
                        </div>
                      </article>

                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Today's Bookings</span>
                          <span className="gd-metric-icon">
                            <IconCalendar />
                          </span>
                        </div>
                        <strong className="gd-metric-value">{todayBookingsCount}</strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">+18%</span>
                          <span>vs yesterday</span>
                        </div>
                      </article>

                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Total Revenue</span>
                          <span className="gd-metric-icon">
                            <IconDollarSign />
                          </span>
                        </div>
                        <strong className="gd-metric-value">₹{totalRevenue.toLocaleString("en-IN")}</strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">+12.4%</span>
                          <span>month-to-date</span>
                        </div>
                      </article>

                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Occupancy Rate</span>
                          <span className="gd-metric-icon">
                            <IconActivity />
                          </span>
                        </div>
                        <strong className="gd-metric-value">{occupancyPct}%</strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">Peak 06-09 PM</span>
                          <span>high demand</span>
                        </div>
                      </article>
                    </div>

                    {/* Dashboard Split View */}
                    <div className="gd-dashboard-grid">
                      {/* Left: Today's Hourly Booking Slots Timeline */}
                      <section className="gd-panel">
                        <div className="gd-panel-head">
                          <div>
                            <h2>Today's Live Turf Schedule</h2>
                            <p>Hourly time slots for {turfs[0]?.name || "All Arenas"}</p>
                          </div>
                          <button
                            type="button"
                            className="gd-secondary"
                            onClick={() => setActiveView("bookings")}
                          >
                            View All
                          </button>
                        </div>

                        <div className="gd-timeline-strip">
                          {[
                            { time: "06:00 AM", status: "Booked", by: "Karthik Raja" },
                            { time: "07:00 AM", status: "Booked", by: "R. Praveen" },
                            { time: "08:00 AM", status: "Booked", by: "R. Praveen" },
                            { time: "09:00 AM", status: "Open", by: "" },
                            { time: "10:00 AM", status: "Open", by: "" },
                            { time: "04:00 PM", status: "Open", by: "" },
                            { time: "05:00 PM", status: "Booked", by: "Arun & Friends" },
                            { time: "06:00 PM", status: "Open", by: "" },
                            { time: "07:00 PM", status: "Booked", by: "Vignesh K" },
                            { time: "08:00 PM", status: "Booked", by: "Vignesh K" },
                          ].map(slot => (
                            <div
                              key={slot.time}
                              className={`gd-slot-card ${slot.status === "Booked" ? "is-booked" : ""}`}
                            >
                              <span className="gd-slot-time">{slot.time}</span>
                              <span className="gd-slot-status">
                                {slot.status === "Booked" ? "● Booked" : "○ Open"}
                              </span>
                              {slot.by && (
                                <small
                                  style={{
                                    display: "block",
                                    fontSize: "9px",
                                    color: "var(--gd-muted)",
                                    marginTop: "2px",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {slot.by}
                                </small>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Recent Bookings List */}
                        <div style={{ marginTop: "24px" }}>
                          <h3 style={{ fontSize: "13px", fontWeight: 800, marginBottom: "10px" }}>
                            Recent Bookings & Walk-ins
                          </h3>
                          <div className="gd-table-scroll">
                            <table>
                              <thead>
                                <tr>
                                  <th>Customer</th>
                                  <th>Turf</th>
                                  <th>Slot Time</th>
                                  <th>Amount</th>
                                  <th>Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {bookings.slice(0, 4).map(b => (
                                  <tr
                                    key={b.id}
                                    style={{ cursor: "pointer" }}
                                    onClick={() => {
                                      setInspectingBooking(b);
                                      setActiveModal("booking-detail");
                                    }}
                                  >
                                    <td>
                                      <strong>{b.customerName}</strong>
                                      <br />
                                      <small style={{ color: "var(--gd-muted)", fontSize: "10px" }}>
                                        {b.customerPhone}
                                      </small>
                                    </td>
                                    <td>{b.turfName}</td>
                                    <td>{b.slotTime}</td>
                                    <td>
                                      <strong>₹{b.totalPriceRupees}</strong>
                                    </td>
                                    <td>
                                      <span
                                        className={`gd-status-pill ${b.status === "Confirmed"
                                          ? "confirmed"
                                          : b.status === "Walk-in"
                                            ? "walk-in"
                                            : "pending"
                                          }`}
                                      >
                                        ● {b.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </section>

                      {/* Right: Quick Owner Hub & Arenas summary */}
                      <div style={{ display: "grid", gap: "16px" }}>
                        <section className="gd-panel">
                          <div className="gd-panel-head">
                            <h2>Owner Quick Actions</h2>
                          </div>
                          <div style={{ display: "grid", gap: "8px" }}>
                            <button
                              type="button"
                              className="gd-btn-create-turf"
                              style={{ width: "100%", justifyContent: "center" }}
                              onClick={openCreateTurfModal}
                            >
                              <IconPlus /> + Create Turf
                            </button>
                            <button
                              type="button"
                              className="gd-secondary"
                              style={{ width: "100%", justifyContent: "center" }}
                              onClick={() => setActiveView("bookings")}
                            >
                              <IconCalendar /> Add Walk-in Match
                            </button>
                            <button
                              type="button"
                              className="gd-secondary"
                              style={{ width: "100%", justifyContent: "center" }}
                              onClick={handleExportRevenueCsv}
                            >
                              <IconDownload /> Download Monthly Statement
                            </button>
                          </div>
                        </section>

                        <section className="gd-panel">
                          <div className="gd-panel-head">
                            <h2>Managed Turfs ({turfs.length})</h2>
                            <button
                              type="button"
                              className="gd-secondary"
                              style={{ padding: "4px 8px", fontSize: "10.5px" }}
                              onClick={() => setActiveView("turfs")}
                            >
                              Manage All
                            </button>
                          </div>
                          <div style={{ display: "grid", gap: "8px" }}>
                            {turfs.map(t => (
                              <div
                                key={t.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  padding: "8px 10px",
                                  borderRadius: "12px",
                                  background: "var(--gd-inner)",
                                  border: "1px solid var(--gd-line)",
                                }}
                              >
                                <div>
                                  <strong style={{ fontSize: "12px", display: "block" }}>{t.name}</strong>
                                  <small style={{ color: "var(--gd-muted)", fontSize: "10.5px" }}>
                                    {t.sport} · ₹{t.hourlyRateRupees}/hr
                                  </small>
                                </div>
                                <span
                                  className={`gd-status-pill ${t.isActive ? "confirmed" : "cancelled"}`}
                                  style={{ cursor: "pointer" }}
                                  onClick={() => toggleTurfActive(t.id)}
                                >
                                  {t.isActive ? "Active" : "Paused"}
                                </span>
                              </div>
                            ))}
                          </div>
                        </section>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. VIEW: MY TURFS */}
                {activeView === "turfs" && (
                  <div>
                    {/* Search & Sport Filters */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "18px",
                      }}
                    >
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {["All", "Football", "Cricket", "Badminton"].map(sport => (
                          <button
                            key={sport}
                            type="button"
                            className={`gd-secondary ${sportFilter === sport ? "gd-primary" : ""}`}
                            style={{ padding: "6px 14px", fontSize: "11px" }}
                            onClick={() => setSportFilter(sport)}
                          >
                            {sport}
                          </button>
                        ))}
                      </div>

                      <div className="gd-input-wrap" style={{ minWidth: "240px" }}>
                        <IconSearch style={{ marginRight: "6px", color: "var(--gd-muted)" }} />
                        <input
                          type="text"
                          placeholder="Search your turfs..."
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Turfs Grid */}
                    {filteredTurfs.length === 0 ? (
                      <div className="gd-empty-card">
                        <IconTurf size={48} style={{ color: "var(--gd-muted)" }} />
                        <h3>You haven't added any turfs yet</h3>
                        <p>
                          List your first football pitch, box cricket arena, or badminton court to start accepting online
                          bookings and managing slots.
                        </p>
                        <button type="button" className="gd-btn-create-turf" onClick={openCreateTurfModal}>
                          <IconPlus /> Create Your First Turf
                        </button>
                      </div>
                    ) : (
                      <div className="gd-turfs-grid">
                        {filteredTurfs.map(turf => (
                          <article key={turf.id} className="gd-turf-card">
                            <div className="gd-turf-thumb">
                              <img src={turf.imageUrl} alt={turf.name} />
                              <span className="gd-turf-badge">⚽ {turf.sport}</span>
                              <span className="gd-turf-rate-tag">₹{turf.hourlyRateRupees}/hr</span>
                            </div>

                            <div className="gd-turf-body">
                              <h3 className="gd-turf-title">{turf.name}</h3>
                              <span className="gd-turf-loc">
                                <IconMapPin /> {turf.area}, {turf.city}
                              </span>
                              <p className="gd-turf-desc">{turf.description}</p>

                              <div className="gd-amenity-tags">
                                {turf.amenities.map(a => (
                                  <span key={a} className="gd-amenity-chip">
                                    ✦ {a}
                                  </span>
                                ))}
                              </div>

                              <div className="gd-turf-actions">
                                <span
                                  className={`gd-status-pill ${turf.isActive ? "confirmed" : "cancelled"}`}
                                  style={{ cursor: "pointer" }}
                                  onClick={() => toggleTurfActive(turf.id)}
                                  title="Click to toggle active state"
                                >
                                  {turf.isActive ? "● Active & Bookable" : "○ Under Maintenance"}
                                </span>

                                <button
                                  type="button"
                                  className="gd-secondary"
                                  style={{ padding: "4px 10px", fontSize: "11px" }}
                                  onClick={() => openEditTurfModal(turf)}
                                >
                                  Edit Turf
                                </button>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. VIEW: BOOKINGS */}
                {activeView === "bookings" && (
                  <div>
                    {/* Filters & Search */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "18px",
                      }}
                    >
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {["All", "Confirmed", "Walk-in", "Pending", "Cancelled"].map(st => (
                          <button
                            key={st}
                            type="button"
                            className={`gd-secondary ${bookingStatusFilter === st ? "gd-primary" : ""}`}
                            style={{ padding: "6px 14px", fontSize: "11px" }}
                            onClick={() => setBookingStatusFilter(st)}
                          >
                            {st}
                          </button>
                        ))}
                      </div>

                      <div className="gd-input-wrap" style={{ minWidth: "260px" }}>
                        <IconSearch style={{ marginRight: "6px", color: "var(--gd-muted)" }} />
                        <input
                          type="text"
                          placeholder="Search by customer or booking ID..."
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Bookings Table */}
                    <section className="gd-panel">
                      <div className="gd-table-scroll">
                        <table>
                          <thead>
                            <tr>
                              <th>Booking ID</th>
                              <th>Customer Details</th>
                              <th>Turf Arena</th>
                              <th>Sport</th>
                              <th>Slot Time</th>
                              <th>Price</th>
                              <th>Payment</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredBookings.map(b => (
                              <tr key={b.id}>
                                <td>
                                  <strong>{b.id}</strong>
                                </td>
                                <td>
                                  <strong>{b.customerName}</strong>
                                  <br />
                                  <small style={{ color: "var(--gd-muted)", fontSize: "10.5px" }}>
                                    {b.customerPhone}
                                  </small>
                                </td>
                                <td>{b.turfName}</td>
                                <td>{b.sport}</td>
                                <td>
                                  <strong>{b.slotTime}</strong>
                                </td>
                                <td>
                                  <strong style={{ color: "var(--gd-emerald)" }}>₹{b.totalPriceRupees}</strong>
                                </td>
                                <td>{b.paymentMethod}</td>
                                <td>
                                  <span
                                    className={`gd-status-pill ${b.status === "Confirmed"
                                      ? "confirmed"
                                      : b.status === "Walk-in"
                                        ? "walk-in"
                                        : b.status === "Pending"
                                          ? "pending"
                                          : "cancelled"
                                      }`}
                                  >
                                    ● {b.status}
                                  </span>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="gd-secondary"
                                    style={{ padding: "3px 8px", fontSize: "10.5px" }}
                                    onClick={() => {
                                      setInspectingBooking(b);
                                      setActiveModal("booking-detail");
                                    }}
                                  >
                                    Details
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                )}

                {/* 4. VIEW: REVENUE & ANALYTICS */}
                {activeView === "revenue" && (
                  <div>
                    {/* Metrics Row */}
                    <div className="gd-metric-grid">
                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Confirmed Revenue</span>
                          <span className="gd-metric-icon">
                            <IconDollarSign />
                          </span>
                        </div>
                        <strong className="gd-metric-value">₹{totalRevenue.toLocaleString("en-IN")}</strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">+14.2%</span>
                          <span>vs last {selectedPeriod}</span>
                        </div>
                      </article>

                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Avg Revenue / Match</span>
                          <span className="gd-metric-icon">
                            <IconTrendingUp />
                          </span>
                        </div>
                        <strong className="gd-metric-value">
                          ₹
                          {bookings.length > 0
                            ? Math.round(totalRevenue / bookings.length).toLocaleString("en-IN")
                            : "0"}
                        </strong>
                        <div className="gd-metric-caption">
                          <span>across all sports</span>
                        </div>
                      </article>

                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Total Completed Matches</span>
                          <span className="gd-metric-icon">
                            <IconCalendar />
                          </span>
                        </div>
                        <strong className="gd-metric-value">
                          {turfs.reduce((s, t) => s + t.totalMatchesHosted, 0)}
                        </strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">+26 this week</span>
                        </div>
                      </article>

                      <article className="gd-metric">
                        <div className="gd-metric-head">
                          <span>Top Earning Sport</span>
                          <span className="gd-metric-icon">
                            <IconTurf />
                          </span>
                        </div>
                        <strong className="gd-metric-value">Football</strong>
                        <div className="gd-metric-caption">
                          <span className="gd-delta">62% share</span>
                        </div>
                      </article>
                    </div>

                    {/* Revenue SVG Curve Spline Chart */}
                    <section className="gd-panel" style={{ marginBottom: "16px" }}>
                      <div className="gd-panel-head">
                        <div>
                          <h2>Revenue Trend Wave ({selectedPeriod})</h2>
                          <p>Interactive weekly performance curve in INR (₹)</p>
                        </div>
                        <span style={{ fontSize: "11px", color: "var(--gd-emerald)", fontWeight: 800 }}>
                          ✦ Total: ₹{totalRevenue.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <svg viewBox="0 0 600 180" className="gd-chart-svg" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="emeraldWaveGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Guidelines */}
                        <line x1="20" y1="40" x2="580" y2="40" stroke="var(--gd-grid)" strokeDasharray="3 4" />
                        <line x1="20" y1="90" x2="580" y2="90" stroke="var(--gd-grid)" strokeDasharray="3 4" />
                        <line x1="20" y1="140" x2="580" y2="140" stroke="var(--gd-grid)" strokeDasharray="3 4" />

                        {/* Area Fill */}
                        <path
                          d="M 30 140 C 120 130, 160 90, 240 85 C 320 80, 360 40, 450 35 C 510 32, 540 65, 570 70 L 570 170 L 30 170 Z"
                          fill="url(#emeraldWaveGrad)"
                        />

                        {/* Spline Stroke */}
                        <path
                          d="M 30 140 C 120 130, 160 90, 240 85 C 320 80, 360 40, 450 35 C 510 32, 540 65, 570 70"
                          fill="none"
                          stroke="var(--gd-emerald)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        />

                        {/* Peak Point */}
                        <circle cx="450" cy="35" r="7" fill="var(--gd-emerald)" stroke="var(--gd-surface)" strokeWidth="3" />
                        <text x="450" y="24" fill="var(--gd-emerald)" fontSize="11" fontWeight="800" textAnchor="middle">
                          ₹14,500 Peak
                        </text>

                        {/* X-Axis Labels */}
                        <text x="30" y="175" fill="var(--gd-muted)" fontSize="10">Week 1</text>
                        <text x="210" y="175" fill="var(--gd-muted)" fontSize="10">Week 2</text>
                        <text x="390" y="175" fill="var(--gd-muted)" fontSize="10">Week 3</text>
                        <text x="540" y="175" fill="var(--gd-muted)" fontSize="10">Week 4</text>
                      </svg>
                    </section>

                    {/* Turf Breakdown Grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                      <section className="gd-panel">
                        <div className="gd-panel-head">
                          <h2>Revenue by Turf</h2>
                        </div>
                        <div style={{ display: "grid", gap: "10px" }}>
                          {turfs.map(t => {
                            const estRev = t.totalMatchesHosted * t.hourlyRateRupees;
                            return (
                              <div key={t.id}>
                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", marginBottom: "4px" }}>
                                  <strong>{t.name}</strong>
                                  <span style={{ fontWeight: 800, color: "var(--gd-emerald)" }}>
                                    ₹{estRev.toLocaleString("en-IN")}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    height: "6px",
                                    borderRadius: "999px",
                                    background: "var(--gd-inner)",
                                    overflow: "hidden",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: `${Math.min(100, (estRev / 180000) * 100)}%`,
                                      height: "100%",
                                      background: "var(--gd-emerald)",
                                      borderRadius: "999px",
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>

                      <section className="gd-panel">
                        <div className="gd-panel-head">
                          <h2>Revenue by Sport Category</h2>
                        </div>
                        <div style={{ display: "grid", gap: "12px" }}>
                          {[
                            { sport: "Football", pct: 64, amount: "₹1,77,600" },
                            { sport: "Cricket", pct: 26, amount: "₹1,12,000" },
                            { sport: "Badminton", pct: 10, amount: "₹44,500" },
                          ].map(s => (
                            <div key={s.sport}>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", marginBottom: "4px" }}>
                                <span>⚽ {s.sport}</span>
                                <strong>{s.amount} ({s.pct}%)</strong>
                              </div>
                              <div
                                style={{
                                  height: "6px",
                                  borderRadius: "999px",
                                  background: "var(--gd-inner)",
                                  overflow: "hidden",
                                }}
                              >
                                <div
                                  style={{
                                    width: `${s.pct}%`,
                                    height: "100%",
                                    background: "var(--gd-primary)",
                                    borderRadius: "999px",
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>
                  </div>
                )}

                {/* 5. VIEW: SETTINGS */}
                {activeView === "settings" && (
                  <div style={{ maxWidth: "600px", margin: "0 auto" }}>
                    <section className="gd-panel">
                      <div className="gd-panel-head">
                        <h2>Owner Account Profile</h2>
                      </div>

                      <div style={{ display: "grid", gap: "12px" }}>
                        <div>
                          <label className="gd-form-label">Owner Name</label>
                          <div className="gd-input-wrap">
                            <input type="text" value={owner.name} readOnly />
                          </div>
                        </div>

                        <div>
                          <label className="gd-form-label">Email Address</label>
                          <div className="gd-input-wrap">
                            <input type="email" value={owner.email} readOnly />
                          </div>
                        </div>

                        <div>
                          <label className="gd-form-label">Contact Phone</label>
                          <div className="gd-input-wrap">
                            <input type="tel" value={owner.phone} readOnly />
                          </div>
                        </div>

                        <div>
                          <label className="gd-form-label">Venue Brand</label>
                          <div className="gd-input-wrap">
                            <input type="text" value={owner.venueBrand} readOnly />
                          </div>
                        </div>

                        <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid var(--gd-line)" }}>
                          <h3 style={{ fontSize: "13px", fontWeight: 800, marginBottom: "8px" }}>
                            Theme & Appearance
                          </h3>
                          <p style={{ fontSize: "11px", color: "var(--gd-muted)", marginBottom: "12px" }}>
                            Switch between frosted pearl-white glass (Light) and smoked obsidian glass (Dark). Your preference is saved automatically.
                          </p>
                          <button type="button" className="gd-secondary" onClick={toggleTheme}>
                            {theme === "light" ? <IconMoon /> : <IconSun />}
                            <span>Switch to {theme === "light" ? "Dark Mode" : "Light Mode"}</span>
                          </button>
                        </div>

                        <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid var(--gd-line)" }}>
                          <button
                            type="button"
                            className="gd-secondary"
                            style={{ color: "var(--gd-coral)", borderColor: "var(--gd-coral)" }}
                            onClick={() => {
                              setOwner(null);
                              showToast("Logged out of owner portal");
                            }}
                          >
                            Sign Out of Owner Workspace
                          </button>
                        </div>
                      </div>
                    </section>
                  </div>
                )}
              </div>
            </main>

            {/* Bottom Dock Navigation for Mobile & Desktop */}
            <nav className="gd-dock gd-dock-bottom" aria-label="Workspace views">
              <button
                type="button"
                aria-current={activeView === "dashboard" ? "page" : undefined}
                onClick={() => setActiveView("dashboard")}
              >
                <IconDashboard />
                <span>Dashboard</span>
              </button>
              <button
                type="button"
                aria-current={activeView === "turfs" ? "page" : undefined}
                onClick={() => setActiveView("turfs")}
              >
                <IconTurf />
                <span>My Turfs</span>
              </button>
              <button
                type="button"
                className="gd-dock-btn-turf"
                onClick={openCreateTurfModal}
                title="Create Turf"
              >
                <IconPlus size={18} />
                <span>+ Create Turf</span>
              </button>
              <button
                type="button"
                aria-current={activeView === "bookings" ? "page" : undefined}
                onClick={() => setActiveView("bookings")}
              >
                <IconCalendar />
                <span>Bookings</span>
              </button>
              <button
                type="button"
                aria-current={activeView === "revenue" ? "page" : undefined}
                onClick={() => setActiveView("revenue")}
              >
                <IconTrendingUp />
                <span>Revenue</span>
              </button>
            </nav>
          </div>
        )}

        {/* FOOTER */}
        <footer
          style={{
            padding: "24px 8px 10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "11px",
            color: "var(--gd-muted)",
          }}
        >
          <span>✦ Turf Arena Owner Workspace · Liquid Glass Edition</span>
          <span>Theme: {theme === "light" ? "Pearl Glass (Light)" : "Smoked Glass (Dark)"}</span>
        </footer>
      </div>

      {/* ========================================== */}
      {/* MODAL: CREATE / EDIT TURF                 */}
      {/* ========================================== */}
      {(activeModal === "create-turf" || activeModal === "edit-turf") && (
        <dialog
          className="gd-dialog"
          open
          onClick={e => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="gd-dialog-inner">
            <header className="gd-dialog-head">
              <h2>{editingTurf ? "Edit Turf Details" : "Create New Turf"}</h2>
              <button
                type="button"
                className="gd-icon-button"
                aria-label="Close dialog"
                onClick={() => setActiveModal(null)}
              >
                <IconX />
              </button>
            </header>

            {formError && (
              <div
                style={{
                  background: "rgba(225, 29, 72, 0.15)",
                  border: "1px solid var(--gd-coral)",
                  color: "var(--gd-coral)",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  fontSize: "11.5px",
                  fontWeight: 750,
                  marginBottom: "14px",
                }}
              >
                ⚠️ {formError}
              </div>
            )}

            <form
              onSubmit={e => {
                e.preventDefault();
                handleSaveTurf();
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="gd-form-group">
                  <label className="gd-form-label">Turf Arena Name</label>
                  <div className="gd-input-wrap">
                    <input
                      type="text"
                      placeholder="e.g. Madurai Arena Pro Pitch"
                      value={formName}
                      onChange={e => setFormName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="gd-form-group">
                  <label className="gd-form-label">Sport Type</label>
                  <div className="gd-input-wrap">
                    <select
                      value={formSport}
                      onChange={e => setFormSport(e.target.value as SportType)}
                    >
                      <option value="Football">⚽ Football</option>
                      <option value="Cricket">🏏 Box Cricket</option>
                      <option value="Badminton">🏸 Badminton</option>
                      <option value="Tennis">🎾 Tennis</option>
                      <option value="Pickleball">🏓 Pickleball</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "10px" }}>
                <div className="gd-form-group">
                  <label className="gd-form-label">Locality / Address</label>
                  <div className="gd-input-wrap">
                    <input
                      type="text"
                      placeholder="e.g. KK Nagar Main Road"
                      value={formArea}
                      onChange={e => setFormArea(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="gd-form-group">
                  <label className="gd-form-label">City</label>
                  <div className="gd-input-wrap">
                    <input
                      type="text"
                      placeholder="Madurai"
                      value={formCity}
                      onChange={e => setFormCity(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                <div className="gd-form-group">
                  <label className="gd-form-label">Price (INR / Hour)</label>
                  <div className="gd-input-wrap">
                    <input
                      type="number"
                      min="100"
                      step="50"
                      value={formRate}
                      onChange={e => setFormRate(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="gd-form-group">
                  <label className="gd-form-label">Opening Time</label>
                  <div className="gd-input-wrap">
                    <select value={formOpen} onChange={e => setFormOpen(e.target.value)}>
                      <option value="05:00 AM">05:00 AM</option>
                      <option value="06:00 AM">06:00 AM</option>
                      <option value="07:00 AM">07:00 AM</option>
                      <option value="24 Hours">24 Hours</option>
                    </select>
                  </div>
                </div>

                <div className="gd-form-group">
                  <label className="gd-form-label">Closing Time</label>
                  <div className="gd-input-wrap">
                    <select value={formClose} onChange={e => setFormClose(e.target.value)}>
                      <option value="10:00 PM">10:00 PM</option>
                      <option value="11:00 PM">11:00 PM</option>
                      <option value="12:00 AM">12:00 AM Midnight</option>
                      <option value="24 Hours">24 Hours</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="gd-form-group">
                <label className="gd-form-label">Pitch Description & Specs</label>
                <div className="gd-input-wrap" style={{ minHeight: "60px", padding: "8px 12px" }}>
                  <textarea
                    rows={2}
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                    placeholder="Enter pitch size (e.g. 7v7, 5v5), grass quality, dugout facilities..."
                  />
                </div>
              </div>

              {/* Amenities Multi-Select */}
              <div className="gd-form-group">
                <label className="gd-form-label">Select Available Amenities</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {availableAmenities.map(amenity => {
                    const isSelected = formAmenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        className={`gd-secondary ${isSelected ? "gd-primary" : ""}`}
                        style={{ padding: "4px 10px", fontSize: "10.5px" }}
                        onClick={() => {
                          if (isSelected) {
                            setFormAmenities(formAmenities.filter(a => a !== amenity));
                          } else {
                            setFormAmenities([...formAmenities, amenity]);
                          }
                        }}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {amenity}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Image Preview & Selector */}
              <div className="gd-form-group">
                <label className="gd-form-label">Turf Photo URL / Sample</label>
                <div className="gd-input-wrap">
                  <input
                    type="url"
                    value={formImage}
                    onChange={e => setFormImage(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                {formImage && (
                  <div
                    style={{
                      marginTop: "8px",
                      height: "90px",
                      borderRadius: "12px",
                      overflow: "hidden",
                      border: "1px solid var(--gd-line)",
                    }}
                  >
                    <img src={formImage} alt="Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
                <button type="button" className="gd-secondary" onClick={() => setActiveModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="gd-btn-create-turf">
                  {editingTurf ? "Save Changes" : "+ Create Turf"}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}

      {/* ========================================== */}
      {/* MODAL: BOOKING DETAILS                    */}
      {/* ========================================== */}
      {activeModal === "booking-detail" && inspectingBooking && (
        <dialog
          className="gd-dialog"
          open
          onClick={e => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="gd-dialog-inner">
            <header className="gd-dialog-head">
              <h2>Booking Details #{inspectingBooking.id}</h2>
              <button
                type="button"
                className="gd-icon-button"
                onClick={() => setActiveModal(null)}
              >
                <IconX />
              </button>
            </header>

            <div style={{ display: "grid", gap: "12px", fontSize: "12.5px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--gd-line)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--gd-muted)" }}>Status</span>
                <span className={`gd-status-pill ${inspectingBooking.status === "Confirmed" ? "confirmed" : "walk-in"}`}>
                  ● {inspectingBooking.status}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--gd-line)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--gd-muted)" }}>Turf Arena</span>
                <strong>{inspectingBooking.turfName}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--gd-line)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--gd-muted)" }}>Customer Name</span>
                <strong>{inspectingBooking.customerName}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--gd-line)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--gd-muted)" }}>Customer Contact</span>
                <a href={`tel:${inspectingBooking.customerPhone}`} style={{ color: "var(--gd-emerald)", fontWeight: 800 }}>
                  📞 {inspectingBooking.customerPhone}
                </a>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--gd-line)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--gd-muted)" }}>Slot Time</span>
                <strong>{inspectingBooking.slotTime} ({inspectingBooking.durationHours} hr)</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--gd-line)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--gd-muted)" }}>Amount Paid</span>
                <strong style={{ fontSize: "16px", color: "var(--gd-emerald)" }}>
                  ₹{inspectingBooking.totalPriceRupees} via {inspectingBooking.paymentMethod}
                </strong>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                <button
                  type="button"
                  className="gd-secondary"
                  onClick={() => {
                    setBookings(prev =>
                      prev.map(b => (b.id === inspectingBooking.id ? { ...b, status: "Cancelled" } : b))
                    );
                    showToast(`Booking #${inspectingBooking.id} marked as Cancelled`);
                    setActiveModal(null);
                  }}
                  style={{ color: "var(--gd-coral)" }}
                >
                  Cancel Booking
                </button>
                <button
                  type="button"
                  className="gd-primary"
                  onClick={() => {
                    showToast(`Booking #${inspectingBooking.id} confirmed!`);
                    setActiveModal(null);
                  }}
                >
                  Mark Completed
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}

      {/* ========================================== */}
      {/* MODAL: QUICK SEARCH                      */}
      {/* ========================================== */}
      {activeModal === "search" && (
        <dialog
          className="gd-dialog"
          open
          onClick={e => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="gd-dialog-inner">
            <header className="gd-dialog-head">
              <h2>Quick Search Workspace</h2>
              <button
                type="button"
                className="gd-icon-button"
                onClick={() => setActiveModal(null)}
              >
                <IconX />
              </button>
            </header>

            <div className="gd-input-wrap" style={{ marginBottom: "14px" }}>
              <IconSearch style={{ marginRight: "8px" }} />
              <input
                type="text"
                autoFocus
                placeholder="Search turfs, matches, or view sections..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gap: "6px" }}>
              <button
                type="button"
                className="gd-secondary"
                style={{ justifyContent: "flex-start", width: "100%", padding: "10px" }}
                onClick={() => {
                  setActiveView("dashboard");
                  setActiveModal(null);
                }}
              >
                <IconDashboard /> Command Center Overview
              </button>
              <button
                type="button"
                className="gd-secondary"
                style={{ justifyContent: "flex-start", width: "100%", padding: "10px" }}
                onClick={() => {
                  setActiveView("turfs");
                  setActiveModal(null);
                }}
              >
                <IconTurf /> View All Managed Arenas ({turfs.length})
              </button>
              <button
                type="button"
                className="gd-secondary"
                style={{ justifyContent: "flex-start", width: "100%", padding: "10px" }}
                onClick={() => {
                  setActiveView("bookings");
                  setActiveModal(null);
                }}
              >
                <IconCalendar /> View Today's Match Schedules
              </button>
              <button
                type="button"
                className="gd-secondary"
                style={{ justifyContent: "flex-start", width: "100%", padding: "10px" }}
                onClick={() => {
                  openCreateTurfModal();
                }}
              >
                <IconPlus /> + Create Turf (New Pitch Listing)
              </button>
            </div>
          </div>
        </dialog>
      )}

      {/* ========================================== */}
      {/* MODAL: NOTIFICATIONS                      */}
      {/* ========================================== */}
      {activeModal === "notifications" && (
        <dialog
          className="gd-dialog"
          open
          onClick={e => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="gd-dialog-inner">
            <header className="gd-dialog-head">
              <h2>Venue Notifications</h2>
              <button
                type="button"
                className="gd-icon-button"
                onClick={() => setActiveModal(null)}
              >
                <IconX />
              </button>
            </header>

            <div style={{ display: "grid", gap: "8px" }}>
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: "var(--gd-inner)",
                  border: "1px solid var(--gd-line)",
                }}
              >
                <strong style={{ fontSize: "12px", color: "var(--gd-emerald)" }}>
                  🎉 New Booking Received
                </strong>
                <p style={{ fontSize: "11px", color: "var(--gd-muted)", marginTop: "2px" }}>
                  Karthik Raja booked FIFA Pitch for today 06:00 AM - 07:00 AM (₹1,200 UPI Confirmed).
                </p>
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: "var(--gd-inner)",
                  border: "1px solid var(--gd-line)",
                }}
              >
                <strong style={{ fontSize: "12px", color: "var(--gd-amber)" }}>
                  ⚠️ Pending Booking Approval
                </strong>
                <p style={{ fontSize: "11px", color: "var(--gd-muted)", marginTop: "2px" }}>
                  Captain Deepan requested Box Cricket Stadium tomorrow 06:00 AM (₹2,000).
                </p>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}

export default GlassyDashboard;
