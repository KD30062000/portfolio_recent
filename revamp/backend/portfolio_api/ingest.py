import argparse
from pathlib import Path

from pydantic import TypeAdapter

from .database import connect, initialize_database
from .embeddings import MODEL_NAME, embed_passages, prepare_reranker
from .evidence import SeedEvidence


def import_snapshot(path: Path) -> int:
    entries = TypeAdapter(list[SeedEvidence]).validate_json(path.read_bytes())
    ids = [entry.id for entry in entries]

    if not ids:
        raise ValueError("The evidence snapshot must contain at least one entry.")
    if len(set(ids)) != len(ids):
        raise ValueError("Evidence IDs must be unique.")

    vectors = embed_passages([
        f"{entry.title}. {entry.excerpt} Keywords: {', '.join(entry.keywords)}."
        for entry in entries
    ])
    prepare_reranker()
    initialize_database()
    with connect() as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(801814)")
            cursor.executemany("""
                INSERT INTO evidence (
                    id, title, source_path, excerpt, keywords, embedding, embedding_model
                )
                VALUES (%s, %s, %s, %s, %s, %s::vector, %s)
                ON CONFLICT (id) DO UPDATE SET
                    title = EXCLUDED.title,
                    source_path = EXCLUDED.source_path,
                    excerpt = EXCLUDED.excerpt,
                    keywords = EXCLUDED.keywords,
                    embedding = EXCLUDED.embedding,
                    embedding_model = EXCLUDED.embedding_model
            """, [
                (
                    entry.id, entry.title, entry.source_path, entry.excerpt,
                    " ".join(entry.keywords), vector, MODEL_NAME,
                )
                for entry, vector in zip(entries, vectors, strict=True)
            ])
            cursor.execute("DELETE FROM evidence WHERE NOT (id = ANY(%s))", (ids,))

    return len(entries)


def main():
    parser = argparse.ArgumentParser(description="Replace the approved portfolio evidence snapshot.")
    parser.add_argument("path", nargs="?", type=Path, default=Path("knowledge/portfolio.json"))
    args = parser.parse_args()
    print(f"Imported {import_snapshot(args.path)} evidence entries.")


if __name__ == "__main__":
    main()
