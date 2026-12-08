from pydantic import BaseModel, ConfigDict, Field

from .database import connect


class Evidence(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=100)
    title: str = Field(min_length=1, max_length=200)
    source_path: str = Field(pattern=r"^#[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)
    excerpt: str = Field(min_length=1, max_length=4000)


class SeedEvidence(Evidence):
    keywords: list[str] = Field(min_length=1, max_length=40)


def search_alternatives(terms: list[str], limit: int) -> list[Evidence]:
    with connect() as connection:
        rows = connection.execute("""
            WITH queries AS (
                SELECT plainto_tsquery('english', term) AS query
                FROM unnest(%s::text[]) AS term
            )
            SELECT id, title, source_path, excerpt
            FROM evidence
            JOIN queries ON search_document @@ query
            GROUP BY id
            ORDER BY max(ts_rank_cd(search_document, query)) DESC, id
            LIMIT %s
        """, (terms, limit)).fetchall()

    return [Evidence.model_validate(row) for row in rows]



def portfolio_overview(limit: int = 6) -> list[Evidence]:
    with connect() as connection:
        rows = connection.execute("""
            SELECT id, title, source_path, excerpt
            FROM evidence
            ORDER BY row_number() OVER (PARTITION BY source_path ORDER BY id), id
            LIMIT %s
        """, (limit,)).fetchall()

    return [Evidence.model_validate(row) for row in rows]
