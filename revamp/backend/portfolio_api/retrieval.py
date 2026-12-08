import re

from .database import connect
from .embeddings import MODEL_NAME, EmbeddingUnavailable, embed_query, relevance_scores
from .evidence import Evidence, search_alternatives

# Calibrated against the bundled retrieval examples for this encoder and corpus.
MIN_SIMILARITY = 0.60
MIN_RELEVANCE = -10.20


# Remove conversational framing before relevance scoring.
QUESTION_WORDS = frozenset("""
a about an and are at can could das did do does for has have he his how i in is it
karbon koushik me of on or please portfolio tell that the their this to was were
what when where which who why will with would you your
automate automated build built contribute contributed help helped implement implemented improve improved lead led
own owned ownership work worked made make
""".split())


def query_words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.casefold())


def search_terms(words: list[str]) -> str:
    return " ".join(dict.fromkeys(word for word in words if word not in QUESTION_WORDS))


def semantic_candidates(query: str, limit: int) -> list[Evidence]:
    with connect() as connection:
        has_vectors = connection.execute("""
            SELECT EXISTS (
                SELECT 1 FROM evidence WHERE embedding_model = %s AND embedding IS NOT NULL
            ) AS available
        """, (MODEL_NAME,)).fetchone()["available"]
        if not has_vectors:
            return []

        try:
            vector = embed_query(query)
        except EmbeddingUnavailable:
            return []

        rows = connection.execute("""
            WITH ranked AS (
                SELECT id, title, source_path, excerpt, keywords, embedding <=> %s::vector AS distance
                FROM evidence
                WHERE embedding_model = %s AND embedding IS NOT NULL
                ORDER BY distance, id
                LIMIT %s
            )
            SELECT id, title, source_path, excerpt, keywords
            FROM ranked
            WHERE distance <= 1 - %s
            ORDER BY distance, id
        """, (vector, MODEL_NAME, max(limit, 8), MIN_SIMILARITY)).fetchall()

    if not rows:
        return []

    passages = [
        f"{row['title']}. {row['excerpt']} Keywords: {row.pop('keywords')}."
        for row in rows
    ]
    concise_query = search_terms(query_words(query)) or query
    try:
        scores = relevance_scores(concise_query, passages)
    except EmbeddingUnavailable:
        return []

    ranked = sorted(zip(scores, rows, strict=True), key=lambda item: -item[0])
    return [Evidence.model_validate(row) for score, row in ranked if score >= MIN_RELEVANCE][:limit]


def retrieve_evidence(query: str, terms: list[str], limit: int) -> list[Evidence]:
    lexical = search_alternatives(terms, limit) if terms else []
    semantic = semantic_candidates(query, limit)
    scores = {}
    items = {}
    for ranking, weight in ((lexical, 2), (semantic, 1)):
        for position, item in enumerate(ranking, start=1):
            items[item.id] = item
            scores[item.id] = scores.get(item.id, 0) + weight / (60 + position)

    ranked_ids = sorted(scores, key=lambda item: (-scores[item], item))[:limit]
    return [items[item] for item in ranked_ids]
