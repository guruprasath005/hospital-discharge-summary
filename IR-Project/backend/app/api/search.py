from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
import logging

from app.core.database import get_db
from app.core.services import (
    document_service,
    search_service,
    tfidf_service,
    preprocessor,
)
from app.core.config import settings
from app.schemas.document import (
    SearchRequest,
    SearchResponse,
    SearchResult,
    SuggestionRequest,
    SuggestionResponse,
    RelatedDocumentsRequest,
    RelatedDocumentsResponse,
    RelatedDocument,
    BatchSearchRequest,
    BatchSearchResponse,
    IndexHealthResponse,
)

router = APIRouter(prefix="/search", tags=["search"])
logger = logging.getLogger(__name__)


@router.post("/query", response_model=SearchResponse)
async def search_documents(
    request: SearchRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Search for documents using TF-IDF and cosine similarity.
    """
    # Check if index is ready
    if not tfidf_service.is_fitted:
        raise HTTPException(
            status_code=503,
            detail="Search index not ready. Please index documents first."
        )

    # Use custom top_k if provided, otherwise use settings
    top_k = request.top_k if request.top_k is not None else settings.TOP_K_RESULTS

    # Update search service top_k
    search_service.top_k = top_k

    try:
        # Perform search
        search_results = search_service.search(
            query=request.query,
            operator=request.operator or 'AND'
        )

        if not search_results:
            return SearchResponse(
                query=request.query,
                total_results=0,
                results=[]
            )

        # Fetch document details and generate snippets for results
        results = []
        generate_snippets = request.generate_snippets if hasattr(request, 'generate_snippets') else True
        for result in search_results:
            document = await document_service.get_document(db, result['document_id'])
            if document:
                snippet = None
                if generate_snippets and (document.content or document.content_preview):
                    content_for_snippet = (document.content_preview or document.content or '')[:3000]
                    snippet = search_service.generate_snippet(
                        content=content_for_snippet,
                        query_terms=result['query_terms'],
                        original_query=request.query,
                        snippet_length=200,
                        context_window=60
                    )
                results.append(SearchResult(
                    document_id=result['document_id'],
                    score=result['score'],
                    score_percentage=result['score_percentage'],
                    query_terms=result['query_terms'],
                    matched_terms=result['matched_terms'],
                    snippet=snippet,
                    document=document
                ))

        logger.info(
            f"Search completed: query='{request.query}', "
            f"results={len(results)}"
        )

        return SearchResponse(
            query=request.query,
            total_results=len(results),
            results=results
        )

    except Exception as e:
        logger.error(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/suggest", response_model=SuggestionResponse)
async def get_query_suggestions(
    query: str,
    num_suggestions: Optional[int] = None
):
    """
    Get query suggestions based on vocabulary.
    """
    try:
        num = num_suggestions or 5
        suggestions = search_service.get_query_suggestions(
            query=query,
            num_suggestions=num
        )

        return SuggestionResponse(
            original_query=query,
            suggestions=suggestions
        )

    except Exception as e:
        logger.error(f"Suggestion error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/related/{doc_id}", response_model=RelatedDocumentsResponse)
async def get_related_documents(
    doc_id: int,
    top_k: Optional[int] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Get documents similar to a given document.
    """
    try:
        # Check if document exists
        document = await document_service.get_document(db, doc_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Get similar documents
        k = top_k if top_k is not None else 5
        similar_docs = search_service.get_related_documents(doc_id, top_k=k)

        # Format results
        results = [
            RelatedDocument(
                document_id=sim_doc_id,
                similarity_score=score
            )
            for sim_doc_id, score in similar_docs
        ]

        return RelatedDocumentsResponse(
            source_document_id=doc_id,
            related_documents=results
        )

    except Exception as e:
        logger.error(f"Related documents error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch", response_model=BatchSearchResponse)
async def batch_search(
    request: BatchSearchRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Search for multiple queries efficiently.
    """
    if not tfidf_service.is_fitted:
        raise HTTPException(
            status_code=503,
            detail="Search index not ready. Please index documents first."
        )

    if len(request.queries) > 10:
        raise HTTPException(
            status_code=400,
            detail="Maximum 10 queries per batch request"
        )

    try:
        # Perform batch search
        all_results = search_service.batch_search(request.queries)

        # Fetch document details and snippets for all results
        batch_responses = []
        for query_idx, query_results in enumerate(all_results):
            query_str = request.queries[query_idx]
            results = []
            for result in query_results:
                document = await document_service.get_document(db, result['document_id'])
                if document:
                    snippet = None
                    if document.content or document.content_preview:
                        content_for_snippet = (document.content_preview or document.content or '')[:3000]
                        snippet = search_service.generate_snippet(
                            content=content_for_snippet,
                            query_terms=result['query_terms'],
                            original_query=query_str,
                            snippet_length=200,
                            context_window=60
                        )
                    results.append(SearchResult(
                        document_id=result['document_id'],
                        score=result['score'],
                        score_percentage=result['score'] * 100,
                        query_terms=result['query_terms'],
                        matched_terms=result['matched_terms'],
                        snippet=snippet,
                        document=document
                    ))

            batch_responses.append(
                SearchResponse(
                    query=request.queries[query_idx],
                    total_results=len(results),
                    results=results
                )
            )

        logger.info(
            f"Batch search completed: queries={len(request.queries)}, "
            f"total_results={sum(len(br.results) for br in batch_responses)}"
        )

        return BatchSearchResponse(
            total_queries=len(request.queries),
            results=batch_responses
        )

    except Exception as e:
        logger.error(f"Batch search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health", response_model=IndexHealthResponse)
async def get_index_health():
    """
    Get health status of search index.
    """
    try:
        stats = search_service.get_statistics()

        return IndexHealthResponse(
            is_fitted=stats['tfidf_fitted'],
            document_count=stats['document_count'],
            vocabulary_size=stats['vocabulary_size'],
            index_stats=stats['index_size'],
            top_k=stats['top_k'],
            min_score=stats['min_score']
        )

    except Exception as e:
        logger.error(f"Health check error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/explain/{doc_id}")
async def explain_search_result(
    doc_id: int,
    query: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get explanation of search result for a document.
    """
    try:
        # Check if index is ready
        if not tfidf_service.is_fitted:
            raise HTTPException(
                status_code=503,
                detail="Search index not ready. Please index documents first."
            )

        # Check if document exists
        document = await document_service.get_document(db, doc_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Get score explanation
        explanation = search_service.explain_score(doc_id, query)

        return {
            "document_id": explanation['document_id'],
            "query": query,
            "similarity_score": explanation['similarity_score'],
            "similarity_percentage": explanation['similarity_percentage'],
            "query_terms": explanation['query_terms'],
            "matched_terms": explanation['matched_terms'],
            "top_document_terms": explanation['top_document_terms'],
            "explanation": explanation['explanation']
        }

    except Exception as e:
        logger.error(f"Explain error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/snippets/{doc_id}")
async def get_document_snippets(
    doc_id: int,
    query: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get snippets for a document based on query terms.
    """
    try:
        # Check if document exists
        document = await document_service.get_document(db, doc_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

        # Preprocess query
        query_terms = preprocessor.preprocess(query)

        # Generate snippet
        content_for_snippet = (document.content_preview or document.content or '')[:2000]
        snippet = search_service.generate_snippet(
            content=content_for_snippet,
            query_terms=query_terms,
            snippet_length=200,
            context_window=50
        )

        return {
            "document_id": doc_id,
            "query": query,
            "snippet": snippet,
            "query_terms": query_terms
        }

    except Exception as e:
        logger.error(f"Snippet generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
