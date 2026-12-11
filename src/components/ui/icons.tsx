import React from 'react';

export function IconDashboard({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="3" y="3" width="8" height="8" rx="2.5" fill="#606c38" />
      <rect x="13" y="3" width="8" height="5" rx="2" fill="#dda15e" />
      <rect x="13" y="10" width="8" height="11" rx="2.5" fill="#bc6c25" />
      <rect x="3" y="13" width="8" height="8" rx="2.5" fill="#283618" opacity="0.85" />
    </svg>
  );
}

export function IconCalendar({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="3" y="4" width="18" height="17" rx="3" fill="#dda15e" opacity="0.25" stroke="#dda15e" strokeWidth="1.8" />
      <path d="M3 9H21" stroke="#bc6c25" strokeWidth="1.8" />
      <rect x="7" y="12" width="3" height="3" rx="1" fill="#bc6c25" />
      <rect x="14" y="12" width="3" height="3" rx="1" fill="#606c38" />
      <rect x="7" y="16" width="3" height="3" rx="1" fill="#283618" />
      <rect x="14" y="16" width="3" height="3" rx="1" fill="#dda15e" />
      <path d="M7 2V5" stroke="#bc6c25" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 2V5" stroke="#bc6c25" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconRequests({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" fill="#dda15e" opacity="0.3" stroke="#bc6c25" strokeWidth="1.8" />
      <path d="M22 6L12 13L2 6" stroke="#bc6c25" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18" cy="7" r="3" fill="#e63946" />
    </svg>
  );
}

export function IconBookings({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M4 7C4 5.34315 5.34315 4 7 4H17C18.6569 4 20 5.34315 20 7V9.5C19.1716 9.5 18.5 10.1716 18.5 11C18.5 11.8284 19.1716 12.5 20 12.5V17C20 18.6569 18.6569 20 17 20H7C5.34315 20 4 18.6569 4 17V12.5C4.82843 12.5 5.5 11.8284 5.5 11C5.5 10.1716 4.82843 9.5 4 9.5V7Z" fill="#606c38" opacity="0.2" stroke="#606c38" strokeWidth="1.8" />
      <path d="M9 9H15" stroke="#283618" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 13H15" stroke="#bc6c25" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="16.5" r="1.5" fill="#606c38" />
    </svg>
  );
}

export function IconTurfs({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="2" y="5" width="20" height="14" rx="3" fill="#606c38" opacity="0.25" stroke="#283618" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3" stroke="#bc6c25" strokeWidth="1.8" />
      <path d="M12 5V19" stroke="#606c38" strokeWidth="1.8" />
      <path d="M2 9C3.5 9 4.5 10.5 4.5 12C4.5 13.5 3.5 15 2 15" stroke="#283618" strokeWidth="1.5" />
      <path d="M22 9C20.5 9 19.5 10.5 19.5 12C19.5 13.5 20.5 15 22 15" stroke="#283618" strokeWidth="1.5" />
    </svg>
  );
}

export function IconSettings({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="12" cy="12" r="3" fill="#dda15e" stroke="#283618" strokeWidth="1.8" />
      <path d="M19.4 15A1.65 1.65 0 0 0 19.73 16.82L20.34 17.88A2 2 0 0 1 17.88 20.34L16.82 19.73A1.65 1.65 0 0 0 15 19.4A1.65 1.65 0 0 0 14.13 20.92L13.9 22.13A2 2 0 0 1 10.1 22.13L9.87 20.92A1.65 1.65 0 0 0 9 19.4A1.65 1.65 0 0 0 7.18 19.73L6.12 20.34A2 2 0 0 1 3.66 17.88L4.27 16.82A1.65 1.65 0 0 0 3.94 15A1.65 1.65 0 0 0 2.42 14.13L1.21 13.9A2 2 0 0 1 1.21 10.1L2.42 9.87A1.65 1.65 0 0 0 3.94 9A1.65 1.65 0 0 0 3.61 7.18L3 6.12A2 2 0 0 1 5.46 3.66L6.52 4.27A1.65 1.65 0 0 0 8.34 3.94A1.65 1.65 0 0 0 9.21 2.42L9.44 1.21A2 2 0 0 1 13.24 1.21L13.47 2.42A1.65 1.65 0 0 0 14.34 3.94A1.65 1.65 0 0 0 16.16 3.61L17.22 3A2 2 0 0 1 19.68 5.46L19.07 6.52A1.65 1.65 0 0 0 19.4 8.34A1.65 1.65 0 0 0 20.92 9.21L22.13 9.44A2 2 0 0 1 22.13 13.24L20.92 13.47A1.65 1.65 0 0 0 19.4 15Z" stroke="#606c38" strokeWidth="1.8" />
    </svg>
  );
}

