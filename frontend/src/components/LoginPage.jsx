import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  FileCheck2,
  KeyRound,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { api, setStoredToken, setStoredUser } from '../services/api';

export default function LoginPage({ onLoginSuccess, onUseDummy }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Mohon isi username dan password.');
      return;
    }

    setLoading(true);
    setError('');

    const res = await api.login(username, password);
    setLoading(false);

    if (res.data && res.data.access_token) {
      setStoredToken(res.data.access_token);
      setStoredUser(res.data.user);
      onLoginSuccess(res.data.user, false);
    } else {
      if (
        res.error?.includes('500') ||
        res.error?.includes('fetch') ||
        res.error?.includes('Failed')
      ) {
        setError(
          'Server Backend belum berjalan. Pastikan Flask aktif di port 5000, atau masuk lewat Mode Demo.'
        );
      } else {
        setError(res.error || 'Autentikasi gagal. Periksa kembali username dan password.');
      }
    }
  };

  const handleQuickFill = (u, p) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 relative bg-slate-950 bg-cover bg-center bg-no-repeat overflow-hidden"
      style={{ backgroundImage: "url('/login-bg.jpg')" }}
    >
      {/* Overlay & Ambient Glow */}
      <div className="absolute inset-0 bg-slate-950/82 backdrop-blur-[3px]" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[280px] rounded-full bg-amber-500/15 blur-3xl" />

      {/* Main Card */}
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-700/70 rounded-2xl p-7 sm:p-8 shadow-2xl relative z-10 backdrop-blur-xl animate-fade-up">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-600/5 border border-amber-500/30 text-amber-400 mb-3.5 shadow-lg shadow-amber-500/10">
            <ShieldCheck size={28} strokeWidth={2.2} />
          </div>
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-white">SOP-AI</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-md border border-amber-500/30">
              Enterprise K3
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Sistem Tanya-Jawab SOP & Analisis Risiko Insiden K3
          </p>

          {/* Feature Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300">
              <FileCheck2 size={11} className="text-amber-400" />
              RAG Anti-Halusinasi
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-slate-300">
              <Brain size={11} className="text-amber-400" />
              ML Risk Predictor
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-950/70 border border-rose-800/80 text-rose-200 text-xs flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle size={15} className="text-rose-400 flex-shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
            {error.includes('Mode Demo') && (
              <button
                type="button"
                onClick={onUseDummy}
                className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer text-center"
              >
                Masuk ke Mode Demo Sekarang
              </button>
            )}
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <User size={16} />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950/85 border border-slate-700/90 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <KeyRound size={16} />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950/85 border border-slate-700/90 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 disabled:from-slate-700 disabled:to-slate-700 text-slate-950 font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/15 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
            ) : (
              <>
                <span>Masuk ke Portal</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Credentials */}
        <div className="mt-5 pt-4 border-t border-slate-800/90">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 text-center">
            Akun Akses Cepat (Klik untuk Isi)
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleQuickFill('admin', 'admin123')}
              className="py-2.5 px-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/40 text-xs text-left transition-all cursor-pointer"
            >
              <div className="font-bold text-slate-100">Administrator</div>
              <div className="text-[11px] text-amber-300/90 font-mono">admin / admin123</div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('teknisi', 'teknisi123')}
              className="py-2.5 px-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/40 text-xs text-left transition-all cursor-pointer"
            >
              <div className="font-bold text-slate-100">Teknisi Lapangan</div>
              <div className="text-[11px] text-amber-300/90 font-mono">teknisi / teknisi123</div>
            </button>
          </div>
        </div>

        {/* Demo Mode Bypass */}
        <div className="mt-3">
          <button
            type="button"
            onClick={onUseDummy}
            className="w-full py-2.5 px-3 rounded-xl bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles size={14} className="text-amber-400" />
            <span>
              Coba Cepat: <strong>Mode Demo (Tanpa Backend)</strong>
            </span>
          </button>
        </div>

        <div className="mt-5 text-center">
          <p className="text-[11px] text-slate-500">
            Divisi Keselamatan, Kesehatan Kerja & Lingkungan Hidup (K3L)
          </p>
        </div>
      </div>
    </div>
  );
}
