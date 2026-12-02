"""Endpoint Machine Learning tambahan: klasifikasi topik K3 & clustering knowledge gap."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from backend.auth import error, require_auth
from backend.db import get_db
from ml.clustering import analyze_question_clusters
from ml.topic_classifier import classify_topic

bp = Blueprint("ml_insights", __name__, url_prefix="/api/ml")


@bp.post("/classify-topic")
@require_auth()
def classify():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", "")).strip()
    if not text:
        return error("Teks tidak boleh kosong.", 400)
    return jsonify(classify_topic(text)), 200


@bp.get("/insights")
@require_auth("admin")
def insights():
    db = get_db()
    turns = list(db.chat_history.find({}))
    fb_docs = list(db.feedback.find({}))
    feedback_map = {f["message_id"]: f["rating"] for f in fb_docs if f.get("message_id")}
    result = analyze_question_clusters(turns, feedback_map=feedback_map)
    return jsonify(result), 200
