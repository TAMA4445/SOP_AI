![SOP-AI Banner](docs/banner.svg)

# SOP-AI (SOP-GPT)

Platform terintegrasi untuk konsultasi Standar Operasional Prosedur (SOP) Keselamatan dan Kesehatan Kerja (K3), analisis tingkat risiko insiden berbasis Machine Learning, serta inspeksi kelengkapan Alat Pelindung Diri (APD) berbasis Computer Vision.

---

## Ringkasan Fitur

1. **Konsultasi SOP Berbasis RAG (Anti-Halusinasi)**
   - Menjawab pertanyaan prosedur operasional dan K3 berdasarkan dokumen PDF internal yang terindeks di **ChromaDB** menggunakan **Google Gemini API**.
   - Dilengkapi mekanisme anti-halusinasi: sistem menolak menjawab di luar isi dokumen resmi dan mengembalikan kutipan sumber beserta nomor halaman.
   - Mendukung percakapan multi-sesi, riwayat chat, dan sistem feedback (`up` / `down`).

2. **Inspeksi Kelengkapan APD Berbasis Computer Vision (YOLOv11)**
   - Menggunakan model **YOLOv11 (`ml/weights/best.pt`)** untuk mendeteksi 7 kelas APD K3: `helmet`, `no_helmet`, `coverall`, `no_coverall`, `safety_shoes`, `no_safety_shoes`, dan `person`.
   - Mendukung pengambilan foto melalui **kamera webcam (capture & live scan)** maupun **upload foto manual**.
   - Dilengkapi filter validasi terhadap bounding box `person` untuk menekan *false positive*, skor kepatuhan APD, dan rujukan otomatis ke `SOP_APD_v1.pdf`.

3. **Analisis Risiko Insiden & Analitik Machine Learning**
   - **Prediksi Level Risiko Insiden (I - V):** Model `TF-IDF + Random Forest` (`ml/model.joblib`) memprediksi tingkat keparahan insiden dari kronologi kejadian, menampilkan distribusi probabilitas, serta merekomendasikan SOP terkait.
   - **Klasifikasi Topik Otomatis:** Model `TF-IDF + Logistic Regression` mengategorikan setiap pertanyaan ke topik K3 secara otomatis.
   - **Clustering Pertanyaan & Deteksi Knowledge Gap:** Model `TF-IDF + K-Means` mengelompokkan riwayat pertanyaan pengguna untuk membantu tim HSE mendeteksi topik yang sering membingungkan atau belum tercakup dalam dokumen SOP.

4. **Portal Web & Manajemen Akses**
   - Antarmuka web berbasis **React + Tailwind CSS** yang langsung disajikan oleh **Flask**.
   - Autentikasi **JWT (`HS256`)** dengan pembagian peran `admin` (upload/hapus dokumen PDF, dashboard statistik, ML insights, manajemen user) dan `teknisi`.
   - Dokumentasi REST API interaktif melalui **Swagger UI** pada endpoint `/docs`.

---

## Arsitektur Sistem

![Arsitektur Sistem SOP-AI](docs/architecture.svg)

---

## Teknologi yang Digunakan

| Komponen | Teknologi |
| :--- | :--- |
| Frontend | React 18, Vite 6, Tailwind CSS 4, Lucide Icons |
| Backend | Python, Flask, PyJWT, OpenAPI / Swagger UI |
| RAG & LLM | LangChain, ChromaDB, PyMuPDF, Google Gemini API |
| Machine Learning | scikit-learn (Random Forest, Logistic Regression, K-Means), pandas, NumPy, joblib |
| Computer Vision | Ultralytics YOLOv11, PyTorch, OpenCV, Pillow |
| Database | MongoDB (`DB_MODE=mongo`) atau JSON lokal (`DB_MODE=local`) |

---

## Struktur Direktori

