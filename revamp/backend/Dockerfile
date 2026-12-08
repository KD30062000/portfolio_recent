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

EXPOSE 8000
CMD ["uvicorn", "portfolio_api.main:app", "--host", "0.0.0.0", "--port", "8000"]
