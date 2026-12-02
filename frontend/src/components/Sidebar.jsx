import React from 'react';
import {
  Brain,
  Camera,
  FolderOpen,
  LogOut,
  MessageSquare,
  MessageSquarePlus,
  ShieldCheck,
  Sliders,
  Trash2,
  User,
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onNewChat,
  currentUser,
  onLogout,
  isDummyMode,
  onToggleDummy,
  isOpen,
  onClose,
}) {
  const isAdmin = currentUser?.role === 'admin';

  const navItems = [
    { id: 'chat', label: 'Konsultasi SOP', icon: MessageSquare, badge: 'RAG' },
    { id: 'vision', label: 'Inspeksi APD (CV)', icon: Camera, badge: 'CV' },
    { id: 'incident', label: 'Analisis Insiden', icon: Brain, badge: 'ML' },
    { id: 'documents', label: isAdmin ? 'Dokumen & Statistik' : 'Dokumen SOP', icon: FolderOpen },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-20 md:hidden backdrop-blur-xs"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-30 w-72 bg-slate-950 border-r border-slate-800/90 flex flex-col transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400/20 to-amber-600/5 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/5">
              <ShieldCheck size={21} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                SOP-AI
                <span className="text-[10px] bg-amber-500/15 text-amber-300 font-bold px-1.5 py-0.5 rounded-md border border-amber-500/30">
                  K3
                </span>
              </h1>
              <p className="text-[11px] text-slate-400">Asisten & Analitik K3 Pabrik</p>
            </div>
          </div>
        </div>

        {/* Main Navigation */}
        <div className="p-3 space-y-1 border-b border-slate-800/70">
          <div className="px-2 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Menu Utama
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-500/15 to-amber-500/5 text-amber-200 border border-amber-500/30 shadow-xs'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={16} className={active ? 'text-amber-400' : 'text-slate-500'} />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* New Chat Button */}
        <div className="px-3 pt-3 pb-1">
          <button
            onClick={() => {
              onSelectTab('chat');
              onNewChat();
              if (onClose) onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold text-xs transition-all border border-slate-700/80 hover:border-amber-500/40 cursor-pointer active:scale-[0.99]"
          >
            <MessageSquarePlus size={15} className="text-amber-400" />
            <span>Sesi Chat Baru</span>
          </button>
        </div>

        {/* Chat Sessions */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          <div className="px-2 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Riwayat Percakapan
          </div>

          {sessions.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-slate-500 leading-relaxed">
              Belum ada riwayat. Mulai konsultasi SOP atau K3 sekarang.
            </div>
          ) : (
            sessions.map((sess) => {
              const isActive = activeTab === 'chat' && sess.session_id === activeSessionId;
              return (
                <div
                  key={sess.session_id}
                  className={`group flex items-center gap-1 rounded-xl transition-all ${
                    isActive
                      ? 'bg-slate-800/90 text-white border border-slate-700/90'
                      : 'text-slate-400 hover:bg-slate-900/90 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <button
                    onClick={() => {
                      onSelectTab('chat');
                      onSelectSession(sess.session_id);
                      if (onClose) onClose();
                    }}
                    className="flex-1 flex items-center gap-2.5 px-3 py-2 text-xs text-left min-w-0 cursor-pointer"
                  >
                    <MessageSquare
                      size={13}
                      className={`flex-shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-500'}`}
                    />
                    <span className="truncate font-medium">
                      {sess.title || 'Sesi Percakapan'}
                    </span>
                  </button>
                  {onDeleteSession && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(sess.session_id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 mr-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition-all cursor-pointer"
                      title="Hapus sesi"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Mode Switcher */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/30">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="flex items-center gap-1.5 font-semibold text-[11px]">
              <Sliders size={12} className="text-slate-500" /> Mode Koneksi
            </span>
            <button
              onClick={onToggleDummy}
              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold transition-colors cursor-pointer ${
                isDummyMode
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {isDummyMode ? 'Mode Demo' : 'Backend Aktif'}
            </button>
          </div>
          <p className="text-[10px] text-slate-500 leading-snug">
            {isDummyMode
              ? 'Menggunakan simulasi lokal tanpa server backend.'
              : 'Terhubung ke Flask API & model ML/RAG (port 5000).'}
          </p>
        </div>

        {/* User Profile */}
        <div className="p-3 border-t border-slate-800/80 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600/70 flex items-center justify-center text-slate-200 flex-shrink-0">
              <User size={15} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100 truncate">
                {currentUser?.full_name || currentUser?.username || 'User'}
              </div>
              <div className="text-[10px] text-slate-400 capitalize">
                Role:{' '}
                <span className="text-amber-400 font-semibold">
                  {currentUser?.role || 'Pengguna'}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
            title="Keluar"
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>
    </>
  );
}
