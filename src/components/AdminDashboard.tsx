'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  Download,
  Edit2,
  FileSpreadsheet,
  FileText,
  LogOut,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
  AlertCircle,
  Briefcase,
  ChevronRight,
  Sparkles,
  Palmtree,
  Check,
  Building2,
  Unlock,
  Lock,
} from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';

interface AdminDashboardProps {
  onLogout: () => void;
}

interface Salesperson {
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

interface RouteItem {
  id: string;
  name: string;
  hq: string;
  town: string;
  fixedTA: number;
}

interface DistributorItem {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  pin: string;
  hq: string;
  address?: string;
  status: 'active' | 'inactive';
}

interface HolidayItem {
  id: string;
  date: string;
  name: string;
  type: string;
  isAutoMapped?: boolean;
}

interface BlockedIpItem {
  ip: string;
  reason: string;
  blockedAt: string;
  failedCount: number;
}

interface DailyReport {
  id: string;
  salespersonId: string;
  salespersonName: string;
  date: string;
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
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'performance' | 'salary' | 'team' | 'routes' | 'distributors' | 'holidays' | 'settings'>('overview');

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date().toISOString().slice(0, 7) + '-01';
  const [overviewDate, setOverviewDate] = useState(todayStr);
  const [fromDate, setFromDate] = useState(firstDayOfMonth);
  const [toDate, setToDate] = useState(todayStr);

  const [salespeople, setSalespeople] = useState<Salesperson[]>([]);
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [distributors, setDistributors] = useState<DistributorItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [todayReports, setTodayReports] = useState<DailyReport[]>([]);
  const [periodReports, setPeriodReports] = useState<DailyReport[]>([]);
  const [reportFilterSpId, setReportFilterSpId] = useState<string>('all');
  const [salaryData, setSalaryData] = useState<any[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIpItem[]>([]);
  const [manualIpInput, setManualIpInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showAddSalespersonModal, setShowAddSalespersonModal] = useState(false);
  const [editingSalesperson, setEditingSalesperson] = useState<Salesperson | null>(null);
  const [showAddRouteModal, setShowAddRouteModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);
  const [showAddDistributorModal, setShowAddDistributorModal] = useState(false);
  const [editingDistributor, setEditingDistributor] = useState<DistributorItem | null>(null);
  const [showAddHolidayModal, setShowAddHolidayModal] = useState(false);
  const [selectedSlip, setSelectedSlip] = useState<any | null>(null);
  const [editingReport, setEditingReport] = useState<{
    salespersonId: string;
    salespersonName: string;
    date: string;
    hq: string;
    isNew: boolean;
  } | null>(null);
  const [savingReport, setSavingReport] = useState(false);
  const [reportForm, setReportForm] = useState({
    attendance: 'present' as 'present' | 'leave' | 'holiday',
    routeId: '',
    routeName: '',
    town: '',
    totalCalls: 0,
    productiveCalls: 0,
    orderValue: 0,
    travelAllowance: 0,
    dailyAllowance: 0,
    notes: '',
  });

  // Salesperson form state with route assignment
  const [spForm, setSpForm] = useState({
    name: '',
    phone: '',
    pin: '',
    hq: 'Mumbai',
    baseSalary: 15000,
    dailyAllowance: 300,
    assignedRouteIds: [] as string[],
  });

  // Distributor form state
  const [distForm, setDistForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    pin: '',
    hq: 'Mumbai',
    address: '',
  });

  // Route form state
  const [routeForm, setRouteForm] = useState({
    name: '',
    hq: 'Mumbai',
    town: '',
    fixedTA: 300,
  });

  // Holiday form state
  const [holidayForm, setHolidayForm] = useState({
    date: todayStr,
    name: '',
    type: 'company' as 'national' | 'regional' | 'company',
  });

