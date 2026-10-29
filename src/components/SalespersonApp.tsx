'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  DollarSign,
  History,
  LogOut,
  MapPin,
  PlusCircle,
  ShoppingBag,
  TrendingUp,
  User,
  AlertCircle,
  FileText,
  Car,
  Coffee,
  Check,
  Navigation,
  ChevronRight,
  Sparkles,
  Layers,
  ArrowUpRight,
  Percent,
} from 'lucide-react';

interface SalespersonAppProps {
  user: {
    id: string;
    name: string;
    phone: string;
    hq: string;
    baseSalary: number;
    dailyAllowance: number;
  };
  onLogout: () => void;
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

export default function SalespersonApp({ user, onLogout }: SalespersonAppProps) {
  const [activeTab, setActiveTab] = useState<'today' | 'history' | 'profile'>('today');

  // Form State
  const todayStr = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(todayStr);
  const [attendance, setAttendance] = useState<'present' | 'leave' | 'half_day'>('present');
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [customRouteName, setCustomRouteName] = useState('');
  const [town, setTown] = useState('');
  const [totalCalls, setTotalCalls] = useState<number>(15);
  const [productiveCalls, setProductiveCalls] = useState<number>(10);
  const [orderValue, setOrderValue] = useState<number>(25000);
  const [travelAllowance, setTravelAllowance] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [historyReports, setHistoryReports] = useState<DailyReport[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    fetchRoutes();
    fetchHistory();
  }, [user.id]);

