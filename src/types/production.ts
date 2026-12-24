export type DepartmentId =
  | 'purlin'
  | 'cnc'
  | 'ptw'
  | 'fitup'
  | 'welding'
  | 'cleaning'
  | 'lathe'
  | 'patta'
  | 'drilling'
  | 'maintenance'
  | 'site';

export type ShiftType = 'DAY' | 'NIGHT' | 'AFTER_6PM' | 'SHIFT_DUTY';

export type ProjectStatus = 'Active' | 'Fabrication' | 'Dispatch' | 'Completed';

export type FaultSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type FaultStatus = 'Open' | 'Investigating' | 'Resolved';

export interface ProductionLog {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  dayName: string;
  shift: ShiftType;
  department: DepartmentId;
  subType?: string; // e.g. 'PTW Machine', 'Hand Setting Work', 'CNC Report - 200-A'
  workerName: string;
  description?: string;
  drawingNo?: string;
  partMarkNo?: string;
  plateSize?: string;
  pageNo?: string;
  siteName?: string;
  project: string;
  shiftTiming?: string;
  runningTime?: string;
  qty?: number;
  weightKg?: number;
  groupWeightKg?: number;
  rmt?: number;
  lengthMm?: number;
  widthMm?: number;
  thickMm?: number;
  plateNos?: number;
  plateWeightKg?: number;
  jobWeightKg?: number;
  holesPerPlate?: number;
  holesQty?: number;
  hours: number;
  remarks: string;
  isNoWork: boolean;
  hasFault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectRecord {
  id: string;
  ownerId: string;
  code: string;
  name: string;
  clientName?: string;
  location?: string;
  targetWeightMt?: number;
  deliveryDate?: string;
  status: ProjectStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FaultLog {
  id: string;
  ownerId: string;
  date: string;
  department: DepartmentId;
  machineName: string;
  issueTitle: string;
  downtimeMinutes: number;
  severity: FaultSeverity;
  status: FaultStatus;
  assignedTo?: string;
  resolution?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DepartmentMeta {
  id: DepartmentId;
  label: string;
  shortLabel: string;
  reportTitle: string;
  code: string;
  description: string;
  accentColor: string;
  subTypes?: string[];
}

export const DEPARTMENTS: DepartmentMeta[] = [
  {
    id: 'cnc',
    label: 'CNC Cutting',
    shortLabel: 'CNC',
    reportTitle: 'DAILY CNC REPORT',
    code: 'CNC',
    description: 'Plate cutting, nesting dimensions, thickness & scrap yield',
    accentColor: '#1D4ED8',
    subTypes: ['Daily CNC Report', 'CNC Report - 200-A'],
  },
  {
    id: 'ptw',
    label: 'PTW & Hand Setting',
    shortLabel: 'PTW',
    reportTitle: 'DAILY PTW REPORT',
    code: 'PTW',
    description: 'PTW machine built-up assembly & hand setting work',
    accentColor: '#0284C7',
    subTypes: ['PTW Machine', 'Hand Setting Work'],
  },
  {
    id: 'fitup',
    label: 'Fitup & Assembly',
    shortLabel: 'Fitup',
    reportTitle: 'DAILY FITUP REPORT',
    code: 'FIT',
    description: 'Beams, ISMB sections, joint pieces & fitter output',
    accentColor: '#0F766E',
    subTypes: ['Daily Fitup', 'Hand Setting'],
  },
  {
    id: 'welding',
    label: 'Welding',
    shortLabel: 'Welding',
    reportTitle: 'DAILY WELDING REPORT',
    code: 'WLD',
    description: 'Structural welding tonnage & running meters (RMT)',
    accentColor: '#EA580C',
    subTypes: ['Daily Welding'],
  },
  {
    id: 'cleaning',
    label: 'Cleaning & Finishing',
    shortLabel: 'Cleaning',
    reportTitle: 'DAILY CLEANING REPORT',
    code: 'CLN',
    description: 'Columns, beams, cleats & surface preparation',
    accentColor: '#15803D',
    subTypes: ['Daily Cleaning'],
  },
  {
    id: 'drilling',
    label: 'Drilling & Punching',
    shortLabel: 'Drilling',
    reportTitle: 'DRILLING & PUNCHING REPORT',
    code: 'DRL',
    description: 'Base/end plates, part marks, hole counts & marking',
    accentColor: '#4338CA',
    subTypes: ['Drilling & Punching', 'Setting Pcs'],
  },
  {
    id: 'purlin',
    label: 'Purlin Production',
    shortLabel: 'Purlin',
    reportTitle: 'DAILY PURLIN PRODUCTION REPORT',
    code: 'PRL',
    description: 'Cold-formed Z/C purlin rolling & dispatch prep',
    accentColor: '#475569',
    subTypes: ['Daily Purlin'],
  },
  {
    id: 'lathe',
    label: 'Lathe & Rod Work',
    shortLabel: 'Lathe',
    reportTitle: 'DAILY LATHE REPORT',
    code: 'LTH',
    description: 'Sag rods, bed bolts, threading, cleats & bracing',
    accentColor: '#7C3AED',
    subTypes: ['Daily Lathe'],
  },
  {
    id: 'patta',
    label: 'Patta Cutting',
    shortLabel: 'Patta',
    reportTitle: 'PATTA CUTTING REPORT',
    code: 'PTA',
    description: 'Patta cutting, stiffener cutting & punching work',
    accentColor: '#B45309',
    subTypes: ['Patta Cutting'],
  },
  {
    id: 'maintenance',
    label: 'Maintenance & Others',
    shortLabel: 'Maint.',
    reportTitle: 'MAINTENANCE & OTHERS WORK REPORT',
    code: 'MNT',
    description: 'Shop floor maintenance, material & plate unloading',
    accentColor: '#64748B',
    subTypes: ['Maintenance & Others'],
  },
  {
    id: 'site',
    label: 'Daily Site Report',
    shortLabel: 'Site',
    reportTitle: 'DAILY SITE REPORT',
    code: 'SIT',
    description: 'On-site erection, loading & field crew hours',
    accentColor: '#0E7490',
    subTypes: ['Daily Site'],
  },
];

export const DEPARTMENT_MAP: Record<DepartmentId, DepartmentMeta> = DEPARTMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DepartmentId, DepartmentMeta>
);

export const SHIFT_LABELS: Record<ShiftType, string> = {
  DAY: 'Day Shift',
  NIGHT: 'Night Shift',
  AFTER_6PM: 'After 6:00 PM (OT)',
  SHIFT_DUTY: 'Shift Duty',
};

export interface SteelSection {
  category: 'ISMB' | 'ISMC' | 'ISA' | 'SHS/RHS' | 'Round Bar';
  name: string;
  weightKgPerM: number;
  dimensions: string;
}

export const INDIAN_STEEL_SECTIONS: SteelSection[] = [
  { category: 'ISMB', name: 'ISMB 100', weightKgPerM: 11.5, dimensions: '100 × 75 mm' },
  { category: 'ISMB', name: 'ISMB 125', weightKgPerM: 13.0, dimensions: '125 × 75 mm' },
  { category: 'ISMB', name: 'ISMB 150', weightKgPerM: 14.9, dimensions: '150 × 80 mm' },
  { category: 'ISMB', name: 'ISMB 175', weightKgPerM: 19.3, dimensions: '175 × 90 mm' },
  { category: 'ISMB', name: 'ISMB 200', weightKgPerM: 25.4, dimensions: '200 × 100 mm' },
  { category: 'ISMB', name: 'ISMB 225', weightKgPerM: 31.2, dimensions: '225 × 110 mm' },
  { category: 'ISMB', name: 'ISMB 250', weightKgPerM: 37.3, dimensions: '250 × 125 mm' },
  { category: 'ISMB', name: 'ISMB 300', weightKgPerM: 44.2, dimensions: '300 × 140 mm' },
  { category: 'ISMB', name: 'ISMB 350', weightKgPerM: 52.4, dimensions: '350 × 140 mm' },
  { category: 'ISMB', name: 'ISMB 400', weightKgPerM: 61.6, dimensions: '400 × 140 mm' },
  { category: 'ISMB', name: 'ISMB 450', weightKgPerM: 72.4, dimensions: '450 × 150 mm' },
  { category: 'ISMB', name: 'ISMB 500', weightKgPerM: 86.9, dimensions: '500 × 180 mm' },
  { category: 'ISMC', name: 'ISMC 75', weightKgPerM: 6.8, dimensions: '75 × 40 mm' },
  { category: 'ISMC', name: 'ISMC 100', weightKgPerM: 9.2, dimensions: '100 × 50 mm' },
  { category: 'ISMC', name: 'ISMC 125', weightKgPerM: 12.7, dimensions: '125 × 65 mm' },
  { category: 'ISMC', name: 'ISMC 150', weightKgPerM: 16.4, dimensions: '150 × 75 mm' },
  { category: 'ISMC', name: 'ISMC 200', weightKgPerM: 22.1, dimensions: '200 × 75 mm' },
  { category: 'ISMC', name: 'ISMC 250', weightKgPerM: 30.4, dimensions: '250 × 80 mm' },
  { category: 'ISA', name: 'ISA 50×50×5', weightKgPerM: 3.8, dimensions: '50 × 50 × 5 mm' },
  { category: 'ISA', name: 'ISA 65×65×6', weightKgPerM: 5.8, dimensions: '65 × 65 × 6 mm' },
  { category: 'ISA', name: 'ISA 75×75×6', weightKgPerM: 6.8, dimensions: '75 × 75 × 6 mm' },
  { category: 'ISA', name: 'ISA 100×100×8', weightKgPerM: 12.1, dimensions: '100 × 100 × 8 mm' },
  { category: 'SHS/RHS', name: 'SHS 50×50×2.6', weightKgPerM: 3.82, dimensions: '50 × 50 × 2.6 mm' },
  { category: 'SHS/RHS', name: 'SHS 75×75×3.2', weightKgPerM: 7.05, dimensions: '75 × 75 × 3.2 mm' },
  { category: 'SHS/RHS', name: 'RHS 100×50×3.2', weightKgPerM: 7.05, dimensions: '100 × 50 × 3.2 mm' },
  { category: 'SHS/RHS', name: 'RHS 120×60×4.0', weightKgPerM: 10.6, dimensions: '120 × 60 × 4.0 mm' },
  { category: 'Round Bar', name: 'Sag Rod Ø12', weightKgPerM: 0.89, dimensions: '12 mm dia' },
  { category: 'Round Bar', name: 'Sag Rod Ø16', weightKgPerM: 1.58, dimensions: '16 mm dia' },
  { category: 'Round Bar', name: 'Bed Bolt Ø20', weightKgPerM: 2.47, dimensions: '20 mm dia' },
  { category: 'Round Bar', name: 'Bed Bolt Ø24', weightKgPerM: 3.55, dimensions: '24 mm dia' },
];

export const COMPANY_INFO = {
  name: 'Starlit Steel Building Solutions',
  shortName: 'SSBS',
  tagline: 'Pre-Engineered Steel Buildings & Heavy Structural Fabrication',
  established: '1995',
  experienceYears: '30+',
  address: '170, Karukampaali Road, PO Kullampalayam, Gobichettipalayam – 638476, Erode District, Tamil Nadu, India',
  altAddress: '4/777, Muthukalimadai, P. Vellalapalayam Post, Gobichettipalayam, Erode, TN',
  phones: ['+91 99946 55221', '+91 86672 99826', '+91 94432 46030'],
  email: 'info@starlitsteel.com',
  website: 'https://starlitsteel.com/',
  workingHours: 'Mon – Sat: 9:00 AM – 6:00 PM (Sunday Closed)',
  products: [
    'Pre-Engineered Building (PEB) Structures',
    'Steel Prefabricated Warehouse Sheds',
    'Customized Structural Steel Prefab Components',
    'Industrial & Commercial Shed Materials',
    'Cold-Formed Z & C Purlins & Cladding',
    'Prefabricated Houses & Modular Structures',
  ],
  services: [
    'Heavy Industrial Steel Building Construction',
    'Commercial & Institutional PEB Facilities',
    'Knitting, Printing & Sewing Unit Construction',
    'Turnkey Warehouse Construction Solutions',
    'Structural Steel Fabrication & Detailing',
    'Agricultural Steel Building Services',
  ],
};
