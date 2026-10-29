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

  // Date filters for reporting
  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date().toISOString().slice(0, 7) + '-01';
  const [fromDate, setFromDate] = useState(firstDayOfMonth);
  const [toDate, setToDate] = useState(todayStr);

  // Data states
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

  // Add or Edit Salesperson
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

  // Delete Salesperson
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

  // Add or Edit Route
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

  // Delete Route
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

  // Save Settings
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

  // Overview metrics
  const todayTotalOrders = todayReports.reduce((s, r) => s + (r.orderValue || 0), 0);
  const todayTotalCalls = todayReports.reduce((s, r) => s + (r.totalCalls || 0), 0);
  const todayTotalProductive = todayReports.reduce((s, r) => s + (r.productiveCalls || 0), 0);
  const presentCount = todayReports.filter((r) => r.attendance === 'present').length;
  const leaveCount = todayReports.filter((r) => r.attendance === 'leave').length;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row text-slate-800">
      {/* Sidebar for Desktop / Nav for Mobile */}
      <aside className="w-full md:w-64 bg-[#1f185c] text-white flex-shrink-0 flex flex-col justify-between border-r border-indigo-950 shadow-xl">
        <div>
          {/* Brand Logo & Title */}
          <div className="p-6 border-b border-white/10 flex items-center gap-3">
            <div className="relative w-12 h-12 bg-white rounded-2xl p-1.5 shadow-md flex items-center justify-center">
              <Image src="/logo.png" alt="Samar Logo" width={42} height={42} className="object-contain" />
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-white">SAMAR</h1>
              <span className="text-[10px] text-yellow-300 font-semibold tracking-wider uppercase block">
                Management HQ
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'overview'
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                  : 'text-purple-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Today's Overview</span>
            </button>

            <button
              onClick={() => setActiveTab('performance')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'performance'
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                  : 'text-purple-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Performance Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab('salary')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'salary'
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                  : 'text-purple-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              <span>Salary Calculator</span>
            </button>

            <button
              onClick={() => setActiveTab('team')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'team'
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                  : 'text-purple-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Manage Salesmen ({salespeople.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('routes')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'routes'
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                  : 'text-purple-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Routes & Fixed TA</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'settings'
                  ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                  : 'text-purple-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>System Settings</span>
            </button>
          </nav>
        </div>

        {/* Footer with Logout */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 active:bg-rose-600 text-xs font-medium text-purple-200 hover:text-white transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit Dashboard</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm sticky top-0 z-20">
          <div>
            <h2 className="text-lg font-bold text-slate-800 capitalize">
              {activeTab === 'overview' && "Today's Field Activity"}
              {activeTab === 'performance' && 'Salesperson Performance & ROI'}
              {activeTab === 'salary' && 'Salary & Expense Settlement'}
              {activeTab === 'team' && 'Sales Team Directory'}
              {activeTab === 'routes' && 'Route & Travel Allowance Master'}
              {activeTab === 'settings' && 'App Configuration'}
            </h2>
            <p className="text-xs text-slate-400">
              Samar Notebooks Distribution & Field Monitoring System
            </p>
          </div>

          {/* Quick Date Indicator */}
          <div className="flex items-center gap-2">
            <span className="text-xs bg-purple-50 text-purple-700 font-semibold px-3 py-1.5 rounded-xl border border-purple-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Today: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            <button
              onClick={fetchInitialData}
              title="Refresh Data"
              className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Tab 1: Today's Overview */}
        {activeTab === 'overview' && (
          <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Today's Orders
                  </span>
                  <span className="text-2xl font-black text-slate-900 mt-1 block">
                    ₹{todayTotalOrders.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] text-emerald-600 font-medium">Booked today</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Shops Visited
                  </span>
                  <span className="text-2xl font-black text-slate-900 mt-1 block">
                    {todayTotalCalls}
                  </span>
                  <span className="text-[11px] text-purple-600 font-medium">Total visits made</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Briefcase className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Orders Converted
                  </span>
                  <span className="text-2xl font-black text-slate-900 mt-1 block">
                    {todayTotalProductive}
                  </span>
                  <span className="text-[11px] text-pink-600 font-medium">
                    {todayTotalCalls > 0 ? `${Math.round((todayTotalProductive / todayTotalCalls) * 100)}% conversion` : '—'}
                  </span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Field Attendance
                  </span>
                  <span className="text-2xl font-black text-slate-900 mt-1 block">
                    {presentCount} / {salespeople.length}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {leaveCount} on leave today
                  </span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Live Salespeople Status Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-purple-600" /> Today's Salesmen Roster
                </h3>
                <span className="text-xs text-slate-500">Live Status & Submissions</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {salespeople.map((sp) => {
                  const rep = todayReports.find((r) => r.salespersonId === sp.id);

                  return (
                    <div
                      key={sp.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-purple-300 transition-all space-y-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                            {sp.name}
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                              {sp.hq}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">📞 {sp.phone || 'No phone'}</div>
                        </div>

                        {rep ? (
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                              rep.attendance === 'present'
                                ? 'bg-emerald-100 text-emerald-800'
                                : rep.attendance === 'half_day'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {rep.attendance === 'present' ? '🟢 Working' : rep.attendance === 'half_day' ? '🟡 Half Day' : '🔴 On Leave'}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
                            ⏳ Not reported yet
                          </span>
                        )}
                      </div>

                      {rep ? (
                        rep.attendance !== 'leave' ? (
                          <div className="bg-slate-50 rounded-xl p-3 space-y-2 text-xs">
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Route:</span>
                              <span className="font-semibold text-slate-800 text-right">{rep.routeName}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Town:</span>
                              <span className="font-semibold text-slate-800">{rep.town}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span className="text-slate-400">Shops (Visited / Orders):</span>
                              <span className="font-bold text-slate-800">
                                {rep.totalCalls} / <span className="text-emerald-600">{rep.productiveCalls}</span>
                              </span>
                            </div>
                            <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                              <span className="text-slate-400">Today's Order Value:</span>
                              <span className="font-extrabold text-pink-600 text-sm">
                                ₹{rep.orderValue.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                              <span>TA: ₹{rep.travelAllowance}</span>
                              <span>DA: ₹{rep.dailyAllowance}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 text-xs text-rose-700">
                            <b>On Leave:</b> {rep.notes || 'Informed office'}
                          </div>
                        )
                      ) : (
                        <div className="bg-slate-50 rounded-xl p-4 text-center text-xs text-slate-400">
                          Waiting for today's end-of-day report submission.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Performance Analytics */}
        {activeTab === 'performance' && (
          <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
            {/* Date Filter Toolbar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-purple-600" /> Reporting Date Range:
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl font-semibold text-slate-700"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl font-semibold text-slate-700"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  onClick={() => {
                    setFromDate(firstDayOfMonth);
                    setToDate(todayStr);
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-medium rounded-xl text-slate-600"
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
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-medium rounded-xl text-slate-600"
                >
                  Last 7 Days
                </button>
              </div>
            </div>

            {/* Performance Ranking Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Salesperson Value vs. Cost Analysis
                  </h3>
                  <p className="text-xs text-slate-400">
                    See whether each salesperson generates enough value to retain or costs money
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4">Salesperson</th>
                      <th className="py-3.5 px-4">HQ City</th>
                      <th className="py-3.5 px-4">Days Worked</th>
                      <th className="py-3.5 px-4">Leave</th>
                      <th className="py-3.5 px-4">Total Calls</th>
                      <th className="py-3.5 px-4">Productive</th>
                      <th className="py-3.5 px-4">Conversion Rate</th>
                      <th className="py-3.5 px-4">Total Orders Booked</th>
                      <th className="py-3.5 px-4">Est. Cost (Salary+TA+DA)</th>
                      <th className="py-3.5 px-4">Value Multiplier (ROI)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salaryData.map((item) => (
                      <tr key={item.salesperson.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {item.salesperson.name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {item.salesperson.hq}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-600">
                          {item.attendance.workingDaysCount} days
                        </td>
                        <td className="py-3.5 px-4 text-rose-500 font-semibold">
                          {item.attendance.leaveDays} days
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {item.metrics.totalCalls}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {item.metrics.productiveCalls}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                            {item.metrics.productivityRate}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-pink-600 text-sm">
                          ₹{item.metrics.totalOrderValue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 font-semibold">
                          ₹{item.salary.netPayable.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`font-black text-xs px-2.5 py-1 rounded-full ${
                              item.metrics.costToValueRatio >= 10
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.metrics.costToValueRatio >= 5
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.metrics.costToValueRatio}x Return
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

        {/* Tab 3: Salary Calculator & Slips */}
        {activeTab === 'salary' && (
          <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
            {/* Filter */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-bold text-slate-700">Salary Calculation Period:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl font-semibold"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl font-semibold"
                />
              </div>

              <div className="text-xs text-slate-500">
                Formula: <b>(Base Salary - Leave Deductions) + Total TA + Total DA</b>
              </div>
            </div>

            {/* Salary Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {salaryData.map((item) => (
                <div
                  key={item.salesperson.id}
                  className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
                >
                  <div>
                    <div className="flex items-center justify-between border-b pb-4">
                      <div>
                        <h4 className="font-bold text-base text-slate-900">{item.salesperson.name}</h4>
                        <span className="text-xs text-slate-400">HQ: {item.salesperson.hq}</span>
                      </div>
                      <span className="text-xs font-semibold bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full border border-purple-200">
                        {item.attendance.workingDaysCount} Days Worked
                      </span>
                    </div>

                    {/* Breakdown */}
                    <div className="mt-4 space-y-2.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Base Monthly Salary:</span>
                        <span className="font-semibold text-slate-800">
                          ₹{item.salary.baseSalary.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between text-rose-600">
                        <span>Leave Deductions ({item.attendance.leaveDays} days):</span>
                        <span className="font-semibold">- ₹{item.salary.leaveDeduction.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="flex justify-between text-slate-500 text-[11px] pl-2 border-l-2 border-slate-200">
                        <span>Net Base Salary:</span>
                        <span>₹{item.salary.netBaseSalary.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="flex justify-between text-emerald-700 pt-1">
                        <span>+ Travel Allowance (TA claimed):</span>
                        <span className="font-semibold">+ ₹{item.salary.totalTA.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="flex justify-between text-emerald-700">
                        <span>+ Daily Allowance (DA earned):</span>
                        <span className="font-semibold">+ ₹{item.salary.totalDA.toLocaleString('en-IN')}</span>
                      </div>

                      {/* Grand Net Total */}
                      <div className="pt-3 border-t-2 border-dashed border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Total Net Payable
                          </div>
                          <div className="text-2xl font-black text-[#2d2482]">
                            ₹{item.salary.netPayable.toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedSlip(item)}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4 text-purple-600" />
                    <span>View & Print Salary Slip</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Manage Salesmen */}
        {activeTab === 'team' && (
          <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800">Samar Field Sales Team</h3>
                <p className="text-xs text-slate-400">
                  Easily add, modify, or remove sales representatives
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingSalesperson(null);
                  setSpForm({ name: '', phone: '', pin: '', hq: 'Mumbai', baseSalary: 15000, dailyAllowance: 300 });
                  setShowAddSalespersonModal(true);
                }}
                className="py-2.5 px-4 bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Add Salesperson</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {salespeople.map((sp) => (
                <div
                  key={sp.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{sp.name}</h4>
                      <p className="text-xs text-slate-400">HQ: {sp.hq}</p>
                    </div>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                      Active
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Phone:</span>
                      <span className="font-medium text-slate-800">{sp.phone || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Login PIN:</span>
                      <span className="font-mono font-bold text-purple-700 bg-purple-100 px-1.5 rounded">
                        {sp.pin}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Monthly Base Salary:</span>
                      <span className="font-bold text-slate-900">₹{sp.baseSalary.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Daily Allowance (DA):</span>
                      <span className="font-bold text-pink-600">₹{sp.dailyAllowance} / day</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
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
                      className="p-2 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg text-xs flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>

                    <button
                      onClick={() => handleDeleteSalesperson(sp.id, sp.name)}
                      className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Routes & Fixed TA */}
        {activeTab === 'routes' && (
          <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800">Master Route Directory</h3>
                <p className="text-xs text-slate-400">
                  Configure routes with fixed Travel Allowance (TA) amounts for each town
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingRoute(null);
                  setRouteForm({ name: '', hq: 'Mumbai', town: '', fixedTA: 300 });
                  setShowAddRouteModal(true);
                }}
                className="py-2.5 px-4 bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add New Route</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Route Name / Coverage</th>
                    <th className="py-3 px-4">HQ City</th>
                    <th className="py-3 px-4">Town / Key Area</th>
                    <th className="py-3 px-4">Fixed TA Amount (₹)</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {routes.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{r.name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{r.hq}</td>
                      <td className="py-3.5 px-4 text-slate-600">{r.town}</td>
                      <td className="py-3.5 px-4 font-extrabold text-emerald-600 text-sm">
                        ₹{r.fixedTA}
                      </td>
                      <td className="py-3.5 px-4 text-right">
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
                          className="p-1.5 text-slate-500 hover:text-purple-600 rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteRoute(r.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg ml-1"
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
          <div className="p-6 space-y-6 max-w-xl mx-auto w-full">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-600" /> System Settings
              </h3>

              <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Management Dashboard Admin PIN
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    This PIN grants full access to view salaries and add/remove salespeople.
                  </p>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Standard Working Days in a Month
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="31"
                    value={workingDaysInput}
                    onChange={(e) => setWorkingDaysInput(Number(e.target.value))}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Used to calculate per-day leave salary deductions: (Base ÷ Working Days × Leave Days).
                  </p>
                </div>

                {settingsSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Settings updated successfully!
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-[#2d2482] hover:bg-purple-900 text-white font-bold rounded-xl shadow-md transition-all active:scale-95"
                >
                  Save Settings
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Salesperson */}
      {showAddSalespersonModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-800">
                {editingSalesperson ? 'Edit Salesperson Details' : 'Add New Salesperson'}
              </h3>
              <button
                onClick={() => setShowAddSalespersonModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSalesperson} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={spForm.name}
                  onChange={(e) => setSpForm({ ...spForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Kulkarni"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={spForm.phone}
                    onChange={(e) => setSpForm({ ...spForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">4-Digit PIN *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={spForm.pin}
                    onChange={(e) => setSpForm({ ...spForm, pin: e.target.value })}
                    placeholder="e.g. 4444"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">HQ City *</label>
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
                  <label className="font-semibold text-slate-700 block mb-1">Monthly Base (₹)</label>
                  <input
                    type="number"
                    required
                    value={spForm.baseSalary}
                    onChange={(e) => setSpForm({ ...spForm, baseSalary: Number(e.target.value) })}
                    placeholder="15000"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Daily DA (₹/day)</label>
                  <input
                    type="number"
                    required
                    value={spForm.dailyAllowance}
                    onChange={(e) => setSpForm({ ...spForm, dailyAllowance: Number(e.target.value) })}
                    placeholder="300"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSalespersonModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-bold shadow-md"
                >
                  {editingSalesperson ? 'Update' : 'Save Salesperson'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Route */}
      {showAddRouteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-800">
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
                <label className="font-semibold text-slate-700 block mb-1">Route Name *</label>
                <input
                  type="text"
                  required
                  value={routeForm.name}
                  onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })}
                  placeholder="e.g. Borivali → Kandivali → Malad"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">HQ City</label>
                  <input
                    type="text"
                    value={routeForm.hq}
                    onChange={(e) => setRouteForm({ ...routeForm, hq: e.target.value })}
                    placeholder="e.g. Mumbai"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Town / Key Area</label>
                  <input
                    type="text"
                    value={routeForm.town}
                    onChange={(e) => setRouteForm({ ...routeForm, town: e.target.value })}
                    placeholder="e.g. Malad"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Fixed TA Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={routeForm.fixedTA}
                  onChange={(e) => setRouteForm({ ...routeForm, fixedTA: Number(e.target.value) })}
                  placeholder="e.g. 350"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none"
                />
              </div>

              <div className="pt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRouteModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold shadow-md"
                >
                  {editingRoute ? 'Update' : 'Save Route'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Printable Salary Slip */}
      {selectedSlip && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Image src="/logo.png" alt="Samar Logo" width={36} height={36} className="object-contain" />
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">SAMAR NOTEBOOKS</h3>
                  <p className="text-[10px] text-pink-600 font-bold uppercase">More Than Best • Salary Slip</p>
                </div>
              </div>
              <button onClick={() => setSelectedSlip(null)} className="p-1 rounded-full text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Slip Meta */}
            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Employee Name:</span>
                <span className="font-bold text-slate-900">{selectedSlip.salesperson.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">HQ City:</span>
                <span className="font-medium text-slate-800">{selectedSlip.salesperson.hq}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Pay Period:</span>
                <span className="font-semibold text-purple-700">
                  {selectedSlip.period.fromDate} to {selectedSlip.period.toDate}
                </span>
              </div>
            </div>

            {/* Attendance & Days Summary */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-purple-50 p-2 rounded-xl">
                <span className="text-[10px] text-purple-600 font-semibold">Days Worked</span>
                <div className="font-bold text-purple-900 mt-0.5">{selectedSlip.attendance.workingDaysCount}</div>
              </div>
              <div className="bg-rose-50 p-2 rounded-xl">
                <span className="text-[10px] text-rose-600 font-semibold">Leave Days</span>
                <div className="font-bold text-rose-900 mt-0.5">{selectedSlip.attendance.leaveDays}</div>
              </div>
              <div className="bg-emerald-50 p-2 rounded-xl">
                <span className="text-[10px] text-emerald-600 font-semibold">Orders Collected</span>
                <div className="font-bold text-emerald-900 mt-0.5">
                  ₹{selectedSlip.metrics.totalOrderValue.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* Calculation Table */}
            <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 font-bold text-slate-700">
                <tr>
                  <th className="py-2 px-3 text-left">Component</th>
                  <th className="py-2 px-3 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 px-3 text-slate-700">Monthly Base Salary</td>
                  <td className="py-2 px-3 text-right font-medium">₹{selectedSlip.salary.baseSalary.toLocaleString('en-IN')}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-rose-600">Less: Leave Deductions ({selectedSlip.attendance.leaveDays} days)</td>
                  <td className="py-2 px-3 text-right font-medium text-rose-600">- ₹{selectedSlip.salary.leaveDeduction.toLocaleString('en-IN')}</td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="py-2 px-3 text-slate-800">Net Basic Pay</td>
                  <td className="py-2 px-3 text-right">₹{selectedSlip.salary.netBaseSalary.toLocaleString('en-IN')}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-emerald-700">Add: Travel Allowance (TA claimed)</td>
                  <td className="py-2 px-3 text-right font-medium text-emerald-700">+ ₹{selectedSlip.salary.totalTA.toLocaleString('en-IN')}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-emerald-700">Add: Daily Allowance (DA earned)</td>
                  <td className="py-2 px-3 text-right font-medium text-emerald-700">+ ₹{selectedSlip.salary.totalDA.toLocaleString('en-IN')}</td>
                </tr>
                <tr className="bg-purple-50 font-black text-sm text-[#2d2482]">
                  <td className="py-2.5 px-3">NET SALARY PAYABLE</td>
                  <td className="py-2.5 px-3 text-right">₹{selectedSlip.salary.netPayable.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>

            <div className="pt-3 flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-[#2d2482] hover:bg-purple-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
