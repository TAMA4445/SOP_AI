"""Inferensi Computer Vision deteksi kelengkapan APD K3 menggunakan YOLOv11 (best.pt).

Mengadaptasi logika akurasi dari Computer-Vision-K3_APD:
- Menggunakan model terlatih `ml/weights/best.pt` (ultralytics YOLO).
- Filter false-positive: pelanggaran APD divalidasi terhadap bounding box `person`
  (bila objek `person` terdeteksi di frame).
- Menggunakan `res.plot()` bawaan YOLO untuk anotasi bounding box presisi piksel.
- Fallback otomatis ke `ml/vision_model.joblib` hanya jika `ultralytics` belum terpasang.
"""

from __future__ import annotations

import base64
import io
import logging
import os
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
from PIL import Image, ImageDraw

from ml.train_vision import extract_image_features

log = logging.getLogger("sopgpt.vision")
ML_DIR = Path(__file__).resolve().parent
YOLO_WEIGHTS = ML_DIR / "weights" / "best.pt"
SKLEARN_MODEL = ML_DIR / "vision_model.joblib"

YOLO_CONF = 0.45
YOLO_IMGSZ = 640
MIN_PERSON_HEIGHT_RATIO = 0.25

LABEL_DISPLAY = {
    "helmet": "Helm Safety",
    "no_helmet": "Tidak pakai helm",
    "coverall": "Wearpack / Baju Praktek",
    "no_coverall": "Tidak pakai baju praktek",
    "safety_shoes": "Sepatu Safety",
    "no_safety_shoes": "Tidak pakai sepatu safety",
    "person": "Pekerja",
}

VIOLATION_CLASSES = {"no_helmet", "no_coverall", "no_safety_shoes"}
COMPLIANT_CLASSES = {"helmet", "coverall", "safety_shoes"}

FALLBACK_BOXES = {
    "helmet": [0.50, 0.20, 0.26, 0.22],
    "no_helmet": [0.50, 0.20, 0.26, 0.22],
    "coverall": [0.50, 0.52, 0.38, 0.42],
    "no_coverall": [0.50, 0.52, 0.38, 0.42],
    "safety_shoes": [0.50, 0.87, 0.30, 0.18],
    "no_safety_shoes": [0.50, 0.87, 0.30, 0.18],
    "person": [0.50, 0.52, 0.52, 0.82],
}


@lru_cache(maxsize=1)
def _load_yolo():
    if not YOLO_WEIGHTS.is_file():
        return None
    try:
        cfg_dir = ML_DIR / ".ultralytics"
        cfg_dir.mkdir(parents=True, exist_ok=True)
        os.environ.setdefault("YOLO_CONFIG_DIR", str(cfg_dir))
        from ultralytics import YOLO  # type: ignore

        return YOLO(str(YOLO_WEIGHTS))
    except Exception as exc:  # noqa: BLE001
        log.warning("Gagal memuat YOLOv11 (%s), fallback ke sklearn-cv.", exc)
        return None


@lru_cache(maxsize=1)
def _load_sklearn_bundle():
    if not SKLEARN_MODEL.is_file():
        return None
    return joblib.load(SKLEARN_MODEL)


