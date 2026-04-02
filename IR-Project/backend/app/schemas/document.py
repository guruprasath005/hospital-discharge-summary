from pydantic import BaseModel, Field, HttpUrl, validator
from typing import Optional, List
from datetime import datetime


class DocumentBase(BaseModel):
    """Base schema for document data."""
    title: str = Field(..., min_length=1, max_length=500, description="Document title")
    content: str = Field(..., min_length=1, description="Document content")


class DocumentCreate(DocumentBase):
    """Schema for creating a new document."""
    file_path: Optional[str] = Field(None, description="Path to uploaded file")
    file_type: Optional[str] = Field(None, max_length=50, description="File type (txt, pdf, etc.)")
    file_size: Optional[int] = Field(None, ge=0, description="File size in bytes")


class DocumentUpdate(BaseModel):
    """Schema for updating an existing document."""
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    content: Optional[str] = Field(None, min_length=1)


class DocumentResponse(DocumentBase):
    """Schema for document response."""
    id: int
    file_path: Optional[str] = None
    file_type: Optional[str] = None
    file_size: Optional[int] = None
    content_preview: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DocumentListResponse(BaseModel):
    """Schema for paginated document list."""
    total: int = Field(..., ge=0, description="Total number of documents")
    documents: List[DocumentResponse] = Field(..., description="List of documents")


class DocumentStatsResponse(BaseModel):
    """Schema for document statistics."""
    total_documents: int = Field(..., ge=0)
    unique_terms: int = Field(..., ge=0)
    avg_document_length: float = Field(..., ge=0)
    min_document_length: int = Field(..., ge=0)
    max_document_length: int = Field(..., ge=0)
    index_size: dict = Field(..., description="Index statistics")


class SearchRequest(BaseModel):
    """Schema for search request."""
    query: str = Field(..., min_length=1, max_length=1000, description="Search query")
    top_k: Optional[int] = Field(None, ge=1, le=100, description="Number of results to return")
    operator: Optional[str] = Field(None, pattern="^(AND|OR|and|or)$", description="Query operator")
    generate_snippets: bool = Field(True, description="Generate text snippets")


class SearchDocument(BaseModel):
    """Schema for search result document."""
    document_id: int
    score: float = Field(..., ge=0, le=1, description="Similarity score (0-1)")
    score_percentage: float = Field(..., ge=0, le=100, description="Score as percentage")
    query_terms: List[str] = Field(..., description="Terms from query that matched")
    matched_terms: List[str] = Field(default_factory=list, description="Terms that matched in document")


class SearchResult(BaseModel):
    """Schema for search result."""
    document_id: int
    score: float
    score_percentage: float
    query_terms: List[str]
    matched_terms: List[str]
    snippet: Optional[str] = Field(None, description="Highlighted snippet with query terms in <mark> tags")
    document: Optional[DocumentResponse] = None


class SearchResponse(BaseModel):
    """Schema for search response."""
    query: str
    total_results: int
    results: List[SearchResult]


class SuggestionRequest(BaseModel):
    """Schema for query suggestion request."""
    query: str = Field(..., min_length=1, max_length=100, description="Original query")
    num_suggestions: int = Field(5, ge=1, le=20, description="Number of suggestions")


class SuggestionResponse(BaseModel):
    """Schema for query suggestion response."""
    original_query: str
    suggestions: List[str]


class RelatedDocumentsRequest(BaseModel):
    """Schema for related documents request."""
    document_id: int = Field(..., ge=1, description="Document ID")
    top_k: Optional[int] = Field(5, ge=1, le=20, description="Number of similar documents")


class RelatedDocument(BaseModel):
    """Schema for related document."""
    document_id: int
    similarity_score: float = Field(..., ge=0, le=1)


class RelatedDocumentsResponse(BaseModel):
    """Schema for related documents response."""
    source_document_id: int
    related_documents: List[RelatedDocument]


class BatchSearchRequest(BaseModel):
    """Schema for batch search request."""
    queries: List[str] = Field(..., min_length=1, max_length=10, description="List of queries to search")


class BatchSearchResponse(BaseModel):
    """Schema for batch search response."""
    total_queries: int
    results: List[SearchResponse]


class IndexHealthResponse(BaseModel):
    """Schema for index health check."""
    is_fitted: bool
    document_count: int
    vocabulary_size: int
    index_stats: dict = Field(default_factory=dict, description="Index statistics")
    top_k: int = Field(10, description="Number of top results returned")
    min_score: float = Field(0.01, description="Minimum similarity score threshold")


class ReindexRequest(BaseModel):
    """Schema for reindex request."""
    force: bool = Field(False, description="Force full reindex even if index exists")


class MessageResponse(BaseModel):
    """Generic message response."""
    message: str
    status: str = Field(default="success")
    detail: Optional[str] = None


class ErrorResponse(BaseModel):
    """Schema for error responses."""
    error: str = Field(..., description="Error type")
    message: str = Field(..., description="Error message")
    detail: Optional[str] = None


class ValidationErrorResponse(BaseModel):
    """Schema for validation errors."""
    detail: List[str] = Field(..., description="Validation error details")


class HealthResponse(BaseModel):
    """Schema for health check response."""
    status: str = Field(..., description="Service status")
    version: str = Field(..., description="API version")
    database: str = Field(..., description="Database status")
    index: IndexHealthResponse = Field(..., description="Index health status")
