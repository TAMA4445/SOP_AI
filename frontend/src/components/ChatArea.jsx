import React, { useState, useRef, useEffect } from 'react';
import {
  Brain,
  Flame,
  HardHat,
  Loader2,
  Lock,
  Menu,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import ChatMessage from './ChatMessage';

const SUGGESTIONS = [
  {
    tag: 'SOP-01 • LOTO',
    icon: Lock,
    text: 'Bagaimana prosedur sistem kunci kelompok (Group Lockout)?',
  },
  {
    tag: 'SOP-02 • APD',
    icon: HardHat,
    text: 'Apa saja APD yang wajib digunakan saat menangani bahan kimia berbahaya?',
  },
  {
    tag: 'SOP-03 • Kebakaran',
    icon: Flame,
    text: 'Bagaimana langkah darurat saat alarm kebakaran berbunyi di bengkel?',
  },
  {
    tag: 'SOP-01 • Isolasi',
    icon: Wrench,
    text: 'Siapa yang berwenang memasang gembok LOTO pada mesin produksi?',
  },
];

export default function ChatArea({
  messages,
  onSendMessage,
  loading,
  isDummyMode,
  onToggleSidebar,
  onOpenIncidentAnalyzer,
}) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <main className="flex-1 flex flex-col h-screen bg-slate-950 overflow-hidden relative">
      {/* Subtle top ambient glow */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-56 bg-gradient-to-b from-amber-500/[0.04] to-transparent" />

      {/* Header Bar */}
      <header className="h-15 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800/80"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-sm text-white tracking-tight">
              Konsultasi Prosedur SOP & K3
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-semibold">
              <ShieldCheck size={12} />
              RAG Anti-Halusinasi
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenIncidentAnalyzer && (
            <button
              onClick={onOpenIncidentAnalyzer}
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700/80 hover:border-amber-500/40 transition-all cursor-pointer"
            >
              <Brain size={13} />
              <span>Analisis Insiden ML</span>
            </button>
          )}
          {isDummyMode ? (
            <span className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              Mode Demo
            </span>
          ) : (
            <span className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              API Terhubung
            </span>
          )}
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 relative z-0">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-8 animate-fade-up">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-600/5 border border-amber-500/30 text-amber-400 flex items-center justify-center mb-4 shadow-xl shadow-amber-500/10">
              <ShieldCheck size={30} strokeWidth={2.1} />
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight">
              Portal Asisten SOP-AI
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-7 max-w-lg">
              Tanyakan prosedur kerja, standar APD, isolasi LOTO, atau tanggap darurat. Jawaban disusun langsung dari dokumen SOP resmi lengkap dengan rujukan halaman.
            </p>

            <div className="w-full text-left">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3 text-center flex items-center justify-center gap-1.5">
                <Sparkles size={12} className="text-amber-400" />
                Topik Pertanyaan Cepat
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUGGESTIONS.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={i}
                      onClick={() => onSendMessage(item.text)}
                      className="group p-3.5 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-left transition-all cursor-pointer shadow-xs"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                          <Icon size={13} />
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-amber-300/90">
                          {item.tag}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 group-hover:text-white leading-relaxed">
                        {item.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto pb-4">
            {messages.map((msg, index) => (
              <ChatMessage key={index} message={msg} />
            ))}

            {loading && (
              <div className="flex items-center gap-2.5 text-xs text-slate-300 my-4 px-4 py-3 bg-slate-900/90 rounded-2xl border border-slate-800 w-fit shadow-md animate-fade-up">
                <Loader2 size={15} className="animate-spin text-amber-400" />
                <span>Memindai dokumen SOP & menyusun jawaban akurat...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Composer Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/95 p-3 sm:p-4 backdrop-blur-md">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tanyakan prosedur SOP, standar APD, LOTO, atau tanggap darurat..."
              className="w-full resize-none bg-slate-900/90 border border-slate-700/90 rounded-2xl py-3.5 pl-4 pr-14 text-sm text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all max-h-36 shadow-inner"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 transition-all cursor-pointer shadow-md shadow-amber-500/15 disabled:shadow-none disabled:cursor-not-allowed"
            >
              <Send size={15} />
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-500 mt-2">
            Tekan <kbd className="bg-slate-800/90 border border-slate-700 px-1.5 py-0.5 rounded text-[10px] text-slate-300">Enter</kbd> untuk kirim • <kbd className="bg-slate-800/90 border border-slate-700 px-1.5 py-0.5 rounded text-[10px] text-slate-300">Shift+Enter</kbd> baris baru
          </p>
        </div>
      </footer>
    </main>
  );
}
