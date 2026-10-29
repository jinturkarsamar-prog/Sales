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
  ArrowUpRight,
  Sparkles,
  Percent,
  Phone,
  Layers,
} from 'lucide-react';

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
}

interface RouteItem {
  id: string;
  name: string;
  hq: string;
  town: string;
  fixedTA: number;
}

interface DailyReport {
  id: string;
  salespersonId: string;
  salespersonName: string;
  date: string;
  attendance: 'present' | 'leave' | 'half_day';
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
  const [activeTab, setActiveTab] = useState<'overview' | 'performance' | 'salary' | 'team' | 'routes' | 'settings'>('overview');

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date().toISOString().slice(0, 7) + '-01';
  const [fromDate, setFromDate] = useState(firstDayOfMonth);
  const [toDate, setToDate] = useState(todayStr);

  const [salespeople, setSalespeople] = useState<Salesperson[]>([]);
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [todayReports, setTodayReports] = useState<DailyReport[]>([]);
  const [salaryData, setSalaryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [showAddSalespersonModal, setShowAddSalespersonModal] = useState(false);
  const [editingSalesperson, setEditingSalesperson] = useState<Salesperson | null>(null);
  const [showAddRouteModal, setShowAddRouteModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);
  const [selectedSlip, setSelectedSlip] = useState<any | null>(null);

  // New Salesperson form state
  const [spForm, setSpForm] = useState({
    name: '',
    phone: '',
    pin: '',
    hq: 'Mumbai',
    baseSalary: 15000,
    dailyAllowance: 300,
  });

  // New Route form state
  const [routeForm, setRouteForm] = useState({
    name: '',
    hq: 'Mumbai',
    town: '',
    fixedTA: 300,
  });

  // Settings
  const [adminPinInput, setAdminPinInput] = useState('9999');
  const [workingDaysInput, setWorkingDaysInput] = useState(26);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (activeTab === 'salary' || activeTab === 'performance') {
      fetchSalaryAndPerformance();
    }
  }, [activeTab, fromDate, toDate]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [spRes, routesRes, reportsRes, settingsRes] = await Promise.all([
        fetch('/api/salespeople'),
        fetch('/api/routes'),
        fetch(`/api/reports?date=${todayStr}`),
        fetch('/api/settings'),
      ]);

      const [spData, routesData, reportsData, settingsData] = await Promise.all([
        spRes.json(),
        routesRes.json(),
        reportsRes.json(),
        settingsRes.json(),
      ]);

