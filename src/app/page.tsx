'use client';

import React, { useState, useEffect } from 'react';
import PinLogin from '@/components/PinLogin';
import SalespersonApp from '@/components/SalespersonApp';
import AdminDashboard from '@/components/AdminDashboard';
import { ArrowLeftRight } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<'admin' | 'salesperson' | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    // Check saved session in localStorage
    try {
      const savedUser = localStorage.getItem('samar_user');
      const savedRole = localStorage.getItem('samar_role');
      if (savedUser && savedRole) {
        setUser(JSON.parse(savedUser));
        setRole(savedRole as 'admin' | 'salesperson');
      }
    } catch (e) {
      console.error('Session load error', e);
    }
  }, []);

  const handleLoginSuccess = (loggedInUser: any, userRole: 'admin' | 'salesperson') => {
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
      <div className="min-h-screen bg-[#211a60] flex items-center justify-center text-white text-sm">
        Loading Samar Sales Portal...
      </div>
    );
  }

  // Not logged in -> Show PIN screen
  if (!user || !role) {
    return <PinLogin onLoginSuccess={handleLoginSuccess} />;
  }

  // Logged in as Salesperson
  if (role === 'salesperson') {
    return (
      <div className="relative">
        <SalespersonApp user={user} onLogout={handleLogout} />
        {/* Floating Quick Switch Helper for Dev / Testing */}
        <button
          onClick={handleLogout}
          title="Switch to another user or Admin Dashboard"
          className="fixed bottom-20 right-4 z-50 bg-[#2d2482] text-yellow-300 hover:text-white border border-white/20 p-2.5 rounded-full shadow-2xl flex items-center gap-1.5 text-xs font-semibold backdrop-blur-sm active:scale-95"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Switch Role / PIN</span>
        </button>
      </div>
    );
  }

  // Logged in as Admin
  if (role === 'admin') {
    return (
      <div className="relative">
        <AdminDashboard onLogout={handleLogout} />
        {/* Floating Quick Switch Helper for Dev / Testing */}
        <button
          onClick={handleLogout}
          title="Switch to Salesperson Mobile View"
          className="fixed bottom-6 right-6 z-50 bg-pink-600 hover:bg-pink-700 text-white p-3 rounded-full shadow-2xl flex items-center gap-2 text-xs font-bold active:scale-95 transition-all"
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>Switch to Salesperson App</span>
        </button>
      </div>
    );
  }

  return null;
}
