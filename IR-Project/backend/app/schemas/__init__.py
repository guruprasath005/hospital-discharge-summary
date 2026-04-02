"""
Pydantic schemas for request/response validation.
"""

from app.schemas.document import (
    DocumentBase,
    DocumentCreate,
    DocumentUpdate,
    DocumentResponse,
    DocumentListResponse,
    DocumentStatsResponse,
    SearchRequest,
    SearchResult,
    SearchResponse,
    SuggestionRequest,
    SuggestionResponse,
    RelatedDocumentsRequest,
    RelatedDocument,
    RelatedDocumentsResponse,
    BatchSearchRequest,
    BatchSearchResponse,
    IndexHealthResponse,
    ReindexRequest,
    MessageResponse,
    ErrorResponse,
    ValidationErrorResponse,
    HealthResponse,
)

__all__ = [
    'DocumentBase',
    'DocumentCreate',
    'DocumentUpdate',
    'DocumentResponse',
    'DocumentListResponse',
    'DocumentStatsResponse',
    'SearchRequest',
    'SearchResult',
    'SearchResponse',
    'SuggestionRequest',
    'SuggestionResponse',
    'RelatedDocumentsRequest',
    'RelatedDocument',
    'RelatedDocumentsResponse',
    'BatchSearchRequest',
    'BatchSearchResponse',
    'IndexHealthResponse',
    'ReindexRequest',
    'MessageResponse',
    'ErrorResponse',
    'ValidationErrorResponse',
    'HealthResponse',
]

