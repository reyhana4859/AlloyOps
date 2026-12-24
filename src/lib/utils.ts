import { ProductionLog } from '../types/production';

export function normalizeProjectName(raw: string): string {
  const cleaned = (raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!cleaned) return 'GENERAL';
  if (cleaned === 'CHOROMA PRINT' || cleaned === 'CHROMA PRINT' || cleaned === 'CHROMA') {
    return 'CHROMA PRINT';
  }
  if (cleaned === '1001-B' || cleaned === '1001B') return '1001B';
  if (cleaned === '1010-A' || cleaned === '1010A') return '1010A';
  if (cleaned === 'SETTING WORK' || cleaned === 'SETTING') return 'SETTING WORK';
  return cleaned;
}

export function normalizeWorkerName(raw: string): string {
  const cleaned = (raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (cleaned === 'SRI DHARAN') return 'SRIDHARAN';
  if (cleaned === 'JAYA PRAKASH') return 'JAYAPRAKASH';
  if (cleaned === 'SIRAJUIDHAN') return 'SIRAJITHAN';
  if (cleaned === 'CHATRU') return 'SHATRU';
  return cleaned;
}

export function getDayName(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return '';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDDMMYYYY(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatNumber(val: number | undefined | null, decimals = 0): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatWeightKg(val: number | undefined | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '0 kg';
  return `${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg`;
}

export function formatMT(kg: number | undefined | null): string {
  const n = Number(kg ?? 0) / 1000;
  return `${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT`;
}

export function getEntryEffectiveWeightKg(entry: ProductionLog): number {
  if (entry.department === 'cnc') {
    return Number(entry.jobWeightKg ?? entry.plateWeightKg ?? 0);
  }
  return Number(entry.weightKg ?? 0);
}

/**
 * Calculates theoretical steel plate weight in KG:
 * Length(mm) * Width(mm) * Thickness(mm) * density(g/cm3) / 1,000,000 * qty
 */
export function calcPlateWeightKg(
  lengthMm: number,
  widthMm: number,
  thickMm: number,
  qty = 1,
  densityGcm3 = 7.85
): number {
  if (lengthMm <= 0 || widthMm <= 0 || thickMm <= 0 || qty <= 0) return 0;
  const single = (lengthMm * widthMm * thickMm * densityGcm3) / 1_000_000;
  return Math.round(single * qty * 100) / 100;
}

/**
 * Detects whether a remark contains machine fault, power cut, or downtime keywords.
 */
export function detectFaultInRemarks(remarks: string): boolean {
  if (!remarks) return false;
  const upper = remarks.toUpperCase();
  return (
    upper.includes('FAULT') ||
    upper.includes('PROBLEM') ||
    upper.includes('POWER CUT') ||
    upper.includes('BREAKDOWN') ||
    upper.includes('REPAIR') ||
    upper.includes('MAINT')
  );
}

/**
 * Attempts to parse a shift timing string like "9.00AM-6.00PM" or "10:30AM - 3:00PM"
 * into elapsed hours, subtracting a 1-hour lunch break for full shifts >= 7 hours if desired.
 */
export function parseShiftHours(timing: string, deductLunch = false): number | null {
  if (!timing) return null;
  const match = timing
    .toUpperCase()
    .replace(/\./g, ':')
    .match(/(\d{1,2}):?(\d{2})?\s*(AM|PM)\s*[-–TO]+\s*(\d{1,2}):?(\d{2})?\s*(AM|PM)/);
  if (!match) return null;

  const toMinutes = (hStr: string, mStr: string | undefined, mer: string) => {
    let h = parseInt(hStr, 10);
    const m = mStr ? parseInt(mStr, 10) : 0;
    if (mer === 'PM' && h !== 12) h += 12;
    if (mer === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  };

  let start = toMinutes(match[1], match[2], match[3]);
  let end = toMinutes(match[4], match[5], match[6]);
  if (end < start) end += 24 * 60;
  let hours = (end - start) / 60;
  if (deductLunch && hours >= 7.5) hours -= 1;
  return Math.max(0, Math.min(24, Math.round(hours * 100) / 100));
}

export function generateId(prefix = 'rec'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
