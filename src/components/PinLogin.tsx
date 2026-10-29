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
    <div className="min-h-screen w-full ambient-mesh flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden select-none">
      {/* Decorative ambient blurred lights */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 rounded-full bg-pink-600/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute top-[40%] right-[5%] w-64 h-64 rounded-full bg-yellow-400/10 blur-[100px] pointer-events-none" />

      {/* Brand Header */}
      <div className="w-full max-w-md mx-auto pt-4 sm:pt-6 flex flex-col items-center relative z-10">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-pink-500 via-purple-500 to-yellow-400 rounded-3xl blur-md opacity-40 group-hover:opacity-60 transition duration-500" />
          <div className="relative w-52 sm:w-60 h-20 sm:h-24 px-4 py-2 bg-slate-950/70 backdrop-blur-xl rounded-2xl border border-white/10 flex items-center justify-center shadow-2xl">
            <Image
              src="/logo.png"
              alt="Samar Logo"
              width={200}
              height={70}
              className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
              priority
            />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] tracking-widest uppercase font-semibold text-purple-200">
            Field Operations & Management Suite
          </span>
        </div>
      </div>

      {/* Main Glass Authentication Terminal */}
      <div className="w-full max-w-sm mx-auto my-auto relative z-10">
        <div className="glass-panel-dark rounded-[2.5rem] p-6 sm:p-7 shadow-2xl border border-white/[0.12] relative overflow-hidden">
          {/* Subtle top sheen */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />

          {/* Heading */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-500/20 to-purple-600/30 border border-pink-500/30 text-pink-300 mb-3 shadow-glow-pink">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Security Verification
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Enter your designated 4-digit PIN code
            </p>
          </div>

          {/* PIN Indicators */}
          <div className="flex justify-center items-center gap-3.5 mb-7">
            {[0, 1, 2, 3].map((index) => {
              const isFilled = pin.length > index;
              return (
                <div
                  key={index}
                  className={`w-4 h-4 rounded-full transition-all duration-300 ${
                    isFilled
                      ? 'bg-gradient-to-tr from-pink-500 to-rose-400 scale-125 shadow-[0_0_15px_rgba(235,29,123,0.7)] border border-pink-300'
                      : 'bg-white/[0.08] border border-white/20'
                  }`}
                />
              );
            })}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 py-2 px-3 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-center justify-center gap-2 text-rose-300 text-xs font-semibold animate-shake">
              <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tactile Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={loading}
                onClick={() => handleKeyPress(digit)}
                className="group relative h-14 sm:h-16 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] active:bg-pink-600/80 active:scale-95 transition-all duration-150 border border-white/[0.08] hover:border-white/20 flex flex-col items-center justify-center overflow-hidden disabled:opacity-40"
              >
                <span className="text-xl sm:text-2xl font-bold text-white tracking-tight group-hover:scale-105 transition-transform">
                  {digit}
                </span>
                {keypadMap[digit] && (
                  <span className="text-[9px] font-semibold tracking-wider text-purple-300/60 uppercase -mt-0.5">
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
              className="h-14 sm:h-16 rounded-2xl bg-transparent hover:bg-white/[0.06] active:scale-95 transition-all text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white border border-transparent hover:border-white/10 flex items-center justify-center disabled:opacity-20"
            >
              Reset
            </button>

            {/* 0 */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleKeyPress('0')}
              className="group h-14 sm:h-16 rounded-2xl bg-white/[0.05] hover:bg-white/[0.12] active:bg-pink-600/80 active:scale-95 transition-all duration-150 border border-white/[0.08] hover:border-white/20 flex flex-col items-center justify-center disabled:opacity-40"
            >
              <span className="text-xl sm:text-2xl font-bold text-white tracking-tight group-hover:scale-105 transition-transform">
                0
              </span>
              <span className="text-[9px] font-semibold text-purple-300/60 uppercase -mt-0.5">
                +
              </span>
            </button>

            {/* Delete / Backspace */}
            <button
              type="button"
              onClick={handleBackspace}
              disabled={loading || pin.length === 0}
              className="h-14 sm:h-16 rounded-2xl bg-transparent hover:bg-white/[0.06] active:scale-95 transition-all text-slate-400 hover:text-rose-400 border border-transparent hover:border-white/10 flex items-center justify-center disabled:opacity-20"
            >
              <Delete className="w-6 h-6" />
            </button>
          </div>

          {loading && (
            <div className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-pink-300">
              <span className="w-3.5 h-3.5 border-2 border-pink-400 border-t-transparent rounded-full animate-spin" />
              <span>Verifying authorization...</span>
            </div>
          )}
        </div>
      </div>

      {/* Fast Demo Switcher Strip */}
      <div className="w-full max-w-md mx-auto pt-4 pb-2 relative z-10">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-[11px] font-bold uppercase tracking-widest text-purple-300/70 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-yellow-400" /> One-Tap Demo Access
          </span>
          <span className="text-[10px] text-slate-300">Click to preview</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => quickLogin('1111')}
            className="p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-pink-500/40 text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-white group-hover:text-pink-300 transition-colors">
                Raj Sharma
              </div>
              <div className="text-[10px] text-slate-300">Mumbai • PIN: 1111</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-pink-400 transition-all group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => quickLogin('2222')}
            className="p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-pink-500/40 text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-white group-hover:text-pink-300 transition-colors">
                Amit Patel
              </div>
              <div className="text-[10px] text-slate-300">Pune • PIN: 2222</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-pink-400 transition-all group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => quickLogin('3333')}
            className="p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-pink-500/40 text-left transition-all group flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-white group-hover:text-pink-300 transition-colors">
                Sunil Verma
              </div>
              <div className="text-[10px] text-slate-300">Nashik • PIN: 3333</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-pink-400 transition-all group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => quickLogin('9999')}
            className="p-3 rounded-2xl bg-gradient-to-r from-yellow-500/15 to-amber-500/10 hover:from-yellow-500/25 hover:to-amber-500/20 border border-yellow-500/30 text-left transition-all group flex items-center justify-between shadow-glow-gold"
          >
            <div>
              <div className="font-bold text-yellow-300 flex items-center gap-1">
                <Shield className="w-3 h-3 text-yellow-400" /> Management
              </div>
              <div className="text-[10px] text-yellow-200/70">Admin HQ • PIN: 9999</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-yellow-400 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
