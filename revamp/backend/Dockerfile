FROM python:3.12-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY portfolio_api ./portfolio_api
COPY knowledge ./knowledge

RUN useradd --system --uid 10001 portfolio
USER portfolio

EXPOSE 8000
CMD ["uvicorn", "portfolio_api.main:app", "--host", "0.0.0.0", "--port", "8000"]