export function IconUser({ className = "w-5 h-5", size = 20 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="12" cy="8" r="4" fill="#dda15e" opacity="0.4" stroke="#bc6c25" strokeWidth="1.8" />
      <path d="M5 20C5 16.5 8 14 12 14C16 14 19 16.5 19 20" stroke="#283618" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconSearch({ className = "w-5 h-5", size = 18 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="11" cy="11" r="7" stroke="#283618" strokeWidth="2" />
      <path d="M16 16L21 21" stroke="#bc6c25" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function IconLocation({ className = "w-5 h-5", size = 18 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M12 21C16 17 20 13.5 20 9.5C20 5.35786 16.4183 2 12 2C7.58172 2 4 5.35786 4 9.5C4 13.5 8 17 12 21Z" fill="#dda15e" opacity="0.3" stroke="#bc6c25" strokeWidth="1.8" />
      <circle cx="12" cy="9.5" r="2.5" fill="#bc6c25" />
    </svg>
  );
}

export function IconClock({ className = "w-5 h-5", size = 18 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="12" cy="12" r="9" stroke="#606c38" strokeWidth="1.8" />
      <path d="M12 7V12L15 14" stroke="#bc6c25" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconShield({ className = "w-5 h-5", size = 18 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M12 3L20 6V11C20 16 16 20 12 21C8 20 4 16 4 11V6L12 3Z" fill="#606c38" opacity="0.25" stroke="#283618" strokeWidth="1.8" />
      <path d="M9 11.5L11 13.5L15 9.5" stroke="#bc6c25" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconStar({ className = "w-5 h-5", size = 16 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="#dda15e" stroke="#bc6c25" strokeWidth="1.5" />
    </svg>
  );
}

/* Felvra / Maren Luxury Squircle Icons */
export function IconWaveLogo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 14C6 11 8 11 10 14C12 17 14 17 16 14C18 11 20 11 22 14" stroke="#0a1715" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 9C6 6 8 6 10 9C12 12 14 12 16 9C18 6 20 6 22 9" stroke="#0a1715" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconGridSquircle({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="6.5" height="6.5" rx="2" stroke="currentColor" strokeWidth="2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" stroke="currentColor" strokeWidth="2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" stroke="currentColor" strokeWidth="2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function IconCalendarSquircle({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="5" width="18" height="15" rx="3" stroke="currentColor" strokeWidth="2" />
      <path d="M3 10H21" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 3V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="15" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function IconUsersSquircle({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9" cy="8" r="3.5" stroke="currentColor" strokeWidth="2" />
      <path d="M3 18C3 15 5.5 13 9 13C12.5 13 15 15 15 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 8C17.5 8.5 18.5 10 18.5 11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 14C19.8 14.5 21 16 21 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconTurfMapSquircle({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 21C16 17 19 13.5 19 9.5C19 5.35786 15.866 2 12 2C8.13401 2 5 5.35786 5 9.5C5 13.5 8 17 12 21Z" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconChartSquircle({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 20H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 16V12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 16V8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M17 16V4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconSettingsSquircle({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      <path d="M19.4 15A1.65 1.65 0 0 0 19.73 16.82L20.34 17.88A2 2 0 0 1 17.88 20.34L16.82 19.73A1.65 1.65 0 0 0 15 19.4A1.65 1.65 0 0 0 14.13 20.92L13.9 22.13A2 2 0 0 1 10.1 22.13L9.87 20.92A1.65 1.65 0 0 0 9 19.4A1.65 1.65 0 0 0 7.18 19.73L6.12 20.34A2 2 0 0 1 3.66 17.88L4.27 16.82A1.65 1.65 0 0 0 3.94 15A1.65 1.65 0 0 0 2.42 14.13L1.21 13.9A2 2 0 0 1 1.21 10.1L2.42 9.87A1.65 1.65 0 0 0 3.94 9A1.65 1.65 0 0 0 3.61 7.18L3 6.12A2 2 0 0 1 5.46 3.66L6.52 4.27A1.65 1.65 0 0 0 8.34 3.94A1.65 1.65 0 0 0 9.21 2.42L9.44 1.21A2 2 0 0 1 13.24 1.21L13.47 2.42A1.65 1.65 0 0 0 14.34 3.94A1.65 1.65 0 0 0 16.16 3.61L17.22 3A2 2 0 0 1 19.68 5.46L19.07 6.52A1.65 1.65 0 0 0 19.4 8.34A1.65 1.65 0 0 0 20.92 9.21L22.13 9.44A2 2 0 0 1 22.13 13.24L20.92 13.47A1.65 1.65 0 0 0 19.4 15Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function IconBell({ className = "w-5 h-5", size = 20 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21S18 15 18 8Z" stroke="#283618" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="#dda15e" fillOpacity="0.2" />
      <path d="M13.73 21A2 2 0 0 1 10.27 21" stroke="#bc6c25" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconEarnings({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="12" cy="12" r="9" stroke="#606c38" strokeWidth="1.8" fill="#dda15e" fillOpacity="0.2" />
      <path d="M9 7H15M9 10H14M9 7V13C10.5 13 13 13 13 15C13 17 10 17 9 17M11 17L15 21" stroke="#283618" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconApprovals({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="4" stroke="#606c38" strokeWidth="1.8" fill="#606c38" fillOpacity="0.15" />
      <path d="M8 12.5L10.5 15L16 9" stroke="#283618" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconArenas({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4" stroke="#606c38" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSettlements({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="2" y="5" width="20" height="14" rx="3" stroke="#bc6c25" strokeWidth="1.8" fill="#bc6c25" fillOpacity="0.15" />
      <path d="M2 10h20M7 15h3" stroke="#283618" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconPromotions({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" stroke="#dda15e" strokeWidth="1.8" fill="#dda15e" fillOpacity="0.2" />
      <circle cx="7" cy="7" r="1.5" fill="#283618" />
    </svg>
  );
}

export function IconSupport({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" stroke="#606c38" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconAudit({ className = "w-5 h-5", size = 22 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="#283618" strokeWidth="1.8" fill="#dda15e" fillOpacity="0.15" />
      <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="#606c38" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
