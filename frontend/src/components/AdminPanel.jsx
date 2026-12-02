import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart3,
  Brain,
  CheckCircle2,
  FileText,
  FolderOpen,
  Loader2,
  Menu,
  MessageSquare,
  RefreshCw,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../services/api';

const DEMO_DOCS = [
  { id: 'doc-1', name: 'SOP_LOTO_v1.pdf', size_bytes: 245760, total_chunks: 34, uploaded_by: 'admin' },
  { id: 'doc-2', name: 'SOP_APD_v1.pdf', size_bytes: 198144, total_chunks: 26, uploaded_by: 'admin' },
  { id: 'doc-3', name: 'SOP_Kebakaran_v1.pdf', size_bytes: 312320, total_chunks: 41, uploaded_by: 'admin' },
];

const DEMO_STATS = {
  totals: { questions: 48, documents: 3, feedback_up: 39, feedback_down: 3 },
  top_questions: [
    { question: 'Bagaimana prosedur sistem kunci kelompok (Group Lockout)?', count: 14 },
    { question: 'Apa saja APD wajib di area kelistrikan?', count: 11 },
    { question: 'Langkah menggunakan APAR metode PASS', count: 8 },
  ],
  top_documents: [
    { doc: 'SOP_LOTO_v1.pdf', count: 21 },
    { doc: 'SOP_APD_v1.pdf', count: 16 },
    { doc: 'SOP_Kebakaran_v1.pdf', count: 11 },
  ],
};

const DEMO_INSIGHTS = {
  total_analyzed: 48,
  topic_distribution: [
    { topic: 'LOTO & Isolasi Energi', count: 19 },
    { topic: 'Alat Pelindung Diri (APD)', count: 15 },
    { topic: 'Kebakaran & Tanggap Darurat', count: 9 },
    { topic: 'Bahan Kimia & B3', count: 5 },
  ],
  clusters: [
    {
      cluster_id: 1,
      dominant_topic: 'LOTO & Isolasi Energi',
      keywords: ['loto', 'kunci', 'mesin', 'group'],
      question_count: 19,
      satisfaction_pct: 92,
      is_knowledge_gap: false,
      sample_questions: ['Bagaimana prosedur sistem kunci kelompok (Group Lockout)?'],
    },
    {
      cluster_id: 2,
      dominant_topic: 'Bahan Kimia & B3',
      keywords: ['limbah', 'b3', 'tumpahan', 'msds'],
      question_count: 5,
      satisfaction_pct: 40,
      is_knowledge_gap: true,
      sample_questions: ['Dimana lokasi penyimpanan sementara drum limbah B3?'],
    },
  ],
  knowledge_gaps: [
    {
      topic: 'Bahan Kimia & B3',
      keywords: ['limbah', 'b3', 'tumpahan'],
      reason: 'Sebagian pertanyaan belum ditemukan di dokumen SOP yang terindeks',
      sample_question: 'Dimana lokasi penyimpanan sementara drum limbah B3?',
    },
  ],
};

