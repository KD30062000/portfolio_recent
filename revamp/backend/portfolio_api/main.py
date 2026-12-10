import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import psycopg
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from .ask import AskRequest, AskResult, answer_question
from .database import connect, hosted_preview, initialize_database
from .embeddings import local_model, local_reranker
from .evidence import Evidence
from .match import MatchRequest, MatchResult, match_job
from .retrieval import retrieve_evidence


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    if hosted_preview():
        local_model()
        local_reranker()
    yield


app = FastAPI(
    title="Koushik Das Portfolio Knowledge API",
    lifespan=lifespan,
    openapi_url=None if hosted_preview() else "/openapi.json",
)
preview_origin = os.environ.get("PORTFOLIO_ALLOWED_ORIGIN", "").rstrip("/")
if preview_origin:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[preview_origin],
        allow_methods=["POST"],
        allow_headers=["Content-Type"],
    )


class SearchResult(BaseModel):
    query: str
    results: list[Evidence]


@app.get("/", include_in_schema=False)
def search_page():
    if hosted_preview():
        raise HTTPException(status_code=404)
    return FileResponse(Path(__file__).with_name("search.html"), media_type="text/html")


@app.get("/health")
def health():
    try:
        with connect() as connection:
            connection.execute("SELECT 1")
    except psycopg.OperationalError as error:
        raise HTTPException(status_code=503, detail="Knowledge database unavailable.") from error

    return {"status": "ok"}


@app.get("/api/evidence", response_model=SearchResult)
def evidence(
    q: Annotated[str, Query(min_length=1, max_length=200)],
    limit: Annotated[int, Query(ge=1, le=20)] = 5,
):
    if hosted_preview():
        raise HTTPException(status_code=404)
    query = q.strip()
    if not query:
        raise HTTPException(status_code=422, detail="Enter a search query.")

    try:
        return SearchResult(query=query, results=retrieve_evidence(query, [query], limit))
    except psycopg.OperationalError as error:
        raise HTTPException(status_code=503, detail="Knowledge database unavailable.") from error


@app.post("/api/ask", response_model=AskResult)
def ask(request: AskRequest):
    try:
        return answer_question(request.question)
    except psycopg.OperationalError as error:
        raise HTTPException(status_code=503, detail="Knowledge database unavailable.") from error


@app.post("/api/match", response_model=MatchResult)
def match(request: MatchRequest):
    try:
        return match_job(request.description)
    except psycopg.OperationalError as error:
        raise HTTPException(status_code=503, detail="Knowledge database unavailable.") from error