      if (spData.success) setSalespeople(spData.salespeople);
      if (routesData.success) setRoutes(routesData.routes);
      if (reportsData.success) setTodayReports(reportsData.reports);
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
      const res = await fetch(`/api/salary?fromDate=${fromDate}&toDate=${toDate}`);
      const data = await res.json();
      if (data.success) {
        setSalaryData(data.results || []);
      }
    } catch (err) {
      console.error('Error fetching salary/performance data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSalesperson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSalesperson) {
        const res = await fetch(`/api/salespeople/${editingSalesperson.id}`, {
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
        const res = await fetch('/api/salespeople', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(spForm),
        });
        const data = await res.json();
        if (data.success) {
          setShowAddSalespersonModal(false);
          setSpForm({ name: '', phone: '', pin: '', hq: 'Mumbai', baseSalary: 15000, dailyAllowance: 300 });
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
      const res = await fetch(`/api/salespeople/${id}`, { method: 'DELETE' });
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
        const res = await fetch(`/api/routes/${editingRoute.id}`, {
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
        const res = await fetch('/api/routes', {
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
      const res = await fetch(`/api/routes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchInitialData();
      }
    } catch (err) {
      alert('Error deleting route');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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

  const todayTotalOrders = todayReports.reduce((s, r) => s + (r.orderValue || 0), 0);
  const todayTotalCalls = todayReports.reduce((s, r) => s + (r.totalCalls || 0), 0);
  const todayTotalProductive = todayReports.reduce((s, r) => s + (r.productiveCalls || 0), 0);
  const presentCount = todayReports.filter((r) => r.attendance === 'present').length;
  const leaveCount = todayReports.filter((r) => r.attendance === 'leave').length;
  const todayConversion = todayTotalCalls > 0 ? Math.round((todayTotalProductive / todayTotalCalls) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col md:flex-row text-slate-800">
      {/* Luxury Obsidian-Indigo Executive Sidebar */}
      <aside className="w-full md:w-72 bg-[#120d33] text-white flex-shrink-0 flex flex-col justify-between border-r border-indigo-950/80 shadow-2xl relative z-20">
        <div>
          {/* Brand Header */}
          <div className="p-6 border-b border-white/[0.08] flex items-center gap-3.5">
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1b1448] to-pink-600/40 p-2 border border-white/20 shadow-md flex items-center justify-center">
              <Image src="/logo.png" alt="Samar Logo" width={40} height={40} className="object-contain" priority />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-black text-base tracking-tight text-white">SAMAR</h1>
                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-pink-500/30 text-pink-300 border border-pink-400/30">
                  HQ
                </span>
              </div>
              <p className="text-[10px] text-purple-300/70 font-semibold tracking-wider uppercase mt-0.5">
                More Than Best
              </p>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                activeTab === 'overview'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-glow-pink'
                  : 'text-purple-200/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <BarChart3 className="w-4 h-4" />
                <span>Today's Overview</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('performance')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                activeTab === 'performance'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-glow-pink'
                  : 'text-purple-200/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-4 h-4" />
                <span>Performance & ROI</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('salary')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                activeTab === 'salary'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-glow-pink'
                  : 'text-purple-200/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <DollarSign className="w-4 h-4" />
                <span>Salary Calculator</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('team')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                activeTab === 'team'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-glow-pink'
                  : 'text-purple-200/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>Sales Team ({salespeople.length})</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('routes')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                activeTab === 'routes'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-glow-pink'
                  : 'text-purple-200/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Compass className="w-4 h-4" />
                <span>Routes & Fixed TA</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                activeTab === 'settings'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-glow-pink'
                  : 'text-purple-200/70 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4" />
                <span>Configuration</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>
          </nav>
        </div>

        {/* Sidebar Footer User Widget */}
        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="bg-white/[0.04] p-3 rounded-2xl border border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-yellow-400/20 text-yellow-300 font-bold flex items-center justify-center text-xs border border-yellow-400/30">
                HQ
              </div>
              <div>
                <div className="text-xs font-extrabold text-white">Management</div>
                <div className="text-[10px] text-purple-300/60 font-semibold">Admin Access</div>
              </div>
            </div>

            <button
              onClick={onLogout}
              title="Logout"
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-rose-500/80 text-purple-300 hover:text-white transition-all active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Execution Surface */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top Control Bar */}
        <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200/80 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-10 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Operations
              </span>
              <span className="text-slate-300">/</span>
              <h2 className="text-base font-extrabold text-slate-900 capitalize tracking-tight">
                {activeTab === 'overview' && "Live Field Operations"}
                {activeTab === 'performance' && 'Salesperson Performance & ROI Engine'}
                {activeTab === 'salary' && 'Payroll & Expense Settlement'}
                {activeTab === 'team' && 'Field Representative Directory'}
                {activeTab === 'routes' && 'Route & Fixed TA Master Table'}
                {activeTab === 'settings' && 'Global App Configuration'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Samar Notebooks Distribution Network
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-purple-50 border border-purple-200/70 text-purple-800 text-xs font-bold">
              <Calendar className="w-3.5 h-3.5 text-purple-600" />
              <span>{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>

            <button
              onClick={fetchInitialData}
              title="Refresh Real-time Feed"
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-all active:scale-95 border border-slate-200/80"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-pink-600' : ''}`} />
            </button>
          </div>
        </header>

        {/* Tab 1: Today's Overview */}
        {activeTab === 'overview' && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
            {/* KPI Executive Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Today's Orders */}
              <div className="glass-panel rounded-3xl p-5 shadow-executive relative overflow-hidden group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Today's Orders
                  </span>
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold border border-emerald-100">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                  ₹{todayTotalOrders.toLocaleString('en-IN')}
                </div>
                <div className="text-xs font-semibold text-emerald-600 mt-2 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Real-time Field Bookings</span>
                </div>
              </div>

              {/* Card 2: Shops Visited */}
              <div className="glass-panel rounded-3xl p-5 shadow-executive relative overflow-hidden group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Shops Visited
                  </span>
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold border border-purple-100">
                    <Briefcase className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                  {todayTotalCalls}
                </div>
                <div className="text-xs font-semibold text-purple-600 mt-2">
                  Total retail calls made today
                </div>
              </div>

              {/* Card 3: Conversion Rate */}
              <div className="glass-panel rounded-3xl p-5 shadow-executive relative overflow-hidden group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Conversion Rate
                  </span>
                  <div className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold border border-pink-100">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                  {todayConversion}%
                </div>
                <div className="text-xs font-semibold text-pink-600 mt-2">
                  {todayTotalProductive} of {todayTotalCalls} shops ordered
                </div>
              </div>

              {/* Card 4: Attendance */}
              <div className="glass-panel rounded-3xl p-5 shadow-executive relative overflow-hidden group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Active on Field
                  </span>
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                  {presentCount} <span className="text-base text-slate-400 font-normal">/ {salespeople.length}</span>
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-2">
                  {leaveCount} representative on leave
                </div>
              </div>
            </div>

            {/* Salesmen Live Roster */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-purple-600" />
                    <span>Sales Representatives • Today's Deployment</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Live route activity, shop visits, and orders reported
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {salespeople.map((sp) => {
                  const rep = todayReports.find((r) => r.salespersonId === sp.id);

                  return (
                    <div
                      key={sp.id}
                      className="glass-panel rounded-3xl p-6 shadow-executive hover:shadow-xl transition-all space-y-4 border border-slate-200/80"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#15103a] to-purple-600 text-white font-extrabold flex items-center justify-center shadow-md">
                            {sp.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm">{sp.name}</div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200/60 inline-block mt-0.5">
                              {sp.hq} HQ
                            </span>
                          </div>
                        </div>

                        {rep ? (
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                              rep.attendance === 'present'
                                ? 'bg-emerald-100 text-emerald-800'
                                : rep.attendance === 'half_day'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {rep.attendance === 'present' ? '🟢 Present' : rep.attendance === 'half_day' ? '🟡 Half Day' : '🔴 On Leave'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-400">
                            ⏳ Pending
                          </span>
                        )}
                      </div>

                      {rep ? (
                        rep.attendance !== 'leave' ? (
                          <div className="bg-slate-50/90 rounded-2xl p-4 space-y-2.5 text-xs border border-slate-200/60">
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Route:</span>
                              <span className="font-bold text-slate-800 text-right truncate max-w-[180px]">
                                {rep.routeName}
                              </span>
                            </div>

                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Town:</span>
                              <span className="font-bold text-slate-800">{rep.town}</span>
                            </div>

                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Shops / Orders:</span>
                              <span className="font-extrabold text-slate-900">
                                {rep.totalCalls} calls • <span className="text-emerald-600">{rep.productiveCalls} orders</span>
                              </span>
                            </div>

                            <div className="flex justify-between text-slate-600 pt-2 border-t border-slate-200/80">
                              <span className="text-slate-500 font-medium">Order Value:</span>
                              <span className="text-base font-black text-pink-600 tabular-nums">
                                ₹{rep.orderValue.toLocaleString('en-IN')}
                              </span>
                            </div>

                            <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                              <span>Fixed TA: ₹{rep.travelAllowance}</span>
                              <span>DA: ₹{rep.dailyAllowance}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-rose-50/80 border border-rose-200/70 rounded-2xl p-4 text-xs text-rose-700">
                            <span className="font-bold">Leave Recorded:</span> {rep.notes || 'Informed office'}
                          </div>
                        )
                      ) : (
                        <div className="bg-slate-50/80 rounded-2xl p-5 text-center text-xs text-slate-400 border border-slate-200/60">
                          Field report expected at close of business.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Performance Analytics & ROI */}
        {activeTab === 'performance' && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
            {/* Filter Bar */}
            <div className="glass-panel rounded-3xl p-5 shadow-executive flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-pink-600" /> Pay & Performance Period:
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="text-xs bg-slate-100 hover:bg-slate-200 border border-slate-200/80 px-3 py-2 rounded-2xl font-bold text-slate-800"
                  />
                  <span className="text-xs text-slate-400 font-bold">to</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="text-xs bg-slate-100 hover:bg-slate-200 border border-slate-200/80 px-3 py-2 rounded-2xl font-bold text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    setFromDate(firstDayOfMonth);
                    setToDate(todayStr);
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 rounded-2xl font-bold text-slate-700 transition-all active:scale-95"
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
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 rounded-2xl font-bold text-slate-700 transition-all active:scale-95"
                >
                  Last 7 Days
                </button>
              </div>
            </div>

            {/* Performance Ranking Table */}
            <div className="glass-panel rounded-3xl shadow-executive overflow-hidden border border-slate-200/80">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Executive ROI & Performance Evaluation
                  </h3>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Analyzes whether each representative yields sufficient order value vs. compensation cost
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-widest font-extrabold border-b border-slate-200/80">
                    <tr>
                      <th className="py-4 px-5">Representative</th>
                      <th className="py-4 px-5">HQ City</th>
                      <th className="py-4 px-5">Days Worked</th>
                      <th className="py-4 px-5">Leave Taken</th>
                      <th className="py-4 px-5">Total Calls</th>
                      <th className="py-4 px-5">Conversion</th>
                      <th className="py-4 px-5">Total Orders (₹)</th>
                      <th className="py-4 px-5">Total Cost (Pay+TA+DA)</th>
                      <th className="py-4 px-5">Value Multiplier (ROI)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salaryData.map((item) => (
                      <tr key={item.salesperson.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5">
                          <div className="font-extrabold text-slate-900 text-sm">{item.salesperson.name}</div>
                          <div className="text-[10px] text-slate-400">📞 {item.salesperson.phone || 'No phone'}</div>
                        </td>
                        <td className="py-4 px-5 text-slate-600 font-bold">{item.salesperson.hq}</td>
                        <td className="py-4 px-5 font-bold text-emerald-700">
                          {item.attendance.workingDaysCount} days
                        </td>
                        <td className="py-4 px-5 font-bold text-rose-500">
                          {item.attendance.leaveDays} days
                        </td>
                        <td className="py-4 px-5 text-slate-700 font-bold tabular-nums">
                          {item.metrics.totalCalls}
                        </td>
                        <td className="py-4 px-5">
                          <span className="font-black text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200/60">
                            {item.metrics.productivityRate}%
                          </span>
                        </td>
                        <td className="py-4 px-5 font-black text-pink-600 text-sm tabular-nums">
                          ₹{item.metrics.totalOrderValue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-4 px-5 font-extrabold text-slate-900 tabular-nums">
                          ₹{item.salary.netPayable.toLocaleString('en-IN')}
                        </td>
                        <td className="py-4 px-5">
                          <span
                            className={`font-black text-xs px-3 py-1 rounded-full inline-flex items-center gap-1 ${
                              item.metrics.costToValueRatio >= 10
                                ? 'bg-emerald-100 text-emerald-800 shadow-sm'
                                : item.metrics.costToValueRatio >= 5
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>{item.metrics.costToValueRatio}x Return</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Salary Calculator */}
        {activeTab === 'salary' && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
            <div className="glass-panel rounded-3xl p-5 shadow-executive flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-extrabold uppercase tracking-wider text-slate-700">
                  Payroll Cycle:
                </span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-slate-100 border border-slate-200/80 px-3 py-2 rounded-2xl font-bold"
                />
                <span className="text-slate-400 font-bold">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-slate-100 border border-slate-200/80 px-3 py-2 rounded-2xl font-bold"
                />
              </div>

              <div className="text-xs font-semibold text-slate-500">
                Formula: <span className="text-slate-800 font-bold">(Base − Leave Deduction) + Total TA + Total DA</span>
              </div>
            </div>

            {/* Salary Calculation Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {salaryData.map((item) => (
                <div
                  key={item.salesperson.id}
                  className="glass-panel rounded-[2rem] p-6 shadow-executive hover:shadow-2xl transition-all flex flex-col justify-between space-y-6 border border-slate-200/80 relative overflow-hidden"
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <h4 className="font-black text-lg text-slate-900 tracking-tight">
                          {item.salesperson.name}
                        </h4>
                        <span className="text-xs text-purple-700 font-bold">
                          {item.salesperson.hq} Region
                        </span>
                      </div>
                      <span className="text-xs font-bold bg-purple-50 text-purple-700 px-3 py-1 rounded-full border border-purple-200/70">
                        {item.attendance.workingDaysCount} Days Active
                      </span>
                    </div>

                    {/* Breakdown */}
                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Base Salary (Monthly):</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          ₹{item.salary.baseSalary.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-rose-600">
                        <span>Less: Leave Deduction ({item.attendance.leaveDays} days):</span>
                        <span className="font-bold tabular-nums">
                          - ₹{item.salary.leaveDeduction.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-slate-500 text-[11px] pl-2 border-l-2 border-purple-300">
                        <span>Net Basic Pay:</span>
                        <span className="font-semibold tabular-nums">
                          ₹{item.salary.netBaseSalary.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-emerald-700 pt-1">
                        <span>+ Travel Allowance (TA claimed):</span>
                        <span className="font-bold tabular-nums">
                          + ₹{item.salary.totalTA.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-emerald-700">
                        <span>+ Daily Allowance (DA earned):</span>
                        <span className="font-bold tabular-nums">
                          + ₹{item.salary.totalDA.toLocaleString('en-IN')}
                        </span>
                      </div>

                      {/* Net Total Box */}
                      <div className="pt-4 border-t-2 border-dashed border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                            Net Total Payable
                          </div>
                          <div className="text-2xl font-black text-[#15103a] tabular-nums mt-0.5">
                            ₹{item.salary.netPayable.toLocaleString('en-IN')}
                          </div>
                        </div>

                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                          Ready for Payout
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedSlip(item)}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 shadow-md active:scale-95"
                  >
                    <Printer className="w-4 h-4 text-yellow-300" />
                    <span>View & Print Official Slip</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Team Management */}
        {activeTab === 'team' && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Field Sales Representatives
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  Add, update compensation, or remove sales staff
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingSalesperson(null);
                  setSpForm({ name: '', phone: '', pin: '', hq: 'Mumbai', baseSalary: 15000, dailyAllowance: 300 });
                  setShowAddSalespersonModal(true);
                }}
                className="py-3 px-5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-extrabold text-xs rounded-2xl shadow-glow-pink flex items-center gap-2 active:scale-95 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Onboard Salesperson</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {salespeople.map((sp) => (
                <div
                  key={sp.id}
                  className="glass-panel rounded-3xl p-6 shadow-executive border border-slate-200/80 space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#120d33] to-purple-600 text-white font-black text-lg flex items-center justify-center shadow-md">
                        {sp.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm">{sp.name}</h4>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200/60 inline-block mt-0.5">
                          {sp.hq} HQ
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      Active
                    </span>
                  </div>

                  <div className="space-y-2 text-xs bg-slate-50/90 p-4 rounded-2xl border border-slate-200/60">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Phone:</span>
                      <span className="font-bold text-slate-800">{sp.phone || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Access PIN:</span>
                      <span className="font-mono font-black text-purple-700 bg-purple-100 px-2 py-0.5 rounded-lg border border-purple-200">
                        {sp.pin}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Base Salary:</span>
                      <span className="font-black text-slate-900">₹{sp.baseSalary.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Daily DA:</span>
                      <span className="font-black text-pink-600">₹{sp.dailyAllowance} / day</span>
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
                        });
                        setShowAddSalespersonModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-purple-600" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => handleDeleteSalesperson(sp.id, sp.name)}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs flex items-center gap-1.5 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Routes & Fixed TA */}
        {activeTab === 'routes' && (
          <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Master Route & Fixed Travel Allowance Table
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  Sets the default fixed TA awarded to salespeople when they select a route
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingRoute(null);
                  setRouteForm({ name: '', hq: 'Mumbai', town: '', fixedTA: 300 });
                  setShowAddRouteModal(true);
                }}
                className="py-3 px-5 bg-gradient-to-r from-purple-700 to-indigo-800 hover:from-purple-800 hover:to-indigo-900 text-white font-extrabold text-xs rounded-2xl shadow-glow-purple flex items-center gap-2 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Define New Route</span>
              </button>
            </div>

            <div className="glass-panel rounded-3xl shadow-executive overflow-hidden border border-slate-200/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-widest font-extrabold border-b border-slate-200/80">
                  <tr>
                    <th className="py-4 px-5">Route Name</th>
                    <th className="py-4 px-5">HQ City</th>
                    <th className="py-4 px-5">Town / Market</th>
                    <th className="py-4 px-5">Fixed TA Amount (₹)</th>
                    <th className="py-4 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {routes.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5 font-extrabold text-slate-900 text-sm">{r.name}</td>
                      <td className="py-4 px-5 font-bold text-slate-600">{r.hq}</td>
                      <td className="py-4 px-5 font-bold text-slate-700">{r.town}</td>
                      <td className="py-4 px-5 font-black text-amber-700 text-sm tabular-nums">
                        ₹{r.fixedTA}
                      </td>
                      <td className="py-4 px-5 text-right space-x-2">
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
                          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-purple-700"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteRoute(r.id)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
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

        {/* Tab 6: Settings */}
        {activeTab === 'settings' && (
          <div className="p-6 md:p-8 space-y-8 max-w-xl mx-auto w-full">
            <div className="glass-panel rounded-[2.5rem] p-8 shadow-executive space-y-6 border border-slate-200/80">
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Settings className="w-5 h-5 text-purple-600" />
                  <span>System Configuration</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Set master admin security credentials and monthly calculation rules
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5 text-xs">
                <div>
                  <label className="font-extrabold text-slate-800 block mb-1.5 uppercase tracking-wider text-[11px]">
                    Master Management Admin PIN
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-base font-bold outline-none focus:ring-2 focus:ring-purple-600 shadow-inner"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    Used to access this administrative control room.
                  </p>
                </div>

                <div>
                  <label className="font-extrabold text-slate-800 block mb-1.5 uppercase tracking-wider text-[11px]">
                    Standard Working Days in a Month
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="31"
                    value={workingDaysInput}
                    onChange={(e) => setWorkingDaysInput(Number(e.target.value))}
                    className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-black text-base outline-none focus:ring-2 focus:ring-purple-600 shadow-inner"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    Divisor for calculating leave salary deduction: (Base Salary ÷ Working Days × Leave Days).
                  </p>
                </div>

                {settingsSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> System parameters updated successfully!
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#120d33] hover:bg-[#1f1754] text-white font-extrabold rounded-2xl shadow-executive transition-all active:scale-95"
                >
                  Save Configuration
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Salesperson */}
      {showAddSalespersonModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-7 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                {editingSalesperson ? 'Edit Representative' : 'Onboard New Salesperson'}
              </h3>
              <button
                onClick={() => setShowAddSalespersonModal(false)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSalesperson} className="space-y-3.5 text-xs">
              <div>
                <label className="font-extrabold text-slate-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={spForm.name}
                  onChange={(e) => setSpForm({ ...spForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Kulkarni"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={spForm.phone}
                    onChange={(e) => setSpForm({ ...spForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-medium outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">4-Digit Access PIN *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={spForm.pin}
                    onChange={(e) => setSpForm({ ...spForm, pin: e.target.value })}
                    placeholder="e.g. 4444"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-mono font-black text-purple-700 outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-extrabold text-slate-700 block mb-1">Assigned HQ City *</label>
                <input
                  type="text"
                  required
                  value={spForm.hq}
                  onChange={(e) => setSpForm({ ...spForm, hq: e.target.value })}
                  placeholder="e.g. Mumbai, Pune, Nagpur"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Monthly Base (₹)</label>
                  <input
                    type="number"
                    required
                    value={spForm.baseSalary}
                    onChange={(e) => setSpForm({ ...spForm, baseSalary: Number(e.target.value) })}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-black outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Daily DA Rate (₹)</label>
                  <input
                    type="number"
                    required
                    value={spForm.dailyAllowance}
                    onChange={(e) => setSpForm({ ...spForm, dailyAllowance: Number(e.target.value) })}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-black outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddSalespersonModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 rounded-2xl text-slate-700 font-extrabold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white rounded-2xl font-extrabold shadow-glow-pink"
                >
                  {editingSalesperson ? 'Update' : 'Confirm & Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Route */}
      {showAddRouteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-7 max-w-md w-full shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                {editingRoute ? 'Edit Master Route' : 'Define Master Route & TA'}
              </h3>
              <button
                onClick={() => setShowAddRouteModal(false)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoute} className="space-y-3.5 text-xs">
              <div>
                <label className="font-extrabold text-slate-700 block mb-1">Route Path / Coverage *</label>
                <input
                  type="text"
                  required
                  value={routeForm.name}
                  onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })}
                  placeholder="e.g. Borivali → Kandivali → Malad"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">HQ City</label>
                  <input
                    type="text"
                    value={routeForm.hq}
                    onChange={(e) => setRouteForm({ ...routeForm, hq: e.target.value })}
                    placeholder="e.g. Mumbai"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-slate-700 block mb-1">Town / Market</label>
                  <input
                    type="text"
                    value={routeForm.town}
                    onChange={(e) => setRouteForm({ ...routeForm, town: e.target.value })}
                    placeholder="e.g. Malad"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-extrabold text-slate-700 block mb-1">Fixed TA Policy (₹) *</label>
                <input
                  type="number"
                  required
                  value={routeForm.fixedTA}
                  onChange={(e) => setRouteForm({ ...routeForm, fixedTA: Number(e.target.value) })}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-black outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="pt-3 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddRouteModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 rounded-2xl text-slate-700 font-extrabold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#120d33] hover:bg-[#1f1754] text-white rounded-2xl font-extrabold shadow-executive"
                >
                  {editingRoute ? 'Update Route' : 'Save Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Executive Official Salary Slip */}
      {selectedSlip && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-8 max-w-xl w-full shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto border border-slate-200">
            {/* Slip Header with Brand Logo */}
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-2xl bg-[#120d33] p-2 flex items-center justify-center">
                  <Image src="/logo.png" alt="Samar Logo" width={40} height={40} className="object-contain" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 tracking-tight">SAMAR NOTEBOOKS</h3>
                  <p className="text-[10px] text-pink-600 font-black tracking-widest uppercase">
                    More Than Best • Official Compensation Statement
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSlip(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Employee Information */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/70 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Employee Name:</span>
                <span className="font-black text-slate-900 text-sm">{selectedSlip.salesperson.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Designation / HQ:</span>
                <span className="font-bold text-slate-800">Field Sales Representative ({selectedSlip.salesperson.hq})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Payment Statement Period:</span>
                <span className="font-extrabold text-purple-800">
                  {selectedSlip.period.fromDate} to {selectedSlip.period.toDate}
                </span>
              </div>
            </div>

            {/* Attendance & Performance Grid */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="bg-purple-50 p-3 rounded-2xl border border-purple-100">
                <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider">Days Worked</span>
                <div className="font-black text-purple-900 text-lg mt-0.5 tabular-nums">
                  {selectedSlip.attendance.workingDaysCount}
                </div>
              </div>
              <div className="bg-rose-50 p-3 rounded-2xl border border-rose-100">
                <span className="text-[10px] text-rose-600 font-bold uppercase tracking-wider">Leave Days</span>
                <div className="font-black text-rose-900 text-lg mt-0.5 tabular-nums">
                  {selectedSlip.attendance.leaveDays}
                </div>
              </div>
              <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-100">
                <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Orders Generated</span>
                <div className="font-black text-emerald-900 text-lg mt-0.5 tabular-nums">
                  ₹{selectedSlip.metrics.totalOrderValue.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* Itemized Calculation Ledger */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
              <div className="bg-slate-100/80 px-4 py-2.5 font-extrabold text-slate-700 flex justify-between uppercase tracking-wider text-[10px]">
                <span>Component Description</span>
                <span>Amount (₹)</span>
              </div>
              <div className="divide-y divide-slate-100">
                <div className="px-4 py-2.5 flex justify-between text-slate-700">
                  <span>Gross Monthly Base Salary</span>
                  <span className="font-bold tabular-nums">₹{selectedSlip.salary.baseSalary.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-rose-600">
                  <span>Less: Leave Deductions ({selectedSlip.attendance.leaveDays} days × ₹{Math.round(selectedSlip.salary.baseSalary / selectedSlip.salary.workingDaysPerMonth)}/day)</span>
                  <span className="font-bold tabular-nums">- ₹{selectedSlip.salary.leaveDeduction.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between bg-slate-50 font-bold text-slate-800">
                  <span>Net Basic Remuneration</span>
                  <span className="tabular-nums">₹{selectedSlip.salary.netBaseSalary.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-emerald-700">
                  <span>Add: Route Travel Allowance (TA claimed)</span>
                  <span className="font-bold tabular-nums">+ ₹{selectedSlip.salary.totalTA.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-emerald-700">
                  <span>Add: Daily Allowance (DA earned)</span>
                  <span className="font-bold tabular-nums">+ ₹{selectedSlip.salary.totalDA.toLocaleString('en-IN')}</span>
                </div>
                <div className="px-4 py-3.5 flex justify-between bg-purple-50 font-black text-sm text-[#120d33] border-t-2 border-purple-200">
                  <span>TOTAL NET REMUNERATION PAYABLE</span>
                  <span className="text-base text-pink-600 tabular-nums">₹{selectedSlip.salary.netPayable.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Print Action */}
            <div className="pt-2 flex gap-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-3.5 bg-[#120d33] hover:bg-[#1f1754] text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-executive transition-all active:scale-95"
              >
                <Printer className="w-4 h-4 text-yellow-300" />
                <span>Print Official Pay Slip (PDF)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
