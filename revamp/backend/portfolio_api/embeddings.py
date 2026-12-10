from functools import lru_cache
from math import isfinite

from fastembed import TextEmbedding
from fastembed.rerank.cross_encoder import TextCrossEncoder

MODEL_NAME = "BAAI/bge-small-en-v1.5"
DIMENSIONS = 384
RERANK_MODEL = "Xenova/ms-marco-MiniLM-L-6-v2"


class EmbeddingUnavailable(Exception):
    pass


@lru_cache(maxsize=1)
def local_model() -> TextEmbedding:
    # Requests only open the cached model. The ingestion command downloads it.
    return TextEmbedding(MODEL_NAME, threads=2, local_files_only=True)


@lru_cache(maxsize=1)
def local_reranker() -> TextCrossEncoder:
    return TextCrossEncoder(RERANK_MODEL, threads=2, local_files_only=True)


def prepare_embedding_model() -> TextEmbedding:
    return TextEmbedding(MODEL_NAME, threads=2)


def prepare_reranker() -> None:
    try:
        TextCrossEncoder(RERANK_MODEL, threads=2)
    except Exception as error:
        raise EmbeddingUnavailable("Could not prepare the local relevance model.") from error


def relevance_scores(query: str, passages: list[str]) -> list[float]:
    try:
        return [float(score) for score in local_reranker().rerank(query, passages)]
    except Exception as error:
        raise EmbeddingUnavailable("The local relevance model is unavailable.") from error


def vector_parameter(values) -> str:
    if len(values) != DIMENSIONS or not all(isfinite(value) for value in values):
        raise EmbeddingUnavailable("The encoder returned an invalid vector.")
    return "[" + ",".join(str(float(value)) for value in values) + "]"


def embed_passages(passages: list[str]) -> list[str]:
    try:
        model = prepare_embedding_model()
        return [vector_parameter(vector) for vector in model.passage_embed(passages)]
    except Exception as error:
        raise EmbeddingUnavailable("Could not index evidence with the local encoder.") from error


def embed_query(query: str) -> str:
    try:
        return vector_parameter(next(local_model().query_embed(query)))
    except Exception as error:
        raise EmbeddingUnavailable("The local query encoder is unavailable.") from error
