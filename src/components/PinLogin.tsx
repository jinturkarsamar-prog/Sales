'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Delete, KeyRound, ShieldAlert, Sparkles, UserCheck, Shield, Lock, ArrowRight } from 'lucide-react';

interface PinLoginProps {
  onLoginSuccess: (user: any, role: 'admin' | 'salesperson') => void;
}

export default function PinLogin({ onLoginSuccess }: PinLoginProps) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    if (pin.length < 6 && !loading) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setError('');
      if (nextPin.length === 4) {
        attemptLogin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    if (loading) return;
    setPin(pin.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    if (loading) return;
    setPin('');
    setError('');
  };

  const attemptLogin = async (pinToTry: string) => {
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
        onLoginSuccess(data.user, data.role);
      } else {
        setError(data.message || 'Incorrect PIN code');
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
              Enter your 4-digit code to sign in
            </p>
          </div>

          {/* Clean Solid PIN Dots */}
          <div className="flex justify-center items-center gap-3.5 mb-7">
            {[0, 1, 2, 3].map((index) => {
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

          {/* Error Message */}
          {error && (
            <div className="mb-4 py-2 px-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-center gap-2 text-rose-700 text-xs font-semibold">
              <ShieldAlert className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Solid Tactile Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={loading}
                onClick={() => handleKeyPress(digit)}
                className="h-14 sm:h-16 rounded-2xl bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 shadow-sm flex flex-col items-center justify-center transition-all disabled:opacity-50"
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
              disabled={loading || pin.length === 0}
              className="h-14 sm:h-16 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500 transition-all flex items-center justify-center disabled:opacity-30"
            >
              Clear
            </button>

            {/* 0 */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleKeyPress('0')}
              className="h-14 sm:h-16 rounded-2xl bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 shadow-sm flex flex-col items-center justify-center transition-all disabled:opacity-50"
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
              disabled={loading || pin.length === 0}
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
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Quick Demo Login
          </span>
          <span className="text-[10px] text-slate-400">Tap to test</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => quickLogin('1111')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                Raj Sharma
              </div>
              <div className="text-[10px] text-slate-500">Mumbai • PIN: 1111</div>
            </div>
            <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold">
              →
            </span>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('2222')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-slate-800 group-hover:text-teal-600 transition-colors">
                Amit Patel
              </div>
              <div className="text-[10px] text-slate-500">Pune • PIN: 2222</div>
            </div>
            <span className="w-6 h-6 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center text-[10px] font-bold">
              →
            </span>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('3333')}
            className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-slate-800 group-hover:text-sky-600 transition-colors">
                Sunil Verma
              </div>
              <div className="text-[10px] text-slate-500">Nashik • PIN: 3333</div>
            </div>
            <span className="w-6 h-6 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center text-[10px] font-bold">
              →
            </span>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('9999')}
            className="p-3 bg-white hover:bg-amber-50/50 border border-amber-200 rounded-2xl shadow-sm text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-amber-900 flex items-center gap-1">
                <Shield className="w-3 h-3 text-amber-600" /> Admin
              </div>
              <div className="text-[10px] text-amber-700/80">Dashboard • PIN: 9999</div>
            </div>
            <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-[10px] font-bold">
              →
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
