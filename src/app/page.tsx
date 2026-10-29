'use client';

import React, { useState, useEffect } from 'react';
import PinLogin from '@/components/PinLogin';
import SalespersonApp from '@/components/SalespersonApp';
import AdminDashboard from '@/components/AdminDashboard';
import DistributorDashboard from '@/components/DistributorDashboard';
import { ArrowLeftRight } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<'admin' | 'salesperson' | 'distributor' | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    try {
      const savedUser = localStorage.getItem('samar_user');
      const savedRole = localStorage.getItem('samar_role');
      if (savedUser && savedRole) {
        setUser(JSON.parse(savedUser));
        setRole(savedRole as 'admin' | 'salesperson' | 'distributor');
      }
    } catch (e) {
      console.error('Session load error', e);
    }
  }, []);

  const handleLoginSuccess = (loggedInUser: any, userRole: 'admin' | 'salesperson' | 'distributor') => {
    setUser(loggedInUser);
    setRole(userRole);
    try {
      localStorage.setItem('samar_user', JSON.stringify(loggedInUser));
      localStorage.setItem('samar_role', userRole);
    } catch (e) {
      console.error('Session save error', e);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setRole(null);
    try {
      localStorage.removeItem('samar_user');
      localStorage.removeItem('samar_role');
    } catch (e) {
      console.error('Session clear error', e);
    }
  };

  if (!isClient) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-slate-500 text-xs font-semibold">
        Loading Samar Sales...
      </div>
    );
  }

  // Not logged in -> Show PIN screen
  if (!user || !role) {
    return <PinLogin onLoginSuccess={handleLoginSuccess} />;
  }

  // Logged in as Salesperson (Mobile Field View)
  if (role === 'salesperson') {
    return (
      <div className="relative">
        <SalespersonApp user={user} onLogout={handleLogout} />
        {/* Floating Quick Switch Helper */}
        <button
          onClick={handleLogout}
          title="Switch to another user or Admin Dashboard"
          className="fixed bottom-20 right-4 z-40 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 py-2 px-3 rounded-full shadow-lg flex items-center gap-1.5 text-xs font-bold active:scale-95 transition-all"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Switch Role</span>
        </button>
      </div>
    );
  }

  // Logged in as Distributor (Regional Distribution View)
  if (role === 'distributor') {
    return (
      <div className="relative">
        <DistributorDashboard distributor={user} onLogout={handleLogout} />
        {/* Floating Quick Switch Helper */}
        <button
          onClick={handleLogout}
          title="Switch Role"
          className="fixed bottom-6 right-6 z-40 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 py-2.5 px-4 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold active:scale-95 transition-all"
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>Switch Role</span>
        </button>
      </div>
    );
  }

  // Logged in as Admin (Owner HQ View)
  if (role === 'admin') {
    return (
      <div className="relative">
        <AdminDashboard onLogout={handleLogout} />
        {/* Floating Quick Switch Helper */}
        <button
          onClick={handleLogout}
          title="Switch Role"
          className="fixed bottom-6 right-6 z-40 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 py-2.5 px-4 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold active:scale-95 transition-all"
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>Switch Role</span>
        </button>
      </div>
    );
  }

  return null;
}
