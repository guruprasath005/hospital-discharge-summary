from typing import List, Dict, Any, Optional, Tuple
import re
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from app.services.tfidf import TFIDFService
from app.services.preprocessing import TextPreprocessor
from app.services.index import InvertedIndex
import logging

logger = logging.getLogger(__name__)


class SearchService:
    """
    Search service for document retrieval using TF-IDF and cosine similarity.

    Combines preprocessing, TF-IDF vectorization, and similarity
    calculation to provide ranked search results.
    """

    def __init__(
        self,
        tfidf_service: TFIDFService,
        preprocessor: TextPreprocessor,
        inverted_index: InvertedIndex,
        top_k: int = 10,
        min_score: float = 0.01
    ):
        """
        Initialize search service.

        Args:
            tfidf_service: TF-IDF vectorization service
            preprocessor: Text preprocessing service
            inverted_index: Inverted index for term-based operations
            top_k: Number of top results to return
            min_score: Minimum similarity score to include in results
        """
        self.tfidf_service = tfidf_service
        self.preprocessor = preprocessor
        self.inverted_index = inverted_index
        self.top_k = top_k
        self.min_score = min_score

        logger.info(
            f"SearchService initialized: top_k={top_k}, min_score={min_score}"
        )

    def search(self, query: str, operator: str = 'AND') -> List[Dict[str, Any]]:
        """
        Search for documents relevant to the query.

        Args:
            query: Search query text
            operator: Query operator ('AND' or 'OR')

        Returns:
            List of search results with scores
        """
        if not query or not query.strip():
            logger.warning("Empty search query")
            return []

        # Check if TF-IDF vectorizer is fitted and document vectors exist
        if not self.tfidf_service.is_fitted:
            logger.error("TF-IDF vectorizer not fitted")
            return []
        if self.tfidf_service.document_vectors is None:
            logger.error("TF-IDF document vectors not loaded (reindex required)")
            return []

        # Preprocess query
        query_terms = self.preprocessor.preprocess(query)

        if not query_terms:
            logger.warning(f"No terms found in query: {query}")
            return []

        logger.info(f"Searching for: '{query}' (terms: {query_terms})")

        # Optional: Filter using inverted index first for performance
        # This can significantly speed up searches on large corpora
        candidate_docs = None
        if len(query_terms) > 1:
            candidate_docs = self.inverted_index.get_postings_for_multiple_terms(
                query_terms,
                operator=operator
            )

        # Transform query using fitted TF-IDF vectorizer
        query_vector = self.tfidf_service.transform_query(query)

        # Calculate cosine similarity with all documents
        # candidate_docs from inverted index uses DB document IDs; map to matrix indices
        doc_scores = []
        if candidate_docs is not None and len(candidate_docs) > 0:
            matrix_indices = []
            for doc_id in sorted(candidate_docs):
                idx = self.tfidf_service.get_matrix_index(doc_id)
                if idx is not None:
                    matrix_indices.append(idx)
            if matrix_indices:
                candidate_vectors = self.tfidf_service.document_vectors[matrix_indices]
                sims = np.atleast_1d(np.asarray(cosine_similarity(query_vector, candidate_vectors)).flatten())
                doc_scores = [
                    (self.tfidf_service.get_document_id(matrix_indices[idx]), float(score))
                    for idx, score in enumerate(sims)
                ]
        if not doc_scores:
            # Compute similarities with all documents (full search)
            similarities = cosine_similarity(
                query_vector,
                self.tfidf_service.document_vectors
            )
            sims = np.atleast_1d(np.asarray(similarities).flatten())
            doc_scores = [
                (self.tfidf_service.get_document_id(idx), float(score))
                for idx, score in enumerate(sims)
            ]

        # Sort by score descending
        doc_scores.sort(key=lambda x: x[1], reverse=True)

        # Filter by minimum score and get top-k
        top_results = [
            (doc_id, score)
            for doc_id, score in doc_scores[:self.top_k]
            if score >= self.min_score
        ]

        # Deduplicate by document_id (keep highest score)
        seen_ids = set()
        unique_results = []
        for doc_id, score in top_results:
            if doc_id in seen_ids:
                continue
            seen_ids.add(doc_id)
            unique_results.append((doc_id, score))

        logger.info(f"Found {len(unique_results)} unique results above threshold")

        # Format results
        results = []
        for doc_id, score in unique_results:
            results.append({
                'document_id': int(doc_id),
                'score': float(score),
                'score_percentage': float(score * 100),
                'query_terms': query_terms,
                'matched_terms': self._get_matched_terms(doc_id, query_terms)
            })

        return results

    def _get_matched_terms(
        self,
        doc_id: int,
        query_terms: List[str]
    ) -> List[str]:
        """
        Get terms from query that appear in document.

        Args:
            doc_id: Document ID
            query_terms: Query terms

        Returns:
            List of matched terms
        """
        matched = []
        for term in query_terms:
            if doc_id in self.inverted_index.index.get(term, {}):
                matched.append(term)
        return matched

    def generate_snippet(
        self,
        content: str,
        query_terms: List[str],
        original_query: Optional[str] = None,
        snippet_length: int = 200,
        context_window: int = 60
    ) -> str:
        """
        Generate a snippet from document content highlighting query terms.

        Uses original_query words for highlighting when provided (better for
        display since content has original forms). Falls back to query_terms
        (stemmed) when original_query is not provided.

        Args:
            content: Document content
            query_terms: Query terms (stemmed, for position finding)
            original_query: Original query string for display highlighting
            snippet_length: Maximum length of snippet
            context_window: Characters of context around matches

        Returns:
            Snippet with highlighted terms (HTML <mark> tags)
        """
        import html

        if not content:
            return ""

        # Terms to use for finding position and highlighting
        # Prefer original query words for better matching in raw content
        if original_query and original_query.strip():
            highlight_terms = [
                w for w in re.findall(r'\b\w{3,}\b', original_query.lower())
                if w not in {'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out'}
            ]
        else:
            highlight_terms = query_terms

        if not highlight_terms:
            return html.escape(content[:snippet_length])

        content_lower = content.lower()
        best_position = -1

        for term in highlight_terms:
            position = content_lower.find(term)
            if position != -1:
                if best_position == -1 or position < best_position:
                    best_position = position

        if best_position == -1:
            snippet = content[:snippet_length]
            start = 0
            end = len(snippet)
        else:
            start = max(0, best_position - context_window)
            end = min(len(content), best_position + snippet_length - context_window)
            snippet = content[start:end]

        if start > 0:
            snippet = "..." + snippet
        if end < len(content):
            snippet = snippet + "..."

        # Escape HTML first, then add safe <mark> tags
        snippet = html.escape(snippet)
        for term in highlight_terms:
            escaped_term = re.escape(html.escape(term))
            pattern = re.compile(f'({escaped_term})', re.IGNORECASE)
            snippet = pattern.sub(r'<mark>\1</mark>', snippet)

        return snippet

    def explain_score(
        self,
        doc_id: int,
        query: str
    ) -> Dict[str, Any]:
        """
        Explain the relevance score for a document.

        Args:
            doc_id: Document ID
            query: Search query

        Returns:
            Dictionary with score explanation
        """
        if not self.tfidf_service.is_fitted:
            return {}

        matrix_idx = self.tfidf_service.get_matrix_index(doc_id)
        if matrix_idx is None:
            return {}

        query_vector = self.tfidf_service.transform_query(query)
        doc_vector = self.tfidf_service.document_vectors[matrix_idx]

        # Get top terms in document (uses matrix index)
        top_terms = self.tfidf_service.get_top_terms(matrix_idx, top_k=5)

        # Get query terms
        query_terms = self.preprocessor.preprocess(query)

        # Get matched query terms in document
        matched_terms = self._get_matched_terms(doc_id, query_terms)

        # Calculate similarity
        similarity = cosine_similarity(query_vector, doc_vector)[0][0]

        return {
            'document_id': doc_id,
            'similarity_score': float(similarity),
            'similarity_percentage': float(similarity * 100),
            'query_terms': query_terms,
            'matched_terms': matched_terms,
            'top_document_terms': top_terms,
            'explanation': (
                f"Document has {len(matched_terms)} out of {len(query_terms)} query terms. "
                f"Similarity computed using TF-IDF vector comparison."
            )
        }

    def get_query_suggestions(
        self,
        query: str,
        num_suggestions: int = 5
    ) -> List[str]:
        """
        Get query suggestions based on similar terms in the vocabulary.

        Args:
            query: Original query
            num_suggestions: Number of suggestions to return

        Returns:
            List of suggested query strings
        """
        if not query:
            return []

        # Preprocess query
        query_terms = self.preprocessor.preprocess(query)

        if not query_terms:
            return []

        vocabulary = self.tfidf_service.get_vocabulary()

        # Find similar terms for each query term
        suggestions = set()

        for term in query_terms:
            # Find terms with similar prefixes
            for vocab_term in vocabulary:
                if vocab_term.startswith(term[:3]):
                    suggestions.add(vocab_term)

        # Convert suggestions back to query strings
        suggestion_queries = []

        for suggestion in suggestions[:num_suggestions]:
            # Keep original non-query terms and replace with suggestion
            # This is a simple implementation
            suggestion_queries.append(suggestion)

        return suggestion_queries

    def get_related_documents(
        self,
        doc_id: int,
        top_k: int = 5
    ) -> List[Tuple[int, float]]:
        """
        Find documents similar to a given document.

        Args:
            doc_id: Document ID
            top_k: Number of similar documents to return

        Returns:
            List of (doc_id, similarity) tuples
        """
        if not self.tfidf_service.is_fitted:
            return []

        matrix_idx = self.tfidf_service.get_matrix_index(doc_id)
        if matrix_idx is None:
            return []

        doc_vector = self.tfidf_service.document_vectors[matrix_idx]

        # Calculate similarities with all other documents
        similarities = cosine_similarity(
            doc_vector,
            self.tfidf_service.document_vectors
        )

        # Get top-k similar documents (excluding self); return DB doc_ids
        sims = np.atleast_1d(np.asarray(similarities).flatten())
        doc_scores = [
            (self.tfidf_service.get_document_id(idx), float(score))
            for idx, score in enumerate(sims)
            if idx != matrix_idx
        ]

        doc_scores.sort(key=lambda x: x[1], reverse=True)
        return doc_scores[:top_k]

    def batch_search(
        self,
        queries: List[str]
    ) -> List[List[Dict[str, Any]]]:
        """
        Search for multiple queries efficiently.

        Args:
            queries: List of search queries

        Returns:
            List of search results for each query
        """
        if not self.tfidf_service.is_fitted:
            return [[] for _ in queries]

        # Transform all queries at once
        query_vectors = self.tfidf_service.batch_transform(queries)

        # Calculate similarities
        similarities = cosine_similarity(
            query_vectors,
            self.tfidf_service.document_vectors
        )

        # Get top-k results for each query
        all_results = []
        for query_idx, query in enumerate(queries):
            query_terms = self.preprocessor.preprocess(query)
            doc_scores = [
                (doc_idx, score)
                for doc_idx, score in enumerate(similarities[query_idx])
                if score >= self.min_score
            ]

            doc_scores.sort(key=lambda x: x[1], reverse=True)
            top_results = doc_scores[:self.top_k]

            results = [
                {
                    'document_id': int(self.tfidf_service.get_document_id(doc_idx)),
                    'score': float(score),
                    'query_terms': query_terms,
                    'matched_terms': self._get_matched_terms(
                        self.tfidf_service.get_document_id(doc_idx), query_terms
                    ),
                }
                for doc_idx, score in top_results
            ]

            all_results.append(results)

        return all_results

    def get_statistics(self) -> Dict[str, Any]:
        """
        Get search service statistics.

        Returns:
            Dictionary with service statistics
        """
        return {
            'top_k': self.top_k,
            'min_score': self.min_score,
            'tfidf_fitted': self.tfidf_service.is_fitted,
            'document_count': self.tfidf_service.document_count,
            'vocabulary_size': len(self.tfidf_service.get_vocabulary()),
            'index_size': self.inverted_index.get_index_size(),
        }
