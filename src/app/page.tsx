'use client';

import React, { useState, useEffect } from 'react';
import PinLogin from '@/components/PinLogin';
import SalespersonApp from '@/components/SalespersonApp';
import AdminDashboard from '@/components/AdminDashboard';
import DistributorDashboard from '@/components/DistributorDashboard';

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

  const handleLoginSuccess = (loggedInUser: any, userRole: 'admin' | 'salesperson' | 'distributor', token?: string) => {
    setUser(loggedInUser);
    setRole(userRole);
    try {
      localStorage.setItem('samar_user', JSON.stringify(loggedInUser));
      localStorage.setItem('samar_role', userRole);
      if (token) {
        localStorage.setItem('samar_token', token);
      }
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
      localStorage.removeItem('samar_token');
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
    return <SalespersonApp user={user} onLogout={handleLogout} />;
  }

  // Logged in as Distributor (Regional Distribution View)
  if (role === 'distributor') {
    return <DistributorDashboard distributor={user} onLogout={handleLogout} />;
  }

  // Logged in as Admin (Owner HQ View)
  if (role === 'admin') {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  return null;
}