```text
SOP_AI/
├── backend/
│   ├── app.py                  # Entry point Flask & penyaji frontend build
│   ├── auth.py                 # Autentikasi JWT & role-based access control
│   ├── config.py               # Konfigurasi environment (.env)
│   ├── db.py / memdb.py        # Adapter MongoDB & LocalDB (JSON)
│   ├── openapi.py              # Spesifikasi OpenAPI & Swagger UI (/docs)
│   ├── rag_adapter.py          # Penghubung backend ke modul RAG (real / stub)
│   └── routes/                 # Endpoint auth, chat, documents, feedback, stats, incidents, ml, vision
├── frontend/                   # Aplikasi web React + Vite
├── ml/
│   ├── predict.py              # Inferensi prediksi level risiko insiden (Random Forest)
│   ├── topic_classifier.py     # Klasifikasi topik K3 (Logistic Regression)
│   ├── clustering.py           # Clustering K-Means & deteksi knowledge gap
│   ├── vision_predict.py       # Inferensi deteksi APD (YOLOv11 best.pt)
│   ├── related_sops.py         # Pemetaan kategori K3 dan SOP rujukan
│   ├── weights/best.pt         # Model YOLOv11 terlatih untuk deteksi APD
│   └── EVALUATION.md           # Laporan evaluasi model ML
├── rag/
│   ├── config.py               # Konfigurasi RAG & model Gemini
│   ├── ingest.py               # Pipeline PDF -> Chunking -> ChromaDB
│   ├── retriever.py            # Similarity search & anti-hallucination prompt
│   └── test_rag.py             # CLI ingest & tanya-jawab interaktif
├── data/                       # Katalog SOP, regulasi, dan penyimpanan lokal
├── docs/                       # Aset diagram arsitektur & dokumentasi
├── .env.example                # Template environment variable
└── requirements.txt            # Daftar dependency Python
```

---

## Instalasi dan Cara Menjalankan

### 1. Clone Repository & Buat Virtual Environment
```powershell
git clone https://github.com/TAMA4445/SOP_AI.git
cd SOP_AI
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt flask pyjwt pymongo ultralytics opencv-python
```

### 2. Konfigurasi File `.env`
Salin `.env.example` menjadi `.env`:
```powershell
copy .env.example .env
```
Sesuaikan isi `.env`:
```env
DB_MODE=local
RAG_MODE=real
GOOGLE_API_KEY=masukkan_api_key_google_ai_studio_anda
```
> Untuk pengujian cepat tanpa API key Gemini, ubah `RAG_MODE=stub`. Untuk menggunakan MongoDB, ubah `DB_MODE=mongo` dan atur `MONGO_URI`.

### 3. Build Frontend & Jalankan Aplikasi
```powershell
cd frontend
npm install
npm run build
cd ..
python -m backend.app
```
Buka browser dan akses:
- **Aplikasi Web:** `http://127.0.0.1:5000`
- **Dokumentasi API (Swagger UI):** `http://127.0.0.1:5000/docs`

*(Untuk pengembangan frontend dengan hot-reload, jalankan `npm run dev` di dalam folder `frontend` lalu akses `http://localhost:3000`.)*

### Akun Demo Bawaan
Saat backend pertama kali dijalankan (`SEED_DEMO_USERS=true`), dua akun demo dibuat otomatis:
- **Admin:** `admin` / `admin123`
- **Teknisi:** `teknisi` / `teknisi123`

---

## Penggunaan CLI & Pengujian

### Ingest & Tanya-Jawab RAG via Terminal
```powershell
python -m rag.test_rag --ingest "data/SOP_LOTO_v1.pdf"
python -m rag.test_rag --ask
```

### Menjalankan Unit Test
```powershell
pytest backend/tests/test_api.py ml/test_predict.py
```

---

## Evaluasi Model Machine Learning

Evaluasi lengkap model prediksi risiko insiden K3 (`TF-IDF + Random Forest`) tersedia di [ml/EVALUATION.md](ml/EVALUATION.md).

![Confusion Matrix Model Prediksi Insiden K3](ml/reports/confusion_matrix.png)
