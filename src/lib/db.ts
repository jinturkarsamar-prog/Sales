import fs from 'fs';
import path from 'path';

export interface Salesperson {
  id: string;
  name: string;
  phone: string;
  pin: string;
  hq: string;
  baseSalary: number;
  dailyAllowance: number;
  status: 'active' | 'inactive';
  joinedDate: string;
  assignedRouteIds?: string[];
}

export interface RouteItem {
  id: string;
  name: string;
  hq: string;
  town: string;
  fixedTA: number;
}

export interface HolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  type: 'national' | 'regional' | 'company' | 'weekly_off';
  isAutoMapped?: boolean;
}

export interface Distributor {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  pin: string;
  hq: string; // e.g. "Mumbai", "Nagpur", etc.
  address?: string;
  status: 'active' | 'inactive';
}

export interface DailyReport {
  id: string;
  salespersonId: string;
  salespersonName: string;
  date: string; // YYYY-MM-DD
  attendance: 'present' | 'leave' | 'holiday';
  hq: string;
  routeId?: string;
  routeName: string;
  town: string;
  totalCalls: number;
  productiveCalls: number;
  orderValue: number;
  travelAllowance: number;
  dailyAllowance: number;
  notes?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface AppSettings {
  adminPin: string;
  companyName: string;
  tagline: string;
  workingDaysPerMonth: number;
  currency: string;
}

export interface BlockedIpRecord {
  ip: string;
  reason: string;
  blockedAt: string;
  failedCount: number;
}

export interface DatabaseSchema {
  settings: AppSettings;
  salespeople: Salesperson[];
  routes: RouteItem[];
  distributors: Distributor[];
  holidays: HolidayItem[];
  reports: DailyReport[];
  blockedIps?: BlockedIpRecord[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Standard Indian National & Maharashtra Gazetted Holidays for 2026
export const DEFAULT_INDIAN_HOLIDAYS: HolidayItem[] = [
  { id: 'hol_1', date: '2026-01-26', name: 'Republic Day', type: 'national', isAutoMapped: true },
  { id: 'hol_2', date: '2026-02-18', name: 'Maha Shivratri', type: 'regional', isAutoMapped: true },
  { id: 'hol_3', date: '2026-03-04', name: 'Holi (Dhulivandan)', type: 'national', isAutoMapped: true },
  { id: 'hol_4', date: '2026-03-20', name: 'Gudi Padwa (Marathi New Year)', type: 'regional', isAutoMapped: true },
  { id: 'hol_5', date: '2026-03-21', name: 'Eid-ul-Fitr', type: 'national', isAutoMapped: true },
  { id: 'hol_6', date: '2026-04-14', name: 'Dr. B.R. Ambedkar Jayanti', type: 'national', isAutoMapped: true },
  { id: 'hol_7', date: '2026-05-01', name: 'Maharashtra Day / May Day', type: 'regional', isAutoMapped: true },
  { id: 'hol_8', date: '2026-08-15', name: 'Independence Day', type: 'national', isAutoMapped: true },
  { id: 'hol_9', date: '2026-09-15', name: 'Ganesh Chaturthi', type: 'regional', isAutoMapped: true },
  { id: 'hol_10', date: '2026-10-02', name: 'Mahatma Gandhi Jayanti', type: 'national', isAutoMapped: true },
  { id: 'hol_11', date: '2026-10-20', name: 'Dussehra (Vijayadashami)', type: 'national', isAutoMapped: true },
  { id: 'hol_12', date: '2026-11-08', name: 'Diwali (Laxmi Pujan)', type: 'national', isAutoMapped: true },
  { id: 'hol_13', date: '2026-11-10', name: 'Diwali (Balipratipada / Bhaubeej)', type: 'regional', isAutoMapped: true },
  { id: 'hol_14', date: '2026-11-24', name: 'Guru Nanak Jayanti', type: 'national', isAutoMapped: true },
  { id: 'hol_15', date: '2026-12-25', name: 'Christmas Day', type: 'national', isAutoMapped: true },
];

export const DEFAULT_DISTRIBUTORS: Distributor[] = [
  {
    id: 'dist_1',
    name: 'National Paper & Stationery Traders',
    contactPerson: 'Vikas Mehta',
    phone: '9820123456',
    pin: '555555',
    hq: 'Mumbai',
    address: 'Kalbadevi Wholesale Paper Market, Mumbai',
    status: 'active',
  },
  {
    id: 'dist_2',
    name: 'Maharashtra Book Depot & Distributors',
    contactPerson: 'Sanjay Deshpande',
    phone: '9821234567',
    pin: '666666',
    hq: 'Pune',
    address: 'Appa Balwant Chowk, Pune',
    status: 'active',
  },
  {
    id: 'dist_3',
    name: 'Vidarbha Stationery & Distribution Hub',
    contactPerson: 'Anand Agrawal',
    phone: '9822345678',
    pin: '777777',
    hq: 'Nagpur',
    address: 'Itwari Wholesale Market, Nagpur',
    status: 'active',
  },
  {
    id: 'dist_4',
    name: 'Godavari Paper Traders',
    contactPerson: 'Pravin Joshi',
    phone: '9823456789',
    pin: '888888',
    hq: 'Nashik',
    address: 'Old CBS Road, Nashik',
    status: 'active',
  },
];

const INITIAL_DATA: DatabaseSchema = {
  settings: {
    adminPin: '999999',
    companyName: 'Samar Notebooks',
    tagline: 'More Than Best',
    workingDaysPerMonth: 26,
    currency: '₹',
  },
  salespeople: [],
  routes: [
    { id: 'rt_1', name: 'Andheri → Goregaon → Malad', hq: 'Mumbai', town: 'Goregaon', fixedTA: 350 },
    { id: 'rt_2', name: 'Dadar → Kurla → Ghatkopar', hq: 'Mumbai', town: 'Kurla', fixedTA: 280 },
    { id: 'rt_3', name: 'Kothrud → Deccan → FC Road', hq: 'Pune', town: 'Kothrud', fixedTA: 250 },
    { id: 'rt_4', name: 'Hadapsar → Magarpatta → Wagholi', hq: 'Pune', town: 'Hadapsar', fixedTA: 320 },
    { id: 'rt_5', name: 'Panchavati → Old CBS → College Road', hq: 'Nashik', town: 'College Road', fixedTA: 240 },
    { id: 'rt_6', name: 'Ambad MIDC → Satpur', hq: 'Nashik', town: 'Satpur', fixedTA: 300 },
    { id: 'rt_7', name: 'Sitabuldi → Dharampeth → Sadar', hq: 'Nagpur', town: 'Sitabuldi', fixedTA: 260 },
    { id: 'rt_8', name: 'Itwari Wholesale Market → Gandhibagh', hq: 'Nagpur', town: 'Itwari', fixedTA: 290 },
  ],
  distributors: DEFAULT_DISTRIBUTORS,
  holidays: DEFAULT_INDIAN_HOLIDAYS,
  reports: [],
  blockedIps: [],
};

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DATA, null, 2), 'utf-8');
  }
}

