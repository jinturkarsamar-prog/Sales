'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Delete, KeyRound, ShieldAlert, Sparkles, UserCheck, Shield } from 'lucide-react';

interface PinLoginProps {
  onLoginSuccess: (user: any, role: 'admin' | 'salesperson') => void;
}

export default function PinLogin({ onLoginSuccess }: PinLoginProps) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleKeyPress = (digit: string) => {
    if (pin.length < 6) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setError('');
      if (nextPin.length === 4) {
        attemptLogin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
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
        setError(data.message || 'Invalid PIN. Try again.');
        setPin('');
      }
    } catch (err) {
      setError('Connection error. Please check your network.');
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
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-br from-[#211a60] via-[#2d2482] to-[#1a144b] text-white p-4 sm:p-6">
      {/* Brand Header */}
      <div className="flex flex-col items-center pt-6 sm:pt-10">
        <div className="relative w-48 sm:w-56 h-20 sm:h-24 mb-2 drop-shadow-xl transition-transform hover:scale-105">
          <Image
            src="/logo.png"
            alt="Samar Logo"
            fill
            className="object-contain"
            priority
          />
        </div>
        <p className="text-yellow-300 font-semibold tracking-wider text-xs sm:text-sm uppercase flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full border border-yellow-300/30">
          <Sparkles className="w-3.5 h-3.5" /> Sales & Management Portal
        </p>
      </div>

      {/* PIN Card */}
      <div className="w-full max-w-sm mx-auto bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 shadow-2xl my-auto">
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-white flex items-center justify-center gap-2">
            <KeyRound className="w-5 h-5 text-yellow-300" /> Enter Your PIN
          </h2>
          <p className="text-xs text-purple-200 mt-1">
            Enter your 4-digit access code to continue
          </p>
        </div>

        {/* PIN Indicators */}
        <div className="flex justify-center gap-4 mb-6">
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <div
                key={index}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                  isFilled
                    ? 'bg-pink-500 border-pink-400 scale-125 shadow-lg shadow-pink-500/50'
                    : 'border-white/40 bg-white/10'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <div className="mb-4 p-2.5 bg-red-500/20 border border-red-500/40 rounded-xl flex items-center gap-2 text-red-200 text-xs font-medium animate-shake">
            <ShieldAlert className="w-4 h-4 text-red-300 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Numeric Keypad for Mobile and Touch */}
        <div className="grid grid-cols-3 gap-3 mb-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={loading}
              onClick={() => handleKeyPress(digit)}
              className="h-14 sm:h-16 rounded-2xl bg-white/10 hover:bg-white/20 active:bg-pink-600 active:scale-95 text-xl sm:text-2xl font-bold transition-all text-white border border-white/10 flex items-center justify-center shadow-md disabled:opacity-50"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            disabled={loading || pin.length === 0}
            className="h-14 sm:h-16 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 text-xs uppercase tracking-wider font-semibold transition-all text-purple-200 border border-white/10 flex items-center justify-center disabled:opacity-30"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleKeyPress('0')}
            className="h-14 sm:h-16 rounded-2xl bg-white/10 hover:bg-white/20 active:bg-pink-600 active:scale-95 text-xl sm:text-2xl font-bold transition-all text-white border border-white/10 flex items-center justify-center shadow-md disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            disabled={loading || pin.length === 0}
            className="h-14 sm:h-16 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 transition-all text-purple-200 border border-white/10 flex items-center justify-center disabled:opacity-30"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        {loading && (
          <p className="text-center text-xs text-yellow-300 font-medium animate-pulse mt-2">
            Verifying PIN...
          </p>
        )}
      </div>

      {/* Quick Test Demo Helpers */}
      <div className="w-full max-w-sm mx-auto text-center pb-4">
        <p className="text-[11px] text-purple-200 uppercase tracking-wider mb-2 font-semibold">
          ⚡ Quick Demo Shortcuts
        </p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => quickLogin('1111')}
            className="py-2 px-3 bg-white/10 hover:bg-white/20 active:bg-pink-600 rounded-xl border border-white/15 text-left text-white flex items-center gap-1.5 transition-all"
          >
            <UserCheck className="w-3.5 h-3.5 text-pink-400" />
            <div>
              <div className="font-semibold text-white">Raj Sharma</div>
              <div className="text-[10px] text-purple-200">PIN: 1111</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('2222')}
            className="py-2 px-3 bg-white/10 hover:bg-white/20 active:bg-pink-600 rounded-xl border border-white/15 text-left text-white flex items-center gap-1.5 transition-all"
          >
            <UserCheck className="w-3.5 h-3.5 text-pink-400" />
            <div>
              <div className="font-semibold text-white">Amit Patel</div>
              <div className="text-[10px] text-purple-200">PIN: 2222</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('3333')}
            className="py-2 px-3 bg-white/10 hover:bg-white/20 active:bg-pink-600 rounded-xl border border-white/15 text-left text-white flex items-center gap-1.5 transition-all"
          >
            <UserCheck className="w-3.5 h-3.5 text-pink-400" />
            <div>
              <div className="font-semibold text-white">Sunil Verma</div>
              <div className="text-[10px] text-purple-200">PIN: 3333</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('9999')}
            className="py-2 px-3 bg-yellow-400/20 hover:bg-yellow-400/30 active:bg-yellow-500 rounded-xl border border-yellow-300/40 text-left text-yellow-200 flex items-center gap-1.5 transition-all"
          >
            <Shield className="w-3.5 h-3.5 text-yellow-300" />
            <div>
              <div className="font-semibold text-white">Admin Dashboard</div>
              <div className="text-[10px] text-yellow-300">PIN: 9999</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
