from sqlalchemy import Column, Integer, String, Text, DateTime, Float, Index, LargeBinary
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()


class Document(Base):
    """Document model for storing document metadata and content."""
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False, index=True)
    content = Column(Text, nullable=False)
    file_path = Column(String(1000), nullable=True)
    file_type = Column(String(50), nullable=True)
    file_size = Column(Integer, nullable=True)
    content_preview = Column(Text, nullable=True)  # For search snippets
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index('idx_document_title', 'title'),
        Index('idx_document_content', 'content'),
    )

    def __repr__(self):
        return f"<Document(id={self.id}, title='{self.title}')>"


class Term(Base):
    """Term model for storing unique terms from all documents."""
    __tablename__ = "terms"

    id = Column(Integer, primary_key=True, index=True)
    term = Column(String(100), unique=True, nullable=False, index=True)
    document_frequency = Column(Integer, default=0, nullable=False)
    idf_value = Column(Float, default=0.0, nullable=True)  # Precomputed IDF
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<Term(id={self.id}, term='{self.term}', df={self.document_frequency})>"


class DocumentTerm(Base):
    """DocumentTerm model for storing term frequencies and TF-IDF weights."""
    __tablename__ = "document_terms"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, nullable=False, index=True)
    term_id = Column(Integer, nullable=False, index=True)
    term_frequency = Column(Integer, default=0, nullable=False)
    tf_idf_weight = Column(Float, default=0.0, nullable=False)
    positions = Column(Text, nullable=True)  # JSON string of term positions

    __table_args__ = (
        Index('idx_doc_term_doc_id', 'document_id'),
        Index('idx_doc_term_term_id', 'term_id'),
        Index('idx_doc_term_weight', 'tf_idf_weight'),
    )

    def __repr__(self):
        return f"<DocumentTerm(doc_id={self.document_id}, term_id={self.term_id}, weight={self.tf_idf_weight})>"


class SearchIndex(Base):
    """SearchIndex model for storing precomputed search indices."""
    __tablename__ = "search_indices"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    index_type = Column(String(50), nullable=False)  # 'tfidf', 'inverted', etc.
    data = Column(LargeBinary, nullable=True)  # Pickled or serialized index data
    document_count = Column(Integer, default=0, nullable=False)
    last_updated = Column(DateTime, default=datetime.utcnow, nullable=False)
    is_active = Column(Integer, default=1, nullable=False)  # 1 for active, 0 for inactive

    def __repr__(self):
        return f"<SearchIndex(id={self.id}, name='{self.name}', active={self.is_active})>"