export function getDb(): DatabaseSchema {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;

    let modified = false;

    // 1. Ensure distributors collection exists
    if (!parsed.distributors || parsed.distributors.length === 0) {
      parsed.distributors = DEFAULT_DISTRIBUTORS;
      modified = true;
    }

    // 2. Ensure holidays collection exists
    if (!parsed.holidays || parsed.holidays.length === 0) {
      parsed.holidays = DEFAULT_INDIAN_HOLIDAYS;
      modified = true;
    }

    // 3. Ensure routes include Nagpur if missing
    if (!parsed.routes.some((r) => r.hq.toLowerCase() === 'nagpur')) {
      parsed.routes.push(
        { id: 'rt_7', name: 'Sitabuldi → Dharampeth → Sadar', hq: 'Nagpur', town: 'Sitabuldi', fixedTA: 260 },
        { id: 'rt_8', name: 'Itwari Wholesale Market → Gandhibagh', hq: 'Nagpur', town: 'Itwari', fixedTA: 290 }
      );
      modified = true;
    }

    // 4. Ensure salespeople have assignedRouteIds
    parsed.salespeople.forEach((sp) => {
      if (!sp.assignedRouteIds || sp.assignedRouteIds.length === 0) {
        const matching = parsed.routes
          .filter((r) => r.hq.toLowerCase() === sp.hq.toLowerCase())
          .map((r) => r.id);
        sp.assignedRouteIds = matching;
        modified = true;
      }
    });

    // 6. Ensure all PINs are upgraded to 6 digits for security
    if (parsed.settings?.adminPin && parsed.settings.adminPin.length === 4) {
      parsed.settings.adminPin = parsed.settings.adminPin.repeat(2).slice(0, 6);
      modified = true;
    }
    parsed.salespeople?.forEach((sp) => {
      if (sp.pin && sp.pin.length === 4) {
        sp.pin = sp.pin.repeat(2).slice(0, 6);
        modified = true;
      }
    });
    parsed.distributors?.forEach((d) => {
      if (d.pin && d.pin.length === 4) {
        d.pin = d.pin.repeat(2).slice(0, 6);
        modified = true;
      }
    });

    // 7. Ensure blockedIps array exists
    if (!parsed.blockedIps) {
      parsed.blockedIps = [];
      modified = true;
    }

    if (modified) {
      saveDb(parsed);
    }

    return parsed;
  } catch (error) {
    console.error('Error reading db.json, returning initial data fallback', error);
    return INITIAL_DATA;
  }
}

export function saveDb(data: DatabaseSchema): void {
  ensureDbFile();
  const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, DB_FILE);
}
