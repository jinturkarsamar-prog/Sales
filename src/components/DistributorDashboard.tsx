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
  FileText,
  LogOut,
  MapPin,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users,
  AlertCircle,
  Briefcase,
  ChevronRight,
  PackageCheck,
  Truck,
  Building2,
} from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';

interface DistributorDashboardProps {
  distributor: {
    id: string;
    name: string;
    contactPerson: string;
    phone: string;
    hq: string;
    address?: string;
  };
  onLogout: () => void;
}

interface Salesperson {
  id: string;
  name: string;
  phone: string;
  hq: string;
  assignedRouteIds?: string[];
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
  notes?: string;
  submittedAt: string;
}

export default function DistributorDashboard({ distributor, onLogout }: DistributorDashboardProps) {
  const [activeTab, setActiveTab] = useState<'today' | 'orders' | 'salesmen'>('today');

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date().toISOString().slice(0, 7) + '-01';
  const [fromDate, setFromDate] = useState(firstDayOfMonth);
  const [toDate, setToDate] = useState(todayStr);

  const [regionalSalesmen, setRegionalSalesmen] = useState<Salesperson[]>([]);
  const [todayReports, setTodayReports] = useState<DailyReport[]>([]);
  const [periodReports, setPeriodReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReportForPrint, setSelectedReportForPrint] = useState<DailyReport | null>(null);

  useEffect(() => {
    fetchDistributorData();
  }, [distributor.id]);

  useEffect(() => {
    if (activeTab === 'orders') {
      fetchPeriodReports();
    }
  }, [activeTab, fromDate, toDate]);

  const fetchDistributorData = async () => {
    setLoading(true);
    try {
      const [spRes, todayReportsRes] = await Promise.all([
        authFetch('/api/salespeople'),
        authFetch(`/api/reports?date=${todayStr}`),
      ]);

      const [spData, todayData] = await Promise.all([
        spRes.json(),
        todayReportsRes.json(),
      ]);

      if (spData.success) {
        // STRICT TERRITORY FILTER: Only salesmen matching THIS distributor's HQ city!
        const filtered = (spData.salespeople || []).filter(
          (sp: Salesperson) => sp.hq.toLowerCase() === distributor.hq.toLowerCase()
        );
        setRegionalSalesmen(filtered);
      }

      if (todayData.success) {
        // Only reports from THIS distributor's region!
        const filteredToday = (todayData.reports || []).filter(
          (r: DailyReport) => r.hq.toLowerCase() === distributor.hq.toLowerCase()
        );
        setTodayReports(filteredToday);
      }
    } catch (err) {
      console.error('Error fetching distributor data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPeriodReports = async () => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/reports?fromDate=${fromDate}&toDate=${toDate}`);
      const data = await res.json();
      if (data.success) {
        // Strict Territory Filter for the date range
        const filtered = (data.reports || []).filter(
          (r: DailyReport) => r.hq.toLowerCase() === distributor.hq.toLowerCase()
        );
        setPeriodReports(filtered);
      }
    } catch (err) {
      console.error('Error fetching period reports', err);
    } finally {
      setLoading(false);
    }
  };

  // Metrics
  const todayOrdersTotal = todayReports.reduce((s, r) => s + (r.orderValue || 0), 0);
  const todayShopsVisited = todayReports.reduce((s, r) => s + (r.totalCalls || 0), 0);
  const todayOrdersCount = todayReports.reduce((s, r) => s + (r.productiveCalls || 0), 0);
  const activeTodayCount = todayReports.filter((r) => r.attendance === 'present').length;

  const periodOrdersTotal = periodReports.reduce((s, r) => s + (r.orderValue || 0), 0);
  const periodShopsVisited = periodReports.reduce((s, r) => s + (r.totalCalls || 0), 0);
  const periodOrdersCount = periodReports.reduce((s, r) => s + (r.productiveCalls || 0), 0);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col text-slate-800">
      {/* Top Navigation Bar with Samar & Distributor Branding */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center">
              <Image src="/logo.png" alt="Samar Logo" width={32} height={25} className="object-contain" priority />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm tracking-tight text-slate-900 truncate max-w-[200px] sm:max-w-none">
                  {distributor.name}
                </h1>
                <span className="text-[10px] font-bold uppercase bg-amber-50 text-amber-900 px-2 py-0.5 rounded border border-amber-200">
                  {distributor.hq} Region
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                Authorized Distributor Portal • Samar Notebooks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDistributorData}
              title="Refresh"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-semibold border border-slate-200 flex items-center gap-1.5 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation (Works on phone and laptop) */}
        <div className="max-w-6xl mx-auto px-4 flex gap-6 text-xs font-bold border-t border-slate-100">
          <button
            onClick={() => setActiveTab('today')}
            className={`py-3 flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'today'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Today's Field Orders</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`py-3 flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'orders'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Order Dispatch & Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('salesmen')}
            className={`py-3 flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'salesmen'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>My Territory Salesmen ({regionalSalesmen.length})</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Territory Notification Banner */}
        <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm text-xs">
          <div className="flex items-center gap-2.5 text-indigo-950 font-bold">
            <Building2 className="w-4 h-4 text-indigo-700 flex-shrink-0" />
            <span>
              Distributor Territory: <b>{distributor.hq} Market</b>
            </span>
          </div>
          <div className="text-slate-500 font-medium text-[11px]">
            Showing field orders gathered by Samar representatives for your warehouse.
          </div>
        </div>

        {/* Tab 1: Today's Live Field Orders */}
        {activeTab === 'today' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Today's Collected Orders
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  ₹{todayOrdersTotal.toLocaleString('en-IN')}
                </div>
                <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 inline-block mt-2">
                  For {distributor.hq} dispatch
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Shops Visited in {distributor.hq}
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {todayShopsVisited}
                </div>
                <div className="text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 inline-block mt-2">
                  Wholesalers & Retailers
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Orders Placed
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {todayOrdersCount}
                </div>
                <div className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 inline-block mt-2">
                  Ready for fulfillment
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Field Reps on Duty
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {activeTodayCount} <span className="text-sm font-normal text-slate-400">/ {regionalSalesmen.length}</span>
                </div>
                <div className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 inline-block mt-2">
                  Assigned to your region
                </div>
              </div>
            </div>

            {/* Salesmen Status & Orders in this Distributor's City */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-600" />
                <span>Today's Field Activity in {distributor.hq}</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {regionalSalesmen.map((sp) => {
                  const rep = todayReports.find((r) => r.salespersonId === sp.id);

                  return (
                    <div
                      key={sp.id}
                      className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{sp.name}</div>
                          <div className="text-xs text-slate-400">📞 {sp.phone || 'No phone'}</div>
                        </div>

                        {rep ? (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              rep.attendance === 'present'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : rep.attendance === 'holiday'
                                ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {rep.attendance === 'present' ? '🟢 In Market' : rep.attendance === 'holiday' ? '🏖️ Holiday' : '🔴 On Leave'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-400">
                            ⏳ In field (Report pending)
                          </span>
                        )}
                      </div>

                      {rep ? (
                        rep.attendance === 'present' ? (
                          <div className="bg-slate-50 rounded-xl p-3 space-y-2 text-xs border border-slate-100">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Route:</span>
                              <span className="font-bold text-slate-800 truncate max-w-[170px]">{rep.routeName}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Market / Town:</span>
                              <span className="font-bold text-slate-800">{rep.town}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Shops Visited / Ordered:</span>
                              <span className="font-bold text-slate-800">
                                {rep.totalCalls} calls • <span className="text-emerald-700">{rep.productiveCalls} orders</span>
                              </span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-800 font-bold">
                              <span>Orders Collected Today:</span>
                              <span className="text-sm font-black text-slate-900 tabular-nums">
                                ₹{rep.orderValue.toLocaleString('en-IN')}
                              </span>
                            </div>

                            {rep.notes && (
                              <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                                <span className="font-bold text-slate-700 block mb-0.5">Retailer Feedback:</span>
                                {rep.notes}
                              </div>
                            )}
                          </div>
                        ) : rep.attendance === 'holiday' ? (
                          <div className="bg-sky-50 rounded-xl p-3 text-xs text-sky-800 border border-sky-100">
                            <b>Paid Holiday:</b> {rep.notes || 'Weekly Off'}
                          </div>
                        ) : (
                          <div className="bg-rose-50 rounded-xl p-3 text-xs text-rose-800 border border-rose-100">
                            <b>On Leave:</b> {rep.notes || 'Informed company'}
                          </div>
                        )
                      ) : (
                        <div className="bg-slate-50 rounded-xl p-4 text-center text-xs text-slate-400 border border-slate-100">
                          Salesperson currently gathering retailer orders in the field.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Order Dispatch & Ledger */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            {/* Filter Toolbar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-slate-700">Dispatch Period:</span>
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

              <div className="flex items-center gap-2">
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

            {/* Total Summary */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Total Orders Collected for {distributor.name}
                </span>
                <div className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                  ₹{periodOrdersTotal.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">Shops Visited</span>
                  <span className="font-bold text-slate-800">{periodShopsVisited}</span>
                </div>
                <div className="bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                  <span className="text-emerald-700 block text-[10px]">Orders Placed</span>
                  <span className="font-bold text-emerald-900">{periodOrdersCount}</span>
                </div>
              </div>
            </div>

            {/* Orders Feed Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Detailed Field Order Logs ({distributor.hq} Market)
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Salesperson</th>
                      <th className="py-3.5 px-4">Route / Market</th>
                      <th className="py-3.5 px-4">Shops</th>
                      <th className="py-3.5 px-4">Orders Placed</th>
                      <th className="py-3.5 px-4">Total Value (₹)</th>
                      <th className="py-3.5 px-4">Retailer Notes</th>
                      <th className="py-3.5 px-4 text-right">Dispatch Sheet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {periodReports.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          No order reports logged for this period.
                        </td>
                      </tr>
                    ) : (
                      periodReports.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                            {r.date}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            {r.salespersonName}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <div>{r.routeName}</div>
                            <div className="text-[10px] text-slate-400">{r.town}</div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                            {r.totalCalls}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-emerald-700 tabular-nums">
                            {r.productiveCalls}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900 tabular-nums">
                            {r.orderValue > 0 ? `₹${r.orderValue.toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                            {r.notes || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {r.orderValue > 0 && (
                              <button
                                onClick={() => setSelectedReportForPrint(r)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Slip</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Salesmen Contact Roster */}
        {activeTab === 'salesmen' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Your Territory Representatives ({distributor.hq})
                </h3>
                <p className="text-xs text-slate-400">
                  Salespeople assigned to visit wholesalers and retailers for your distribution house
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {regionalSalesmen.length === 0 ? (
                <div className="col-span-full py-12 px-4 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs font-medium space-y-2">
                  <Users className="w-8 h-8 text-slate-300 mx-auto" />
                  <div className="font-bold text-slate-700 text-sm">No Sales Representatives Assigned Yet</div>
                  <p className="text-slate-400 max-w-sm mx-auto">
                    No sales representatives are currently assigned to {distributor.hq} territory. Contact Samar Admin to assign sales representatives.
                  </p>
                </div>
              ) : (
                regionalSalesmen.map((sp) => (
                  <div
                    key={sp.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center text-base">
                        {sp.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{sp.name}</h4>
                        <div className="text-xs text-slate-400">HQ: {sp.hq} Territory</div>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Phone:</span>
                        <a href={`tel:${sp.phone}`} className="font-bold text-indigo-700 hover:underline">
                          📞 {sp.phone || 'No phone'}
                        </a>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Assigned Territory:</span>
                        <span className="font-semibold text-slate-800">{sp.hq} City</span>
                      </div>
                    </div>

                    <div className="pt-1">
                      <a
                        href={`tel:${sp.phone}`}
                        className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-600" />
                        <span>Call Salesperson</span>
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modal: Printable Order Dispatch Voucher */}
      {selectedReportForPrint && (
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
                    Order Dispatch & Delivery Memo
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReportForPrint(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Distributor:</span>
                <span className="font-bold text-slate-900">{distributor.name} ({distributor.hq})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Collected By:</span>
                <span className="font-bold text-slate-800">{selectedReportForPrint.salespersonName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span className="font-bold text-slate-800">{selectedReportForPrint.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Route & Town:</span>
                <span className="font-semibold text-slate-800">{selectedReportForPrint.routeName} ({selectedReportForPrint.town})</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-semibold block">Retailers Ordered</span>
                <span className="text-base font-bold text-slate-800 mt-0.5 block tabular-nums">
                  {selectedReportForPrint.productiveCalls} shops
                </span>
              </div>
              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                <span className="text-[10px] text-emerald-700 font-semibold block">Total Booking Value</span>
                <span className="text-base font-black text-emerald-900 mt-0.5 block tabular-nums">
                  ₹{selectedReportForPrint.orderValue.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {selectedReportForPrint.notes && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <span className="font-bold text-slate-700 block mb-1">Retailer / Market Notes:</span>
                <p className="text-slate-600">{selectedReportForPrint.notes}</p>
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={() => window.print()}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Print Dispatch Memo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
