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
  ChevronRight,
  Sparkles,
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

  const totalMonthOrders = historyReports.reduce((sum, r) => sum + (r.orderValue || 0), 0);
  const totalMonthCalls = historyReports.reduce((sum, r) => sum + (r.totalCalls || 0), 0);
  const totalMonthProductive = historyReports.reduce((sum, r) => sum + (r.productiveCalls || 0), 0);
  const totalMonthTA = historyReports.reduce((sum, r) => sum + (r.travelAllowance || 0), 0);
  const totalMonthDA = historyReports.reduce((sum, r) => sum + (r.dailyAllowance || 0), 0);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col pb-24 text-slate-800">
      {/* Clean Solid Top App Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center">
              <Image src="/logo.png" alt="Samar Logo" width={32} height={25} className="object-contain" priority />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-slate-900">
                  {user.name}
                </span>
                <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-100">
                  {user.hq}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">Field Representative</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Log Out"
            className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-all border border-slate-200"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-4 space-y-4">
        {/* Tab 1: Today's Entry */}
        {activeTab === 'today' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Date Card */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Report Date
                  </div>
                  <div className="text-sm font-bold text-slate-800">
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
                className="text-xs bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 px-3 py-1.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-slate-400"
              />
            </div>

            {/* Attendance Segmented Selector with Pastel Tones */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Today's Duty Status
              </label>

              <div className="grid grid-cols-3 gap-2">
                {/* Present: Pastel Sage */}
                <button
                  type="button"
                  onClick={() => setAttendance('present')}
                  className={`py-3 px-2 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 ${
                    attendance === 'present'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-200'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>Full Day</span>
                </button>

                {/* Half Day: Pastel Butter */}
                <button
                  type="button"
                  onClick={() => setAttendance('half_day')}
                  className={`py-3 px-2 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 ${
                    attendance === 'half_day'
                      ? 'bg-amber-50 text-amber-800 border-amber-300 ring-2 ring-amber-200'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span>Half Day</span>
                </button>

                {/* Leave: Pastel Rose */}
                <button
                  type="button"
                  onClick={() => setAttendance('leave')}
                  className={`py-3 px-2 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 ${
                    attendance === 'leave'
                      ? 'bg-rose-50 text-rose-800 border-rose-300 ring-2 ring-rose-200'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span>On Leave</span>
                </button>
              </div>
            </div>

            {/* Leave Notice Mode */}
            {attendance === 'leave' && (
              <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Leave Recorded</span>
                </div>
                <p className="text-xs text-rose-700">
                  Marking absence for today. Pro-rata salary deductions will automatically apply on your monthly payroll.
                </p>
                <div className="pt-1">
                  <label className="text-[10px] font-bold text-rose-800 uppercase block mb-1">
                    Leave Reason (Optional):
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Family medical emergency"
                    className="w-full text-xs p-3 bg-white rounded-xl border border-rose-200 outline-none text-slate-800"
                  />
                </div>
              </div>
            )}

            {/* Working State Inputs */}
            {attendance !== 'leave' && (
              <>
                {/* Route Selection Card */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-indigo-600" /> Today's Assigned Route
                    </span>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      Fixed TA
                    </span>
                  </div>

                  <select
                    value={selectedRouteId}
                    onChange={(e) => handleRouteChange(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-slate-400"
                  >
                    <option value="" disabled>-- Select Route --</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} (Fixed TA: ₹{r.fixedTA})
                      </option>
                    ))}
                    <option value="custom">➕ Custom Route / Other Area</option>
                  </select>

                  {selectedRouteId === 'custom' && (
                    <input
                      type="text"
                      value={customRouteName}
                      onChange={(e) => setCustomRouteName(e.target.value)}
                      placeholder="Specify route (e.g. Borivali to Dahisar)"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Town / Area
                      </span>
                      <input
                        type="text"
                        value={town}
                        onChange={(e) => setTown(e.target.value)}
                        placeholder="e.g. Goregaon"
                        className="w-full bg-transparent text-xs font-bold text-slate-800 outline-none mt-0.5"
                      />
                    </div>

                    <div className="bg-amber-50/60 p-2.5 rounded-xl border border-amber-200">
                      <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                        Fixed Route TA (₹)
                      </span>
                      <div className="flex items-center text-xs font-bold text-amber-900 mt-0.5">
                        <span className="mr-0.5">₹</span>
                        <input
                          type="number"
                          value={travelAllowance || ''}
                          onChange={(e) => setTravelAllowance(Number(e.target.value))}
                          className="w-full bg-transparent font-bold outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Field Performance: Calls & Conversion */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-slate-600" /> Daily Calls & Orders
                    </span>
                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                      {conversionRate}% Conversion
                    </span>
                  </div>

                  {/* Counter: Total Shops Visited */}
                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Total Shops Visited</div>
                      <div className="text-[10px] text-slate-400">Total calls attempted today</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTotalCalls(Math.max(0, totalCalls - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={totalCalls}
                        onChange={(e) => setTotalCalls(Math.max(0, Number(e.target.value)))}
                        className="w-12 text-center py-1 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => setTotalCalls(totalCalls + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Counter: Productive Shops */}
                  <div className="flex items-center justify-between bg-emerald-50/50 p-3 rounded-xl border border-emerald-200">
                    <div>
                      <div className="text-xs font-bold text-emerald-900">Productive Calls</div>
                      <div className="text-[10px] text-emerald-700">Shops that placed notebook orders</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setProductiveCalls(Math.max(0, productiveCalls - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max={totalCalls}
                        value={productiveCalls}
                        onChange={(e) => setProductiveCalls(Math.max(0, Number(e.target.value)))}
                        className="w-12 text-center py-1 bg-white border border-emerald-200 rounded-lg text-sm font-bold text-emerald-700 outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => setProductiveCalls(productiveCalls + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Order Value (₹) */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        Total Order Value Booked
                      </label>
                      {orderValue > 0 && (
                        <span className="text-[11px] font-bold text-emerald-700">
                          ₹{orderValue.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                        ₹
                      </span>
                      <input
                        type="number"
                        step="500"
                        min="0"
                        value={orderValue || ''}
                        onChange={(e) => setOrderValue(Number(e.target.value))}
                        placeholder="0"
                        className="w-full pl-8 pr-3 py-3 bg-slate-50 border border-slate-200 focus:border-slate-400 rounded-xl text-base font-bold text-slate-900 outline-none tabular-nums"
                      />
                    </div>

                    {/* Quick Add Chips */}
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[10px] font-bold text-slate-400 mr-1">Quick:</span>
                      {[5000, 10000, 25000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => quickAddValue(amt)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 rounded-md border border-slate-200 transition-all"
                        >
                          +₹{amt / 1000}k
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Remarks */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Distributor Notes / Remarks (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Delivered samples, requested expedited delivery"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* Solid Daily Allowance Summary Card (Clean Stone/Slate with Pastel Accents) */}
                <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-amber-400" /> Daily Compensation
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800">
                      Calculated
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <Car className="w-3 h-3 text-amber-400" /> Fixed Route TA
                      </span>
                      <span className="text-base font-bold text-white block mt-0.5 tabular-nums">
                        ₹{currentTA}
                      </span>
                    </div>

                    <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <Coffee className="w-3 h-3 text-pink-300" /> Daily DA
                      </span>
                      <span className="text-base font-bold text-white block mt-0.5 tabular-nums">
                        ₹{currentDA}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-xs">
                    <span className="text-slate-400">Combined Day Earnings:</span>
                    <span className="text-base font-bold text-amber-400 tabular-nums">
                      ₹{currentTotalDailyEarnings}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Solid Submit Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              {saving ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Submitting...</span>
                </div>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Submit Today's Entry</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 2: My History */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {/* Monthly Summary Ledger */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Monthly Total
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  Current Month
                </span>
              </div>

              <div className="text-2xl font-black text-slate-900 tabular-nums">
                ₹{totalMonthOrders.toLocaleString('en-IN')}
                <span className="text-xs text-slate-400 font-normal ml-2">Booked Orders</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                  <div className="text-[10px] text-slate-400 font-semibold">Shops Visited</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5 tabular-nums">{totalMonthCalls}</div>
                </div>

                <div className="bg-emerald-50/60 rounded-xl p-2.5 border border-emerald-200">
                  <div className="text-[10px] text-emerald-700 font-semibold">Orders Placed</div>
                  <div className="text-sm font-bold text-emerald-800 mt-0.5 tabular-nums">{totalMonthProductive}</div>
                </div>

                <div className="bg-amber-50/60 rounded-xl p-2.5 border border-amber-200">
                  <div className="text-[10px] text-amber-800 font-semibold">Total TA+DA</div>
                  <div className="text-sm font-bold text-amber-900 mt-0.5 tabular-nums">₹{totalMonthTA + totalMonthDA}</div>
                </div>
              </div>
            </div>

            {/* List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Daily Reports
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {historyReports.length} Recorded
                </span>
              </div>

              {loadingHistory ? (
                <div className="text-center py-8 text-xs text-slate-400 font-medium">
                  Loading...
                </div>
              ) : historyReports.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center text-slate-400 text-xs border border-slate-200">
                  No records yet. Submit your report above!
                </div>
              ) : (
                historyReports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            report.attendance === 'present'
                              ? 'bg-emerald-500'
                              : report.attendance === 'half_day'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {new Date(report.date).toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            report.attendance === 'present'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : report.attendance === 'half_day'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {report.attendance === 'present'
                            ? 'Full Day'
                            : report.attendance === 'half_day'
                            ? 'Half Day'
                            : 'Leave'}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-900 tabular-nums">
                        {report.orderValue > 0 ? `₹${report.orderValue.toLocaleString('en-IN')}` : '—'}
                      </div>
                    </div>

                    {report.attendance !== 'leave' ? (
                      <div className="space-y-1 text-xs text-slate-600">
                        <div className="flex items-center justify-between text-slate-500">
                          <span className="truncate max-w-[200px]">{report.routeName}</span>
                          <span className="font-semibold text-slate-700">{report.town}</span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2 rounded-xl text-slate-600 border border-slate-100">
                          <span>
                            Shops: <b>{report.totalCalls}</b> • Orders: <b>{report.productiveCalls}</b>
                          </span>
                          <span className="font-bold text-slate-800">
                            TA: ₹{report.travelAllowance} • DA: ₹{report.dailyAllowance}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-rose-600 bg-rose-50 p-2 rounded-xl border border-rose-100">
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
            <div className="bg-white rounded-2xl p-6 text-center border border-slate-200 shadow-sm space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto text-lg font-bold">
                {user.name.charAt(0)}
              </div>
              <h2 className="text-base font-bold text-slate-900">{user.name}</h2>
              <p className="text-xs text-slate-400">Samar Notebooks Field Representative</p>
              <div className="inline-block mt-1 text-xs font-semibold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-md border border-indigo-100">
                HQ City: {user.hq}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Compensation Details
              </span>

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Fixed Monthly Base</span>
                <span className="font-bold text-slate-800 tabular-nums">
                  ₹{user.baseSalary.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Daily Allowance (DA)</span>
                <span className="font-bold text-slate-800 tabular-nums">
                  ₹{user.dailyAllowance} / working day
                </span>
              </div>

              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Travel Allowance (TA)</span>
                <span className="font-bold text-slate-800">
                  Fixed Per Assigned Route
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Confirmation Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-xs w-full text-center shadow-xl space-y-3">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Entry Saved!</h3>
            <p className="text-xs text-slate-500">
              Your calls, orders, and TA/DA expenses have been recorded successfully.
            </p>
            <button
              onClick={() => {
                setShowSuccessModal(false);
                setActiveTab('history');
              }}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all"
            >
              View in My History
            </button>
          </div>
        </div>
      )}

      {/* Clean Solid Bottom Dock */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 py-2 px-6 z-20 shadow-md">
        <div className="max-w-md mx-auto flex items-center justify-around">
          <button
            onClick={() => setActiveTab('today')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
              activeTab === 'today'
                ? 'text-slate-900 font-bold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            <span className="text-[10px]">Today's Entry</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
              activeTab === 'history'
                ? 'text-slate-900 font-bold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[10px]">My History</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
              activeTab === 'profile'
                ? 'text-slate-900 font-bold'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px]">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
