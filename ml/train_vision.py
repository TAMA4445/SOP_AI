"""Training model Computer Vision deteksi APD K3 dari dataset Roboflow (ml/datasets/k3_vision).

Ekstraksi fitur visual (histogram warna RGB + HSV + fitur gradien tepi pada 3 zona tubuh:
kepala, badan, dan kaki) lalu dilatih menggunakan RandomForestClassifier (scikit-learn).

Jalankan dari root proyek:
    python -m ml.train_vision
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
from PIL import Image
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score

DATASET_DIR = Path(__file__).resolve().parent / "datasets" / "k3_vision"
MODEL_OUT = Path(__file__).resolve().parent / "vision_model.joblib"
METRICS_OUT = Path(__file__).resolve().parent / "reports" / "vision_metrics.json"

CLASS_NAMES = [
    "coverall",
    "helmet",
    "no_coverall",
    "no_helmet",
    "no_safety_shoes",
    "person",
    "safety_shoes",
]


def _zone_features(arr_rgb: np.ndarray, arr_hsv: np.ndarray) -> np.ndarray:
    """Ekstrak histogram RGB (8 bin/ch), HSV (8 bin/ch), mean/std, dan intensitas tepi."""
    feats = []
    for ch in range(3):
        h_rgb, _ = np.histogram(arr_rgb[:, :, ch], bins=8, range=(0, 256), density=True)
        h_hsv, _ = np.histogram(arr_hsv[:, :, ch], bins=8, range=(0, 256), density=True)
        feats.append(h_rgb)
        feats.append(h_hsv)

    # Statistik warna rata-rata & std
    feats.append(arr_rgb.mean(axis=(0, 1)) / 255.0)
    feats.append(arr_rgb.std(axis=(0, 1)) / 255.0)
    feats.append(arr_hsv.mean(axis=(0, 1)) / 255.0)

    # Gradien tepi sederhana (tekstur)
    gray = arr_rgb.mean(axis=2) / 255.0
    gx = np.abs(np.diff(gray, axis=1)).mean()
    gy = np.abs(np.diff(gray, axis=0)).mean()
    feats.append(np.array([gx, gy], dtype=np.float32))
    return np.concatenate(feats).astype(np.float32)


def extract_image_features(img: Image.Image) -> np.ndarray:
    """Ekstrak fitur spasial dari gambar: full + 3 zona vertikal (kepala, badan, kaki)."""
    resized = img.convert("RGB").resize((96, 96))
    arr_rgb = np.asarray(resized, dtype=np.uint8)
    arr_hsv = np.asarray(resized.convert("HSV"), dtype=np.uint8)

    # 3 zona tubuh: atas (0-36%), tengah (28-76%), bawah (68-100%)
    zones = [
        (0, 96),     # full
        (0, 35),     # kepala / helm
        (27, 73),    # badan / coverall
        (65, 96),    # kaki / safety shoes
    ]
    parts = [_zone_features(arr_rgb[y0:y1, :, :], arr_hsv[y0:y1, :, :]) for y0, y1 in zones]
    return np.concatenate(parts)


def _load_split(split: str) -> tuple[np.ndarray, np.ndarray, list[dict]]:
    img_dir = DATASET_DIR / split / "images"
    lbl_dir = DATASET_DIR / split / "labels"
    X_list = []
    y_list = []
    avg_boxes: dict[int, list[tuple[float, float, float, float]]] = {i: [] for i in range(len(CLASS_NAMES))}

    for img_path in sorted(img_dir.glob("*")):
        if img_path.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        lbl_path = lbl_dir / f"{img_path.stem}.txt"
        if not lbl_path.is_file():
            continue

        present = np.zeros(len(CLASS_NAMES), dtype=np.int32)
        for line in lbl_path.read_text(encoding="utf-8").splitlines():
            parts = line.strip().split()
            if len(parts) >= 5:
                cid = int(float(parts[0]))
                if 0 <= cid < len(CLASS_NAMES):
                    present[cid] = 1
                    avg_boxes[cid].append(tuple(float(v) for v in parts[1:5]))

        with Image.open(img_path) as im:
            feats = extract_image_features(im)
        X_list.append(feats)
        y_list.append(present)

    # Hitung rata-rata posisi bounding box per kelas untuk visualisasi zona
    default_boxes = {}
    for cid, boxes in avg_boxes.items():
        if boxes:
            arr = np.array(boxes, dtype=np.float32)
            default_boxes[CLASS_NAMES[cid]] = [round(float(v), 4) for v in arr.mean(axis=0)]

    return np.asarray(X_list, dtype=np.float32), np.asarray(y_list, dtype=np.int32), default_boxes


def train() -> dict:
    print(f"Memuat dataset dari {DATASET_DIR} ...")
    X_train, y_train, default_boxes = _load_split("train")
    X_val, y_val, _ = _load_split("valid")
    print(f"Train: {len(X_train)} gambar | Valid: {len(X_val)} gambar | Dimensi fitur: {X_train.shape[1]}")

    classifiers = {}
    metrics_per_class = {}

    for idx, cname in enumerate(CLASS_NAMES):
        y_tr = y_train[:, idx]
        y_va = y_val[:, idx]
        clf = RandomForestClassifier(
            n_estimators=160,
            max_depth=18,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
        )
        clf.fit(X_train, y_tr)
        classifiers[cname] = clf

        preds = clf.predict(X_val)
        metrics_per_class[cname] = {
            "accuracy": round(float(accuracy_score(y_va, preds)), 3),
            "f1": round(float(f1_score(y_va, preds, zero_division=0)), 3),
            "support_pos": int(y_va.sum()),
        }

    bundle = {
        "class_names": CLASS_NAMES,
        "classifiers": classifiers,
        "default_boxes": default_boxes,
        "metrics": metrics_per_class,
        "train_count": int(len(X_train)),
        "valid_count": int(len(X_val)),
    }
    joblib.dump(bundle, MODEL_OUT, compress=3)

    METRICS_OUT.parent.mkdir(parents=True, exist_ok=True)
    METRICS_OUT.write_text(json.dumps(metrics_per_class, indent=2), encoding="utf-8")

    print(f"Model CV disimpan ke {MODEL_OUT}")
    print("Metrik validasi per kelas:")
    for cname, m in metrics_per_class.items():
        print(f"  - {cname:16s}: acc={m['accuracy']:.3f}, f1={m['f1']:.3f} (pos={m['support_pos']})")
    return metrics_per_class


if __name__ == "__main__":
    train()