def _encode_pil_jpeg(img: Image.Image, max_size: int = 800) -> str:
    canvas = img.convert("RGB").copy()
    canvas.thumbnail((max_size, max_size))
    buf = io.BytesIO()
    canvas.save(buf, format="JPEG", quality=85)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def _draw_fallback_annotations(img: Image.Image, detections: list[dict]) -> str:
    canvas = img.convert("RGB").copy()
    canvas.thumbnail((720, 720))
    w, h = canvas.size
    draw = ImageDraw.Draw(canvas)

    for det in detections:
        cls_name = det["class"]
        if cls_name == "person":
            continue
        box = det.get("box")
        if not box or len(box) != 4:
            continue
        xc, yc, bw, bh = box
        x1 = max(2, int((xc - bw / 2) * w))
        y1 = max(2, int((yc - bh / 2) * h))
        x2 = min(w - 2, int((xc + bw / 2) * w))
        y2 = min(h - 2, int((yc + bh / 2) * h))

        is_violation = cls_name in VIOLATION_CLASSES
        color = (244, 63, 94) if is_violation else (16, 185, 129)
        draw.rectangle([x1, y1, x2, y2], outline=color, width=3)

        label_text = f"{LABEL_DISPLAY.get(cls_name, cls_name)} {int(det['confidence'] * 100)}%"
        tx1, ty1 = x1, max(2, y1 - 20)
        tx2 = min(w - 2, tx1 + len(label_text) * 7 + 12)
        draw.rectangle([tx1, ty1, tx2, ty1 + 20], fill=color)
        draw.text((tx1 + 6, ty1 + 4), label_text, fill=(255, 255, 255))

    return _encode_pil_jpeg(canvas)


def _build_checklist(detections: list[dict]) -> tuple[list[dict], list[str], int]:
    by_class: dict[str, dict] = {}
    for d in detections:
        c = d["class"]
        if c not in by_class or d["confidence"] > by_class[c]["confidence"]:
            by_class[c] = d

    pairs = [
        ("Helm Safety", "helmet", "no_helmet"),
        ("Wearpack / Baju Praktek", "coverall", "no_coverall"),
        ("Sepatu Safety", "safety_shoes", "no_safety_shoes"),
    ]

    checklist = []
    violations = []
    compliant_count = 0
    detected_items = 0

    for item_name, ok_cls, bad_cls in pairs:
        ok_det = by_class.get(ok_cls)
        bad_det = by_class.get(bad_cls)

        if ok_det and (not bad_det or ok_det["confidence"] >= bad_det["confidence"]):
            status = "compliant"
            conf = ok_det["confidence"]
            compliant_count += 1
            detected_items += 1
        elif bad_det:
            status = "violation"
            conf = bad_det["confidence"]
            violations.append(LABEL_DISPLAY[bad_cls])
            detected_items += 1
        else:
            status = "not_detected"
            conf = 0.0

        checklist.append(
            {
                "item": item_name,
                "status": status,
                "confidence": round(float(conf), 3),
            }
        )

    score = round((compliant_count / detected_items) * 100) if detected_items > 0 else 0
    return checklist, violations, score


