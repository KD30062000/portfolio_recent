FROM python:3.12-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY portfolio_api ./portfolio_api
COPY knowledge ./knowledge

ENV FASTEMBED_CACHE_PATH=/var/cache/fastembed HF_HOME=/var/cache/fastembed/hub
RUN mkdir -p /var/cache/fastembed \
    && useradd --uid 10001 --no-create-home portfolio \
    && chown portfolio /var/cache/fastembed
USER portfolio

ARG BAKE_SEARCH_MODELS=0
RUN if [ "$BAKE_SEARCH_MODELS" = "1" ]; then \
      python -c 'from portfolio_api.embeddings import prepare_embedding_model, prepare_reranker; prepare_embedding_model(); prepare_reranker()'; \
    fi

EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn portfolio_api.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
