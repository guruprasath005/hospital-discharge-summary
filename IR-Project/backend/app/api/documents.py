from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from typing import List, Optional
import os
import logging
import aiofiles

from app.core.database import get_db, check_db_connection
from app.core.config import settings
from app.core.services import document_service, tfidf_service, inverted_index
from app.schemas.document import (
    DocumentCreate,
    DocumentUpdate,
    DocumentResponse,
    DocumentListResponse,
    DocumentStatsResponse,
    MessageResponse,
    ReindexRequest,
)

router = APIRouter(prefix="/documents", tags=["documents"])
logger = logging.getLogger(__name__)


@router.post("/", response_model=DocumentResponse, status_code=201)
async def create_document(
    title: str = Form(...),
    content: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new document.

    - Provide content as form field, or upload file (TXT/PDF)
    - Index document
    - Return document details
    """
    file_path = None
    file_type = None
    file_size = None

    # Handle file upload
    if file:
        # Check file extension
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File type '{file_ext}' not allowed. Allowed: {settings.ALLOWED_EXTENSIONS}"
            )

        # Check file size
        file_content = await file.read()
        file_size = len(file_content)

        if file_size > settings.MAX_FILE_SIZE:
            max_size_mb = settings.MAX_FILE_SIZE / (1024 * 1024)
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size: {max_size_mb}MB"
            )

        # Save file
        os.makedirs(settings.UPLOAD_DIRECTORY, exist_ok=True)
        file_path = os.path.join(settings.UPLOAD_DIRECTORY, file.filename)

        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(file_content)

        file_type = file.content_type

        # Extract content from file
        if file_ext == '.txt':
            content = file_content.decode('utf-8', errors='replace')
        elif file_ext == '.pdf':
            content = await document_service.read_pdf_file(file_path)
        else:
            content = file_content.decode('utf-8', errors='replace')

    # Require content from form when no file
    if not content or not content.strip():
        raise HTTPException(status_code=400, detail="Document content is required (provide content or upload a file)")

    # Create document
    try:
        document = await document_service.create_document(
            db=db,
            title=title,
            content=content,
            file_path=file_path,
            file_type=file_type,
            file_size=file_size
        )

        # Index document (inverted index)
        await document_service.index_document(db, document)

        # Rebuild TF-IDF index so the new doc is searchable
        await document_service.reindex_all_documents(db, save_index=True)

        logger.info(f"Document created: {document.id} - {title}")

        return document

    except Exception as e:
        logger.error(f"Error creating document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/", response_model=DocumentListResponse)
async def get_documents(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """
    Get all documents with pagination.
    """
    documents = await document_service.get_all_documents(db, skip=skip, limit=limit)

    # Get total count
    from app.models.document import Document, Term, DocumentTerm
    result = await db.execute(select(func.count(Document.id)))
    total = result.scalar() or 0

    return DocumentListResponse(total=total, documents=documents)


@router.get("/{doc_id}", response_model=DocumentResponse)
async def get_document(doc_id: int, db: AsyncSession = Depends(get_db)):
    """
    Get a specific document by ID.
    """
    document = await document_service.get_document(db, doc_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return document


@router.put("/{doc_id}", response_model=DocumentResponse)
async def update_document(
    doc_id: int,
    document_update: DocumentUpdate,
    db: AsyncSession = Depends(get_db)
):
    """
    Update an existing document.
    """
    document = await document_service.get_document(db, doc_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        updated_document = await document_service.update_document(
            db=db,
            doc_id=doc_id,
            **document_update.model_dump(exclude_unset=True)
        )

        # Reindex document if content changed
        if document_update.content:
            await document_service.index_document(db, updated_document)

        logger.info(f"Document updated: {doc_id}")

        return updated_document

    except Exception as e:
        logger.error(f"Error updating document {doc_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{doc_id}", status_code=204)
async def delete_document(doc_id: int, db: AsyncSession = Depends(get_db)):
    """
    Delete a document.
    """
    try:
        success = await document_service.delete_document(db, doc_id)

        if not success:
            raise HTTPException(status_code=404, detail="Document not found")

        logger.info(f"Document deleted: {doc_id}")

    except Exception as e:
        logger.error(f"Error deleting document {doc_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats", response_model=DocumentStatsResponse)
async def get_document_stats(db: AsyncSession = Depends(get_db)):
    """
    Get document and index statistics.
    """
    try:
        stats = await document_service.get_document_statistics(db)
        return DocumentStatsResponse(**stats)
    except Exception as e:
        logger.error(f"Error getting statistics: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reindex", response_model=MessageResponse, status_code=202)
async def reindex_documents(
    request: ReindexRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Reindex all documents.
    """
    try:
        if request.force:
            # Force full reindex
            await document_service.reindex_all_documents(db, save_index=True)
            return MessageResponse(message="All documents reindexed successfully (forced)")
        else:
            # Check if index exists
            if not tfidf_service.is_fitted:
                await document_service.reindex_all_documents(db, save_index=True)
                return MessageResponse(message="All documents indexed successfully")
            else:
                # Update existing index
                await document_service.reindex_all_documents(db, save_index=True)
                return MessageResponse(message="Index updated successfully")

    except Exception as e:
        logger.error(f"Error reindexing: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/clear", response_model=MessageResponse, status_code=200)
async def clear_database(db: AsyncSession = Depends(get_db)):
    """
    Clear all documents, terms, and search indices. Use with caution.
    """
    try:
        from app.models.document import Document, Term, DocumentTerm
        # Delete document-term relationships
        await db.execute(delete(DocumentTerm))
        # Delete all terms
        await db.execute(delete(Term))
        # Delete all documents
        await db.execute(delete(Document))
        await db.commit()

        # Clear in-memory indices
        inverted_index.clear()
        tfidf_service.reset()

        # Remove saved index files
        index_dir = "./data/index"
        for fname in ["tfidf_model.pkl", "inverted_index.pkl"]:
            path = os.path.join(index_dir, fname)
            if os.path.exists(path):
                os.remove(path)
                logger.info(f"Removed {path}")

        logger.info("Database and indices cleared successfully")
        return MessageResponse(message="Database and indices cleared successfully")

    except Exception as e:
        logger.error(f"Error clearing database: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch", response_model=DocumentListResponse)
async def create_documents_batch(
    documents: List[DocumentCreate],
    db: AsyncSession = Depends(get_db)
):
    """
    Create multiple documents in batch.
    """
    if len(documents) > 100:
        raise HTTPException(
            status_code=400,
            detail="Maximum 100 documents per batch request"
        )

    created_documents = []

    try:
        for doc_data in documents:
            document = await document_service.create_document(
                db=db,
                title=doc_data.title,
                content=doc_data.content
            )
            await document_service.index_document(db, document)
            created_documents.append(document)

        # Rebuild TF-IDF index
        await document_service.reindex_all_documents(db, save_index=True)

        logger.info(f"Created {len(created_documents)} documents in batch")

        return DocumentListResponse(total=len(created_documents), documents=created_documents)

    except Exception as e:
        logger.error(f"Error in batch creation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search/{doc_id}", response_model=DocumentListResponse)
async def search_by_document_id(
    doc_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Find documents similar to a given document.
    """
    try:
        from app.core.services import search_service

        # Get similar documents
        similar_docs = search_service.get_related_documents(doc_id, top_k=10)

        # Fetch document details
        results = []
        for sim_doc_id, score in similar_docs:
            document = await document_service.get_document(db, sim_doc_id)
            if document:
                results.append(document)

        return DocumentListResponse(total=len(results), documents=results)

    except Exception as e:
        logger.error(f"Error finding related documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))
