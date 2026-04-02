from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.models.document import Document, Term, DocumentTerm, SearchIndex
from app.services.preprocessing import TextPreprocessor
from app.services.tfidf import TFIDFService
from app.services.index import InvertedIndex
import aiofiles
import os
import logging

logger = logging.getLogger(__name__)


class DocumentService:
    """
    Service for managing documents, indexing, and search operations.

    Handles document CRUD operations, text preprocessing,
    index construction, and TF-IDF computation.
    """

    def __init__(
        self,
        preprocessor: TextPreprocessor,
        tfidf_service: TFIDFService
    ):
        """
        Initialize document service.

        Args:
            preprocessor: Text preprocessing service
            tfidf_service: TF-IDF vectorization service
        """
        self.preprocessor = preprocessor
        self.tfidf_service = tfidf_service
        self.inverted_index = InvertedIndex()

    async def create_document(
        self,
        db: AsyncSession,
        title: str,
        content: str,
        file_path: Optional[str] = None,
        file_type: Optional[str] = None,
        file_size: Optional[int] = None
    ) -> Document:
        """
        Create a new document in the database.

        Args:
            db: Database session
            title: Document title
            content: Document content
            file_path: Optional file path
            file_type: Optional file type
            file_size: Optional file size

        Returns:
            Created Document object
        """
        # Clean content
        content_clean = TextPreprocessor.clean_text(content)

        # Create document
        document = Document(
            title=title.strip(),
            content=content_clean,
            file_path=file_path,
            file_type=file_type,
            file_size=file_size,
            content_preview=content_clean[:500]  # Store preview for snippets
        )

        db.add(document)
        await db.commit()
        await db.refresh(document)

        logger.info(f"Created document {document.id}: {title}")

        return document

    async def get_document(
        self,
        db: AsyncSession,
        doc_id: int
    ) -> Optional[Document]:
        """
        Get a document by ID.

        Args:
            db: Database session
            doc_id: Document ID

        Returns:
            Document object or None if not found
        """
        result = await db.execute(
            select(Document).where(Document.id == doc_id)
        )
        return result.scalar_one_or_none()

    async def get_all_documents(
        self,
        db: AsyncSession,
        skip: int = 0,
        limit: int = 100
    ) -> List[Document]:
        """
        Get all documents with pagination.

        Args:
            db: Database session
            skip: Number of documents to skip
            limit: Maximum number of documents to return

        Returns:
            List of Document objects
        """
        result = await db.execute(
            select(Document)
            .offset(skip)
            .limit(limit)
            .order_by(Document.created_at.desc())
        )
        return result.scalars().all()

    async def update_document(
        self,
        db: AsyncSession,
        doc_id: int,
        **kwargs
    ) -> Optional[Document]:
        """
        Update a document.

        Args:
            db: Database session
            doc_id: Document ID
            **kwargs: Fields to update

        Returns:
            Updated Document object or None if not found
        """
        document = await self.get_document(db, doc_id)
        if not document:
            return None

        for key, value in kwargs.items():
            if hasattr(document, key):
                setattr(document, key, value)

        await db.commit()
        await db.refresh(document)

        logger.info(f"Updated document {doc_id}")

        return document

    async def delete_document(
        self,
        db: AsyncSession,
        doc_id: int
    ) -> bool:
        """
        Delete a document and its index entries.

        Args:
            db: Database session
            doc_id: Document ID

        Returns:
            True if deleted, False if not found
        """
        document = await self.get_document(db, doc_id)
        if not document:
            return False

        # Delete document-term relationships
        await db.execute(
            delete(DocumentTerm).where(DocumentTerm.document_id == doc_id)
        )

        # Delete document
        await db.delete(document)
        await db.commit()

        # Remove from inverted index
        self.inverted_index.remove_document(doc_id)

        logger.info(f"Deleted document {doc_id}")

        return True

    async def index_document(
        self,
        db: AsyncSession,
        document: Document,
        rebuild_index: bool = False
    ):
        """
        Index a document (preprocess, add to inverted index).

        Args:
            db: Database session
            document: Document to index
            rebuild_index: Whether to rebuild the entire index
        """
        # Preprocess document content
        terms, positions = self.preprocessor.preprocess_with_positions(
            document.content
        )

        if not terms:
            logger.warning(f"No terms extracted from document {document.id}")
            return

        # Add to inverted index
        self.inverted_index.add_document(document.id, terms, positions)

        # Store terms in database
        term_id_map = {}
        for term in set(terms):
            term_record = await db.execute(
                select(Term).where(Term.term == term)
            )
            term_obj = term_record.scalar_one_or_none()

            if not term_obj:
                term_obj = Term(term=term, document_frequency=1)
                db.add(term_obj)
                await db.flush()
            else:
                term_obj.document_frequency += 1

            term_id_map[term] = term_obj.id

        # Store document-term relationships
        for term in set(terms):
            term_frequency = terms.count(term)
            term_id = term_id_map[term]

            # Check if relationship already exists
            existing = await db.execute(
                select(DocumentTerm).where(
                    (DocumentTerm.document_id == document.id) &
                    (DocumentTerm.term_id == term_id)
                )
            )
            existing_obj = existing.scalar_one_or_none()

            if existing_obj:
                existing_obj.term_frequency = term_frequency
            else:
                doc_term = DocumentTerm(
                    document_id=document.id,
                    term_id=term_id,
                    term_frequency=term_frequency,
                    tf_idf_weight=0.0  # Will be computed during rebuild
                )
                db.add(doc_term)

        await db.commit()

        logger.info(
            f"Indexed document {document.id}: "
            f"{len(set(terms))} unique terms"
        )

    async def reindex_all_documents(
        self,
        db: AsyncSession,
        save_index: bool = True
    ):
        """
        Reindex all documents (rebuild TF-IDF matrix and inverted index).

        Args:
            db: Database session
            save_index: Whether to save indices to disk
        """
        # Get all documents
        result = await db.execute(select(Document))
        documents = result.scalars().all()

        if not documents:
            logger.warning("No documents to reindex")
            return

        logger.info(f"Reindexing {len(documents)} documents")

        # Clear existing index
        self.inverted_index.clear()
        self.tfidf_service.reset()

        # Prepare documents for TF-IDF
        doc_texts = [doc.content for doc in documents]
        doc_ids = [doc.id for doc in documents]

        # Fit TF-IDF vectorizer (pass doc_ids for matrix index -> DB ID mapping)
        self.tfidf_service.fit_transform(doc_texts, document_ids=doc_ids)

        # Rebuild inverted index
        for document in documents:
            await self.index_document(db, document, rebuild_index=True)

        # Update TF-IDF weights in database
        await self._update_tfidf_weights(db, doc_ids)

        # Save indices if requested
        if save_index:
            await self._save_indices()

        logger.info(f"Reindexed {len(documents)} documents successfully")

    async def _update_tfidf_weights(
        self,
        db: AsyncSession,
        doc_ids: List[int]
    ):
        """
        Update TF-IDF weights in database after reindexing.

        Args:
            db: Database session
            doc_ids: List of document IDs
        """
        for doc_index, doc_id in enumerate(doc_ids):
            # get_document_tfidf expects matrix row index, not database doc_id
            tfidf_weights = self.tfidf_service.get_document_tfidf(doc_index)

            for term, weight in tfidf_weights.items():
                term_record = await db.execute(
                    select(Term).where(Term.term == term)
                )
                term_obj = term_record.scalar_one_or_none()

                if term_obj:
                    await db.execute(
                        delete(DocumentTerm).where(
                            (DocumentTerm.document_id == doc_id) &
                            (DocumentTerm.term_id == term_obj.id)
                        )
                    )
                    doc_term = DocumentTerm(
                        document_id=doc_id,
                        term_id=term_obj.id,
                        term_frequency=1,
                        tf_idf_weight=weight
                    )
                    db.add(doc_term)

        await db.commit()

    async def _save_indices(self):
        """Save indices to disk."""
        import os

        # Create index directory if it doesn't exist
        index_dir = "./data/index"
        os.makedirs(index_dir, exist_ok=True)

        # Save TF-IDF model
        self.tfidf_service.save_model(os.path.join(index_dir, "tfidf_model.pkl"))

        # Save inverted index
        self.inverted_index.save(os.path.join(index_dir, "inverted_index.pkl"))

    async def load_indices(self):
        """Load indices from disk."""
        import os

        index_dir = "./data/index"
        tfidf_path = os.path.join(index_dir, "tfidf_model.pkl")
        index_path = os.path.join(index_dir, "inverted_index.pkl")

        # Load TF-IDF model
        if os.path.exists(tfidf_path):
            self.tfidf_service.load_model(tfidf_path)
            logger.info("Loaded TF-IDF model from disk")

        # Load inverted index
        if os.path.exists(index_path):
            self.inverted_index.load(index_path)
            logger.info("Loaded inverted index from disk")

    async def read_text_file(self, file_path: str) -> str:
        """
        Read text file content.

        Args:
            file_path: Path to text file

        Returns:
            File content as string
        """
        try:
            async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
                content = await f.read()
            return content
        except Exception as e:
            logger.error(f"Error reading file {file_path}: {e}")
            raise

    async def read_pdf_file(self, file_path: str) -> str:
        """
        Read PDF file content.

        Args:
            file_path: Path to PDF file

        Returns:
            PDF content as string
        """
        try:
            import io
            from pypdf import PdfReader

            async with aiofiles.open(file_path, 'rb') as f:
                content = await f.read()

            pdf_reader = PdfReader(io.BytesIO(content))
            text = ""

            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"

            return text.strip()

        except Exception as e:
            logger.error(f"Error reading PDF {file_path}: {e}")
            raise

    async def get_document_statistics(
        self,
        db: AsyncSession
    ) -> Dict[str, Any]:
        """
        Get statistics about documents.

        Args:
            db: Database session

        Returns:
            Dictionary with document statistics
        """
        # Count documents
        from sqlalchemy import func
        result = await db.execute(
            select(func.count(Document.id))
        )
        total_docs = result.scalar() or 0

        # Get document sizes
        docs = await self.get_all_documents(db, limit=10000)
        sizes = [len(doc.content) for doc in docs if doc.content]

        # Get term statistics
        term_stats = await db.execute(
            select(func.count(Term.id))
        )
        total_terms = term_stats.scalar() or 0

        return {
            'total_documents': total_docs,
            'unique_terms': total_terms,
            'avg_document_length': sum(sizes) / len(sizes) if sizes else 0,
            'min_document_length': min(sizes) if sizes else 0,
            'max_document_length': max(sizes) if sizes else 0,
            'index_size': self.inverted_index.get_index_size(),
            'tfidf_stats': self.tfidf_service.get_feature_stats() if self.tfidf_service.is_fitted else {},
        }

    async def search_documents(
        self,
        db: AsyncSession,
        query: str,
        top_k: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """
        Search for documents and return full document details.

        Args:
            db: Database session
            query: Search query
            top_k: Number of results to return

        Returns:
            List of search results with document details
        """
        from app.services.search import SearchService

        search_service = SearchService(
            tfidf_service=self.tfidf_service,
            preprocessor=self.preprocessor,
            inverted_index=self.inverted_index,
            top_k=top_k or 10
        )

        # Perform search
        search_results = search_service.search(query)

        # Fetch document details for results
        results = []
        for result in search_results:
            document = await self.get_document(db, result['document_id'])
            if document:
                result['document'] = document
                results.append(result)

        return results
