#!/usr/bin/env python3
"""
Clear the database and search indices.
Run from project root with backend venv activated:
  cd backend && source venv/bin/activate && python ../scripts/clear_db.py

Or use the API when backend is running:
  curl -X POST http://localhost:8000/api/v1/documents/clear
"""
import asyncio
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(os.path.join(ROOT, "backend"))
sys.path.insert(0, os.path.join(ROOT, "backend"))

from sqlalchemy import delete
from app.core.database import engine
from app.models.document import Document, Term, DocumentTerm


async def main():
    async with engine.begin() as conn:
        await conn.execute(delete(DocumentTerm))
        await conn.execute(delete(Term))
        await conn.execute(delete(Document))
    print("Database tables cleared.")

    # Delete index files (in-memory indices are per-process; backend restart clears them)
    index_dir = os.path.join(ROOT, "backend", "data", "index")
    for fname in ["tfidf_model.pkl", "inverted_index.pkl"]:
        path = os.path.join(index_dir, fname)
        if os.path.exists(path):
            os.remove(path)
            print(f"Removed {path}")

    print("Done. Restart the backend and click Reindex to rebuild search index.")


if __name__ == "__main__":
    asyncio.run(main())
