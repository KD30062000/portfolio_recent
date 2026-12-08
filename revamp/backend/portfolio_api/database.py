import os

import psycopg
from psycopg.rows import dict_row

from .embeddings import DIMENSIONS


def connect():
    return psycopg.connect(
        os.environ["DATABASE_URL"], row_factory=dict_row, connect_timeout=5
    )


def initialize_database():
    with connect() as connection:
        connection.execute("SELECT pg_advisory_xact_lock(801813)")
        connection.execute("CREATE EXTENSION IF NOT EXISTS vector")
        connection.execute("""
            CREATE TABLE IF NOT EXISTS evidence (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                source_path TEXT NOT NULL,
                excerpt TEXT NOT NULL,
                keywords TEXT NOT NULL,
                search_document TSVECTOR GENERATED ALWAYS AS (
                    setweight(to_tsvector('english', title), 'A') ||
                    setweight(to_tsvector('english', keywords), 'B') ||
                    setweight(to_tsvector('english', excerpt), 'C')
                ) STORED
            )
        """)
        connection.execute("""
            CREATE INDEX IF NOT EXISTS evidence_search_document_idx
            ON evidence USING GIN (search_document)
        """)

        connection.execute(f"""
            ALTER TABLE evidence
                ADD COLUMN IF NOT EXISTS embedding vector({DIMENSIONS}),
                ADD COLUMN IF NOT EXISTS embedding_model TEXT
        """)
