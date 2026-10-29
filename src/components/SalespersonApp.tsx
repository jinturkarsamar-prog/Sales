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
  const [totalCalls, setTotalCalls] = useState<number>(0);
  const [productiveCalls, setProductiveCalls] = useState<number>(0);
  const [orderValue, setOrderValue] = useState<number>(0);
  const [travelAllowance, setTravelAllowance] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [historyReports, setHistoryReports] = useState<DailyReport[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Load Routes on mount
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
        // Pre-select first route matching salesman's HQ if available
        const matchingHqRoute = data.routes.find((r: RouteItem) => r.hq.toLowerCase() === user.hq.toLowerCase());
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

  // Calculate DA dynamically for display
  const currentDA =
    attendance === 'present'
      ? user.dailyAllowance
      : attendance === 'half_day'
      ? Math.round(user.dailyAllowance / 2)
      : 0;

  const currentTA = attendance === 'leave' ? 0 : travelAllowance;

  // Handle Form Submit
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
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20">
      {/* Top Header */}
      <header className="bg-gradient-to-r from-[#211a60] to-[#3a2f96] text-white p-4 shadow-md sticky top-0 z-30">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 bg-white rounded-xl p-1 shadow-sm flex items-center justify-center">
              <Image src="/logo.png" alt="Samar Logo" width={36} height={36} className="object-contain" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
                {user.name}
                <span className="text-[10px] bg-pink-500/80 text-white px-2 py-0.5 rounded-full font-medium">
                  {user.hq}
                </span>
              </div>
              <p className="text-[11px] text-purple-200">Samar Field Sales App</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Log out or switch user"
            className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 rounded-xl text-purple-200 hover:text-white transition-all flex items-center gap-1 text-xs"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-md w-full mx-auto p-4">
        {/* Tab 1: Today's Report */}
        {activeTab === 'today' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Date Card */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Report Date
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {new Date(date).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Attendance Selector */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Today's Attendance Status
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setAttendance('present')}
                  className={`py-3 px-2 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 ${
                    attendance === 'present'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-base">🟢</span>
                  <span>Full Day</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAttendance('half_day')}
                  className={`py-3 px-2 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 ${
                    attendance === 'half_day'
                      ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-base">🟡</span>
                  <span>Half Day</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAttendance('leave')}
                  className={`py-3 px-2 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 ${
                    attendance === 'leave'
                      ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-base">🔴</span>
                  <span>On Leave</span>
                </button>
              </div>
            </div>

            {/* If On Leave */}
            {attendance === 'leave' && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-3 animate-fadeIn">
                <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
                  <AlertCircle className="w-5 h-5" />
                  Leave Entry
                </div>
                <p className="text-xs text-rose-600">
                  Marking leave for today. No Travel or Daily Allowance will be claimed for this date.
                </p>
                <div>
                  <label className="text-[11px] font-semibold text-rose-700 block mb-1">
                    Reason for leave (Optional):
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Personal work / Sick leave"
                    className="w-full text-xs p-3 bg-white rounded-xl border border-rose-200 focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>
              </div>
            )}

            {/* If Present or Half Day: Full Route & Sales Form */}
            {attendance !== 'leave' && (
              <>
                {/* Route Selection */}
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-purple-600" /> Today's Route
                    </label>
                    <span className="text-[10px] bg-purple-50 text-purple-700 font-semibold px-2 py-0.5 rounded-full border border-purple-200">
                      Fixed TA Enabled
                    </span>
                  </div>

                  <select
                    value={selectedRouteId}
                    onChange={(e) => handleRouteChange(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="" disabled>-- Select Route --</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} (TA: ₹{r.fixedTA})
                      </option>
                    ))}
                    <option value="custom">➕ Custom Route / Other Area</option>
                  </select>

                  {selectedRouteId === 'custom' && (
                    <div className="pt-2 space-y-2">
                      <input
                        type="text"
                        value={customRouteName}
                        onChange={(e) => setCustomRouteName(e.target.value)}
                        placeholder="Enter route details (e.g. Borivali to Dahisar)"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-500 outline-none"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-1">
                        Town / Area Visited
                      </label>
                      <input
                        type="text"
                        value={town}
                        onChange={(e) => setTown(e.target.value)}
                        placeholder="e.g. Goregaon"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-purple-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-1">
                        Fixed Route TA (₹)
                      </label>
                      <input
                        type="number"
                        value={travelAllowance || ''}
                        onChange={(e) => setTravelAllowance(Number(e.target.value))}
                        placeholder="TA ₹"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-purple-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Sales Calls & Order Metrics */}
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-pink-600" /> Daily Calls & Orders
                    </label>
                    <span className="text-[11px] font-bold text-pink-600">
                      Samar Notebooks
                    </span>
                  </div>

                  {/* Total Calls */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Total Shops Visited</div>
                      <div className="text-[10px] text-slate-400">Total calls made today</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTotalCalls(Math.max(0, totalCalls - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center active:scale-95"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={totalCalls}
                        onChange={(e) => setTotalCalls(Math.max(0, Number(e.target.value)))}
                        className="w-14 text-center py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setTotalCalls(totalCalls + 1)}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center active:scale-95"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Productive Calls */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Productive Calls</div>
                      <div className="text-[10px] text-slate-400">Shops that placed an order</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setProductiveCalls(Math.max(0, productiveCalls - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center active:scale-95"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max={totalCalls}
                        value={productiveCalls}
                        onChange={(e) => setProductiveCalls(Math.max(0, Number(e.target.value)))}
                        className="w-14 text-center py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-emerald-600 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setProductiveCalls(productiveCalls + 1)}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center active:scale-95"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Order Value (₹) */}
                  <div className="pt-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Total Order Value (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                        ₹
                      </span>
                      <input
                        type="number"
                        step="100"
                        min="0"
                        value={orderValue || ''}
                        onChange={(e) => setOrderValue(Number(e.target.value))}
                        placeholder="e.g. 45000"
                        className="w-full pl-8 pr-4 py-3 bg-slate-50 border-2 border-slate-200 focus:border-purple-600 rounded-xl text-base font-bold text-slate-800 outline-none"
                      />
                    </div>
                    {orderValue > 0 && (
                      <p className="text-[10px] text-emerald-600 font-medium mt-1">
                        ₹{orderValue.toLocaleString('en-IN')} orders booked today
                      </p>
                    )}
                  </div>

                  {/* Field Notes */}
                  <div>
                    <label className="text-[10px] font-semibold text-slate-400 block mb-1">
                      Remarks / Distributor Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Handed orders to National Distributors, fast delivery requested"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-normal text-slate-800 outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                {/* Earnings Preview Card */}
                <div className="bg-gradient-to-r from-purple-900 to-indigo-900 text-white rounded-2xl p-4 shadow-md space-y-2">
                  <div className="text-[11px] font-semibold text-purple-200 uppercase tracking-wider flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-yellow-300" /> Today's Calculated Allowances
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div className="bg-white/10 p-2.5 rounded-xl border border-white/10">
                      <span className="text-[10px] text-purple-200 flex items-center gap-1">
                        <Car className="w-3 h-3 text-yellow-300" /> Route TA
                      </span>
                      <span className="text-base font-bold text-white block mt-0.5">
                        ₹{currentTA}
                      </span>
                    </div>

                    <div className="bg-white/10 p-2.5 rounded-xl border border-white/10">
                      <span className="text-[10px] text-purple-200 flex items-center gap-1">
                        <Coffee className="w-3 h-3 text-pink-300" /> Daily DA
                      </span>
                      <span className="text-base font-bold text-white block mt-0.5">
                        ₹{currentDA}
                      </span>
                    </div>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs text-purple-200 border-t border-white/10 mt-2">
                    <span>Combined Day Allowance:</span>
                    <span className="font-bold text-yellow-300 text-sm">
                      ₹{currentTA + currentDA}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full py-4 bg-gradient-to-r from-[#eb1d7b] to-[#c21464] hover:from-[#f9378f] hover:to-[#eb1d7b] active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-lg shadow-pink-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {saving ? (
                <span>Submitting Report...</span>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  <span>Submit Today's Report</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 2: My History */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {/* Monthly Summary Cards */}
            <div className="bg-gradient-to-br from-[#211a60] to-[#3a2f96] text-white rounded-2xl p-4 shadow-md">
              <span className="text-[11px] font-semibold text-purple-200 uppercase tracking-wider block mb-1">
                Month Summary
              </span>
              <div className="text-2xl font-black text-yellow-300 mb-3">
                ₹{totalMonthOrders.toLocaleString('en-IN')}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-white/10 rounded-xl p-2">
                  <div className="text-[10px] text-purple-200">Shops Visited</div>
                  <div className="font-bold text-white mt-0.5">{totalMonthCalls}</div>
                </div>
                <div className="bg-white/10 rounded-xl p-2">
                  <div className="text-[10px] text-purple-200">Orders Received</div>
                  <div className="font-bold text-emerald-300 mt-0.5">{totalMonthProductive}</div>
                </div>
                <div className="bg-white/10 rounded-xl p-2">
                  <div className="text-[10px] text-purple-200">Total TA+DA</div>
                  <div className="font-bold text-yellow-300 mt-0.5">₹{totalMonthTA + totalMonthDA}</div>
                </div>
              </div>
            </div>

            {/* History List */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
                Recent Daily Reports
              </h3>

              {loadingHistory ? (
                <div className="text-center py-10 text-xs text-slate-400">Loading history...</div>
              ) : historyReports.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center text-slate-400 text-xs">
                  No reports logged yet. Submit your first report above!
                </div>
              ) : (
                historyReports.map((report) => (
                  <div
                    key={report.id}
                    className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-100 hover:border-purple-200 transition-all"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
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
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                          {report.attendance === 'present'
                            ? 'Full Day'
                            : report.attendance === 'half_day'
                            ? 'Half Day'
                            : 'Leave'}
                        </span>
                      </div>

                      <div className="text-xs font-extrabold text-purple-900">
                        {report.orderValue > 0 ? `₹${report.orderValue.toLocaleString('en-IN')}` : '—'}
                      </div>
                    </div>

                    {report.attendance !== 'leave' ? (
                      <div className="text-[11px] text-slate-600 space-y-1">
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Route: {report.routeName}</span>
                          <span>Town: {report.town}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] bg-slate-50 p-1.5 rounded-lg">
                          <span>
                            Visited: <b>{report.totalCalls}</b> | Orders: <b>{report.productiveCalls}</b>
                          </span>
                          <span className="font-semibold text-slate-700">
                            TA: ₹{report.travelAllowance} | DA: ₹{report.dailyAllowance}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-rose-500 italic">
                        {report.notes ? `Reason: ${report.notes}` : 'Leave taken'}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: My Profile */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 text-center">
              <div className="w-16 h-16 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xl shadow-inner">
                {user.name.charAt(0)}
              </div>
              <h2 className="text-base font-bold text-slate-800">{user.name}</h2>
              <p className="text-xs text-slate-500">Samar Field Sales Representative</p>
              <div className="inline-block mt-2 bg-purple-50 text-purple-700 text-xs font-semibold px-3 py-1 rounded-full border border-purple-200">
                HQ City: {user.hq}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                My Pay & Allowance Structure
              </h3>

              <div className="flex items-center justify-between py-2 border-b text-xs">
                <span className="text-slate-600">Fixed Monthly Base Salary</span>
                <span className="font-bold text-slate-800">₹{user.baseSalary.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex items-center justify-between py-2 border-b text-xs">
                <span className="text-slate-600">Daily Allowance (DA)</span>
                <span className="font-bold text-pink-600">₹{user.dailyAllowance} / day</span>
              </div>

              <div className="flex items-center justify-between py-2 text-xs">
                <span className="text-slate-600">Travel Allowance (TA)</span>
                <span className="font-bold text-purple-700">Fixed Per Route</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-2 text-xs text-slate-500">
              <p className="font-semibold text-slate-700">Need help or route updates?</p>
              <p>Contact your company administrator to add or update your assigned routes and daily allowance.</p>
            </div>
          </div>
        )}
      </main>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xs w-full text-center shadow-2xl animate-scaleUp">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">Report Saved!</h3>
            <p className="text-xs text-slate-500 mb-5">
              Your daily calls, orders, and TA/DA expenses have been recorded successfully.
            </p>
            <button
              onClick={() => {
                setShowSuccessModal(false);
                setActiveTab('history');
              }}
              className="w-full py-3 bg-[#2d2482] text-white text-xs font-bold rounded-xl shadow-md active:scale-95"
            >
              View in My History
            </button>
          </div>
        </div>
      )}

      {/* Bottom Sticky Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 py-2 px-6 z-40 shadow-lg">
        <div className="max-w-md mx-auto flex items-center justify-around">
          <button
            onClick={() => setActiveTab('today')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
              activeTab === 'today' ? 'text-pink-600 font-bold scale-105' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            <span className="text-[10px]">Today's Entry</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
              activeTab === 'history' ? 'text-pink-600 font-bold scale-105' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[10px]">My History</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
              activeTab === 'profile' ? 'text-pink-600 font-bold scale-105' : 'text-slate-400 hover:text-slate-600'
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
