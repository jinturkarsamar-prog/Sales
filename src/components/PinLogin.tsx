'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Delete, KeyRound, ShieldAlert, Sparkles, UserCheck, Shield, Lock, ArrowRight } from 'lucide-react';

interface PinLoginProps {
  onLoginSuccess: (user: any, role: 'admin' | 'salesperson' | 'distributor', token?: string) => void;
}

export default function PinLogin({ onLoginSuccess }: PinLoginProps) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [permanentlyBlocked, setPermanentlyBlocked] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const checkStatus = async () => {
    setCheckingStatus(true);
    try {
      const res = await fetch('/api/auth/login');
      const data = await res.json();
      if (data.permanentlyBlocked) {
        setPermanentlyBlocked(true);
        setError(data.message || 'Access Blocked: 10 incorrect PIN attempts reached. This device is permanently locked. Contact Samar Admin to unlock.');
      } else {
        setPermanentlyBlocked(false);
        if (data.locked && data.retryAfterSeconds > 0) {
          setLockoutSeconds(data.retryAfterSeconds);
          setError(`Security Lockout: Too many failed attempts. Try again in ${data.retryAfterSeconds}s`);
        } else {
          setLockoutSeconds(0);
          setError('');
        }
      }
    } catch (e) {
      // offline / network error
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          setError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutSeconds]);

  const keypadMap: { [key: string]: string } = {
    '1': '',
    '2': 'ABC',
    '3': 'DEF',
    '4': 'GHI',
    '5': 'JKL',
    '6': 'MNO',
    '7': 'PQRS',
    '8': 'TUV',
    '9': 'WXYZ',
    '0': '+',
  };

  const handleKeyPress = (digit: string) => {
    if (lockoutSeconds > 0 || permanentlyBlocked) return;
    if (pin.length < 6 && !loading) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setError('');
      if (nextPin.length === 6) {
        attemptLogin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    if (loading || lockoutSeconds > 0 || permanentlyBlocked) return;
    setPin(pin.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    if (loading || lockoutSeconds > 0 || permanentlyBlocked) return;
    setPin('');
    setError('');
  };

  const attemptLogin = async (pinToTry: string) => {
    if (lockoutSeconds > 0 || permanentlyBlocked) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinToTry }),
      });
      const data = await res.json();
      if (data.success) {
        onLoginSuccess(data.user, data.role, data.token);
      } else {
        if (data.permanentlyBlocked) {
          setPermanentlyBlocked(true);
          setLockoutSeconds(0);
          setError(data.message || 'Access Blocked: 10 incorrect PIN attempts reached. This device is permanently locked. Contact Samar Admin to unlock.');
        } else if (data.locked && data.retryAfterSeconds) {
          setLockoutSeconds(data.retryAfterSeconds);
          setError(`Security Lockout: Too many failed attempts. Try again in ${data.retryAfterSeconds}s`);
        } else {
          setError(data.message || 'Incorrect PIN code');
        }
        setPin('');
      }
    } catch (err) {
      setError('Connection interrupted. Please try again.');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (presetPin: string) => {
    if (lockoutSeconds > 0 || permanentlyBlocked) return;
    setPin(presetPin);
    attemptLogin(presetPin);
  };

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col justify-between p-4 sm:p-8 select-none">
      {/* Brand Header with properly scaled and centered Logo */}
      <div className="w-full max-w-sm mx-auto pt-4 sm:pt-8 flex flex-col items-center">
        {/* Natural logo rendering without distortion */}
        <div className="w-48 h-36 relative flex items-center justify-center">
          <Image
            src="/logo.png"
            alt="Samar Logo"
            width={192}
            height={149}
            className="object-contain"
            priority
          />
        </div>

        <div className="mt-2 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-[11px] font-semibold text-slate-600 tracking-wide">
            Sales & Management Portal
          </span>
        </div>
      </div>

      {/* Solid White Card with Real Depth */}
      <div className="w-full max-w-sm mx-auto my-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-[0_10px_30px_-5px_rgba(15,23,42,0.08)]">
          {/* Header */}
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Enter Your PIN
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your 6-digit PIN to sign in
            </p>
          </div>

          {/* Clean Solid PIN Dots */}
          <div className="flex justify-center items-center gap-3.5 mb-7">
            {[0, 1, 2, 3, 4, 5].map((index) => {
              const isFilled = pin.length > index;
              return (
                <div
                  key={index}
                  className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                    isFilled
                      ? 'bg-slate-900 scale-110'
                      : 'bg-slate-150 border-2 border-slate-300'
                  }`}
                />
              );
            })}
          </div>

          {/* Error / Lockout / Permanent Block Banner */}
          {permanentlyBlocked ? (
            <div className="mb-5 p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto shadow-sm">
                <ShieldAlert className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <div className="font-black text-rose-950 text-sm">Device / IP Permanently Blocked</div>
                <p className="text-[11px] text-rose-800 font-medium mt-1 leading-relaxed">
                  10 incorrect PIN attempts reached. For security, this IP has been permanently locked. Only a Samar Admin can unlock it from the dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={checkStatus}
                disabled={checkingStatus}
                className="w-full py-2 px-3 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
              >
                {checkingStatus ? (
                  <span>Checking Server...</span>
                ) : (
                  <>
                    <span>Check If Admin Unlocked</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          ) : lockoutSeconds > 0 ? (
            <div className="mb-4 py-2.5 px-3 bg-rose-50 border border-rose-300 rounded-2xl flex items-center gap-2.5 text-rose-800 text-xs font-semibold animate-pulse">
              <Lock className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <div>
                <div className="font-bold">Security Lockout Active</div>
                <div className="text-[11px] text-rose-600">Please wait {lockoutSeconds}s before retrying (Attempt 5/10)</div>
              </div>
            </div>
          ) : error ? (
            <div className="mb-4 py-2 px-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-center gap-2 text-rose-700 text-xs font-semibold">
              <ShieldAlert className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {/* Solid Tactile Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
                onClick={() => handleKeyPress(digit)}
                className="h-14 sm:h-16 rounded-2xl bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 shadow-sm flex flex-col items-center justify-center transition-all disabled:opacity-40"
              >
                <span className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
                  {digit}
                </span>
                {keypadMap[digit] && (
                  <span className="text-[9px] font-semibold text-slate-400 tracking-wider -mt-0.5">
                    {keypadMap[digit]}
                  </span>
                )}
              </button>
            ))}

            {/* Clear */}
            <button
              type="button"
              onClick={handleClear}
              disabled={loading || pin.length === 0 || lockoutSeconds > 0 || permanentlyBlocked}
              className="h-14 sm:h-16 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500 transition-all flex items-center justify-center disabled:opacity-30"
            >
              Clear
            </button>

            {/* 0 */}
            <button
              type="button"
              disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
              onClick={() => handleKeyPress('0')}
              className="h-14 sm:h-16 rounded-2xl bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 shadow-sm flex flex-col items-center justify-center transition-all disabled:opacity-40"
            >
              <span className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
                0
              </span>
              <span className="text-[9px] font-semibold text-slate-400 -mt-0.5">
                +
              </span>
            </button>

            {/* Delete */}
            <button
              type="button"
              onClick={handleBackspace}
              disabled={loading || pin.length === 0 || lockoutSeconds > 0 || permanentlyBlocked}
              className="h-14 sm:h-16 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-slate-600 transition-all flex items-center justify-center disabled:opacity-30"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {loading && (
            <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
              <span className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              <span>Verifying PIN...</span>
            </div>
          )}
        </div>
      </div>

      {/* One-Tap Demo Access with Soft Pastel Accents */}
      <div className="w-full max-w-sm mx-auto pb-4">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> 1-Tap Demo Logins
          </span>
          <span className="text-[10px] text-slate-400">Click to switch</span>
        </div>

        <div className="space-y-2 text-xs">
          {/* Salesmen Section */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
              onClick={() => quickLogin('111111')}
              className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between disabled:opacity-40"
            >
              <div>
                <div className="font-bold text-slate-800 text-[11px] group-hover:text-indigo-600 transition-colors">
                  Raj Sharma
                </div>
                <div className="text-[10px] text-slate-500">Mumbai Rep • 111111</div>
              </div>
              <span className="w-5 h-5 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold">
                →
              </span>
            </button>

            <button
              type="button"
              disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
              onClick={() => quickLogin('444444')}
              className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between disabled:opacity-40"
            >
              <div>
                <div className="font-bold text-slate-800 text-[11px] group-hover:text-teal-600 transition-colors">
                  Nitin Deshmukh
                </div>
                <div className="text-[10px] text-slate-500">Nagpur Rep • 444444</div>
              </div>
              <span className="w-5 h-5 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center text-[10px] font-bold">
                →
              </span>
            </button>
          </div>

          {/* Distributors Section (Territory Isolated) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
              onClick={() => quickLogin('555555')}
              className="p-2.5 bg-white hover:bg-slate-50 border border-indigo-200/80 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between disabled:opacity-40"
            >
              <div>
                <div className="font-bold text-indigo-900 text-[11px] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  Mumbai Dist.
                </div>
                <div className="text-[10px] text-indigo-600/80">National Paper • 555555</div>
              </div>
              <span className="w-5 h-5 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold">
                →
              </span>
            </button>

            <button
              type="button"
              disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
              onClick={() => quickLogin('777777')}
              className="p-2.5 bg-white hover:bg-slate-50 border border-emerald-200/80 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between disabled:opacity-40"
            >
              <div>
                <div className="font-bold text-emerald-900 text-[11px] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Nagpur Dist.
                </div>
                <div className="text-[10px] text-emerald-600/80">Vidarbha Hub • 777777</div>
              </div>
              <span className="w-5 h-5 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-bold">
                →
              </span>
            </button>
          </div>

          {/* Admin */}
          <button
            type="button"
            disabled={loading || lockoutSeconds > 0 || permanentlyBlocked}
            onClick={() => quickLogin('999999')}
            className="w-full p-2.5 bg-white hover:bg-amber-50/50 border border-amber-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between disabled:opacity-40"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-xs">
                <Shield className="w-3.5 h-3.5 text-amber-700" />
              </span>
              <div>
                <div className="font-bold text-slate-800 text-[11px]">
                  Samar HQ Admin Dashboard
                </div>
                <div className="text-[10px] text-slate-500">Full Access (All Cities & Calculations) • PIN: 999999</div>
              </div>
            </div>
            <span className="text-[11px] font-bold text-amber-700 group-hover:translate-x-0.5 transition-transform">
              Sign In →
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
