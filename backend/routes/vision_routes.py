"""Endpoint Computer Vision Inspeksi Kelengkapan APD K3 (Webcam & Upload Foto)."""

from __future__ import annotations

import base64

from flask import Blueprint, current_app, g, jsonify, request

from backend.auth import error, require_auth
from backend.db import get_db, new_id, now
from backend.utils import iso
from ml.vision_predict import detect_apd

bp = Blueprint("vision", __name__, url_prefix="/api/vision")


def _extract_image_bytes() -> tuple[bytes | None, str | None]:
    # Mode 1: Multipart upload file
    if "file" in request.files:
        f = request.files["file"]
        if not f or not f.filename:
            return None, "File gambar tidak ditemukan."
        data = f.read()
        if not data:
            return None, "File gambar kosong."
        return data, None

    # Mode 2: JSON base64 (dari webcam capture browser)
    payload = request.get_json(silent=True) or {}
    img_b64 = str(payload.get("image", "")).strip()
    if not img_b64:
        return None, "Kirim file gambar (form-data 'file') atau JSON 'image' base64."

    if "," in img_b64 and img_b64.startswith("data:"):
        img_b64 = img_b64.split(",", 1)[1]

    try:
        return base64.b64decode(img_b64), None
    except Exception:
        return None, "Format gambar base64 tidak valid."


def _serialize(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "engine": doc["engine"],
        "overall_status": doc["overall_status"],
        "compliance_score": doc["compliance_score"],
        "persons_count": doc.get("persons_count", 0),
        "summary": doc["summary"],
        "checklist": doc["checklist"],
        "detections": doc["detections"],
        "violations": doc["violations"],
        "recommended_sop": doc["recommended_sop"],
        "source_mode": doc.get("source_mode", "upload"),
        "created_by": doc.get("created_by", ""),
        "created_at": iso(doc["created_at"]),
    }


@bp.post("/detect")
@require_auth()
def detect():
    img_bytes, err = _extract_image_bytes()
    if err or img_bytes is None:
        return error(err or "Gambar tidak valid.", 400)

    payload = request.get_json(silent=True) or {}
    source_mode = "webcam" if request.is_json else "upload"
    save_history = bool(payload.get("save", True)) if request.is_json else True

    try:
        result = detect_apd(img_bytes)
    except Exception as exc:  # noqa: BLE001
        current_app.logger.exception("Vision detect_apd gagal")
        return error(f"Gagal memproses gambar CV: {exc}", 502)

    record = {
        "_id": new_id(),
        "user_id": g.user["_id"],
        "created_by": g.user["username"],
        "source_mode": source_mode,
        "engine": result["engine"],
        "overall_status": result["overall_status"],
        "compliance_score": result["compliance_score"],
        "persons_count": result.get("persons_count", 0),
        "summary": result["summary"],
        "checklist": result["checklist"],
        "detections": result["detections"],
        "violations": result["violations"],
        "recommended_sop": result["recommended_sop"],
        "created_at": now(),
    }
    if save_history:
        get_db().vision_inspections.insert_one(record)

    out = _serialize(record)
    out["annotated_image"] = result["annotated_image"]
    return jsonify(out), 200


@bp.get("/history")
@require_auth()
def history():
    query = {} if g.user["role"] == "admin" else {"user_id": g.user["_id"]}
    docs = list(get_db().vision_inspections.find(query).sort("created_at", -1).limit(20))
    return jsonify({"inspections": [_serialize(d) for d in docs]}), 200
