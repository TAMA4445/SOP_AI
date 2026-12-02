import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  FileText,
  HardHat,
  Image as ImageIcon,
  Loader2,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';

export default function VisionInspector({ isDummyMode, onToggleSidebar, onAskAboutSop }) {
  const [mode, setMode] = useState('webcam'); // 'webcam' | 'upload'
  const [cameraActive, setCameraActive] = useState(false);
  const [liveScan, setLiveScan] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!isDummyMode) {
      loadHistory();
    }
    return () => {
      stopCamera();
    };
  }, [isDummyMode]);

  useEffect(() => {
    if (!liveScan || !cameraActive || isDummyMode) return;
    const timer = setInterval(async () => {
      if (busyRef.current || !videoRef.current || !canvasRef.current) return;
      busyRef.current = true;
      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const res = await api.detectVisionBase64(dataUrl, false);
        if (res.data) {
          setResult(res.data);
          setPreviewUrl(dataUrl);
        }
      } finally {
        busyRef.current = false;
      }
    }, 1100);
    return () => clearInterval(timer);
  }, [liveScan, cameraActive, isDummyMode]);

  const loadHistory = async () => {
    const res = await api.getVisionHistory();
    if (res.data?.inspections) {
      setHistory(res.data.inspections);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err) {
      setCameraError(
        'Tidak dapat mengakses kamera webcam. Pastikan izin kamera di browser diizinkan atau gunakan tab Upload Foto Manual.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    setLiveScan(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const simulateResult = (imgDataUrl) => ({
    id: 'demo-' + Date.now(),
    engine: 'sklearn-cv (Mode Demo)',
    overall_status: 'PELANGGARAN APD',
    compliance_score: 67,
    summary:
      'Simulasi deteksi: Wearpack & Sepatu Safety terdeteksi, namun Helm Safety belum terdeteksi. Lengkapi APD sesuai SOP-02.',
    checklist: [
      { item: 'Helm Safety', status: 'violation', confidence: 0.78 },
      { item: 'Wearpack / Coverall', status: 'compliant', confidence: 0.84 },
      { item: 'Sepatu Safety', status: 'compliant', confidence: 0.76 },
    ],
    detections: [
      { class: 'no_helmet', label: 'Tanpa Helm Safety', confidence: 0.78, is_violation: true },
      { class: 'coverall', label: 'Wearpack / Coverall', confidence: 0.84, is_violation: false },
      { class: 'safety_shoes', label: 'Sepatu Safety', confidence: 0.76, is_violation: false },
    ],
    violations: ['Tanpa Helm Safety'],
    annotated_image: imgDataUrl,
    recommended_sop: {
      doc: 'SOP_APD_v1.pdf',
      page: 2,
      snippet:
        'Tabel 2.1 Matriks Wajib APD: Karyawan wajib mengenakan helm keselamatan, wearpack/coverall, dan sepatu safety sesuai zona bahaya.',
    },
    source_mode: mode,
    created_at: new Date().toISOString(),
  });

  const handleCaptureWebcam = async () => {
    if (!videoRef.current || !canvasRef.current || loading) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPreviewUrl(dataUrl);
    setLoading(true);
    setError('');

    if (isDummyMode) {
      setTimeout(() => {
        const sim = simulateResult(dataUrl);
        setResult(sim);
        setHistory((prev) => [sim, ...prev]);
        setLoading(false);
      }, 600);
      return;
    }

    const res = await api.detectVisionBase64(dataUrl);
    setLoading(false);
    if (res.data) {
      setResult(res.data);
      setHistory((prev) => [res.data, ...prev]);
    } else {
      setError(res.error || 'Gagal menjalankan deteksi CV.');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);

    setLoading(true);
    setError('');

    if (isDummyMode) {
      setTimeout(() => {
        const sim = simulateResult(URL.createObjectURL(file));
        setResult(sim);
        setHistory((prev) => [sim, ...prev]);
        setLoading(false);
      }, 600);
      return;
    }

    const res = await api.detectVisionFile(file);
    setLoading(false);
    if (res.data) {
      setResult(res.data);
      setHistory((prev) => [res.data, ...prev]);
    } else {
      setError(res.error || 'Gagal menjalankan deteksi CV pada gambar.');
    }
  };

  const isCompliant = result?.overall_status === 'AMAN / LENGKAP';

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
              <HardHat size={17} />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white tracking-tight">
                Inspeksi APD Computer Vision
              </h2>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Deteksi otomatis Helm Safety, Wearpack/Coverall, dan Sepatu Safety via Webcam atau Upload Foto
              </p>
            </div>
          </div>
        </div>

        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
          Dataset: k3_vision (7 Kelas)
        </span>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Mode Switcher + Capture Panel */}
          <section className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setMode('webcam')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mode === 'webcam'
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Camera size={14} />
                  <span>Kamera Webcam</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode('upload');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mode === 'upload'
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Upload size={14} />
                  <span>Upload Foto Manual</span>
                </button>
              </div>

              {mode === 'webcam' && (
                <div className="flex items-center gap-2">
                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera size={14} className="text-amber-400" />
                      <span>Nyalakan Kamera</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleCaptureWebcam}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer"
                      >
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                        <span>Cekrek & Deteksi</span>
                      </button>
                      {!isDummyMode && (
                        <button
                          type="button"
                          onClick={() => setLiveScan((v) => !v)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                            liveScan
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                          }`}
                        >
                          <Activity size={14} className={liveScan ? 'animate-pulse text-emerald-400' : ''} />
                          <span>{liveScan ? 'Live Scan: ON' : 'Live Scan'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 cursor-pointer"
                        title="Matikan kamera"
                      >
                        <CameraOff size={15} />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {cameraError && (
              <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-800/60 text-amber-200 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="text-amber-400 flex-shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/70 text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="text-rose-400 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Webcam View or Upload Dropzone */}
            {mode === 'webcam' ? (
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video max-h-[380px] flex items-center justify-center">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-8 space-y-3">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400">
                      <Camera size={26} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-200">Kamera Webcam Siap Digunakan</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Klik "Nyalakan Kamera" lalu tekan "Cekrek & Deteksi APD" untuk inspeksi langsung.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Aktifkan Webcam Sekarang
                    </button>
                  </div>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl border-2 border-dashed border-slate-700/90 hover:border-amber-500/60 bg-slate-950/70 p-10 text-center transition-all cursor-pointer group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 border border-slate-800 group-hover:border-amber-500/40 flex items-center justify-center text-amber-400 mb-3">
                  {loading ? <Loader2 size={26} className="animate-spin" /> : <ImageIcon size={26} />}
                </div>
                <p className="text-sm font-bold text-slate-100">
                  {loading ? 'Sedang menjalankan model Computer Vision...' : 'Klik untuk Pilih Foto Pekerja (JPG / PNG)'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Foto langsung dianalisis untuk mengecek Helm Safety, Wearpack/Coverall, dan Sepatu Safety.
                </p>
              </div>
            )}
          </section>

          {/* Detection Results */}
          {result && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-up">
              {/* Left: Annotated Image */}
              <div className="lg:col-span-6 rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-200">Hasil Deteksi Visual</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                    {result.engine}
                  </span>
                </div>
                <div className="flex-1 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center min-h-[240px]">
                  <img
                    src={result.annotated_image || previewUrl}
                    alt="Hasil deteksi APD"
                    className="max-h-[360px] w-auto object-contain"
                  />
                </div>
              </div>

              {/* Right: Compliance Checklist & SOP */}
              <div className="lg:col-span-6 rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                      Status Kepatuhan K3
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {isCompliant ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
                          <ShieldCheck size={16} />
                          {result.overall_status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold px-3 py-1 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/40">
                          <ShieldAlert size={16} />
                          {result.overall_status}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Skor APD</div>
                    <div className="text-2xl font-extrabold font-mono text-white">
                      {result.compliance_score}%
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  {result.summary}
                </p>

                {/* Checklist */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Checklist Kelengkapan APD
                  </div>
                  {(result.checklist || []).map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-950/75 border border-slate-800 text-xs"
                    >
                      <span className="font-semibold text-slate-100 flex items-center gap-2">
                        {c.status === 'compliant' ? (
                          <CheckCircle2 size={15} className="text-emerald-400" />
                        ) : c.status === 'violation' ? (
                          <XCircle size={15} className="text-rose-400" />
                        ) : (
                          <AlertTriangle size={15} className="text-amber-400" />
                        )}
                        {c.item}
                      </span>
                      <span
                        className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                          c.status === 'compliant'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : c.status === 'violation'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {c.status === 'compliant'
                          ? `Patuh (${Math.round(c.confidence * 100)}%)`
                          : c.status === 'violation'
                          ? `Tidak Lengkap (${Math.round(c.confidence * 100)}%)`
                          : 'Tidak Terdeteksi'}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Recommended SOP */}
                {result.recommended_sop && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                      <span className="flex items-center gap-1.5">
                        <FileText size={13} />
                        {result.recommended_sop.doc}
                      </span>
                      <span className="font-mono text-[10px]">Hal. {result.recommended_sop.page}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {result.recommended_sop.snippet}
                    </p>
                    {onAskAboutSop && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAboutSop(
                            `Berdasarkan SOP_APD_v1.pdf, apa sanksi dan prosedur wajib jika pekerja terdeteksi ${
                              result.violations?.length
                                ? result.violations.join(', ')
                                : 'tidak melengkapi APD'
                            }?`
                          )
                        }
                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 pt-1 cursor-pointer"
                      >
                        <span>Tanyakan aturan APD ke SOP-AI</span>
                        <ArrowUpRight size={12} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Recent Inspection History */}
          {history.length > 0 && (
            <section className="rounded-2xl bg-slate-900/50 border border-slate-800/80 p-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" />
                Riwayat Inspeksi Visual Terakhir
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {history.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-100 flex items-center gap-2">
                        <span>{item.overall_status}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          ({item.source_mode})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">{item.summary}</p>
                    </div>
                    <span className="font-mono font-bold text-amber-300 flex-shrink-0">
                      {item.compliance_score}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
