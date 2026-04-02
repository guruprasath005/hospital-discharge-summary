"""
Shared service instances for Document Search Engine.

Both documents and search APIs must use the same instances so that
reindexing updates the search index used by the search API.
"""

from app.services.preprocessing import TextPreprocessor
from app.services.tfidf import TFIDFService
from app.services.index import InvertedIndex
from app.services.search import SearchService
from app.services.document import DocumentService
from app.core.config import settings

# Single shared instances
preprocessor = TextPreprocessor(
    use_lemmatization=settings.USE_LEMMATIZATION,
    use_spacy=settings.USE_SPACY,
    min_term_length=3
)
tfidf_service = TFIDFService(
    min_df=settings.MIN_DOCUMENT_FREQUENCY,
    max_df=settings.MAX_DOCUMENT_FREQUENCY,
    ngram_range=(settings.N_GRAM_RANGE[0], settings.N_GRAM_RANGE[1]),
)
inverted_index = InvertedIndex()
document_service = DocumentService(preprocessor, tfidf_service)
document_service.inverted_index = inverted_index  # Use shared inverted index
search_service = SearchService(
    tfidf_service=tfidf_service,
    preprocessor=preprocessor,
    inverted_index=inverted_index,
    top_k=settings.TOP_K_RESULTS,
)

__all__ = [
    'preprocessor',
    'tfidf_service',
    'inverted_index',
    'document_service',
    'search_service',
]