function formatBytes(bytes = 0) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminPanel({ currentUser, isDummyMode, onToggleSidebar }) {
  const isAdmin = currentUser?.role === 'admin';
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const fileInputRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    if (isDummyMode) {
      setDocuments(DEMO_DOCS);
      setStats(isAdmin ? DEMO_STATS : null);
      setInsights(isAdmin ? DEMO_INSIGHTS : null);
      setLoading(false);
      return;
    }

    const [docRes, statsRes, insightsRes] = await Promise.all([
      api.getDocuments(),
      isAdmin ? api.getStats() : Promise.resolve({ data: null }),
      isAdmin ? api.getMlInsights() : Promise.resolve({ data: null }),
    ]);

    if (docRes.data?.documents) setDocuments(docRes.data.documents);
    if (statsRes.data) setStats(statsRes.data);
    if (insightsRes.data) setInsights(insightsRes.data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [isDummyMode, isAdmin]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setStatusMsg({ type: 'error', text: 'Hanya file PDF yang diperbolehkan.' });
      return;
    }

    if (isDummyMode) {
      const newDoc = {
        id: 'demo-' + Date.now(),
        name: file.name,
        size_bytes: file.size,
        total_chunks: Math.max(8, Math.round(file.size / 6000)),
        uploaded_by: currentUser?.username || 'admin',
      };
      setDocuments((prev) => [newDoc, ...prev]);
      setStatusMsg({ type: 'success', text: `Simulasi upload "${file.name}" berhasil.` });
      return;
    }

    setUploading(true);
    setStatusMsg(null);
    const res = await api.uploadDocument(file);
    setUploading(false);

    if (res.data) {
      setStatusMsg({
        type: 'success',
        text: `Berhasil mengunggah & mengindeks "${res.data.name}" (${res.data.total_chunks} chunks).`,
      });
      loadData();
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Gagal mengunggah dokumen.' });
    }
  };

  const handleDelete = async (doc) => {
    if (isDummyMode) {
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      return;
    }
    const res = await api.deleteDocument(doc.id);
    if (res.data) {
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      setStatusMsg({ type: 'success', text: `Dokumen "${doc.name}" dihapus.` });
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Gagal menghapus dokumen.' });
    }
  };

  const totals = stats?.totals || {};
  const totalFeedback = (totals.feedback_up || 0) + (totals.feedback_down || 0);
  const satisfaction = totalFeedback
    ? Math.round(((totals.feedback_up || 0) / totalFeedback) * 100)
    : 0;

  return (
    <main className="flex-1 flex flex-col h-screen bg-slate-950 overflow-hidden">
      {/* Header */}
      <header className="h-15 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800/80"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <FolderOpen size={17} />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white tracking-tight">
                {isAdmin ? 'Dokumen SOP & Dashboard Statistik' : 'Daftar Dokumen SOP Resmi'}
              </h2>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                {isAdmin
                  ? 'Kelola basis pengetahuan PDF dan pantau analitik pertanyaan K3'
                  : 'Referensi dokumen SOP yang terindeks di sistem'}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadData}
          className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
          title="Muat ulang"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* KPI Cards (Admin Only) */}
          {isAdmin && stats && (
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-up">
              <div className="p-5 rounded-2xl bg-slate-900/75 border border-slate-800/90">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                  <span>Total Pertanyaan</span>
                  <MessageSquare size={15} className="text-amber-400" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {totals.questions ?? totals.total_questions ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Interaksi tercatat di sistem</div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/75 border border-slate-800/90">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                  <span>Dokumen Terindeks</span>
                  <FileText size={15} className="text-sky-400" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {totals.documents ?? documents.length}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">PDF SOP aktif di ChromaDB</div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/75 border border-slate-800/90">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                  <span>Kepuasan Jawaban</span>
                  <ThumbsUp size={15} className="text-emerald-400" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {totalFeedback ? `${satisfaction}%` : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {totals.feedback_up || 0} positif • {totals.feedback_down || 0} negatif
                </div>
              </div>
            </section>
          )}

          {/* Document Management Card */}
          <section className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText size={16} className="text-amber-400" />
                  Basis Dokumen SOP ({documents.length})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Dokumen PDF yang diunggah otomatis di-chunk dan masuk ke pencarian RAG.
                </p>
              </div>

              {isAdmin && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-lg shadow-amber-500/15"
                  >
                    {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    <span>{uploading ? 'Mengunggah...' : 'Upload PDF SOP'}</span>
                  </button>
                </>
              )}
            </div>

            {statusMsg && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                  statusMsg.type === 'success'
                    ? 'bg-emerald-950/60 border-emerald-800/70 text-emerald-200'
                    : 'bg-rose-950/60 border-rose-800/70 text-rose-200'
                }`}
              >
                {statusMsg.type === 'success' ? (
                  <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0" />
                ) : (
                  <AlertCircle size={14} className="text-rose-400 flex-shrink-0" />
                )}
                <span>{statusMsg.text}</span>
              </div>
            )}

            {loading ? (
              <div className="py-10 flex items-center justify-center text-xs text-slate-400 gap-2">
                <Loader2 size={16} className="animate-spin text-amber-400" />
                Memuat daftar dokumen...
              </div>
            ) : documents.length === 0 ? (
              <div className="py-10 text-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-400">
                Belum ada dokumen PDF yang diunggah.
                {isAdmin && ' Klik tombol "Upload PDF SOP" di atas untuk menambahkan dokumen pertama.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 border border-slate-800/80 rounded-xl overflow-hidden bg-slate-950/50">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                          {doc.name}
                        </div>
                        <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                          <span>{formatBytes(doc.size_bytes)}</span>
                          <span>• {doc.total_chunks ?? 0} chunks</span>
                          {doc.uploaded_by && <span>• oleh {doc.uploaded_by}</span>}
                        </div>
                      </div>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(doc)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Hapus dokumen"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Top Questions & Top Documents (Admin Only) */}
          {isAdmin && stats && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <BarChart3 size={14} className="text-amber-400" />
                  Pertanyaan Paling Sering
                </h4>
                {(stats.top_questions || []).length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada data pertanyaan.</p>
                ) : (
                  <div className="space-y-2.5">
                    {stats.top_questions.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs"
                      >
                        <span className="text-slate-200 leading-relaxed">{item.question}</span>
                        <span className="font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md flex-shrink-0">
                          {item.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <FileText size={14} className="text-sky-400" />
                  SOP Paling Sering Dirujuk
                </h4>
                {(stats.top_documents || []).length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada data rujukan dokumen.</p>
                ) : (
                  <div className="space-y-2.5">
                    {stats.top_documents.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs"
                      >
                        <span className="text-slate-200 truncate">{item.doc}</span>
                        <span className="font-mono font-bold text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded-md flex-shrink-0">
                          {item.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ML Topic Insights & K-Means Clustering (Admin Only) */}
          {isAdmin && insights && (
            <section className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-6 space-y-5 animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Brain size={16} className="text-amber-400" />
                    ML Topic Insights & Knowledge Gap (K-Means Clustering)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pengelompokan otomatis {insights.total_analyzed || 0} pertanyaan pengguna untuk mendeteksi topik populer dan celah dokumen SOP.
                  </p>
                </div>
                <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <Sparkles size={11} />
                  scikit-learn K-Means
                </span>
              </div>

              {insights.total_analyzed === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500">
                  Belum cukup data pertanyaan untuk dilakukan clustering K-Means. Ajukan beberapa pertanyaan di menu Konsultasi SOP terlebih dahulu.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Topic Distribution */}
                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Distribusi Topik (Klasifikasi ML)
                    </div>
                    {(insights.topic_distribution || []).map((t, idx) => {
                      const pct = Math.round((t.count / Math.max(insights.total_analyzed, 1)) * 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-200 font-medium truncate">{t.topic}</span>
                            <span className="font-mono text-amber-300">{t.count} ({pct}%)</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400"
                              style={{ width: `${Math.max(pct, 4)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Clusters & Knowledge Gaps */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Klaster Pertanyaan & Deteksi Knowledge Gap
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(insights.clusters || []).map((cl) => (
                        <div
                          key={cl.cluster_id}
                          className={`p-3.5 rounded-xl border text-xs ${
                            cl.is_knowledge_gap
                              ? 'bg-rose-950/25 border-rose-500/40'
                              : 'bg-slate-950/70 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="font-bold text-slate-100 truncate">
                              {cl.dominant_topic}
                            </span>
                            {cl.is_knowledge_gap ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1 flex-shrink-0">
                                <AlertTriangle size={10} />
                                Gap
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 flex-shrink-0">
                                {cl.question_count} tanya
                              </span>
                            )}
                          </div>
                          {cl.keywords?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2">
                              {cl.keywords.map((kw, i) => (
                                <span
                                  key={i}
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-amber-300/90 border border-slate-800"
                                >
                                  #{kw}
                                </span>
                              ))}
                            </div>
                          )}
                          {cl.sample_questions?.[0] && (
                            <p className="text-[11px] text-slate-400 line-clamp-2">
                              "{cl.sample_questions[0]}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