  const fetchRoutes = async () => {
    try {
      const res = await fetch('/api/routes');
      const data = await res.json();
      if (data.success && data.routes) {
        setRoutes(data.routes);
        const matchingHqRoute = data.routes.find(
          (r: RouteItem) => r.hq.toLowerCase() === user.hq.toLowerCase()
        );
        if (matchingHqRoute) {
          applyRoute(matchingHqRoute);
        } else if (data.routes.length > 0) {
          applyRoute(data.routes[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load routes', err);
    }
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/reports?salespersonId=${user.id}`);
      const data = await res.json();
      if (data.success) {
        setHistoryReports(data.reports || []);
      }
    } catch (err) {
      console.error('Failed to load history', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const applyRoute = (route: RouteItem) => {
    setSelectedRouteId(route.id);
    setTown(route.town);
    setTravelAllowance(route.fixedTA);
  };

  const handleRouteChange = (routeId: string) => {
    setSelectedRouteId(routeId);
    if (routeId === 'custom') {
      setTown('');
      setTravelAllowance(0);
    } else {
      const found = routes.find((r) => r.id === routeId);
      if (found) {
        applyRoute(found);
      }
    }
  };

  const currentDA =
    attendance === 'present'
      ? user.dailyAllowance
      : attendance === 'half_day'
      ? Math.round(user.dailyAllowance / 2)
      : 0;

  const currentTA = attendance === 'leave' ? 0 : travelAllowance;
  const currentTotalDailyEarnings = currentTA + currentDA;

  const quickAddValue = (amt: number) => {
    setOrderValue((prev) => (prev || 0) + amt);
  };

  const conversionRate = totalCalls > 0 ? Math.round((productiveCalls / totalCalls) * 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      let finalRouteName = 'Leave';
      if (attendance !== 'leave') {
        if (selectedRouteId === 'custom') {
          finalRouteName = customRouteName.trim() || 'Custom Route';
        } else {
          const r = routes.find((rt) => rt.id === selectedRouteId);
          finalRouteName = r ? r.name : 'Standard Route';
        }
      }

      const payload = {
        salespersonId: user.id,
        date,
        attendance,
        hq: user.hq,
        routeId: selectedRouteId === 'custom' ? undefined : selectedRouteId,
        routeName: finalRouteName,
        town: attendance === 'leave' ? '—' : town,
        totalCalls: attendance === 'leave' ? 0 : totalCalls,
        productiveCalls: attendance === 'leave' ? 0 : productiveCalls,
        orderValue: attendance === 'leave' ? 0 : orderValue,
        travelAllowance: currentTA,
        notes,
      };

      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setShowSuccessModal(true);
        fetchHistory();
      } else {
        alert(data.message || 'Error saving report');
      }
    } catch (err) {
      alert('Failed to submit report. Please check your connection.');
    } finally {
      setSaving(false);
    }
  };

  // Month stats calculation
  const totalMonthOrders = historyReports.reduce((sum, r) => sum + (r.orderValue || 0), 0);
  const totalMonthCalls = historyReports.reduce((sum, r) => sum + (r.totalCalls || 0), 0);
  const totalMonthProductive = historyReports.reduce((sum, r) => sum + (r.productiveCalls || 0), 0);
  const totalMonthTA = historyReports.reduce((sum, r) => sum + (r.travelAllowance || 0), 0);
  const totalMonthDA = historyReports.reduce((sum, r) => sum + (r.dailyAllowance || 0), 0);

  return (
    <div className="min-h-screen ambient-light-mesh flex flex-col pb-28 text-slate-800">
      {/* Executive Floating Top App Bar */}
      <header className="sticky top-0 z-40 px-4 py-3 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)]">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#15103a] to-[#251b68] p-1.5 shadow-md flex items-center justify-center border border-white/20">
              <Image src="/logo.png" alt="Samar Logo" width={38} height={38} className="object-contain" priority />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm tracking-tight text-slate-900">
                  {user.name}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full border border-purple-200/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {user.hq}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-400">Field Representative</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Log Out"
            className="p-2.5 rounded-2xl bg-slate-100/80 hover:bg-slate-200/80 active:scale-95 text-slate-500 hover:text-slate-800 transition-all border border-slate-200/60"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-4 space-y-4">
        {/* Tab 1: Today's Entry */}
        {activeTab === 'today' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Date Pill & Header Card */}
            <div className="glass-panel rounded-3xl p-4 shadow-executive flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center border border-purple-100 font-bold">
                  <Calendar className="w-5 h-5 text-[#2d2482]" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Log Date
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {new Date(date).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                </div>
              </div>

              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="text-xs bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 px-3 py-2 rounded-2xl border border-slate-200/70 outline-none focus:ring-2 focus:ring-pink-500 transition-all cursor-pointer"
              />
            </div>

            {/* Attendance Segmented Selector */}
            <div className="glass-panel rounded-3xl p-4 shadow-executive space-y-2.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Duty Status</span>
                <span className="text-[10px] font-semibold text-slate-500">Pick One</span>
              </label>

              <div className="grid grid-cols-3 gap-2">
                {/* Present */}
                <button
                  type="button"
                  onClick={() => setAttendance('present')}
                  className={`py-3 px-2 rounded-2xl text-xs font-bold transition-all border flex flex-col items-center gap-1.5 tap-active ${
                    attendance === 'present'
                      ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-500/25 ring-2 ring-emerald-500/20'
                      : 'bg-white/80 hover:bg-slate-50 text-slate-700 border-slate-200/70'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white" />
                  <span className="tracking-tight">Full Day</span>
                </button>

                {/* Half Day */}
                <button
                  type="button"
                  onClick={() => setAttendance('half_day')}
                  className={`py-3 px-2 rounded-2xl text-xs font-bold transition-all border flex flex-col items-center gap-1.5 tap-active ${
                    attendance === 'half_day'
                      ? 'bg-gradient-to-b from-amber-500 to-amber-600 text-white border-amber-400 shadow-md shadow-amber-500/25 ring-2 ring-amber-500/20'
                      : 'bg-white/80 hover:bg-slate-50 text-slate-700 border-slate-200/70'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-white" />
                  <span className="tracking-tight">Half Day</span>
                </button>

                {/* Leave */}
                <button
                  type="button"
                  onClick={() => setAttendance('leave')}
                  className={`py-3 px-2 rounded-2xl text-xs font-bold transition-all border flex flex-col items-center gap-1.5 tap-active ${
                    attendance === 'leave'
                      ? 'bg-gradient-to-b from-rose-500 to-rose-600 text-white border-rose-400 shadow-md shadow-rose-500/25 ring-2 ring-rose-500/20'
                      : 'bg-white/80 hover:bg-slate-50 text-slate-700 border-slate-200/70'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 border border-white" />
                  <span className="tracking-tight">On Leave</span>
                </button>
              </div>
            </div>

            {/* Leave Notice Mode */}
            {attendance === 'leave' && (
              <div className="rounded-3xl p-5 bg-rose-50/90 border border-rose-200/80 shadow-executive space-y-3">
                <div className="flex items-center gap-2.5 text-rose-800 font-bold text-sm">
                  <AlertCircle className="w-5 h-5 text-rose-500" />
                  <span>Leave Entry Recorded</span>
                </div>
                <p className="text-xs text-rose-600 font-medium">
                  Marking absence for this date. Per-day salary deductions will automatically reflect on your monthly pay slip.
                </p>
                <div>
                  <label className="text-[11px] font-bold text-rose-700 block mb-1.5">
                    Leave Reason / Note:
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Family medical emergency / Personal leave"
                    className="w-full text-xs p-3.5 bg-white rounded-2xl border border-rose-200 outline-none focus:ring-2 focus:ring-rose-400 text-slate-800 font-medium"
                  />
                </div>
              </div>
            )}

            {/* Working State Inputs */}
            {attendance !== 'leave' && (
              <>
                {/* Route Selection Card */}
                <div className="glass-panel rounded-3xl p-5 shadow-executive space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                      <Compass className="w-4 h-4 text-pink-600" />
                      <span>Today's Assigned Route</span>
                    </div>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/60">
                      ⚡ Fixed TA Policy
                    </span>
                  </div>

                  <div className="relative">
                    <select
                      value={selectedRouteId}
                      onChange={(e) => handleRouteChange(e.target.value)}
                      className="w-full p-3.5 pr-10 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-pink-500 appearance-none cursor-pointer"
                    >
                      <option value="" disabled>-- Select Route --</option>
                      {routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} (Fixed TA: ₹{r.fixedTA})
                        </option>
                      ))}
                      <option value="custom">➕ Custom Route / Other Area</option>
                    </select>
                    <ChevronRight className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none rotate-90" />
                  </div>

                  {selectedRouteId === 'custom' && (
                    <input
                      type="text"
                      value={customRouteName}
                      onChange={(e) => setCustomRouteName(e.target.value)}
                      placeholder="Specify route (e.g. Borivali to Dahisar market)"
                      className="w-full p-3 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                  )}

                  {/* Route details preview pills */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="bg-slate-50/90 border border-slate-200/70 p-3 rounded-2xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Town / Area
                      </span>
                      <input
                        type="text"
                        value={town}
                        onChange={(e) => setTown(e.target.value)}
                        placeholder="e.g. Goregaon"
                        className="w-full bg-transparent text-xs font-extrabold text-slate-800 outline-none mt-0.5"
                      />
                    </div>

                    <div className="bg-amber-50/80 border border-amber-200/70 p-3 rounded-2xl">
                      <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
                        Fixed Route TA (₹)
                      </span>
                      <div className="flex items-center text-xs font-black text-amber-900 mt-0.5">
                        <span className="mr-0.5">₹</span>
                        <input
                          type="number"
                          value={travelAllowance || ''}
                          onChange={(e) => setTravelAllowance(Number(e.target.value))}
                          className="w-full bg-transparent font-black outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Field Performance: Calls & Conversion */}
                <div className="glass-panel rounded-3xl p-5 shadow-executive space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-pink-600" />
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Field Calls & Orders
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] font-black bg-pink-50 text-pink-700 px-2.5 py-0.5 rounded-full border border-pink-200/60">
                      <Percent className="w-3 h-3" />
                      <span>{conversionRate}% Conversion</span>
                    </div>
                  </div>

                  {/* Counter: Total Shops Visited */}
                  <div className="flex items-center justify-between bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/60">
                    <div>
                      <div className="text-xs font-extrabold text-slate-800">Total Shops Visited</div>
                      <div className="text-[10px] font-medium text-slate-400">Total calls attempted today</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTotalCalls(Math.max(0, totalCalls - 1))}
                        className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-extrabold text-base flex items-center justify-center border border-slate-200/80 active:scale-95 shadow-sm"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={totalCalls}
                        onChange={(e) => setTotalCalls(Math.max(0, Number(e.target.value)))}
                        className="w-14 text-center py-1 bg-white border border-slate-200/80 rounded-xl text-sm font-black text-slate-900 outline-none tabular-nums shadow-inner"
                      />
                      <button
                        type="button"
                        onClick={() => setTotalCalls(totalCalls + 1)}
                        className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-extrabold text-base flex items-center justify-center border border-slate-200/80 active:scale-95 shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Counter: Productive Shops (Placed Orders) */}
                  <div className="flex items-center justify-between bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200/60">
                    <div>
                      <div className="text-xs font-extrabold text-emerald-950">Productive Calls</div>
                      <div className="text-[10px] font-medium text-emerald-700">Shops that placed notebook orders</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setProductiveCalls(Math.max(0, productiveCalls - 1))}
                        className="w-9 h-9 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 font-extrabold text-base flex items-center justify-center border border-emerald-200 active:scale-95 shadow-sm"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max={totalCalls}
                        value={productiveCalls}
                        onChange={(e) => setProductiveCalls(Math.max(0, Number(e.target.value)))}
                        className="w-14 text-center py-1 bg-white border border-emerald-300 rounded-xl text-sm font-black text-emerald-600 outline-none tabular-nums shadow-inner"
                      />
                      <button
                        type="button"
                        onClick={() => setProductiveCalls(productiveCalls + 1)}
                        className="w-9 h-9 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 font-extrabold text-base flex items-center justify-center border border-emerald-200 active:scale-95 shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Order Value (₹) */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-slate-700">
                        Total Order Value Booked
                      </label>
                      {orderValue > 0 && (
                        <span className="text-[11px] font-bold text-pink-600">
                          ₹{orderValue.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-lg">
                        ₹
                      </span>
                      <input
                        type="number"
                        step="500"
                        min="0"
                        value={orderValue || ''}
                        onChange={(e) => setOrderValue(Number(e.target.value))}
                        placeholder="0"
                        className="w-full pl-9 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200/90 focus:border-pink-500 rounded-2xl text-lg font-black text-slate-900 outline-none tabular-nums shadow-inner"
                      />
                    </div>

                    {/* Quick Value Adder Chips */}
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[10px] font-bold text-slate-400 mr-1">Quick:</span>
                      {[5000, 10000, 25000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => quickAddValue(amt)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-pink-50 hover:text-pink-600 text-[10px] font-bold text-slate-600 rounded-lg border border-slate-200/70 transition-all active:scale-95"
                        >
                          +₹{amt / 1000}k
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Field Remarks */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Distributor Notes / Feedback (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Delivered sample books, distributor requested 50 extra cartons"
                      className="w-full p-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </div>

                {/* Executive Allowance Card (Metallic Dark Aesthetic) */}
                <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#120d33] via-[#1f1754] to-[#120d33] p-5 text-white shadow-2xl border border-white/10">
                  <div className="absolute top-0 right-0 w-44 h-44 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-300" />
                      <span className="text-xs font-bold uppercase tracking-widest text-purple-200">
                        Daily Compensation
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">
                      Auto-Calculated
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                    <div className="bg-white/[0.06] p-3 rounded-2xl border border-white/[0.08]">
                      <span className="text-[10px] text-purple-200 font-semibold flex items-center gap-1">
                        <Car className="w-3.5 h-3.5 text-yellow-300" /> Fixed Route TA
                      </span>
                      <span className="text-lg font-black text-white block mt-1 tabular-nums">
                        ₹{currentTA}
                      </span>
                    </div>

                    <div className="bg-white/[0.06] p-3 rounded-2xl border border-white/[0.08]">
                      <span className="text-[10px] text-purple-200 font-semibold flex items-center gap-1">
                        <Coffee className="w-3.5 h-3.5 text-pink-300" /> Daily DA
                      </span>
                      <span className="text-lg font-black text-white block mt-1 tabular-nums">
                        ₹{currentDA}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                    <span className="text-purple-200 font-medium">Combined Day Earnings:</span>
                    <span className="text-xl font-black text-yellow-300 tabular-nums">
                      ₹{currentTotalDailyEarnings}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Glowing Action Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white font-extrabold text-sm shadow-glow-pink flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {saving ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Submitting Record...</span>
                </div>
              ) : (
                <>
                  <Check className="w-5 h-5 stroke-[2.5]" />
                  <span>Submit Today's Entry</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 2: My History */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {/* Executive Summary Card */}
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#120d33] via-[#241961] to-[#160f42] p-6 text-white shadow-2xl border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-purple-200">
                  Performance Ledger
                </span>
                <span className="text-[10px] font-bold text-yellow-300 bg-yellow-400/20 px-2.5 py-0.5 rounded-full border border-yellow-400/30">
                  Current Month
                </span>
              </div>

              <div className="text-3xl font-black text-white tracking-tight mb-4 tabular-nums">
                ₹{totalMonthOrders.toLocaleString('en-IN')}
                <span className="text-xs text-purple-300 font-normal ml-2">Total Orders</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="bg-white/[0.07] backdrop-blur-md rounded-2xl p-2.5 border border-white/10">
                  <div className="text-[10px] text-purple-200 font-semibold">Shops Visited</div>
                  <div className="text-base font-extrabold text-white mt-0.5 tabular-nums">{totalMonthCalls}</div>
                </div>

                <div className="bg-white/[0.07] backdrop-blur-md rounded-2xl p-2.5 border border-white/10">
                  <div className="text-[10px] text-purple-200 font-semibold">Orders Placed</div>
                  <div className="text-base font-extrabold text-emerald-300 mt-0.5 tabular-nums">{totalMonthProductive}</div>
                </div>

                <div className="bg-white/[0.07] backdrop-blur-md rounded-2xl p-2.5 border border-white/10">
                  <div className="text-[10px] text-purple-200 font-semibold">Total TA+DA</div>
                  <div className="text-base font-extrabold text-yellow-300 mt-0.5 tabular-nums">₹{totalMonthTA + totalMonthDA}</div>
                </div>
              </div>
            </div>

            {/* Daily History Entries */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Activity Timeline
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  {historyReports.length} Recorded Days
                </span>
              </div>

              {loadingHistory ? (
                <div className="text-center py-10 text-xs text-slate-400 font-medium">
                  Refreshing timeline...
                </div>
              ) : historyReports.length === 0 ? (
                <div className="glass-panel rounded-3xl p-8 text-center text-slate-400 text-xs">
                  No previous records found. Submit your first daily report above!
                </div>
              ) : (
                historyReports.map((report) => (
                  <div
                    key={report.id}
                    className="glass-panel rounded-3xl p-4 shadow-executive border border-slate-200/80 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            report.attendance === 'present'
                              ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                              : report.attendance === 'half_day'
                              ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                              : 'bg-rose-500'
                          }`}
                        />
                        <span className="text-xs font-extrabold text-slate-900">
                          {new Date(report.date).toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            report.attendance === 'present'
                              ? 'bg-emerald-50 text-emerald-700'
                              : report.attendance === 'half_day'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {report.attendance === 'present'
                            ? 'Full Day'
                            : report.attendance === 'half_day'
                            ? 'Half Day'
                            : 'Leave'}
                        </span>
                      </div>

                      <div className="text-sm font-black text-slate-900 tabular-nums">
                        {report.orderValue > 0 ? `₹${report.orderValue.toLocaleString('en-IN')}` : '—'}
                      </div>
                    </div>

                    {report.attendance !== 'leave' ? (
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-slate-500">
                          <span className="truncate max-w-[200px]">📍 {report.routeName}</span>
                          <span className="font-semibold text-slate-700">{report.town}</span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2 rounded-xl font-medium text-slate-600">
                          <span>
                            Shops: <b>{report.totalCalls}</b> • Orders: <b className="text-emerald-700">{report.productiveCalls}</b>
                          </span>
                          <span className="font-bold text-slate-800">
                            TA: ₹{report.travelAllowance} • DA: ₹{report.dailyAllowance}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-rose-500 italic bg-rose-50/60 p-2 rounded-xl">
                        {report.notes ? `Reason: ${report.notes}` : 'Leave taken'}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Profile */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="glass-panel rounded-3xl p-6 text-center shadow-executive space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#1f1754] to-pink-600 text-white flex items-center justify-center mx-auto text-xl font-black shadow-glow-purple">
                {user.name.charAt(0)}
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">{user.name}</h2>
                <p className="text-xs text-slate-400 font-medium">Samar Notebooks Field Representative</p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200/60">
                <MapPin className="w-3.5 h-3.5" />
                <span>Base HQ: {user.hq}</span>
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5 shadow-executive space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Official Compensation Structure
              </h3>

              <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                <span className="text-slate-600 font-medium">Fixed Monthly Base Salary</span>
                <span className="font-extrabold text-slate-900 tabular-nums">
                  ₹{user.baseSalary.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                <span className="text-slate-600 font-medium">Personal Daily Allowance (DA)</span>
                <span className="font-extrabold text-pink-600 tabular-nums">
                  ₹{user.dailyAllowance} / day
                </span>
              </div>

              <div className="flex items-center justify-between py-2 text-xs">
                <span className="text-slate-600 font-medium">Travel Allowance (TA)</span>
                <span className="font-extrabold text-purple-700">
                  Fixed Per Route Policy
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modern Pop-up Confirmation Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-7 max-w-xs w-full text-center shadow-2xl space-y-4 animate-scaleUp">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Entry Saved!</h3>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Your calls, orders, and TA/DA expenses have been verified and added to the company dashboard.
              </p>
            </div>
            <button
              onClick={() => {
                setShowSuccessModal(false);
                setActiveTab('history');
              }}
              className="w-full py-3.5 bg-[#15103a] hover:bg-[#251b68] text-white text-xs font-extrabold rounded-2xl shadow-executive transition-all active:scale-95"
            >
              View in My History
            </button>
          </div>
        </div>
      )}

      {/* Floating Glass Dock Bottom Navigation */}
      <nav className="fixed bottom-4 left-4 right-4 max-w-md mx-auto z-40">
        <div className="glass-panel-dark rounded-3xl p-2 shadow-2xl border border-white/20 flex items-center justify-around">
          <button
            onClick={() => setActiveTab('today')}
            className={`flex items-center gap-2 py-2.5 px-4 rounded-2xl transition-all ${
              activeTab === 'today'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white font-extrabold shadow-glow-pink'
                : 'text-purple-200/70 hover:text-white'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span className="text-xs">Today's Log</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 py-2.5 px-4 rounded-2xl transition-all ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white font-extrabold shadow-glow-pink'
                : 'text-purple-200/70 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span className="text-xs">History</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 py-2.5 px-4 rounded-2xl transition-all ${
              activeTab === 'profile'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white font-extrabold shadow-glow-pink'
                : 'text-purple-200/70 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span className="text-xs">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