  // Settings
  const [adminPinInput, setAdminPinInput] = useState('999999');
  const [workingDaysInput, setWorkingDaysInput] = useState(26);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchOverviewReports(overviewDate);
  }, [overviewDate]);

  useEffect(() => {
    if (activeTab === 'salary' || activeTab === 'performance') {
      fetchSalaryAndPerformance();
    }
  }, [activeTab, fromDate, toDate]);

  const fetchOverviewReports = async (dateToFetch: string) => {
    try {
      const res = await authFetch(`/api/reports?date=${dateToFetch}`);
      const data = await res.json();
      if (data.success) setTodayReports(data.reports);
    } catch (err) {
      console.error('Error fetching overview reports', err);
    }
  };

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [spRes, routesRes, holidaysRes, distRes, reportsRes, settingsRes, blockedRes] = await Promise.all([
        authFetch('/api/salespeople'),
        authFetch('/api/routes'),
        authFetch('/api/holidays'),
        authFetch('/api/distributors'),
        authFetch(`/api/reports?date=${overviewDate}`),
        authFetch('/api/settings'),
        authFetch('/api/security/blocked-ips'),
      ]);

      const [spData, routesData, holidaysData, distData, reportsData, settingsData, blockedData] = await Promise.all([
        spRes.json(),
        routesRes.json(),
        holidaysRes.json(),
        distRes.json(),
        reportsRes.json(),
        settingsRes.json(),
        blockedRes.json(),
      ]);

      if (spData.success) setSalespeople(spData.salespeople);
      if (routesData.success) setRoutes(routesData.routes);
      if (holidaysData.success) setHolidays(holidaysData.holidays);
      if (distData.success) setDistributors(distData.distributors);
      if (reportsData.success) setTodayReports(reportsData.reports);
      if (blockedData.success) setBlockedIps(blockedData.blockedIps || []);
      if (settingsData.success && settingsData.settings) {
        setAdminPinInput(settingsData.settings.adminPin);
        setWorkingDaysInput(settingsData.settings.workingDaysPerMonth);
      }
    } catch (err) {
      console.error('Error fetching dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSalaryAndPerformance = async () => {
    setLoading(true);
    try {
      const [salRes, repRes] = await Promise.all([
        authFetch(`/api/salary?fromDate=${fromDate}&toDate=${toDate}`),
        authFetch(`/api/reports?fromDate=${fromDate}&toDate=${toDate}`),
      ]);
      const [salData, repData] = await Promise.all([salRes.json(), repRes.json()]);
      if (salData.success) {
        setSalaryData(salData.results || []);
      }
      if (repData.success) {
        setPeriodReports(repData.reports || []);
      }
    } catch (err) {
      console.error('Error fetching salary/performance data', err);
    } finally {
      setLoading(false);
    }
  };

  const openEditReportModal = (
    sp: { id: string; name: string; hq: string; dailyAllowance?: number },
    date: string,
    existing?: DailyReport
  ) => {
    setEditingReport({
      salespersonId: sp.id,
      salespersonName: sp.name,
      date,
      hq: existing?.hq || sp.hq,
      isNew: !existing,
    });

    if (existing) {
      setReportForm({
        attendance: existing.attendance,
        routeId: existing.routeId || (existing.attendance === 'present' ? 'custom' : ''),
        routeName: existing.routeName || '',
        town: existing.town === '—' ? '' : existing.town || '',
        totalCalls: existing.totalCalls || 0,
        productiveCalls: existing.productiveCalls || 0,
        orderValue: existing.orderValue || 0,
        travelAllowance: existing.travelAllowance || 0,
        dailyAllowance: existing.dailyAllowance ?? (sp.dailyAllowance || 0),
        notes: existing.notes || '',
      });
    } else {
      const defaultRoute = routes.find((r) => r.hq.toLowerCase() === sp.hq.toLowerCase());
      setReportForm({
        attendance: 'present',
        routeId: defaultRoute?.id || 'custom',
        routeName: defaultRoute?.name || '',
        town: defaultRoute?.town || '',
        totalCalls: 0,
        productiveCalls: 0,
        orderValue: 0,
        travelAllowance: defaultRoute?.fixedTA || 0,
        dailyAllowance: sp.dailyAllowance || 0,
        notes: '',
      });
    }
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    setSavingReport(true);
    try {
      const isWorking = reportForm.attendance === 'present';
      const selectedRoute = routes.find((r) => r.id === reportForm.routeId);
      const finalRouteName =
        isWorking
          ? selectedRoute?.name || reportForm.routeName || 'Assigned Route'
          : reportForm.attendance === 'holiday'
          ? 'Holiday'
          : 'Leave';

      const res = await authFetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          salespersonId: editingReport.salespersonId,
          date: editingReport.date,
          attendance: reportForm.attendance,
          hq: editingReport.hq,
          routeId: isWorking && reportForm.routeId !== 'custom' ? reportForm.routeId : undefined,
          routeName: finalRouteName,
          town: isWorking ? reportForm.town : '—',
          totalCalls: isWorking ? Number(reportForm.totalCalls) || 0 : 0,
          productiveCalls: isWorking ? Math.min(Number(reportForm.productiveCalls) || 0, Number(reportForm.totalCalls) || 0) : 0,
          orderValue: isWorking ? Number(reportForm.orderValue) || 0 : 0,
          travelAllowance: isWorking ? Number(reportForm.travelAllowance) || 0 : 0,
          dailyAllowance: isWorking ? Number(reportForm.dailyAllowance) || 0 : 0,
          notes: reportForm.notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditingReport(null);
        await fetchOverviewReports(overviewDate);
        if (activeTab === 'salary' || activeTab === 'performance') {
          await fetchSalaryAndPerformance();
        }
      } else {
        alert(data.message || 'Failed to update entry');
      }
    } catch (err) {
      alert('Network error while saving entry');
    } finally {
      setSavingReport(false);
    }
  };

  const handleSaveSalesperson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSalesperson) {
        const res = await authFetch(`/api/salespeople/${editingSalesperson.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(spForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddSalespersonModal(false);
          setEditingSalesperson(null);
          fetchInitialData();
        } else {
          alert(data.message || 'Error updating salesperson');
        }
      } else {
        const res = await authFetch('/api/salespeople', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(spForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddSalespersonModal(false);
          setSpForm({ name: '', phone: '', pin: '', hq: 'Mumbai', baseSalary: 15000, dailyAllowance: 300, assignedRouteIds: [] });
          fetchInitialData();
        } else {
          alert(data.message || 'Error adding salesperson');
        }
      }
    } catch (err) {
      alert('Network error saving salesperson');
    }
  };

  const handleDeleteSalesperson = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name}?`)) return;
    try {
      const res = await authFetch(`/api/salespeople/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchInitialData();
      }
    } catch (err) {
      alert('Error deleting salesperson');
    }
  };

  const handleSaveRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRoute) {
        const res = await authFetch(`/api/routes/${editingRoute.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(routeForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddRouteModal(false);
          setEditingRoute(null);
          fetchInitialData();
        } else {
          alert(data.message);
        }
      } else {
        const res = await authFetch('/api/routes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(routeForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddRouteModal(false);
          setRouteForm({ name: '', hq: 'Mumbai', town: '', fixedTA: 300 });
          fetchInitialData();
        } else {
          alert(data.message);
        }
      }
    } catch (err) {
      alert('Error saving route');
    }
  };

  const handleDeleteRoute = async (id: string) => {
    if (!confirm('Are you sure you want to delete this route?')) return;
    try {
      const res = await authFetch(`/api/routes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchInitialData();
      }
    } catch (err) {
      alert('Error deleting route');
    }
  };

  const handleSaveDistributor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingDistributor) {
        const res = await authFetch(`/api/distributors/${editingDistributor.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(distForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddDistributorModal(false);
          setEditingDistributor(null);
          fetchInitialData();
        } else {
          alert(data.message || 'Error updating distributor');
        }
      } else {
        const res = await authFetch('/api/distributors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(distForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddDistributorModal(false);
          setDistForm({ name: '', contactPerson: '', phone: '', pin: '', hq: 'Mumbai', address: '' });
          fetchInitialData();
        } else {
          alert(data.message || 'Error adding distributor');
        }
      }
    } catch (err) {
      alert('Error saving distributor');
    }
  };

  const handleDeleteDistributor = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove distributor "${name}"?`)) return;
    try {
      const res = await authFetch(`/api/distributors/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchInitialData();
      }
    } catch (err) {
      alert('Error deleting distributor');
    }
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(holidayForm),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddHolidayModal(false);
        setHolidayForm({ date: todayStr, name: '', type: 'company' });
        fetchInitialData();
      } else {
        alert(data.message || 'Error saving holiday');
      }
    } catch (err) {
      alert('Error saving holiday');
    }
  };

  const handleDeleteHoliday = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove the holiday "${name}"?`)) return;
    try {
      const res = await authFetch(`/api/holidays/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchInitialData();
      }
    } catch (err) {
      alert('Error deleting holiday');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          adminPin: adminPinInput,
          workingDaysPerMonth: workingDaysInput,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSettingsSuccess(true);
        setTimeout(() => setSettingsSuccess(false), 3000);
      }
    } catch (err) {
      alert('Error updating settings');
    }
  };

  const handleUnlockIp = async (ipToUnlock: string) => {
    if (!confirm(`Are you sure you want to unlock IP address ${ipToUnlock}? This device will be allowed to log in again.`)) return;
    try {
      const res = await authFetch('/api/security/blocked-ips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'unlock', ip: ipToUnlock }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || `IP ${ipToUnlock} unlocked successfully.`);
        fetchInitialData();
      } else {
        alert(data.message || 'Error unlocking IP');
      }
    } catch (e) {
      alert('Network error unlocking IP');
    }
  };

  const handleManualBlockIp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualIpInput.trim()) return;
    try {
      const res = await authFetch('/api/security/blocked-ips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'block', ip: manualIpInput.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setManualIpInput('');
        fetchInitialData();
      } else {
        alert(data.message || 'Error blocking IP');
      }
    } catch (e) {
      alert('Network error blocking IP');
    }
  };

  const toggleRouteAssignment = (routeId: string) => {
    setSpForm((prev) => {
      const current = prev.assignedRouteIds || [];
      if (current.includes(routeId)) {
        return { ...prev, assignedRouteIds: current.filter((id) => id !== routeId) };
      } else {
        return { ...prev, assignedRouteIds: [...current, routeId] };
      }
    });
  };

  const todayTotalOrders = todayReports.reduce((s, r) => s + (r.orderValue || 0), 0);
  const todayTotalCalls = todayReports.reduce((s, r) => s + (r.totalCalls || 0), 0);
  const todayTotalProductive = todayReports.reduce((s, r) => s + (r.productiveCalls || 0), 0);
  const presentCount = todayReports.filter((r) => r.attendance === 'present').length;
  const leaveCount = todayReports.filter((r) => r.attendance === 'leave').length;
  const holidayCount = todayReports.filter((r) => r.attendance === 'holiday').length;
  const todayConversion = todayTotalCalls > 0 ? Math.round((todayTotalProductive / todayTotalCalls) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col md:flex-row text-slate-800">
      {/* Solid Slate Sidebar with Real Depth */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex-shrink-0 flex flex-col justify-between border-r border-slate-800 shadow-lg z-20">
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center">
              <Image src="/logo.png" alt="Samar Logo" width={32} height={25} className="object-contain" priority />
            </div>
            <div>
              <h1 className="font-extrabold text-sm tracking-tight text-white">SAMAR</h1>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
                Notebooks HQ
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4" />
                <span>Today's Overview</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('performance')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'performance'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4" />
                <span>Performance & ROI</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('salary')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'salary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <DollarSign className="w-4 h-4" />
                <span>Salary Calculator</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('team')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'team'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4" />
                <span>Sales Team ({salespeople.length})</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('routes')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'routes'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4" />
                <span>Routes & Fixed TA</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('distributors')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'distributors'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4" />
                <span>Distributors ({distributors.length})</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('holidays')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'holidays'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Palmtree className="w-4 h-4" />
                <span>Holiday Calendar ({holidays.length})</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'settings'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4" />
                <span>Configuration</span>
              </div>
            </button>
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800">
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-white">Management Admin</div>
              <div className="text-[10px] text-slate-400">Owner Access</div>
            </div>

            <button
              onClick={onLogout}
              title="Logout"
              className="p-1.5 rounded-lg bg-slate-700 hover:bg-rose-600 text-slate-300 hover:text-white transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Execution Surface */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top Control Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-10 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold">
              <span>Samar Operations</span>
              <span>/</span>
              <span className="text-slate-800 font-bold capitalize">
                {activeTab === 'overview' && "Today's Field Activity"}
                {activeTab === 'performance' && 'Salesperson Performance & Value ROI'}
                {activeTab === 'salary' && 'Salary & Expense Calculation'}
                {activeTab === 'team' && 'Manage Sales Representatives'}
                {activeTab === 'routes' && 'Route & Fixed TA Master Table'}
                {activeTab === 'distributors' && 'Regional Distributor Hubs & Login PINs'}
                {activeTab === 'holidays' && 'Indian Holiday & Paid Off-Day Calendar'}
                {activeTab === 'settings' && 'App Settings & Master PIN'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>

            <button
              onClick={fetchInitialData}
              title="Refresh"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* KPI Solid Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Today's Orders
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  ₹{todayTotalOrders.toLocaleString('en-IN')}
                </div>
                <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 inline-block mt-2">
                  Live orders booked
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Shops Visited
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {todayTotalCalls}
                </div>
                <div className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 inline-block mt-2">
                  Total calls made today
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Conversion Rate
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {todayConversion}%
                </div>
                <div className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 inline-block mt-2">
                  {todayTotalProductive} of {todayTotalCalls} gave orders
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Active Salesmen
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {presentCount} <span className="text-sm font-normal text-slate-400">/ {salespeople.length}</span>
                </div>
                <div className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 inline-block mt-2">
                  {leaveCount} leave • {holidayCount} holiday
                </div>
              </div>
            </div>

            {/* Salesmen Status Grid */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-800">
                  Sales Representatives • {overviewDate === todayStr ? "Today's Status" : `Entries for ${overviewDate}`}
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="date"
                    value={overviewDate}
                    onChange={(e) => setOverviewDate(e.target.value)}
                    className="bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-semibold text-slate-800"
                  />
                  {overviewDate !== todayStr && (
                    <button
                      type="button"
                      onClick={() => setOverviewDate(todayStr)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold text-slate-700"
                    >
                      Today
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {salespeople.length === 0 ? (
                  <div className="col-span-full bg-white rounded-2xl p-8 border border-dashed border-slate-200 text-center space-y-2">
                    <Users className="w-8 h-8 text-slate-300 mx-auto" />
                    <div className="font-bold text-slate-700 text-sm">No Sales Representatives Added Yet</div>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Add your real sales team members under the Sales Team tab to start tracking field activity.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('team')}
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all"
                    >
                      <span>Add Salesperson</span>
                    </button>
                  </div>
                ) : (
                  salespeople.map((sp) => {
                    const rep = todayReports.find((r) => r.salespersonId === sp.id);

                  return (
                    <div
                      key={sp.id}
                      className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{sp.name}</div>
                          <span className="text-[10px] font-semibold text-slate-500">
                            HQ: {sp.hq} • {sp.assignedRouteIds?.length || 0} Routes Assigned
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {rep ? (
                            <span
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
                                rep.attendance === 'present'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : rep.attendance === 'holiday'
                                  ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                  : 'bg-rose-50 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {rep.attendance === 'present' ? '🟢 Present' : rep.attendance === 'holiday' ? '🏖️ Holiday' : '🔴 On Leave'}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                              ⏳ Not reported
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditReportModal(sp, overviewDate, rep)}
                            title={rep ? 'Edit Entry' : 'Log Entry'}
                            className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                          >
                            {rep ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {rep ? (
                        rep.attendance === 'present' ? (
                          <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs border border-slate-100">
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Route:</span>
                              <span className="font-semibold text-slate-800 truncate max-w-[160px]">{rep.routeName}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Town:</span>
                              <span className="font-semibold text-slate-800">{rep.town}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Calls / Orders:</span>
                              <span className="font-bold text-slate-800">
                                {rep.totalCalls} / <span className="text-emerald-700">{rep.productiveCalls}</span>
                              </span>
                            </div>
                            <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                              <span className="text-slate-500 font-medium">Orders Booked:</span>
                              <span className="font-bold text-slate-900 tabular-nums">
                                ₹{rep.orderValue.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                              <span>TA: ₹{rep.travelAllowance}</span>
                              <span>DA: ₹{rep.dailyAllowance}</span>
                            </div>
                          </div>
                        ) : rep.attendance === 'holiday' ? (
                          <div className="bg-sky-50 border border-sky-100 rounded-xl p-3 text-xs text-sky-800">
                            <b>Paid Holiday:</b> {rep.notes || 'Company Holiday'}
                          </div>
                        ) : (
                          <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 text-xs text-rose-800">
                            <b>On Leave:</b> {rep.notes || 'Informed office'}
                          </div>
                        )
                      ) : (
                        <div className="bg-slate-50 rounded-xl p-4 text-center text-xs text-slate-400">
                          Field report pending for today.
                        </div>
                      )}
                    </div>
                  );
                }))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Performance Analytics & ROI */}
        {activeTab === 'performance' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Filter */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-bold text-slate-700">Period:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-semibold text-slate-800"
                />
                <span className="text-slate-400 font-bold">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-semibold text-slate-800"
                />
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    setFromDate(firstDayOfMonth);
                    setToDate(todayStr);
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold text-slate-700"
                >
                  This Month
                </button>
                <button
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() - 7);
                    setFromDate(d.toISOString().split('T')[0]);
                    setToDate(todayStr);
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold text-slate-700"
                >
                  Last 7 Days
                </button>
              </div>
            </div>

            {/* Performance Ranking Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Salesperson Value vs. Cost Analysis
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compares total order values against salesperson remuneration & allowances
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4">Salesperson</th>
                      <th className="py-3.5 px-4">HQ</th>
                      <th className="py-3.5 px-4">Days Worked</th>
                      <th className="py-3.5 px-4">Holidays</th>
                      <th className="py-3.5 px-4">Unpaid Leave</th>
                      <th className="py-3.5 px-4">Calls</th>
                      <th className="py-3.5 px-4">Conversion</th>
                      <th className="py-3.5 px-4">Total Orders (₹)</th>
                      <th className="py-3.5 px-4">Total Cost</th>
                      <th className="py-3.5 px-4">ROI Multiplier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salaryData.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-slate-400 font-medium">
                          No sales representatives added yet. Once real salesmen are registered and report field visits, their ROI and conversions will be displayed here.
                        </td>
                      </tr>
                    ) : (
                      salaryData.map((item) => (
                        <tr key={item.salesperson.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {item.salesperson.name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-medium">{item.salesperson.hq}</td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-700">
                          {item.attendance.workingDaysCount} days
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-sky-700">
                          {item.attendance.holidayDays} days
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-rose-600">
                          {item.attendance.leaveDays} days
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 tabular-nums">
                          {item.metrics.totalCalls}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                            {item.metrics.productivityRate}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 tabular-nums">
                          ₹{item.metrics.totalOrderValue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700 tabular-nums">
                          ₹{item.salary.netPayable.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`font-bold text-xs px-2.5 py-0.5 rounded-md border ${
                              item.metrics.costToValueRatio >= 10
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : item.metrics.costToValueRatio >= 5
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {item.metrics.costToValueRatio}x Return
                          </span>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Field Entries Log (Editable by Admin) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Field Entries Log ({fromDate} to {toDate})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review and edit any daily entry submitted by your sales team
                  </p>
                </div>

                <select
                  value={reportFilterSpId}
                  onChange={(e) => setReportFilterSpId(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="all">All Salespeople</option>
                  {salespeople.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} ({sp.hq})
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Salesperson</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Route & Town</th>
                      <th className="py-3 px-4">Calls / Orders</th>
                      <th className="py-3 px-4">Order Value</th>
                      <th className="py-3 px-4">TA / DA</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const filteredReports =
                        reportFilterSpId === 'all'
                          ? periodReports
                          : periodReports.filter((r) => r.salespersonId === reportFilterSpId);

                      if (filteredReports.length === 0) {
                        return (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400 font-medium">
                              No field entries found for this period.
                            </td>
                          </tr>
                        );
                      }

                      return filteredReports.map((rep) => {
                        const sp = salespeople.find((s) => s.id === rep.salespersonId) || {
                          id: rep.salespersonId,
                          name: rep.salespersonName,
                          hq: rep.hq,
                          dailyAllowance: rep.dailyAllowance,
                        };
                        return (
                          <tr key={rep.id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4 font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                              {rep.date}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900">
                              {rep.salespersonName}
                              <span className="block text-[10px] font-normal text-slate-400">{rep.hq}</span>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  rep.attendance === 'present'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : rep.attendance === 'holiday'
                                    ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {rep.attendance === 'present'
                                  ? 'Present'
                                  : rep.attendance === 'holiday'
                                  ? 'Holiday'
                                  : 'Leave'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              <div className="font-semibold text-slate-800">{rep.routeName}</div>
                              {rep.town && rep.town !== '—' && (
                                <div className="text-[10px] text-slate-400">{rep.town}</div>
                              )}
                            </td>
                            <td className="py-3 px-4 tabular-nums font-semibold text-slate-700">
                              {rep.attendance === 'present'
                                ? `${rep.totalCalls} / ${rep.productiveCalls}`
                                : '—'}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900 tabular-nums">
                              {rep.attendance === 'present'
                                ? `₹${(rep.orderValue || 0).toLocaleString('en-IN')}`
                                : '—'}
                            </td>
                            <td className="py-3 px-4 text-slate-600 tabular-nums">
                              ₹{rep.travelAllowance} / ₹{rep.dailyAllowance}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => openEditReportModal(sp, rep.date, rep)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] transition-colors"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Salary Calculator */}
        {activeTab === 'salary' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-700">Salary Period:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-semibold"
                />
                <span className="text-slate-400 font-bold">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-semibold"
                />
              </div>

              <div className="text-slate-500 font-medium">
                Rule: <span className="font-bold text-slate-700">Holidays are paid (₹0 deduction). Only unpaid leaves are deducted.</span>
              </div>
            </div>

            {/* Salary Calculation Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {salaryData.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl p-10 border border-dashed border-slate-200 text-center space-y-2">
                  <DollarSign className="w-8 h-8 text-slate-300 mx-auto" />
                  <div className="font-bold text-slate-700 text-sm">No Salespeople to Calculate Salary</div>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Once salespeople are added and log their attendance and orders, monthly net payable salary, TA, and DA calculations will appear here.
                  </p>
                </div>
              ) : (
                salaryData.map((item) => (
                  <div
                    key={item.salesperson.id}
                    className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-5"
                  >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-base text-slate-900">{item.salesperson.name}</h4>
                        <span className="text-xs text-slate-400">HQ: {item.salesperson.hq}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          {item.attendance.workingDaysCount} Days Worked
                        </span>
                        {item.attendance.holidayDays > 0 && (
                          <span className="text-xs font-semibold bg-sky-50 text-sky-800 px-2 py-0.5 rounded-md border border-sky-200">
                            {item.attendance.holidayDays} Holidays
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Base Salary (Monthly):</span>
                        <span className="font-bold text-slate-800 tabular-nums">
                          ₹{item.salary.baseSalary.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-rose-600">
                        <span>Less: Unpaid Leaves ({item.attendance.leaveDays} days):</span>
                        <span className="font-bold tabular-nums">
                          - ₹{item.salary.leaveDeduction.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-slate-500 text-[11px] pl-2 border-l-2 border-slate-200">
                        <span>Net Base Salary:</span>
                        <span className="font-semibold tabular-nums">
                          ₹{item.salary.netBaseSalary.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-emerald-700 pt-1">
                        <span>+ Travel Allowance (TA):</span>
                        <span className="font-bold tabular-nums">
                          + ₹{item.salary.totalTA.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-emerald-700">
                        <span>+ Daily Allowance (DA):</span>
                        <span className="font-bold tabular-nums">
                          + ₹{item.salary.totalDA.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="pt-3 border-t-2 border-dashed border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Net Total Payable
                          </div>
                          <div className="text-xl font-black text-slate-900 tabular-nums">
                            ₹{item.salary.netPayable.toLocaleString('en-IN')}
                          </div>
                        </div>

                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                          Payable
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedSlip(item)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>View & Print Pay Slip</span>
                  </button>
                </div>
              )))}
            </div>
          </div>
        )}

        {/* Tab 4: Team with Route Selection */}
        {activeTab === 'team' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Sales Representatives & Territory Route Assignments
                </h3>
                <p className="text-xs text-slate-400">
                  Assign specific territory routes to each salesperson so they only see relevant towns
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingSalesperson(null);
                  setSpForm({ name: '', phone: '', pin: '', hq: 'Mumbai', baseSalary: 15000, dailyAllowance: 300, assignedRouteIds: [] });
                  setShowAddSalespersonModal(true);
                }}
                className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Add Salesperson</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {salespeople.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl p-10 border border-dashed border-slate-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">No Salespeople Added Yet</h4>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                      Click the &quot;+ Add Salesperson&quot; button above to create login PINs and assign territory routes to your real sales team.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSalesperson(null);
                      setSpForm({ name: '', phone: '', pin: '', hq: 'Mumbai', baseSalary: 15000, dailyAllowance: 300, assignedRouteIds: [] });
                      setShowAddSalespersonModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 shadow-sm transition-all"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add First Salesperson</span>
                  </button>
                </div>
              ) : (
                salespeople.map((sp) => {
                  const assignedRoutes = routes.filter((r) => sp.assignedRouteIds?.includes(r.id));

                return (
                  <div
                    key={sp.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{sp.name}</h4>
                        <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          HQ: {sp.hq}
                        </span>
                      </div>

                      <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                        Active
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Phone:</span>
                        <span className="font-medium text-slate-800">{sp.phone || '—'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Login PIN:</span>
                        <span className="font-mono font-bold text-slate-900 bg-white px-1.5 rounded border border-slate-200">
                          {sp.pin}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Monthly Base:</span>
                        <span className="font-bold text-slate-900">₹{sp.baseSalary.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Daily DA:</span>
                        <span className="font-bold text-slate-900">₹{sp.dailyAllowance} / day</span>
                      </div>
                    </div>

                    {/* Assigned Routes List */}
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Assigned Routes ({assignedRoutes.length}):
                      </span>
                      <div className="space-y-1">
                        {assignedRoutes.length > 0 ? (
                          assignedRoutes.map((r) => (
                            <div key={r.id} className="text-[11px] bg-slate-50 p-1.5 rounded-lg border border-slate-200 flex justify-between">
                              <span className="truncate max-w-[160px] text-slate-700">{r.name}</span>
                              <span className="font-bold text-amber-900">TA: ₹{r.fixedTA}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-[10px] text-slate-400 italic">
                            All routes matching {sp.hq} HQ
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => {
                          setEditingSalesperson(sp);
                          setSpForm({
                            name: sp.name,
                            phone: sp.phone,
                            pin: sp.pin,
                            hq: sp.hq,
                            baseSalary: sp.baseSalary,
                            dailyAllowance: sp.dailyAllowance,
                            assignedRouteIds: sp.assignedRouteIds || [],
                          });
                          setShowAddSalespersonModal(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" /> Edit Routes / Profile
                      </button>

                      <button
                        onClick={() => handleDeleteSalesperson(sp.id, sp.name)}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                );
              }))}
            </div>
          </div>
        )}

        {/* Tab 5: Routes */}
        {activeTab === 'routes' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Master Route & Fixed TA Directory
                </h3>
                <p className="text-xs text-slate-400">
                  Define territory routes across Mumbai, Pune, Nashik, Nagpur with fixed travel allowances
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingRoute(null);
                  setRouteForm({ name: '', hq: 'Mumbai', town: '', fixedTA: 300 });
                  setShowAddRouteModal(true);
                }}
                className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Route</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Route Name</th>
                    <th className="py-3.5 px-4">HQ City</th>
                    <th className="py-3.5 px-4">Town / Key Market</th>
                    <th className="py-3.5 px-4">Fixed TA Amount (₹)</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {routes.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{r.name}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          {r.hq}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{r.town}</td>
                      <td className="py-3.5 px-4 font-bold text-amber-900 tabular-nums">
                        ₹{r.fixedTA}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => {
                            setEditingRoute(r);
                            setRouteForm({
                              name: r.name,
                              hq: r.hq,
                              town: r.town,
                              fixedTA: r.fixedTA,
                            });
                            setShowAddRouteModal(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteRoute(r.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab: Distributors */}
        {activeTab === 'distributors' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-indigo-600" />
                  <span>Regional Distributors Directory</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Distributors log in from phone or laptop to view orders and manage dispatch for salesmen in their territory.
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingDistributor(null);
                  setDistForm({ name: '', contactPerson: '', phone: '', pin: '', hq: 'Mumbai', address: '' });
                  setShowAddDistributorModal(true);
                }}
                className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Distributor</span>
              </button>
            </div>

            {/* Territory Breakdown Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['Mumbai', 'Nagpur', 'Pune', 'Nashik'].map((city) => {
                const count = distributors.filter((d) => d.hq.toLowerCase() === city.toLowerCase()).length;
                const spCount = salespeople.filter((s) => s.hq.toLowerCase() === city.toLowerCase()).length;
                return (
                  <div key={city} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{city} Territory</div>
                    <div className="text-lg font-bold text-slate-900 mt-1">{count} <span className="text-xs font-normal text-slate-500">distributor(s)</span></div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{spCount} active field salesmen</div>
                  </div>
                );
              })}
            </div>

            {/* Distributors Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Distributor Agency</th>
                    <th className="py-3.5 px-4">HQ Territory</th>
                    <th className="py-3.5 px-4">Contact Person & Phone</th>
                    <th className="py-3.5 px-4">Login PIN</th>
                    <th className="py-3.5 px-4">Assigned Salespeople</th>
                    <th className="py-3.5 px-4">Warehouse Address</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {distributors.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center">
                        <div className="space-y-2 max-w-sm mx-auto">
                          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                          <div className="font-bold text-slate-700 text-sm">No Regional Distributors Added Yet</div>
                          <p className="text-xs text-slate-400">
                            Register distributors for Mumbai, Pune, Nagpur, or Nashik so they can log in to view local orders and manage delivery dispatch.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDistributor(null);
                              setDistForm({ name: '', contactPerson: '', phone: '', pin: '', hq: 'Mumbai', address: '' });
                              setShowAddDistributorModal(true);
                            }}
                            className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-sm"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add First Distributor</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    distributors.map((d) => {
                      const regionalSalesmen = salespeople.filter(
                        (s) => s.hq.toLowerCase() === d.hq.toLowerCase()
                      );
                      const isMumbai = d.hq.toLowerCase() === 'mumbai';
                      const isNagpur = d.hq.toLowerCase() === 'nagpur';
                      const isPune = d.hq.toLowerCase() === 'pune';

                      return (
                        <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            <div className="flex items-center gap-2">
                              <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs">
                                {d.name.charAt(0)}
                              </span>
                              <span>{d.name}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`font-semibold px-2.5 py-1 rounded-full border text-[11px] ${
                                isMumbai
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                  : isNagpur
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : isPune
                                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                                  : 'bg-sky-50 border-sky-200 text-sky-700'
                              }`}
                            >
                              {d.hq}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800">{d.contactPerson || '—'}</div>
                            <div className="text-[11px] text-slate-500">{d.phone || '—'}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg border border-slate-200">
                              {d.pin}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {regionalSalesmen.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {regionalSalesmen.map((s) => (
                                  <span
                                    key={s.id}
                                    className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium"
                                  >
                                    {s.name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">No salesmen in {d.hq}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 max-w-[180px] truncate" title={d.address}>
                            {d.address || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setEditingDistributor(d);
                                setDistForm({
                                  name: d.name,
                                  contactPerson: d.contactPerson || '',
                                  phone: d.phone || '',
                                  pin: d.pin,
                                  hq: d.hq,
                                  address: d.address || '',
                                });
                                setShowAddDistributorModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
                              title="Edit Distributor"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteDistributor(d.id, d.name)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                              title="Delete Distributor"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 6: Indian Holiday Calendar */}
        {activeTab === 'holidays' && (
          <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Indian Public & Company Holiday Calendar
                </h3>
                <p className="text-xs text-slate-400">
                  Auto-mapped national and festival holidays. On these days, salespeople have paid time off with ₹0 leave deduction.
                </p>
              </div>

              <button
                onClick={() => {
                  setHolidayForm({ date: todayStr, name: '', type: 'company' });
                  setShowAddHolidayModal(true);
                }}
                className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Company Holiday</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Day</th>
                    <th className="py-3.5 px-4">Holiday Name</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Salary Impact</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {holidays.map((h) => {
                    const d = new Date(h.date + 'T00:00:00');
                    const dayName = d.toLocaleDateString('en-IN', { weekday: 'long' });

                    return (
                      <tr key={h.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                          {h.date}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {dayName}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {h.name}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              h.type === 'national'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : h.type === 'regional'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {h.type === 'national' ? 'National' : h.type === 'regional' ? 'Regional / Festival' : 'Company Holiday'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[10px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                            Paid (₹0 Deduction)
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleDeleteHoliday(h.id, h.name)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                            title="Remove Holiday"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 7: Settings & Security */}
        {activeTab === 'settings' && (
          <div className="p-6 md:p-8 space-y-6 max-w-2xl mx-auto w-full">
            {/* Configuration Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Settings className="w-4 h-4 text-slate-600" />
                  <span>Configuration</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Set master admin PIN code and monthly payroll parameters
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Management Admin PIN (6 Digits)
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold outline-none focus:border-slate-400"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    PIN code used to enter this dashboard.
                  </p>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Working Days in a Month (Default: 26)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="31"
                    value={workingDaysInput}
                    onChange={(e) => setWorkingDaysInput(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-slate-400"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Used for leave salary deduction: (Base Salary ÷ Working Days × Leave Days).
                  </p>
                </div>

                {settingsSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Settings updated successfully!
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all"
                >
                  Save Configuration
                </button>
              </form>
            </div>

            {/* Security & IP Access Control Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-rose-600" />
                    <span>Security & Device Lockouts</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Devices with 10 wrong PIN entries are permanently locked and listed below for Admin review.
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border self-start sm:self-auto ${
                  blockedIps.length > 0 
                    ? 'bg-rose-50 border-rose-200 text-rose-700 animate-pulse'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}>
                  {blockedIps.length > 0 ? `${blockedIps.length} Device(s) Locked` : 'All Systems Clear'}
                </span>
              </div>

              {/* Blocked IPs List */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Permanently Blocked Devices / IPs ({blockedIps.length})
                </div>

                {blockedIps.length === 0 ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500 flex flex-col items-center gap-1.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span>No devices are currently locked out. 1-minute penalties and systems are normal.</span>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                    {blockedIps.map((b) => (
                      <div key={b.ip} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                              {b.ip}
                            </span>
                            <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">
                              {b.failedCount || 10} wrong attempts
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            {b.reason || 'Blocked due to 10 consecutive failed PIN attempts'} • {new Date(b.blockedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUnlockIp(b.ip)}
                          className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm self-start sm:self-auto"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Unlock Device</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Manual Block Form */}
              <form onSubmit={handleManualBlockIp} className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                <label className="font-bold text-slate-700 block">
                  Manually Block an IP Address
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualIpInput}
                    onChange={(e) => setManualIpInput(e.target.value)}
                    placeholder="e.g. 192.168.1.100"
                    className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs outline-none"
                  />
                  <button
                    type="submit"
                    className="py-2.5 px-4 bg-slate-800 hover:bg-rose-700 text-white font-bold rounded-xl transition-all"
                  >
                    Block IP
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Salesperson with Route Assignment */}
      {showAddSalespersonModal && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-slate-900">
                {editingSalesperson ? 'Edit Representative & Routes' : 'Add New Salesperson'}
              </h3>
              <button
                onClick={() => setShowAddSalespersonModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSalesperson} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={spForm.name}
                  onChange={(e) => setSpForm({ ...spForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Kulkarni"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={spForm.phone}
                    onChange={(e) => setSpForm({ ...spForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">6-Digit PIN *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={spForm.pin}
                    onChange={(e) => setSpForm({ ...spForm, pin: e.target.value })}
                    placeholder="e.g. 444444"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">HQ City *</label>
                <input
                  type="text"
                  required
                  value={spForm.hq}
                  onChange={(e) => setSpForm({ ...spForm, hq: e.target.value })}
                  placeholder="e.g. Mumbai, Pune, Nagpur"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Monthly Base (₹)</label>
                  <input
                    type="number"
                    required
                    value={spForm.baseSalary}
                    onChange={(e) => setSpForm({ ...spForm, baseSalary: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Daily DA Rate (₹)</label>
                  <input
                    type="number"
                    required
                    value={spForm.dailyAllowance}
                    onChange={(e) => setSpForm({ ...spForm, dailyAllowance: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
                  />
                </div>
              </div>

              {/* Route Assignment Selector */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 block">
                    Assigned Territory Routes for this Person:
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Checked routes appear on their phone
                  </span>
                </div>

                <div className="max-h-40 overflow-y-auto space-y-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {routes.map((r) => {
                    const isChecked = spForm.assignedRouteIds?.includes(r.id);
                    const isMatchingHq = r.hq.toLowerCase() === spForm.hq.toLowerCase();

                    return (
                      <label
                        key={r.id}
                        onClick={() => toggleRouteAssignment(r.id)}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer border text-xs transition-all ${
                          isChecked
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-bold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} // handled by label onClick
                            className="w-4 h-4 rounded text-indigo-600"
                          />
                          <div>
                            <div>{r.name}</div>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {r.hq} • {r.town}
                            </div>
                          </div>
                        </div>
                        <span className="font-bold text-amber-900 text-[11px]">
                          ₹{r.fixedTA}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSalespersonModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-sm"
                >
                  {editingSalesperson ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Route */}
      {showAddRouteModal && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-slate-900">
                {editingRoute ? 'Edit Route & TA' : 'Add New Route with Fixed TA'}
              </h3>
              <button
                onClick={() => setShowAddRouteModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoute} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Route Path *</label>
                <input
                  type="text"
                  required
                  value={routeForm.name}
                  onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })}
                  placeholder="e.g. Sitabuldi → Dharampeth → Sadar"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">HQ City *</label>
                  <input
                    type="text"
                    required
                    value={routeForm.hq}
                    onChange={(e) => setRouteForm({ ...routeForm, hq: e.target.value })}
                    placeholder="e.g. Nagpur, Mumbai"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Town / Market *</label>
                  <input
                    type="text"
                    required
                    value={routeForm.town}
                    onChange={(e) => setRouteForm({ ...routeForm, town: e.target.value })}
                    placeholder="e.g. Sitabuldi"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fixed TA Policy (₹) *</label>
                <input
                  type="number"
                  required
                  value={routeForm.fixedTA}
                  onChange={(e) => setRouteForm({ ...routeForm, fixedTA: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRouteModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-sm"
                >
                  {editingRoute ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Distributor */}
      {showAddDistributorModal && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>{editingDistributor ? 'Edit Distributor Agency' : 'Register New Distributor'}</span>
              </h3>
              <button
                onClick={() => setShowAddDistributorModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDistributor} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Agency / Business Name *</label>
                <input
                  type="text"
                  required
                  value={distForm.name}
                  onChange={(e) => setDistForm({ ...distForm, name: e.target.value })}
                  placeholder="e.g. National Paper Traders"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">HQ Territory City *</label>
                  <input
                    type="text"
                    required
                    value={distForm.hq}
                    onChange={(e) => setDistForm({ ...distForm, hq: e.target.value })}
                    placeholder="e.g. Mumbai, Nagpur, Pune"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold"
                  />
                  <span className="text-[10px] text-slate-400">Strictly filters orders by city</span>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">6-Digit Login PIN *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={distForm.pin}
                    onChange={(e) => setDistForm({ ...distForm, pin: e.target.value })}
                    placeholder="e.g. 555555"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold outline-none"
                  />
                  <span className="text-[10px] text-slate-400">PIN to access dashboard</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={distForm.contactPerson}
                    onChange={(e) => setDistForm({ ...distForm, contactPerson: e.target.value })}
                    placeholder="e.g. Ramesh Shah"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={distForm.phone}
                    onChange={(e) => setDistForm({ ...distForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Warehouse / Dispatch Address</label>
                <input
                  type="text"
                  value={distForm.address}
                  onChange={(e) => setDistForm({ ...distForm, address: e.target.value })}
                  placeholder="e.g. Godown #12, Wholesale Market"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDistributorModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-sm"
                >
                  {editingDistributor ? 'Update Distributor' : 'Save Distributor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Holiday */}
      {showAddHolidayModal && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Palmtree className="w-4 h-4 text-sky-600" />
                <span>Add Paid Company Holiday</span>
              </h3>
              <button
                onClick={() => setShowAddHolidayModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHoliday} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Holiday Date *</label>
                <input
                  type="date"
                  required
                  value={holidayForm.date}
                  onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Holiday Name *</label>
                <input
                  type="text"
                  required
                  value={holidayForm.name}
                  onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
                  placeholder="e.g. Factory Maintenance Day / Regional Festival"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Category</label>
                <select
                  value={holidayForm.type}
                  onChange={(e) => setHolidayForm({ ...holidayForm, type: e.target.value as any })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                >
                  <option value="company">Company Specific Holiday</option>
                  <option value="regional">Regional Festival</option>
                  <option value="national">National Holiday</option>
                </select>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddHolidayModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-sm"
                >
                  Add to Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Official Pay Slip */}
      {selectedSlip && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto border border-slate-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-10 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center">
                  <Image src="/logo.png" alt="Samar Logo" width={38} height={30} className="object-contain" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">SAMAR NOTEBOOKS</h3>
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">
                    More Than Best • Salary Slip
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSlip(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Employee Meta */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Employee:</span>
                <span className="font-bold text-slate-900">{selectedSlip.salesperson.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">HQ:</span>
                <span className="font-semibold text-slate-800">{selectedSlip.salesperson.hq}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Pay Period:</span>
                <span className="font-bold text-slate-800">
                  {selectedSlip.period.fromDate} to {selectedSlip.period.toDate}
                </span>
              </div>
            </div>

            {/* Attendance & Orders Pill Grid */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 font-semibold">Days Worked</span>
                <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                  {selectedSlip.attendance.workingDaysCount}
                </div>
              </div>
              <div className="bg-sky-50 p-2.5 rounded-xl border border-sky-200">
                <span className="text-[10px] text-sky-800 font-semibold">Paid Holidays</span>
                <div className="font-bold text-sky-900 mt-0.5 tabular-nums">
                  {selectedSlip.attendance.holidayDays || 0}
                </div>
              </div>
              <div className="bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                <span className="text-[10px] text-rose-700 font-semibold">Unpaid Leave</span>
                <div className="font-bold text-rose-900 mt-0.5 tabular-nums">
                  {selectedSlip.attendance.leaveDays}
                </div>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
              <div className="bg-slate-100 px-4 py-2 font-bold text-slate-700 flex justify-between uppercase text-[10px]">
                <span>Component</span>
                <span>Amount (₹)</span>
              </div>
              <div className="divide-y divide-slate-100">
                <div className="px-4 py-2 flex justify-between text-slate-700">
                  <span>Gross Monthly Base Salary</span>
                  <span className="font-bold tabular-nums">₹{selectedSlip.salary.baseSalary.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2 flex justify-between text-rose-600">
                  <span>Less: Unpaid Leave Deductions ({selectedSlip.attendance.leaveDays} days)</span>
                  <span className="font-bold tabular-nums">- ₹{selectedSlip.salary.leaveDeduction.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2 flex justify-between bg-slate-50 font-bold text-slate-800">
                  <span>Net Basic Remuneration</span>
                  <span className="tabular-nums">₹{selectedSlip.salary.netBaseSalary.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2 flex justify-between text-emerald-700">
                  <span>Add: Route Travel Allowance (TA claimed)</span>
                  <span className="font-bold tabular-nums">+ ₹{selectedSlip.salary.totalTA.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2 flex justify-between text-emerald-700">
                  <span>Add: Daily Allowance (DA earned)</span>
                  <span className="font-bold tabular-nums">+ ₹{selectedSlip.salary.totalDA.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-3 flex justify-between bg-slate-900 font-black text-sm text-white">
                  <span>TOTAL NET PAYABLE</span>
                  <span className="tabular-nums">₹{selectedSlip.salary.netPayable.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => window.print()}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Field Entry Modal */}
      {editingReport && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingReport.isNew ? 'Log Field Entry' : 'Edit Field Entry'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingReport.salespersonName} ({editingReport.hq}) • {editingReport.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReport(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReport} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1.5">Attendance</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['present', 'leave', 'holiday'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setReportForm({ ...reportForm, attendance: status })}
                      className={`py-2 px-3 rounded-xl font-bold border transition-all capitalize ${
                        reportForm.attendance === status
                          ? status === 'present'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : status === 'holiday'
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {status === 'present' ? '🟢 Present' : status === 'holiday' ? '🏖️ Holiday' : '🔴 Leave'}
                    </button>
                  ))}
                </div>
              </div>

              {reportForm.attendance === 'present' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Route</label>
                      <select
                        value={reportForm.routeId}
                        onChange={(e) => {
                          const newRouteId = e.target.value;
                          const matched = routes.find((r) => r.id === newRouteId);
                          if (matched) {
                            setReportForm({
                              ...reportForm,
                              routeId: newRouteId,
                              routeName: matched.name,
                              town: matched.town,
                              travelAllowance: matched.fixedTA,
                            });
                          } else {
                            setReportForm({
                              ...reportForm,
                              routeId: 'custom',
                            });
                          }
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                      >
                        {routes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} (₹{r.fixedTA})
                          </option>
                        ))}
                        <option value="custom">Custom / Other Route</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Town / Area</label>
                      <input
                        type="text"
                        value={reportForm.town}
                        onChange={(e) => setReportForm({ ...reportForm, town: e.target.value })}
                        placeholder="e.g. Goregaon"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                      />
                    </div>
                  </div>

                  {reportForm.routeId === 'custom' && (
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Custom Route Name</label>
                      <input
                        type="text"
                        value={reportForm.routeName}
                        onChange={(e) => setReportForm({ ...reportForm, routeName: e.target.value })}
                        placeholder="Enter route name"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Total Calls</label>
                      <input
                        type="number"
                        min="0"
                        value={reportForm.totalCalls}
                        onChange={(e) => setReportForm({ ...reportForm, totalCalls: Number(e.target.value) })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Productive Calls</label>
                      <input
                        type="number"
                        min="0"
                        max={reportForm.totalCalls}
                        value={reportForm.productiveCalls}
                        onChange={(e) => setReportForm({ ...reportForm, productiveCalls: Number(e.target.value) })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Total Order Value Booked (₹)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={reportForm.orderValue}
                      onChange={(e) => setReportForm({ ...reportForm, orderValue: Number(e.target.value) })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 outline-none tabular-nums"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Travel Allowance (TA ₹)</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={reportForm.travelAllowance}
                        onChange={(e) => setReportForm({ ...reportForm, travelAllowance: Number(e.target.value) })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Daily Allowance (DA ₹)</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={reportForm.dailyAllowance}
                        onChange={(e) => setReportForm({ ...reportForm, dailyAllowance: Number(e.target.value) })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none tabular-nums"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">Notes</label>
                <input
                  type="text"
                  value={reportForm.notes}
                  onChange={(e) => setReportForm({ ...reportForm, notes: e.target.value })}
                  placeholder="Optional remarks..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingReport(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReport}
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl font-bold"
                >
                  {savingReport ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
