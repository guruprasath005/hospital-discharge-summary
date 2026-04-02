"""
Database models for the Document Search Engine.
"""

from app.models.document import Document, Term, DocumentTerm, SearchIndex

__all__ = ['Document', 'Term', 'DocumentTerm', 'SearchIndex']
