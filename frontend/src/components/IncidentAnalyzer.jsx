import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Menu,
  ShieldAlert,
  Sparkles,
  Tag,
} from 'lucide-react';
import { api } from '../services/api';

const EXAMPLE_INCIDENTS = [
  {
    label: 'LOTO / Mesin Menyala',
    text: 'Saat teknisi melakukan pembersihan roller conveyor, mesin tiba-tiba menyala karena sakelar utama tidak dikunci dengan gembok LOTO.',
  },
  {
    label: 'Tumpahan Bahan Kimia',
    text: 'Drum berisi cairan asam korosif bocor saat dipindahkan dengan forklift di area gudang B3 dan menimbulkan uap menyengat.',
  },
  {
    label: 'Kerja di Ketinggian',
    text: 'Pekerja hampir terjatuh dari perancah setinggi 3 meter karena kait full-body harness tidak terpasang pada anchor point.',
  },
  {
    label: 'Percikan Api Pengelasan',
    text: 'Percikan api dari pekerjaan pengelasan pipa mengenai tumpukan kardus di dekat area kerja dan memicu api kecil.',
  },
];

const LEVEL_STYLE = {
  I: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    bar: 'bg-emerald-400',
    glow: 'from-emerald-500/15 to-transparent border-emerald-500/30',
  },
  II: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    bar: 'bg-sky-400',
    glow: 'from-sky-500/15 to-transparent border-sky-500/30',
  },
  III: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    bar: 'bg-amber-400',
    glow: 'from-amber-500/15 to-transparent border-amber-500/30',
  },
  IV: {
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    bar: 'bg-orange-400',
    glow: 'from-orange-500/15 to-transparent border-orange-500/30',
  },
  V: {
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    bar: 'bg-rose-500',
    glow: 'from-rose-500/20 to-transparent border-rose-500/40',
  },
};

function simulateLocalAnalysis(description) {
  const q = description.toLowerCase();
  let level = 'III';
  let severity = 'Sedang';
  let category = 'Keselamatan Umum K3';
  let sops = [
    {
      doc: 'SOP_Investigasi_Insiden_v1.pdf',
      page: 1,
      snippet: 'Kewajiban pelaporan kejadian kecelakaan/near miss maksimal 1x24 jam dan analisis akar penyebab (RCA).',
    },
  ];

  if (q.includes('loto') || q.includes('mesin') || q.includes('sakelar') || q.includes('gembok')) {
    level = 'IV';
    severity = 'Tinggi';
    category = 'LOTO & Isolasi Energi';
    sops = [
      {
        doc: 'SOP_LOTO_v1.pdf',
        page: 3,
        snippet: 'Setiap teknisi wajib memasang gembok pribadi dan memverifikasi kondisi nol energi sebelum perawatan mesin.',
      },
      ...sops,
    ];
  } else if (q.includes('kimia') || q.includes('asam') || q.includes('bocor') || q.includes('b3')) {
    level = 'IV';
    severity = 'Tinggi';
    category = 'Bahan Kimia & Tumpahan B3';
    sops = [
      {
        doc: 'SOP_Tumpahan_Kimia_v1.pdf',
        page: 2,
        snippet: 'Isolasi area tumpahan bahan kimia, gunakan spill kit, dan lakukan dekontaminasi petugas sesuai MSDS.',
      },
      ...sops,
    ];
  } else if (q.includes('jatuh') || q.includes('ketinggian') || q.includes('perancah') || q.includes('harness')) {
    level = 'V';
    severity = 'Kritis';
    category = 'Kerja di Ketinggian';
    sops = [
      {
        doc: 'SOP_Kerja_Ketinggian_v1.pdf',
        page: 2,
        snippet: 'Pekerjaan di atas 1,8 meter wajib izin kerja ketinggian dan penggunaan full-body harness ganda pada anchor point.',
      },
      ...sops,
    ];
  } else if (q.includes('api') || q.includes('las') || q.includes('kebakaran') || q.includes('percikan')) {
    level = 'IV';
    severity = 'Tinggi';
    category = 'Pekerjaan Panas & Kebakaran';
    sops = [
      {
        doc: 'SOP_Pengelasan_v1.pdf',
        page: 2,
        snippet: 'Bersihkan material mudah terbakar radius 10 meter dan siagakan APAR serta fire watch selama pengelasan.',
      },
      {
        doc: 'SOP_Kebakaran_v1.pdf',
        page: 4,
        snippet: 'Terapkan metode PASS pada APAR untuk pemadaman api tahap awal.',
      },
    ];
  }

  const probs =
    level === 'V'
      ? { I: 0.04, II: 0.08, III: 0.14, IV: 0.28, V: 0.46 }
      : level === 'IV'
      ? { I: 0.05, II: 0.11, III: 0.21, IV: 0.44, V: 0.19 }
      : { I: 0.12, II: 0.2, III: 0.42, IV: 0.18, V: 0.08 };

  return {
    id: 'demo-' + Date.now(),
    description,
    predicted_level: level,
    severity,
    confidence: probs[level],
    probabilities: probs,
    category,
    recommended_action:
      level === 'V'
        ? 'STOP WORK segera! Amankan area dan hubungi tim tanggap darurat & HSE sekarang juga.'
        : 'Isolasi area terdampak, verifikasi kepatuhan SOP terkait, dan laporkan ke supervisor/HSE.',
    risk_explanation: `Level ${level} dari skala I-V (Simulasi Lokal). Prediksi indikatif, bukan pengganti penilaian ahli K3.`,
    related_sops: sops,
    created_at: new Date().toISOString(),
  };
}

