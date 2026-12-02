"""Endpoint Analisis Risiko Insiden K3 berbasis Machine Learning (TF-IDF + Random Forest)."""

from __future__ import annotations

from flask import Blueprint, current_app, g, jsonify, request

from backend.auth import error, require_auth
from backend.db import get_db, new_id, now
from backend.utils import iso
from ml.predict import predict_risk
from ml.related_sops import detect_category, get_related_sops

bp = Blueprint("incidents", __name__, url_prefix="/api")

MAX_DESCRIPTION = 3000

LEVEL_META = {
    "I": {
        "severity": "Rendah",
        "action": "Catat sebagai observasi K3 / near miss ringan dan lakukan perbaikan lokal oleh supervisor area.",
    },
    "II": {
        "severity": "Sedang-Rendah",
        "action": "Lakukan pemeriksaan area kerja, lengkapi APD terkait, dan laporkan pada briefing K3 harian.",
    },
    "III": {
        "severity": "Sedang",
        "action": "Hentikan sementara aktivitas terdampak, verifikasi SOP terkait, dan laporkan ke tim HSE dalam 1x24 jam.",
    },
    "IV": {
        "severity": "Tinggi",
        "action": "Isolasi area segera, aktifkan prosedur tanggap darurat jika diperlukan, dan wajib lakukan investigasi RCA bersama HSE.",
    },
    "V": {
        "severity": "Kritis",
        "action": "STOP WORK segera! Evakuasi personel dari zona bahaya, hubungi tim tanggap darurat & manajemen K3 sekarang juga.",
    },
}


def _serialize_incident(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "description": doc["description"],
        "predicted_level": doc["predicted_level"],
        "severity": doc["severity"],
        "confidence": doc["confidence"],
        "probabilities": doc["probabilities"],
        "category": doc["category"],
        "recommended_action": doc["recommended_action"],
        "risk_explanation": doc["risk_explanation"],
        "related_sops": doc["related_sops"],
        "created_by": doc.get("created_by", ""),
        "created_at": iso(doc["created_at"]),
    }


@bp.post("/incidents/analyze")
@require_auth()
def analyze_incident():
    data = request.get_json(silent=True) or {}
    description = str(data.get("description", "")).strip()
    if not description:
        return error("Deskripsi kejadian tidak boleh kosong.", 400)
    if len(description) > MAX_DESCRIPTION:
        return error(f"Deskripsi maksimal {MAX_DESCRIPTION} karakter.", 400)

    try:
        pred = predict_risk(description)
    except Exception as exc:  # noqa: BLE001
        current_app.logger.exception("ML predict_risk gagal")
        return error(f"Model ML gagal memproses analisis: {exc}", 502)

    level = pred["predicted_level"]
    category = detect_category(description)
    related_sops = get_related_sops(description, level)

    # Jika RAG aktif dalam mode real, tambahkan referensi dokumen aktual jika tersedia
    rag = current_app.extensions.get("rag")
    if rag is not None and getattr(rag, "name", "") == "real":
        try:
            rag_res = rag.ask(f"SOP K3 apa yang paling relevan untuk kejadian berikut: {description}")
            rag_sources = rag_res.get("sources") or []
            if rag_sources:
                seen = {(s.get("doc"), s.get("page")) for s in related_sops}
                for src in rag_sources:
                    key = (src.get("doc"), src.get("page"))
                    if key not in seen:
                        related_sops.insert(0, src)
                        seen.add(key)
                related_sops = related_sops[:4]
        except Exception:  # noqa: BLE001
            current_app.logger.warning("Gagal mengambil SOP terkait dari RAG real; memakai katalog lokal.")

    meta = LEVEL_META.get(level, LEVEL_META["III"])
    record = {
        "_id": new_id(),
        "user_id": g.user["_id"],
        "created_by": g.user["username"],
        "description": description,
        "predicted_level": level,
        "severity": meta["severity"],
        "confidence": pred["confidence"],
        "probabilities": pred["probabilities"],
        "category": category,
        "recommended_action": meta["action"],
        "risk_explanation": pred["risk_explanation"],
        "related_sops": related_sops,
        "created_at": now(),
    }
    get_db().incidents.insert_one(record)
    return jsonify(_serialize_incident(record)), 200


@bp.get("/incidents")
@require_auth()
def list_incidents():
    query = {} if g.user["role"] == "admin" else {"user_id": g.user["_id"]}
    docs = list(get_db().incidents.find(query).sort("created_at", -1).limit(30))
    return jsonify({"incidents": [_serialize_incident(d) for d in docs]})
