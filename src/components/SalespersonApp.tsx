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
  Palmtree,
} from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';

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

interface HolidayItem {
  id: string;
  date: string;
  name: string;
  type: string;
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

export default function SalespersonApp({ user, onLogout }: SalespersonAppProps) {
  const [activeTab, setActiveTab] = useState<'today' | 'history' | 'profile'>('today');

  const todayStr = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(todayStr);
  const [attendance, setAttendance] = useState<'present' | 'leave' | 'holiday'>('present');
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [detectedHoliday, setDetectedHoliday] = useState<HolidayItem | null>(null);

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
    fetchSalespersonRoutes();
    fetchHolidays();
    fetchHistory();
  }, [user.id]);

  useEffect(() => {
    checkDateHoliday(date, holidays);
  }, [date, holidays]);

  const fetchSalespersonRoutes = async () => {
    try {
      const res = await authFetch(`/api/routes?salespersonId=${user.id}`);
      const data = await res.json();
      if (data.success && data.routes) {
        setRoutes(data.routes);
        if (data.routes.length > 0) {
          applyRoute(data.routes[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load routes', err);
    }
  };

  const fetchHolidays = async () => {
    try {
      const res = await authFetch('/api/holidays');
      const data = await res.json();
      if (data.success && data.holidays) {
        setHolidays(data.holidays);
        checkDateHoliday(date, data.holidays);
      }
    } catch (err) {
      console.error('Failed to load holidays', err);
    }
  };

  const checkDateHoliday = (targetDate: string, holidayList: HolidayItem[]) => {
    const selectedObj = new Date(targetDate + 'T00:00:00');
    const isSunday = selectedObj.getDay() === 0;

    const matched = holidayList.find((h) => h.date === targetDate);
    if (isSunday) {
      setDetectedHoliday({
        id: `sunday_${targetDate}`,
        date: targetDate,
        name: 'Sunday (Weekly Off)',
        type: 'weekly_off',
      });
      setAttendance('holiday');
    } else if (matched) {
      setDetectedHoliday(matched);
      setAttendance('holiday');
    } else {
      setDetectedHoliday(null);
      if (attendance === 'holiday') {
        setAttendance('present');
      }
    }
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await authFetch(`/api/reports?salespersonId=${user.id}`);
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

  // Safe clamping handlers so Productive Calls CANNOT exceed Total Shops Visited
  const handleTotalCallsChange = (newTotal: number) => {
    const clampedTotal = Math.max(0, newTotal);
    setTotalCalls(clampedTotal);
    if (productiveCalls > clampedTotal) {
      setProductiveCalls(clampedTotal);
    }
  };

  const handleProductiveCallsChange = (newProductive: number) => {
    const clampedProductive = Math.max(0, Math.min(newProductive, totalCalls));
    setProductiveCalls(clampedProductive);
  };

  const currentDA = attendance === 'present' ? user.dailyAllowance : 0;
  const currentTA = attendance === 'present' ? travelAllowance : 0;
  const currentTotalDailyEarnings = currentTA + currentDA;

  const quickAddValue = (amt: number) => {
    setOrderValue((prev) => (prev || 0) + amt);
  };

  // Conversion rate strictly capped at 100%
  const conversionRate = totalCalls > 0 ? Math.min(100, Math.round((productiveCalls / totalCalls) * 100)) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      let finalRouteName = 'Assigned Route';
      if (attendance === 'holiday') {
        finalRouteName = detectedHoliday ? detectedHoliday.name : 'Sunday (Weekly Off)';
      } else if (attendance === 'leave') {
        finalRouteName = 'Leave';
      } else {
        if (selectedRouteId === 'custom') {
          finalRouteName = customRouteName.trim() || 'Custom Route';
        } else {
          const r = routes.find((rt) => rt.id === selectedRouteId);
          finalRouteName = r ? r.name : 'Assigned Route';
        }
      }

      // Final sanity clamp before server submission
      const validTotalCalls = attendance === 'present' ? Math.max(0, totalCalls) : 0;
      const validProductiveCalls = attendance === 'present' ? Math.min(validTotalCalls, Math.max(0, productiveCalls)) : 0;

      const payload = {
        salespersonId: user.id,
        date,
        attendance,
        hq: user.hq,
        routeId: attendance === 'present' && selectedRouteId !== 'custom' ? selectedRouteId : undefined,
        routeName: finalRouteName,
        town: attendance === 'present' ? town : '—',
        totalCalls: validTotalCalls,
        productiveCalls: validProductiveCalls,
        orderValue: attendance === 'present' ? orderValue : 0,
        travelAllowance: currentTA,
        notes: attendance === 'holiday' ? (notes || detectedHoliday?.name || 'Weekly Off') : notes,
      };

      const res = await authFetch('/api/reports', {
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
      {/* Top App Bar */}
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
              <p className="text-[11px] text-slate-400 font-medium">Samar Field Sales</p>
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
      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-4 space-y-3.5">
        {/* Tab 1: Today's Entry */}
        {activeTab === 'today' && (
          <form onSubmit={handleSubmit} className="space-y-3.5">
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
                    {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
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
                className="text-xs bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 px-3 py-1.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-slate-400 cursor-pointer"
              />
            </div>

            {/* Sunday / Indian Calendar Holiday Auto-Banner */}
            {detectedHoliday && (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0">
                    <Palmtree className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-sky-900">{detectedHoliday.name}</h4>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-sky-200/70 text-sky-800 rounded">
                        Paid Off-Day
                      </span>
                    </div>
                    <p className="text-[11px] text-sky-700 mt-0.5">
                      {detectedHoliday.type === 'weekly_off'
                        ? 'Sunday weekly off. ₹0 salary deduction.'
                        : 'Official holiday. ₹0 salary deduction.'}
                    </p>
                  </div>
                </div>

                {/* Quick toggle to work special duty if salesman worked on Sunday/Holiday */}
                <button
                  type="button"
                  onClick={() => setAttendance(attendance === 'holiday' ? 'present' : 'holiday')}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all ${
                    attendance === 'present'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-sky-800 border-sky-300 hover:bg-sky-100'
                  }`}
                >
                  {attendance === 'present' ? '✓ Working Duty' : 'Work Duty'}
                </button>
              </div>
            )}

            {/* Compact Leave Switch (Removed big "Working Today" button!) */}
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  attendance === 'leave' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'
                }`}>
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    Taking Leave Today?
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {attendance === 'leave'
                      ? 'Marked as on leave'
                      : attendance === 'holiday'
                      ? 'Marked as scheduled off-day'
                      : 'Working regular duty today'}
                  </div>
                </div>
              </div>

              {/* iOS-style Tactile Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={attendance === 'leave'}
                onClick={() => setAttendance(attendance === 'leave' ? 'present' : 'leave')}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  attendance === 'leave' ? 'bg-rose-500' : 'bg-slate-200'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    attendance === 'leave' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Leave Notice Mode when toggle is ON */}
            {attendance === 'leave' && (
              <div className="bg-rose-50/90 border border-rose-200 rounded-2xl p-4 space-y-2 animate-fadeIn">
                <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Leave Recorded</span>
                </div>
                <p className="text-xs text-rose-700">
                  Standard leave deduction will apply on your monthly compensation calculation.
                </p>
                <div className="pt-1">
                  <label className="text-[10px] font-bold text-rose-800 uppercase block mb-1">
                    Leave Reason (Optional):
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Personal work / Sick leave"
                    className="w-full text-xs p-2.5 bg-white rounded-xl border border-rose-200 outline-none text-slate-800"
                  />
                </div>
              </div>
            )}

            {/* Working State: Route, Calls & Allowances */}
            {attendance === 'present' && (
              <>
                {/* Route Selection Card (Strictly assigned to this salesperson!) */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-indigo-600" /> Assigned Route ({user.hq})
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
                    {routes.length === 0 && (
                      <option value="" disabled>No routes assigned yet</option>
                    )}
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
                      placeholder="Specify custom route area"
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
                        placeholder="e.g. Market area"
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

                {/* Daily Calls & Orders with Strict Clamping Validation */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-slate-600" /> Daily Calls & Orders
                    </span>
                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                      {conversionRate}% Conversion
                    </span>
                  </div>

                  {/* Total Shops Visited */}
                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Total Shops Visited</div>
                      <div className="text-[10px] text-slate-400">Total calls attempted today</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTotalCallsChange(totalCalls - 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={totalCalls}
                        onChange={(e) => handleTotalCallsChange(Number(e.target.value))}
                        className="w-12 text-center py-1 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleTotalCallsChange(totalCalls + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Productive Shops (Cannot exceed Total Shops Visited!) */}
                  <div className="flex items-center justify-between bg-emerald-50/50 p-3 rounded-xl border border-emerald-200">
                    <div>
                      <div className="text-xs font-bold text-emerald-900">Productive Calls</div>
                      <div className="text-[10px] text-emerald-700">Shops that placed orders (max {totalCalls})</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleProductiveCallsChange(productiveCalls - 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-bold text-sm flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max={totalCalls}
                        value={productiveCalls}
                        onChange={(e) => handleProductiveCallsChange(Number(e.target.value))}
                        className="w-12 text-center py-1 bg-white border border-emerald-200 rounded-lg text-sm font-bold text-emerald-700 outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={productiveCalls >= totalCalls}
                        onClick={() => handleProductiveCallsChange(productiveCalls + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-bold text-sm flex items-center justify-center shadow-sm disabled:opacity-30 disabled:cursor-not-allowed"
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
                        step="any"
                        min="0"
                        value={orderValue || ''}
                        onChange={(e) => setOrderValue(Number(e.target.value))}
                        placeholder="0"
                        className="w-full pl-8 pr-3 py-3 bg-slate-50 border border-slate-200 focus:border-slate-400 rounded-xl text-base font-bold text-slate-900 outline-none tabular-nums"
                      />
                    </div>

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

                {/* Daily Compensation Summary */}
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
                              : report.attendance === 'holiday'
                              ? 'bg-sky-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {new Date(report.date + 'T00:00:00').toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            report.attendance === 'present'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : report.attendance === 'holiday'
                              ? 'bg-sky-50 text-sky-800 border border-sky-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {report.attendance === 'present'
                            ? 'Full Day'
                            : report.attendance === 'holiday'
                            ? 'Holiday / Off'
                            : 'Leave'}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-900 tabular-nums">
                        {report.orderValue > 0 ? `₹${report.orderValue.toLocaleString('en-IN')}` : '—'}
                      </div>
                    </div>

                    {report.attendance === 'present' ? (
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
                    ) : report.attendance === 'holiday' ? (
                      <div className="text-xs text-sky-700 bg-sky-50 p-2 rounded-xl border border-sky-100">
                        🏖️ Paid Off-Day: {report.notes || 'Weekly Off'}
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
                Compensation & Route Policies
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

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Working Week</span>
                <span className="font-bold text-slate-800">
                  Monday to Saturday (Sunday Off)
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Assigned Territory Routes</span>
                <span className="font-bold text-indigo-700">
                  {routes.length} Routes ({user.hq})
                </span>
              </div>

              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Sundays & Indian Holidays</span>
                <span className="font-bold text-sky-700">
                  Paid Time Off (Zero Deduction)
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