export default function IncidentAnalyzer({ isDummyMode, onToggleSidebar, onAskAboutSop }) {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isDummyMode) {
      loadHistory();
    }
  }, [isDummyMode]);

  const loadHistory = async () => {
    const res = await api.getIncidents();
    if (res.data?.incidents) {
      setHistory(res.data.incidents);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!description.trim() || loading) return;

    setLoading(true);
    setError('');

    if (isDummyMode) {
      setTimeout(() => {
        const sim = simulateLocalAnalysis(description.trim());
        setResult(sim);
        setHistory((prev) => [sim, ...prev]);
        setLoading(false);
      }, 500);
      return;
    }

    const res = await api.analyzeIncident(description.trim());
    setLoading(false);

    if (res.data) {
      setResult(res.data);
      setHistory((prev) => [res.data, ...prev.filter((item) => item.id !== res.data.id)]);
    } else {
      setError(res.error || 'Gagal menganalisis insiden. Pastikan backend aktif.');
    }
  };

  const levelStyle = result ? LEVEL_STYLE[result.predicted_level] || LEVEL_STYLE.III : LEVEL_STYLE.III;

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
              <Brain size={17} />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white tracking-tight">
                Analisis Risiko Insiden K3
              </h2>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Prediksi Level Risiko (I–V) dengan TF-IDF + Random Forest & Rekomendasi SOP
              </p>
            </div>
          </div>
        </div>

        <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
          <Activity size={12} />
          ML Model Aktif
        </span>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Input Card */}
          <section className="rounded-2xl bg-slate-900/70 border border-slate-800/90 p-5 sm:p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldAlert size={16} className="text-amber-400" />
                  Input Kronologi Kejadian / Near Miss
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Jelaskan kondisi bahaya atau insiden lapangan untuk mendapatkan prediksi tingkat risiko dan SOP rujukan.
                </p>
              </div>
            </div>

            {/* Quick Examples */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {EXAMPLE_INCIDENTS.map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setDescription(ex.text)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-amber-300 border border-slate-700/80 hover:border-amber-500/40 transition-all cursor-pointer flex items-center gap-1"
                >
                  <Sparkles size={11} className="text-amber-400" />
                  {ex.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAnalyze} className="space-y-3">
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Saat teknisi melakukan perbaikan mesin conveyor, sumber daya listrik belum dikunci LOTO sehingga motor sempat berputar mendadak..."
                className="w-full rounded-xl bg-slate-950/90 border border-slate-700/90 p-3.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all resize-none"
              />

              {error && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/70 text-rose-200 text-xs flex items-center gap-2">
                  <AlertTriangle size={14} className="text-rose-400 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500">
                  * Hasil bersifat indikatif sebagai alat bantu awal, bukan pengganti penilaian resmi ahli K3.
                </span>
                <button
                  type="submit"
                  disabled={!description.trim() || loading}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-lg shadow-amber-500/15 cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
                >
                  {loading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Menganalisis...</span>
                    </>
                  ) : (
                    <>
                      <Brain size={15} />
                      <span>Analisis Risiko ML</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Analysis Result */}
          {result && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-up">
              {/* Left: Risk Summary + Probability Chart */}
              <div className={`lg:col-span-7 rounded-2xl bg-gradient-to-br ${levelStyle.glow} bg-slate-900/80 border p-5 sm:p-6 space-y-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
                      Hasil Prediksi Tingkat Risiko
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-2xl font-extrabold px-3.5 py-1 rounded-xl border ${levelStyle.badge}`}>
                        Level {result.predicted_level}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-white">{result.severity}</div>
                        <div className="text-xs text-slate-400">
                          Confidence:{' '}
                          <span className="font-mono font-semibold text-slate-200">
                            {Math.round((result.confidence || 0) * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-700/80 text-slate-200">
                    <Tag size={13} className="text-amber-400" />
                    {result.category}
                  </span>
                </div>

                {/* Recommended Action */}
                <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800/90">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 mb-1 flex items-center gap-1.5">
                    <CheckCircle2 size={13} />
                    Rekomendasi Tindakan Awal
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {result.recommended_action}
                  </p>
                </div>

                {/* Probability Bars */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Distribusi Probabilitas Model (Level I – V)
                  </div>
                  <div className="space-y-2">
                    {['I', 'II', 'III', 'IV', 'V'].map((lvl) => {
                      const val = result.probabilities?.[lvl] ?? 0;
                      const pct = Math.round(val * 100);
                      const isWinner = lvl === result.predicted_level;
                      return (
                        <div key={lvl} className="flex items-center gap-3 text-xs">
                          <span
                            className={`w-14 font-mono font-semibold ${
                              isWinner ? 'text-white' : 'text-slate-400'
                            }`}
                          >
                            Level {lvl}
                          </span>
                          <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isWinner ? LEVEL_STYLE[lvl].bar : 'bg-slate-600'
                              }`}
                              style={{ width: `${Math.max(pct, 2)}%` }}
                            />
                          </div>
                          <span
                            className={`w-10 text-right font-mono ${
                              isWinner ? 'text-amber-300 font-bold' : 'text-slate-400'
                            }`}
                          >
                            {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Related SOPs */}
              <div className="lg:col-span-5 rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between mb-3.5">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <BookOpen size={15} className="text-amber-400" />
                    SOP Terkait ({result.related_sops?.length || 0})
                  </h4>
                </div>

                <div className="space-y-2.5 flex-1">
                  {(result.related_sops || []).map((sop, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 truncate">
                          <FileText size={13} className="text-amber-400 flex-shrink-0" />
                          <span className="truncate">{sop.doc}</span>
                        </span>
                        {sop.page && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 flex-shrink-0">
                            Hal. {sop.page}
                          </span>
                        )}
                      </div>
                      {sop.snippet && (
                        <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                          {sop.snippet}
                        </p>
                      )}
                      {onAskAboutSop && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskAboutSop(
                              `Berdasarkan ${sop.doc}, bagaimana prosedur penanganan yang tepat untuk kejadian: "${result.description}"?`
                            )
                          }
                          className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          <span>Tanyakan detail ke SOP-AI</span>
                          <ArrowUpRight size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Recent Incident History */}
          {history.length > 0 && (
            <section className="rounded-2xl bg-slate-900/50 border border-slate-800/80 p-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" />
                Riwayat Analisis Terakhir
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {history.slice(0, 6).map((item) => {
                  const st = LEVEL_STYLE[item.predicted_level] || LEVEL_STYLE.III;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setResult(item)}
                      className="text-left p-3 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${st.badge}`}>
                          Level {item.predicted_level} • {item.severity}
                        </span>
                        <span className="text-[10px] text-slate-500">{item.category}</span>
                      </div>
                      <p className="text-xs text-slate-300 line-clamp-2">{item.description}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
