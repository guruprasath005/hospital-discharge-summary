import re
import nltk
import json
from typing import List, Set, Optional, Tuple
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


class TextPreprocessor:
    """
    Text preprocessing service for document content.

    Handles tokenization, stopword removal, stemming/lemmatization,
    and other NLP preprocessing tasks.
    """

    def __init__(
        self,
        use_lemmatization: bool = True,
        use_spacy: bool = False,
        min_term_length: int = 3,
        max_term_length: int = 50
    ):
        """
        Initialize text preprocessor.

        Args:
            use_lemmatization: Use lemmatization instead of stemming
            use_spacy: Use spaCy for lemmatization (requires spaCy model)
            min_term_length: Minimum length of terms to keep
            max_term_length: Maximum length of terms to keep
        """
        self.use_lemmatization = use_lemmatization
        self.use_spacy = use_spacy
        self.min_term_length = min_term_length
        self.max_term_length = max_term_length

        # Download NLTK data if needed
        self._ensure_nltk_data()

        # Load stopwords
        from nltk.corpus import stopwords
        self.stop_words: Set[str] = set(stopwords.words('english'))

        # Add custom stopwords
        self.stop_words.update({
            'also', 'would', 'could', 'should', 'may', 'might',
            'must', 'shall', 'however', 'therefore', 'thus',
            'hence', 'thereby', 'whereby', 'wherein'
        })

        # Load spaCy model if needed
        self.nlp = None
        if use_spacy and use_lemmatization:
            try:
                import spacy
                self.nlp = spacy.load("en_core_web_sm")
                logger.info("Loaded spaCy model for lemmatization")
            except Exception as e:
                logger.warning(f"Could not load spaCy model: {e}. Using NLTK lemmatization.")
                self.use_spacy = False

        # Porter stemmer for fallback
        from nltk.stem import PorterStemmer
        self.stemmer = PorterStemmer()

    def _ensure_nltk_data(self):
        """Ensure required NLTK data is downloaded."""
        required_data = ['stopwords', 'punkt', 'wordnet']
        for data in required_data:
            try:
                nltk.data.find(f'corpora/{data}')
            except LookupError:
                try:
                    nltk.download(data, quiet=True)
                    logger.info(f"Downloaded NLTK data: {data}")
                except Exception as e:
                    logger.warning(f"Could not download NLTK data {data}: {e}")

    def tokenize(self, text: str) -> List[str]:
        """
        Tokenize text into words.

        Args:
            text: Input text

        Returns:
            List of tokens
        """
        if not text:
            return []

        # Convert to lowercase
        text = text.lower()

        # Remove URLs
        text = re.sub(r'http\S+|www\.\S+', '', text)

        # Remove email addresses
        text = re.sub(r'\S*@\S*\s?', '', text)

        # Remove special characters and numbers (keep only letters)
        text = re.sub(r'[^a-zA-Z\s]', ' ', text)

        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text).strip()

        # Tokenize
        try:
            from nltk.tokenize import word_tokenize
            tokens = word_tokenize(text)
        except Exception as e:
            logger.warning(f"NLTK tokenization failed: {e}. Using simple split.")
            tokens = text.split()

        return tokens

    def remove_stopwords(self, tokens: List[str]) -> List[str]:
        """
        Remove stopwords from tokens.

        Args:
            tokens: List of tokens

        Returns:
            List of tokens without stopwords
        """
        return [token for token in tokens if token not in self.stop_words]

    def normalize(self, tokens: List[str]) -> List[str]:
        """
        Normalize tokens using stemming or lemmatization.

        Args:
            tokens: List of tokens

        Returns:
            List of normalized tokens
        """
        if not tokens:
            return []

        if self.use_lemmatization and self.use_spacy and self.nlp:
            # Use spaCy for lemmatization
            text = ' '.join(tokens)
            doc = self.nlp(text)
            normalized = [token.lemma_.lower() for token in doc if token.lemma_.strip()]
        elif self.use_lemmatization:
            # Use NLTK WordNet lemmatizer
            from nltk.stem import WordNetLemmatizer
            lemmatizer = WordNetLemmatizer()

            # Try POS tagging for better lemmatization
            try:
                from nltk import pos_tag
                tagged_tokens = pos_tag(tokens)
                normalized = []
                for token, pos in tagged_tokens:
                    # Convert POS tag to WordNet format
                    wn_pos = self._get_wordnet_pos(pos)
                    if wn_pos:
                        lemma = lemmatizer.lemmatize(token, pos=wn_pos)
                    else:
                        lemma = lemmatizer.lemmatize(token)
                    normalized.append(lemma.lower())
            except Exception as e:
                logger.warning(f"POS tagging failed: {e}. Using simple lemmatization.")
                lemmatizer = WordNetLemmatizer()
                normalized = [lemmatizer.lemmatize(token).lower() for token in tokens]
        else:
            # Use Porter stemmer
            normalized = [self.stemmer.stem(token) for token in tokens]

        return normalized

    def _get_wordnet_pos(self, treebank_tag: str) -> Optional[str]:
        """
        Convert Treebank POS tag to WordNet POS tag.

        Args:
            treebank_tag: Treebank POS tag

        Returns:
            WordNet POS tag or None
        """
        tag_map = {
            'J': 'a',  # adjective
            'V': 'v',  # verb
            'N': 'n',  # noun
            'R': 'r',  # adverb
        }
        return tag_map.get(treebank_tag[0])

    def filter_by_length(self, tokens: List[str]) -> List[str]:
        """
        Filter tokens by length.

        Args:
            tokens: List of tokens

        Returns:
            List of tokens within length bounds
        """
        return [
            token for token in tokens
            if self.min_term_length <= len(token) <= self.max_term_length
        ]

    def preprocess(self, text: str) -> List[str]:
        """
        Complete preprocessing pipeline.

        Args:
            text: Input text

        Returns:
            List of preprocessed terms
        """
        if not text or not text.strip():
            return []

        # Tokenize
        tokens = self.tokenize(text)

        # Remove stopwords
        tokens = self.remove_stopwords(tokens)

        # Normalize (lemmatize or stem)
        tokens = self.normalize(tokens)

        # Filter by length
        tokens = self.filter_by_length(tokens)

        # Remove empty strings and duplicates (but keep order for first occurrence)
        tokens = [token for token in tokens if token.strip()]

        return tokens

    def preprocess_with_positions(self, text: str) -> Tuple[List[str], List[int]]:
        """
        Preprocess text and track term positions.

        Args:
            text: Input text

        Returns:
            Tuple of (terms, positions)
        """
        if not text or not text.strip():
            return [], []

        # Tokenize with positions
        tokens_raw = text.lower().split()
        terms = []
        positions = []

        for pos, token in enumerate(tokens_raw):
            # Clean token
            token = re.sub(r'[^a-zA-Z]', '', token)

            if not token or len(token) < self.min_term_length:
                continue

            if token in self.stop_words:
                continue

            # Normalize
            if self.use_lemmatization and self.use_spacy and self.nlp:
                import spacy
                doc = self.nlp(token)
                token = doc[0].lemma_.lower()
            elif self.use_lemmatization:
                from nltk.stem import WordNetLemmatizer
                lemmatizer = WordNetLemmatizer()
                token = lemmatizer.lemmatize(token).lower()
            else:
                token = self.stemmer.stem(token).lower()

            if len(token) <= self.max_term_length:
                terms.append(token)
                positions.append(pos)

        return terms, positions

    def preprocess_multiple(self, texts: List[str]) -> List[List[str]]:
        """
        Preprocess multiple texts.

        Args:
            texts: List of texts

        Returns:
            List of preprocessed term lists
        """
        return [self.preprocess(text) for text in texts]

    def extract_keywords(self, text: str, top_k: int = 10) -> List[Tuple[str, float]]:
        """
        Extract keywords from text based on term frequency.

        Args:
            text: Input text
            top_k: Number of top keywords to return

        Returns:
            List of (term, score) tuples
        """
        terms = self.preprocess(text)

        if not terms:
            return []

        # Calculate term frequencies
        from collections import Counter
        term_freq = Counter(terms)

        # Normalize by total terms
        total_terms = len(terms)
        term_scores = [
            (term, freq / total_terms)
            for term, freq in term_freq.most_common(top_k)
        ]

        return term_scores

    @staticmethod
    def clean_text(text: str) -> str:
        """
        Basic text cleaning without NLP processing.

        Args:
            text: Input text

        Returns:
            Cleaned text
        """
        if not text:
            return ""

        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)

        # Remove control characters
        text = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', text)

        return text.strip()
