import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from typing import List, Dict, Tuple, Optional
from collections import defaultdict
import pickle
import logging

logger = logging.getLogger(__name__)


class TFIDFService:
    """
    TF-IDF vectorization service for documents and queries.

    Handles TF-IDF computation, document vectorization,
    and similarity calculations.
    """

    def __init__(
        self,
        min_df: int = 2,
        max_df: float = 0.9,
        ngram_range: Tuple[int, int] = (1, 2),
        max_features: Optional[int] = None,
        norm: str = 'l2',
        sublinear_tf: bool = True
    ):
        """
        Initialize TF-IDF service.

        Args:
            min_df: Minimum document frequency for terms
            max_df: Maximum document frequency (as fraction of docs)
            ngram_range: Range of n-grams to consider
            max_features: Maximum number of features to keep
            norm: Normalization method ('l1', 'l2', None)
            sublinear_tf: Apply sublinear TF scaling
        """
        self.min_df = min_df
        self.max_df = max_df
        self.ngram_range = ngram_range
        self.max_features = max_features
        self.norm = norm
        self.sublinear_tf = sublinear_tf

        self.vectorizer: Optional[TfidfVectorizer] = None
        self.document_vectors: Optional[np.ndarray] = None
        self.feature_names: Optional[np.ndarray] = None
        self.vocabulary: Optional[Dict[str, int]] = None
        self.document_ids: Optional[List[int]] = None  # DB IDs in matrix order

        self.document_count = 0
        self.is_fitted = False

        logger.info(
            f"TFIDFService initialized: min_df={min_df}, max_df={max_df}, "
            f"ngram_range={ngram_range}"
        )

    def fit_transform(
        self,
        documents: List[str],
        document_ids: Optional[List[int]] = None
    ) -> np.ndarray:
        """
        Fit TF-IDF vectorizer on documents and transform them.

        Args:
            documents: List of document texts
            document_ids: Optional list of DB document IDs (same order as documents)

        Returns:
            TF-IDF matrix (documents x features)
        """
        if not documents:
            logger.warning("No documents provided for TF-IDF fitting")
            return np.array([])

        self.vectorizer = TfidfVectorizer(
            min_df=self.min_df,
            max_df=self.max_df,
            ngram_range=self.ngram_range,
            max_features=self.max_features,
            norm=self.norm,
            sublinear_tf=self.sublinear_tf,
            lowercase=False,
            token_pattern=r'\b[a-zA-Z]{2,}\b',
        )

        # For small corpora, lower min_df automatically so no terms get silently dropped
        effective_min_df = min(self.min_df, max(1, len(documents) // 2))
        self.vectorizer.set_params(min_df=effective_min_df)

        logger.info(
            f"Fitting TF-IDF on {len(documents)} documents "
            f"(effective min_df={effective_min_df}, max_df={self.max_df})"
        )
        try:
            self.document_vectors = self.vectorizer.fit_transform(documents)
        except ValueError as e:
            if "no terms remain" in str(e).lower():
                logger.warning(f"Initial fit failed (empty vocabulary), retrying with min_df=1, max_df=1.0: {e}")
                self.vectorizer.set_params(min_df=1, max_df=1.0)
                self.document_vectors = self.vectorizer.fit_transform(documents)
            else:
                raise

        self.feature_names = self.vectorizer.get_feature_names_out()
        self.vocabulary = self.vectorizer.vocabulary_
        self.document_count = len(documents)
        self.document_ids = document_ids if document_ids is not None else list(range(len(documents)))
        self.is_fitted = True

        logger.info(
            f"TF-IDF fitted: {self.document_count} documents, "
            f"{len(self.feature_names)} features"
        )

        return self.document_vectors

    def transform_query(self, query: str) -> np.ndarray:
        """
        Transform a query using the fitted vectorizer.

        Args:
            query: Search query text

        Returns:
            Query vector (1 x features)
        """
        if not self.is_fitted or self.vectorizer is None:
            raise ValueError(
                "Vectorizer not fitted. Call fit_transform() first."
            )

        if not query or not query.strip():
            # Return zero vector for empty query
            return np.zeros((1, len(self.feature_names)))

        query_vector = self.vectorizer.transform([query])
        return query_vector

    def get_document_tfidf(self, doc_index: int) -> Dict[str, float]:
        """
        Get TF-IDF weights for a specific document.

        Args:
            doc_index: Index of the document

        Returns:
            Dictionary mapping terms to their TF-IDF weights
        """
        if not self.is_fitted or self.document_vectors is None:
            raise ValueError("No documents transformed yet.")

        if doc_index < 0 or doc_index >= self.document_count:
            raise IndexError(f"Document index {doc_index} out of range")

        # Get sparse vector for document
        doc_vector = self.document_vectors[doc_index]

        # Get non-zero elements
        nonzero_indices = doc_vector.nonzero()[1]
        nonzero_values = doc_vector.toarray()[0][nonzero_indices]

        # Create dictionary
        tfidf_dict = {}
        for idx, weight in zip(nonzero_indices, nonzero_values):
            term = self.feature_names[idx]
            tfidf_dict[term] = float(weight)

        return tfidf_dict

    def get_top_terms(
        self,
        doc_index: int,
        top_k: int = 10
    ) -> List[Tuple[str, float]]:
        """
        Get top terms for a document by TF-IDF weight.

        Args:
            doc_index: Index of the document
            top_k: Number of top terms to return

        Returns:
            List of (term, weight) tuples sorted by weight descending
        """
        tfidf_dict = self.get_document_tfidf(doc_index)
        sorted_terms = sorted(
            tfidf_dict.items(),
            key=lambda x: x[1],
            reverse=True
        )
        return sorted_terms[:top_k]

    def get_vocabulary(self) -> Dict[str, int]:
        """
        Get the vocabulary mapping.

        Returns:
            Dictionary mapping terms to their indices
        """
        return self.vocabulary if self.vocabulary else {}

    def get_term_idf(self, term: str) -> Optional[float]:
        """
        Get IDF value for a specific term.

        Args:
            term: The term to look up

        Returns:
            IDF value or None if term not in vocabulary
        """
        if not self.is_fitted or self.vectorizer is None:
            raise ValueError("Vectorizer not fitted.")

        if term not in self.vocabulary:
            return None

        term_idx = self.vocabulary[term]
        idf = self.vectorizer.idf_[term_idx]
        return float(idf)

    def get_document_length_stats(self) -> Dict[str, float]:
        """
        Get statistics about document lengths.

        Returns:
            Dictionary with length statistics
        """
        if not self.is_fitted:
            return {}

        # Count non-zero features per document
        nnz_per_doc = self.document_vectors.getnnz(axis=1)

        return {
            'min_length': int(np.min(nnz_per_doc)),
            'max_length': int(np.max(nnz_per_doc)),
            'mean_length': float(np.mean(nnz_per_doc)),
            'median_length': float(np.median(nnz_per_doc)),
        }

    def get_feature_stats(self) -> Dict[str, any]:
        """
        Get statistics about the TF-IDF features.

        Returns:
            Dictionary with feature statistics
        """
        if not self.is_fitted:
            return {}

        # Document frequency for each feature
        doc_freq = np.array(self.document_vectors.getnnz(axis=0))

        return {
            'num_features': len(self.feature_names),
            'min_df': int(np.min(doc_freq)),
            'max_df': int(np.max(doc_freq)),
            'mean_df': float(np.mean(doc_freq)),
        }

    def save_model(self, path: str):
        """
        Save the TF-IDF model to file.

        Args:
            path: Path to save the model
        """
        if not self.is_fitted:
            raise ValueError("Cannot save unfitted model.")

        import os
        os.makedirs(os.path.dirname(path), exist_ok=True)

        model_data = {
            'vectorizer': self.vectorizer,
            'document_vectors': self.document_vectors,
            'feature_names': self.feature_names,
            'vocabulary': self.vocabulary,
            'document_ids': self.document_ids,
            'document_count': self.document_count,
            'config': {
                'min_df': self.min_df,
                'max_df': self.max_df,
                'ngram_range': self.ngram_range,
                'max_features': self.max_features,
            }
        }

        with open(path, 'wb') as f:
            pickle.dump(model_data, f)

        logger.info(f"TF-IDF model saved to {path}")

    def load_model(self, path: str):
        """
        Load the TF-IDF model from file.

        Args:
            path: Path to load the model from
        """
        with open(path, 'rb') as f:
            model_data = pickle.load(f)

        self.vectorizer = model_data['vectorizer']
        self.document_vectors = model_data.get('document_vectors')
        self.feature_names = model_data['feature_names']
        self.vocabulary = model_data['vocabulary']
        self.document_ids = model_data.get('document_ids')
        self.document_count = model_data['document_count']

        # Restore config
        config = model_data.get('config', {})
        self.min_df = config.get('min_df', 2)
        self.max_df = config.get('max_df', 0.9)
        self.ngram_range = config.get('ngram_range', (1, 2))
        self.max_features = config.get('max_features', None)

        self.is_fitted = True
        logger.info(f"TF-IDF model loaded from {path}")
        logger.info(
            f"Loaded model: {self.document_count} documents, "
            f"{len(self.feature_names)} features"
        )

    def reset(self):
        """Reset the TF-IDF service to unfitted state."""
        self.vectorizer = None
        self.document_vectors = None
        self.feature_names = None
        self.vocabulary = None
        self.document_ids = None
        self.document_count = 0
        self.is_fitted = False

        logger.info("TF-IDF service reset")

    def get_document_id(self, matrix_index: int) -> int:
        """Map matrix row index to database document ID."""
        if self.document_ids and 0 <= matrix_index < len(self.document_ids):
            return self.document_ids[matrix_index]
        return matrix_index

    def get_matrix_index(self, doc_id: int) -> Optional[int]:
        """Map database document ID to matrix row index."""
        if not self.document_ids:
            return None
        try:
            return self.document_ids.index(doc_id)
        except ValueError:
            return None

    def get_similarity_matrix(self, documents: List[str]) -> np.ndarray:
        """
        Compute pairwise cosine similarity between documents.

        Args:
            documents: List of document texts

        Returns:
            Similarity matrix (n x n)
        """
        from sklearn.metrics.pairwise import cosine_similarity

        # Transform documents
        vectors = self.vectorizer.transform(documents)

        # Compute similarities
        similarities = cosine_similarity(vectors)

        return similarities

    def batch_transform(self, texts: List[str]) -> np.ndarray:
        """
        Transform multiple texts at once.

        Args:
            texts: List of texts to transform

        Returns:
            TF-IDF matrix
        """
        if not self.is_fitted:
            raise ValueError("Vectorizer not fitted.")

        return self.vectorizer.transform(texts)
