from typing import Dict, List, Set, Optional, Tuple
from collections import defaultdict
import pickle
import logging

logger = logging.getLogger(__name__)


class InvertedIndex:
    """
    Inverted index structure for efficient term-based document retrieval.

    Maps terms to the documents that contain them, supporting
    operations like intersection (AND) and union (OR).
    """

    def __init__(self):
        """
        Initialize inverted index.

        Structure: {term: {doc_id: [positions]}}
        """
        self.index: Dict[str, Dict[int, List[int]]] = defaultdict(dict)
        self.document_count = 0
        self.term_counts: Dict[int, int] = defaultdict(int)  # Document term counts
        self.doc_sizes: Dict[int, int] = {}  # Document sizes (total terms)

    def add_document(self, doc_id: int, terms: List[str], positions: Optional[List[int]] = None):
        """
        Add a document to the inverted index.

        Args:
            doc_id: Document ID
            terms: List of preprocessed terms from the document
            positions: Optional list of term positions
        """
        if not terms:
            return

        self.document_count += 1
        self.doc_sizes[doc_id] = len(terms)
        self.term_counts[doc_id] = 0

        if positions is None:
            positions = list(range(len(terms)))

        for position, term in enumerate(terms):
            if position >= len(positions):
                continue

            term_position = positions[position]

            if doc_id not in self.index[term]:
                self.index[term][doc_id] = []

            self.index[term][doc_id].append(term_position)

        # Count unique terms for this document
        self.term_counts[doc_id] = len(set(terms))

        logger.debug(
            f"Added document {doc_id} to index: "
            f"{len(set(terms))} unique terms"
        )

    def add_multiple_documents(
        self,
        doc_ids: List[int],
        term_lists: List[List[str]]
    ):
        """
        Add multiple documents to the index.

        Args:
            doc_ids: List of document IDs
            term_lists: List of term lists corresponding to documents
        """
        for doc_id, terms in zip(doc_ids, term_lists):
            self.add_document(doc_id, terms)

    def get_postings(self, term: str) -> Dict[int, List[int]]:
        """
        Get postings list for a term.

        Args:
            term: The term to look up

        Returns:
            Dictionary mapping doc_ids to positions
        """
        return dict(self.index.get(term, {}))

    def get_documents_with_term(self, term: str) -> Set[int]:
        """
        Get all document IDs that contain a term.

        Args:
            term: The term to look up

        Returns:
            Set of document IDs
        """
        return set(self.index.get(term, {}).keys())

    def get_document_frequency(self, term: str) -> int:
        """
        Get document frequency for a term.

        Args:
            term: The term to look up

        Returns:
            Number of documents containing the term
        """
        return len(self.index.get(term, {}))

    def get_term_frequency_in_document(
        self,
        term: str,
        doc_id: int
    ) -> int:
        """
        Get frequency of a term in a specific document.

        Args:
            term: The term to look up
            doc_id: Document ID

        Returns:
            Number of times term appears in document
        """
        postings = self.index.get(term, {})
        return len(postings.get(doc_id, []))

    def intersect_postings(self, term1: str, term2: str) -> Set[int]:
        """
        Intersect postings for two terms (AND operation).

        Args:
            term1: First term
            term2: Second term

        Returns:
            Set of document IDs containing both terms
        """
        docs1 = self.get_documents_with_term(term1)
        docs2 = self.get_documents_with_term(term2)
        return docs1 & docs2

    def union_postings(self, term1: str, term2: str) -> Set[int]:
        """
        Union postings for two terms (OR operation).

        Args:
            term1: First term
            term2: Second term

        Returns:
            Set of document IDs containing either term
        """
        docs1 = self.get_documents_with_term(term1)
        docs2 = self.get_documents_with_term(term2)
        return docs1 | docs2

    def phrase_search(
        self,
        phrase: str,
        preprocessor: Optional[object] = None
    ) -> Set[int]:
        """
        Search for phrase occurrences.

        Args:
            phrase: Phrase to search for
            preprocessor: Optional preprocessor for phrase terms

        Returns:
            Set of document IDs containing the phrase
        """
        if not phrase or not phrase.strip():
            return set()

        # Tokenize phrase
        if preprocessor:
            terms = preprocessor.preprocess(phrase)
        else:
            terms = phrase.lower().split()

        if not terms:
            return set()

        if len(terms) == 1:
            return self.get_documents_with_term(terms[0])

        # Find documents containing all terms
        result_docs = set(self.get_documents_with_term(terms[0]))

        for term in terms[1:]:
            term_docs = self.get_documents_with_term(term)
            result_docs &= term_docs

        return result_docs

    def get_postings_for_multiple_terms(
        self,
        terms: List[str],
        operator: str = 'AND'
    ) -> Set[int]:
        """
        Get postings for multiple terms with specified operator.

        Args:
            terms: List of terms
            operator: 'AND' or 'OR'

        Returns:
            Set of document IDs
        """
        if not terms:
            return set()

        if operator.upper() == 'OR':
            result_docs = set()
            for term in terms:
                result_docs |= self.get_documents_with_term(term)
            return result_docs
        else:  # AND (default)
            result_docs = self.get_documents_with_term(terms[0])
            for term in terms[1:]:
                result_docs &= self.get_documents_with_term(term)
            return result_docs

    def remove_document(self, doc_id: int):
        """
        Remove a document from the inverted index.

        Args:
            doc_id: Document ID to remove
        """
        if doc_id not in self.doc_sizes:
            logger.warning(f"Document {doc_id} not found in index")
            return

        # Remove from all term postings
        for term in list(self.index.keys()):
            if doc_id in self.index[term]:
                del self.index[term][doc_id]

                # Remove term if no postings left
                if not self.index[term]:
                    del self.index[term]

        # Remove from document metadata
        del self.doc_sizes[doc_id]
        del self.term_counts[doc_id]
        self.document_count -= 1

        logger.info(f"Removed document {doc_id} from index")

    def get_index_size(self) -> Dict[str, any]:
        """
        Get statistics about the index size.

        Returns:
            Dictionary with index statistics
        """
        total_postings = sum(len(postings) for postings in self.index.values())

        return {
            'document_count': self.document_count,
            'unique_terms': len(self.index),
            'total_postings': total_postings,
            'avg_postings_per_term': total_postings / len(self.index) if self.index else 0,
        }

    def get_terms_for_document(self, doc_id: int) -> List[str]:
        """
        Get all terms for a specific document.

        Args:
            doc_id: Document ID

        Returns:
            List of terms in the document
        """
        terms = []
        for term, postings in self.index.items():
            if doc_id in postings:
                terms.append(term)
        return terms

    def get_document_size(self, doc_id: int) -> Optional[int]:
        """
        Get the size (total terms) of a document.

        Args:
            doc_id: Document ID

        Returns:
            Number of terms or None if document not found
        """
        return self.doc_sizes.get(doc_id)

    def get_average_document_size(self) -> float:
        """
        Get average document size.

        Returns:
            Average number of terms per document
        """
        if not self.doc_sizes:
            return 0.0
        return sum(self.doc_sizes.values()) / len(self.doc_sizes)

    def save(self, path: str):
        """
        Save inverted index to file.

        Args:
            path: Path to save the index
        """
        import os
        os.makedirs(os.path.dirname(path), exist_ok=True)

        index_data = {
            'index': dict(self.index),
            'document_count': self.document_count,
            'term_counts': dict(self.term_counts),
            'doc_sizes': self.doc_sizes,
        }

        with open(path, 'wb') as f:
            pickle.dump(index_data, f)

        logger.info(f"Inverted index saved to {path}")
        logger.info(f"Index stats: {self.get_index_size()}")

    def load(self, path: str):
        """
        Load inverted index from file.

        Args:
            path: Path to load the index from
        """
        with open(path, 'rb') as f:
            index_data = pickle.load(f)

        self.index = defaultdict(dict, index_data['index'])
        self.document_count = index_data['document_count']
        self.term_counts = defaultdict(int, index_data.get('term_counts', {}))
        self.doc_sizes = index_data.get('doc_sizes', {})

        logger.info(f"Inverted index loaded from {path}")
        logger.info(f"Index stats: {self.get_index_size()}")

    def clear(self):
        """Clear the entire inverted index."""
        self.index.clear()
        self.document_count = 0
        self.term_counts.clear()
        self.doc_sizes.clear()

        logger.info("Inverted index cleared")

    def merge_indices(self, other_index: 'InvertedIndex'):
        """
        Merge another inverted index into this one.

        Args:
            other_index: Another InvertedIndex instance
        """
        for term, postings in other_index.index.items():
            for doc_id, positions in postings.items():
                # Renumber document IDs if needed
                new_doc_id = doc_id + self.document_count
                self.index[term][new_doc_id] = positions[:]

        self.document_count += other_index.document_count

        # Merge metadata
        for doc_id, size in other_index.doc_sizes.items():
            new_doc_id = doc_id + (self.document_count - other_index.document_count)
            self.doc_sizes[new_doc_id] = size

        for doc_id, count in other_index.term_counts.items():
            new_doc_id = doc_id + (self.document_count - other_index.document_count)
            self.term_counts[new_doc_id] = count

        logger.info(f"Merged index with {other_index.document_count} documents")

    def export_to_text(self, path: str):
        """
        Export index to human-readable text file.

        Args:
            path: Path to export to
        """
        import os
        os.makedirs(os.path.dirname(path), exist_ok=True)

        with open(path, 'w', encoding='utf-8') as f:
            f.write(f"Inverted Index Export\n")
            f.write(f"=" * 50 + "\n\n")
            f.write(f"Documents: {self.document_count}\n")
            f.write(f"Unique Terms: {len(self.index)}\n\n")

            for term in sorted(self.index.keys()):
                f.write(f"\nTerm: {term}\n")
                f.write(f"  Documents: {len(self.index[term])}\n")
                f.write(f"  Postings: {list(self.index[term].keys())}\n")

        logger.info(f"Inverted index exported to {path}")
