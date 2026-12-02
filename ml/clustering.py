"""Unsupervised ML: Clustering pertanyaan user & deteksi Knowledge Gap dengan TF-IDF + K-Means."""

from __future__ import annotations

from collections import Counter

from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer

from ml.topic_classifier import classify_topic


def analyze_question_clusters(
    turns: list[dict],
    feedback_map: dict[str, str] | None = None,
    max_clusters: int = 5,
) -> dict:
    """Kelompokkan pertanyaan user menggunakan K-Means dan deteksi area knowledge gap.

    Parameters
    ----------
    turns:
        Daftar record dari koleksi ``chat_history``.
    feedback_map:
        Mapping ``message_id -> "up" | "down"``.
    max_clusters:
        Jumlah klaster maksimum untuk K-Means.
    """
    feedback_map = feedback_map or {}
    if not turns:
        return {
            "total_analyzed": 0,
            "clusters": [],
            "topic_distribution": [],
            "knowledge_gaps": [],
        }

    questions = [str(t.get("question", "")).strip() for t in turns if str(t.get("question", "")).strip()]
    if not questions:
        return {
            "total_analyzed": 0,
            "clusters": [],
            "topic_distribution": [],
            "knowledge_gaps": [],
        }

    # 1. Distribusi topik menggunakan classifier
    topic_counts: Counter = Counter()
    turn_topics: list[str] = []
    for t in turns:
        q = str(t.get("question", "")).strip()
        if not q:
            continue
        topic = t.get("topic") or classify_topic(q)["topic"]
        topic_counts[topic] += 1
        turn_topics.append(topic)

    topic_distribution = [
        {"topic": topic, "count": count} for topic, count in topic_counts.most_common()
    ]

    # 2. K-Means clustering pada teks pertanyaan
    n_samples = len(questions)
    k = min(max_clusters, n_samples)
    if n_samples < 2:
        k = 1

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=300)
    matrix = vectorizer.fit_transform(questions)
    feature_names = vectorizer.get_feature_names_out()

    if k == 1:
        labels = [0] * n_samples
        centers = [matrix.mean(axis=0).A1]
    else:
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(matrix).tolist()
        centers = km.cluster_centers_

    clusters = []
    knowledge_gaps = []

    for cid in range(k):
        indices = [i for i, lbl in enumerate(labels) if lbl == cid]
        if not indices:
            continue

        center = centers[cid]
        top_term_indices = center.argsort()[::-1][:4]
        keywords = [str(feature_names[idx]) for idx in top_term_indices if center[idx] > 0]

        cluster_topics = Counter(turn_topics[i] for i in indices)
        dominant_topic = cluster_topics.most_common(1)[0][0]

        up_count = 0
        down_count = 0
        unanswered_count = 0
        sample_questions = []

        for idx in indices:
            turn = turns[idx]
            if len(sample_questions) < 3 and turn.get("question") not in sample_questions:
                sample_questions.append(turn.get("question"))
            fb = feedback_map.get(turn.get("_id"))
            if fb == "up":
                up_count += 1
            elif fb == "down":
                down_count += 1
            ans = str(turn.get("answer", "")).lower()
            if "tidak ditemukan dalam dokumen" in ans:
                unanswered_count += 1

        total_fb = up_count + down_count
        satisfaction = round((up_count / total_fb) * 100) if total_fb > 0 else None
        is_gap = (down_count > up_count) or (unanswered_count >= max(1, len(indices) // 2))

        cluster_info = {
            "cluster_id": cid + 1,
            "dominant_topic": dominant_topic,
            "keywords": keywords,
            "question_count": len(indices),
            "sample_questions": sample_questions,
            "satisfaction_pct": satisfaction,
            "unanswered_count": unanswered_count,
            "is_knowledge_gap": is_gap,
        }
        clusters.append(cluster_info)
        if is_gap:
            knowledge_gaps.append(
                {
                    "topic": dominant_topic,
                    "keywords": keywords,
                    "reason": (
                        f"{unanswered_count} pertanyaan belum ditemukan di dokumen SOP"
                        if unanswered_count > 0
                        else f"Feedback negatif ({down_count}) lebih tinggi dari positif ({up_count})"
                    ),
                    "sample_question": sample_questions[0] if sample_questions else "",
                }
            )

    clusters.sort(key=lambda c: c["question_count"], reverse=True)

    return {
        "total_analyzed": n_samples,
        "clusters": clusters,
        "topic_distribution": topic_distribution,
        "knowledge_gaps": knowledge_gaps,
    }
