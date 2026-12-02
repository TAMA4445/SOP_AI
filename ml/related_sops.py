"""Pemetaan kategori K3 dan SOP terkait untuk fitur Analisis Insiden."""

from __future__ import annotations

SOP_CATALOG = [
    {
        "category": "LOTO & Isolasi Energi",
        "keywords": ["loto", "lockout", "tagout", "gembok", "sakelar", "isolasi", "mesin menyala", "maintenance", "perbaikan mesin", "energi", "machine", "lock"],
        "doc": "SOP_LOTO_v1.pdf",
        "page": 3,
        "snippet": "Prosedur wajib isolasi energi (shutdown, pemutusan daya, pemasangan gembok pribadi, verifikasi zero energy) sebelum perawatan mesin.",
    },
    {
        "category": "Alat Pelindung Diri (APD)",
        "keywords": ["apd", "helm", "sepatu", "sarung tangan", "kacamata", "goggles", "masker", "ppe", "helmet", "gloves", "pelindung"],
        "doc": "SOP_APD_v1.pdf",
        "page": 2,
        "snippet": "Standar pemilihan, pemakaian wajib sesuai zona bahaya, serta pemeliharaan APD bagi seluruh pekerja dan tamu pabrik.",
    },
    {
        "category": "Kebakaran & Tanggap Darurat",
        "keywords": ["api", "kebakaran", "apar", "asap", "hidran", "terbakar", "fire", "smoke", "burn", "ledakan", "explosion"],
        "doc": "SOP_Kebakaran_v1.pdf",
        "page": 4,
        "snippet": "Prosedur pemadaman api tahap awal (metode PASS pada APAR), aktivasi alarm, dan evakuasi menuju titik kumpul.",
    },
    {
        "category": "Kerja di Ketinggian",
        "keywords": ["ketinggian", "jatuh", "tangga", "scaffolding", "perancah", "harness", "atap", "height", "fall", "ladder", "scaffold"],
        "doc": "SOP_Kerja_Ketinggian_v1.pdf",
        "page": 2,
        "snippet": "Persyaratan izin kerja ketinggian (>1,8 m), penggunaan full-body harness ganda, dan inspeksi perancah/tangga.",
    },
    {
        "category": "Ruang Terbatas (Confined Space)",
        "keywords": ["ruang terbatas", "tangki", "saluran", "gas beracun", "oksigen", "pingsan", "confined", "tank", "ventilasi"],
        "doc": "SOP_Ruang_Terbatas_v1.pdf",
        "page": 3,
        "snippet": "Pengujian atmosfer gas/oksigen, ventilasi mekanis, izin masuk (permit), dan penugasan safety standby.",
    },
    {
        "category": "Bahan Kimia & Tumpahan B3",
        "keywords": ["kimia", "b3", "tumpah", "bocor", "asam", "korosif", "drum", "chemical", "spill", "leak", "acid", "toxic", "msds"],
        "doc": "SOP_Tumpahan_Kimia_v1.pdf",
        "page": 2,
        "snippet": "Langkah isolasi area tumpahan bahan kimia, penggunaan spill kit (absorbent), netralisasi, dan dekontaminasi petugas.",
    },
    {
        "category": "Forklift & Alat Angkat",
        "keywords": ["forklift", "crane", "sling", "angkat", "beban", "tertimpa", "tabrak", "hoist", "rigging", "load"],
        "doc": "SOP_Forklift_v1.pdf",
        "page": 3,
        "snippet": "Pemeriksaan pra-operasi, batas kecepatan, lisensi SIO, dan aturan aman manuver serta pengangkatan beban.",
    },
    {
        "category": "Pekerjaan Panas & Pengelasan",
        "keywords": ["las", "pengelasan", "percikan", "gerinda", "hot work", "welding", "spark", "grinding"],
        "doc": "SOP_Pengelasan_v1.pdf",
        "page": 2,
        "snippet": "Penerbitan hot work permit, pembersihan material mudah terbakar radius 10 meter, dan penugasan fire watch.",
    },
    {
        "category": "Kelistrikan Pabrik",
        "keywords": ["listrik", "kesetrum", "sengatan", "panel", "kabel", "korslet", "arc flash", "grounding", "electric", "shock", "voltage"],
        "doc": "SOP_Listrik_v1.pdf",
        "page": 3,
        "snippet": "Kompetensi personel kelistrikan, inspeksi grounding, perkakas berisolasi standar IEC, dan pencegahan arc flash.",
    },
    {
        "category": "Boiler & Kompresor Bertekanan",
        "keywords": ["boiler", "kompresor", "tekanan", "uap", "katup", "overpressure", "steam", "pressure", "compressor", "valve"],
        "doc": "SOP_Boiler_v1.pdf",
        "page": 2,
        "snippet": "Pengawasan tekanan bejana tekan, pengecekan safety valve, dan penanganan kondisi overpressure.",
    },
    {
        "category": "P3K & Investigasi Insiden",
        "keywords": ["luka", "cedera", "patah", "darah", "p3k", "kecelakaan", "near miss", "injury", "cut", "fracture", "medical"],
        "doc": "SOP_P3K_v1.pdf",
        "page": 2,
        "snippet": "Tata laksana pertolongan pertama pada cedera kerja dan alur rujukan ke fasilitas medis rekanan.",
    },
]


def detect_category(description: str) -> str:
    """Deteksi kategori topik K3 utama berdasarkan teks deskripsi insiden."""
    text = (description or "").lower()
    best_cat = "Keselamatan Umum K3"
    best_score = 0
    for item in SOP_CATALOG:
        score = sum(1 for kw in item["keywords"] if kw in text)
        if score > best_score:
            best_score = score
            best_cat = item["category"]
    return best_cat


def get_related_sops(description: str, level: str = "") -> list[dict]:
    """Kembalikan daftar SOP terkait berdasarkan pencocokan topik insiden."""
    text = (description or "").lower()
    scored = []
    for item in SOP_CATALOG:
        score = sum(1 for kw in item["keywords"] if kw in text)
        if score > 0:
            scored.append((score, item))

    scored.sort(key=lambda x: x[0], reverse=True)
    results = [
        {"doc": item["doc"], "page": item["page"], "snippet": item["snippet"]}
        for _, item in scored[:3]
    ]

    # Untuk insiden level tinggi (IV/V), selalu sertakan SOP Investigasi Insiden jika belum ada
    if level in ("IV", "V") and not any(r["doc"] == "SOP_Investigasi_Insiden_v1.pdf" for r in results):
        results.append(
            {
                "doc": "SOP_Investigasi_Insiden_v1.pdf",
                "page": 1,
                "snippet": "Kewajiban pelaporan insiden/near miss maksimal 1x24 jam, analisis akar penyebab (RCA), dan tindakan korektif.",
            }
        )

    if not results:
        results = [
            {
                "doc": "SOP_Investigasi_Insiden_v1.pdf",
                "page": 1,
                "snippet": "Pelaporan kejadian nyaris celaka (near miss) dan kecelakaan kerja serta penetapan tindakan perbaikan.",
            },
            {
                "doc": "SOP_APD_v1.pdf",
                "page": 2,
                "snippet": "Ketentuan pemakaian Alat Pelindung Diri (APD) wajib di seluruh zona operasional pabrik.",
            },
        ]

    return results[:4]
