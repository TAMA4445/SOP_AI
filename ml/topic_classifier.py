"""Klasifikasi topik K3 otomatis menggunakan TF-IDF + Logistic Regression (scikit-learn)."""

from __future__ import annotations

from functools import lru_cache

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# Dataset pelatihan ringkas untuk klasifikasi topik SOP K3 (Bahasa Indonesia & istilah teknis)
_TRAINING_SAMPLES: list[tuple[str, str]] = [
    # LOTO
    ("Bagaimana prosedur sistem kunci kelompok Group Lockout pada mesin?", "LOTO & Isolasi Energi"),
    ("Siapa yang berwenang memasang gembok LOTO dan tagout?", "LOTO & Isolasi Energi"),
    ("Langkah isolasi energi listrik dan pneumatik sebelum perbaikan mesin", "LOTO & Isolasi Energi"),
    ("Verifikasi zero energy state sebelum maintenance conveyor", "LOTO & Isolasi Energi"),
    ("Sakelar utama mesin harus digembok padlock pribadi", "LOTO & Isolasi Energi"),
    # APD
    ("Apa saja APD wajib untuk teknisi di area produksi dan bengkel?", "Alat Pelindung Diri (APD)"),
    ("Standar pemakaian helm safety kacamata goggles dan sepatu safety", "Alat Pelindung Diri (APD)"),
    ("Sarung tangan isolasi listrik dan masker respirator yang harus dipakai", "Alat Pelindung Diri (APD)"),
    ("Masa pakai helm keselamatan dan penggantian alat pelindung diri", "Alat Pelindung Diri (APD)"),
    ("Kapan wajib memakai face shield dan ear plug di area bising?", "Alat Pelindung Diri (APD)"),
    # Kebakaran
    ("Bagaimana cara menggunakan APAR dengan metode PASS saat kebakaran?", "Kebakaran & Tanggap Darurat"),
    ("Langkah darurat ketika alarm kebakaran berbunyi dan evakuasi", "Kebakaran & Tanggap Darurat"),
    ("Prosedur inspeksi hidran dan pemadaman api tahap awal", "Kebakaran & Tanggap Darurat"),
    ("Lokasi titik kumpul assembly point dan tugas floor warden saat darurat", "Kebakaran & Tanggap Darurat"),
    ("Asap tebal dan percikan api muncul dari ruang panel", "Kebakaran & Tanggap Darurat"),
    # Kerja Ketinggian
    ("Syarat izin kerja di ketinggian di atas 1.8 meter", "Kerja di Ketinggian"),
    ("Penggunaan full body harness ganda dan anchor point pada scaffolding", "Kerja di Ketinggian"),
    ("Inspeksi perancah dan pengamanan tangga kerja sebelum naik atap", "Kerja di Ketinggian"),
    ("Pekerja hampir terjatuh dari perancah saat memasang lampu", "Kerja di Ketinggian"),
    # Ruang Terbatas
    ("Prosedur masuk ke ruang terbatas confined space dan tangki", "Ruang Terbatas"),
    ("Pengujian gas beracun kadar oksigen dan ventilasi mekanis sebelum masuk", "Ruang Terbatas"),
    ("Peran safety standby dan permit masuk saluran tertutup", "Ruang Terbatas"),
    # B3 & Kimia
    ("Cara menangani tumpahan bahan kimia berbahaya dengan spill kit", "Bahan Kimia & B3"),
    ("Penyimpanan drum bahan kimia korosif dan limbah B3 sesuai MSDS", "Bahan Kimia & B3"),
    ("Prosedur dekontaminasi petugas akibat kebocoran cairan asam", "Bahan Kimia & B3"),
    ("Pelabelan simbol bahaya B3 dan pengangkutan limbah ke TPS", "Bahan Kimia & B3"),
    # Forklift & Alat Angkat
    ("Aturan batas kecepatan dan checklist harian sebelum mengoperasikan forklift", "Forklift & Alat Angkat"),
    ("Syarat lisensi SIO operator forklift dan crane angkat beban", "Forklift & Alat Angkat"),
    ("Inspeksi wire rope sling dan batas beban aman overhead crane", "Forklift & Alat Angkat"),
    ("Larangan melintas di bawah beban gantung dan tugas rigger", "Forklift & Alat Angkat"),
    # Pengelasan
    ("Prosedur izin kerja panas hot work permit untuk pengelasan", "Pekerjaan Panas & Las"),
    ("Pembersihan material mudah terbakar radius 10 meter dan fire watch", "Pekerjaan Panas & Las"),
    ("Keselamatan pekerjaan gerinda dan proteksi percikan las", "Pekerjaan Panas & Las"),
    # Kelistrikan
    ("Keselamatan instalasi listrik inspeksi grounding dan bahaya arc flash", "Kelistrikan Pabrik"),
    ("Pekerjaan panel tegangan tinggi dengan perkakas berisolasi IEC", "Kelistrikan Pabrik"),
    ("Kabel terkelupas berisiko korsleting dan sengatan listrik", "Kelistrikan Pabrik"),
    # Boiler & Kompresor
    ("Pemeriksaan level air drum boiler dan pengujian safety valve", "Boiler & Kompresor"),
    ("Penanganan kondisi overpressure pada ketel uap dan kompresor udara", "Boiler & Kompresor"),
    ("Drainase kondensat harian kompresor bertekanan tinggi", "Boiler & Kompresor"),
    # P3K & Insiden
    ("Pertolongan pertama pada kecelakaan kerja P3K dan isi kotak P3K", "P3K & Investigasi Insiden"),
    ("Alur pelaporan insiden near miss 1x24 jam dan analisis akar penyebab RCA", "P3K & Investigasi Insiden"),
    ("Penanganan cedera luka terbuka dan rujukan ke fasilitas medis", "P3K & Investigasi Insiden"),
]


@lru_cache(maxsize=1)
def _build_classifier() -> Pipeline:
    texts = [t for t, _ in _TRAINING_SAMPLES]
    labels = [lbl for _, lbl in _TRAINING_SAMPLES]
    pipeline = Pipeline(
        [
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=1000, C=3.0, class_weight="balanced")),
        ]
    )
    pipeline.fit(texts, labels)
    return pipeline


def classify_topic(text: str) -> dict:
    """Klasifikasikan teks pertanyaan/dokumen ke topik K3."""
    cleaned = (text or "").strip()
    if not cleaned:
        return {"topic": "Keselamatan Umum K3", "confidence": 0.0}

    model = _build_classifier()
    proba = model.predict_proba([cleaned])[0]
    best_idx = int(proba.argmax())
    confidence = round(float(proba[best_idx]), 3)
    topic = str(model.classes_[best_idx])

    if confidence < 0.14:
        topic = "Keselamatan Umum K3"

    return {"topic": topic, "confidence": confidence}
