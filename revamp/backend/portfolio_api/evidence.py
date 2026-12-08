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


def search_evidence(query: str, limit: int) -> list[Evidence]:
    with connect() as connection:
        rows = connection.execute("""
            SELECT id, title, source_path, excerpt
            FROM evidence, plainto_tsquery('english', %s) AS query
            WHERE search_document @@ query
            ORDER BY ts_rank_cd(search_document, query) DESC, id
            LIMIT %s
        """, (query, limit)).fetchall()

    return [Evidence.model_validate(row) for row in rows]