def detect_apd(image_bytes: bytes, conf: float = YOLO_CONF) -> dict:
    """Deteksi APD K3 pada bytes gambar (JPG/PNG/WebP)."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    w, h = img.size

    yolo = _load_yolo()
    if yolo is not None:
        # Konversi ke BGR numpy array agar res.plot() akurat seperti OpenCV di ref_app.py
        frame_bgr = np.asarray(img)[:, :, ::-1].copy()
        res = yolo.predict(frame_bgr, conf=conf, imgsz=YOLO_IMGSZ, verbose=False)[0]

        # 1. Kumpulkan kotak person yang valid
        valid_persons: list[tuple[float, float, float, float]] = []
        raw_boxes = []
        for b in res.boxes:
            cid = int(b.cls[0])
            cname = str(res.names[cid])
            score = round(float(b.conf[0]), 3)
            x1, y1, x2, y2 = [float(v) for v in b.xyxy[0]]
            raw_boxes.append((cname, score, x1, y1, x2, y2))
            if cname == "person" and (y2 - y1) / max(h, 1) >= MIN_PERSON_HEIGHT_RATIO:
                valid_persons.append((x1, y1, x2, y2))

        # 2. Filter false-positive pelanggaran di luar area person (bila person terdeteksi)
        detections = []
        for cname, score, x1, y1, x2, y2 in raw_boxes:
            if cname in VIOLATION_CLASSES and valid_persons:
                cx, cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0
                inside_person = any(
                    px1 <= cx <= px2 and py1 <= cy <= py2
                    for px1, py1, px2, py2 in valid_persons
                )
                if not inside_person:
                    continue

            xc = ((x1 + x2) / 2) / max(w, 1)
            yc = ((y1 + y2) / 2) / max(h, 1)
            bw = (x2 - x1) / max(w, 1)
            bh = (y2 - y1) / max(h, 1)
            detections.append(
                {
                    "class": cname,
                    "label": LABEL_DISPLAY.get(cname, cname),
                    "confidence": score,
                    "is_violation": cname in VIOLATION_CLASSES,
                    "box": [round(xc, 4), round(yc, 4), round(bw, 4), round(bh, 4)],
                }
            )

        # Render anotasi bawaan YOLO (BGR -> RGB PIL)
        plotted_bgr = res.plot()
        plotted_rgb = plotted_bgr[:, :, ::-1]
        annotated = _encode_pil_jpeg(Image.fromarray(plotted_rgb))
        persons_count = len(valid_persons)
        engine = "YOLOv11 (best.pt)"
    else:
        bundle = _load_sklearn_bundle()
        if bundle is None:
            raise RuntimeError(
                "Model CV belum tersedia. Pastikan ultralytics & ml/weights/best.pt terpasang."
            )

        feats = extract_image_features(img).reshape(1, -1)
        classifiers = bundle["classifiers"]
        default_boxes = bundle.get("default_boxes") or {}
        raw_scores: dict[str, float] = {}

        for cname, clf in classifiers.items():
            proba = clf.predict_proba(feats)[0]
            pos_idx = list(clf.classes_).index(1) if 1 in clf.classes_ else 0
            raw_scores[cname] = round(float(proba[pos_idx]), 3)

        detections = []
        for ok_cls, bad_cls in (
            ("helmet", "no_helmet"),
            ("coverall", "no_coverall"),
            ("safety_shoes", "no_safety_shoes"),
        ):
            ok_p = raw_scores.get(ok_cls, 0.0)
            bad_p = raw_scores.get(bad_cls, 0.0)
            chosen = ok_cls if ok_p >= bad_p else bad_cls
            chosen_p = max(ok_p, bad_p)
            if chosen_p >= 0.30:
                detections.append(
                    {
                        "class": chosen,
                        "label": LABEL_DISPLAY.get(chosen, chosen),
                        "confidence": chosen_p,
                        "is_violation": chosen in VIOLATION_CLASSES,
                        "box": default_boxes.get(chosen, FALLBACK_BOXES[chosen]),
                    }
                )

        persons_count = 1 if raw_scores.get("person", 0.0) >= 0.35 else 0
        annotated = _draw_fallback_annotations(img, detections)
        engine = "sklearn-cv (fallback)"

    checklist, violations, compliance_score = _build_checklist(detections)

    if violations:
        overall_status = "PELANGGARAN APD"
        summary = (
            f"Terdeteksi {len(violations)} pelanggaran K3: {', '.join(violations)}. "
            "Harap lengkapi APD sesuai SOP-02 sebelum memasuki area kerja."
        )
    elif compliance_score >= 67:
        overall_status = "AMAN / LENGKAP"
        summary = "Semua APD yang terdeteksi sesuai standar keselamatan kerja (SOP-02)."
    else:
        overall_status = "PERLU VERIFIKASI"
        summary = "Objek pekerja atau APD belum terdeteksi jelas. Pastikan pencahayaan cukup dan jarak kamera ideal."

    return {
        "engine": engine,
        "overall_status": overall_status,
        "compliance_score": compliance_score,
        "persons_count": persons_count,
        "summary": summary,
        "checklist": checklist,
        "detections": detections,
        "violations": violations,
        "annotated_image": annotated,
        "recommended_sop": {
            "doc": "SOP_APD_v1.pdf",
            "page": 2,
            "snippet": "Tabel 2.1 Matriks Wajib APD: Karyawan wajib mengenakan helm keselamatan, wearpack/baju praktek, dan sepatu safety sesuai zona bahaya.",
        },
    }
