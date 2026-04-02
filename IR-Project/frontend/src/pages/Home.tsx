import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Paper,
  Chip,
  ToggleButton,
  ToggleButtonGroup,
  Button,
  Divider,
  Tooltip,
} from '@mui/material';
import {
  Search as SearchIcon,
  Description as DescriptionIcon,
  BarChart as BarChartIcon,
  Speed as SpeedIcon,
  Add as AddIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchBar } from '../components/SearchBar';
import { SearchResultCard } from '../components/SearchResultCard';
import { Loading } from '../components/Loading';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { searchApi, documentsApi, healthApi } from '../services/api';
import type { SearchResult, HealthResponse } from '../services/api';
import UploadDocumentModal from '../components/UploadDocumentModal';
import toast from 'react-hot-toast';

const Home: React.FC = () => {
  // Search state
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [lastQuery, setLastQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [searchMode, setSearchMode] = useState<'standard' | 'advanced'>('standard');

  // Stats state
  const [showStats, setShowStats] = useState(false);
  const [stats, setStats] = useState<HealthResponse | null>(null);

  // Recent searches managed here (not mutated in child)
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);

  // ─── Search ────────────────────────────────────────────────────────────────

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setSearched(true);
    setSearchResults([]);
    setLastQuery(query);

    // Track recent searches
    setRecentSearches(prev => {
      const next = [query, ...prev.filter(s => s !== query)].slice(0, 10);
      return next;
    });

    try {
      const response = await searchApi.query(query, 10, searchMode === 'advanced' ? 'OR' : 'AND');
      setSearchResults(response.results ?? []);
      setTotalResults(response.total_results ?? 0);
    } catch (err: unknown) {
      console.error('Search error:', err);
      setError('Failed to perform search. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [searchMode]);

  const handleSuggestionClick = (suggestion: string) => {
    handleSearch(suggestion);
  };



  // ─── Stats ─────────────────────────────────────────────────────────────────

  const handleLoadStats = useCallback(async () => {
    try {
      const data = await healthApi.check();
      setStats(data);
    } catch (err: unknown) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  useEffect(() => {
    handleLoadStats();
  }, [handleLoadStats]);

  // ─── Reindex ───────────────────────────────────────────────────────────────

  const handleReindex = async () => {
    setLoading(true);
    try {
      await documentsApi.reindex(true);
      toast.success('Documents reindexed successfully!');
      await handleLoadStats();
    } catch (err: unknown) {
      console.error('Reindex error:', err);
      // Error toast shown by API interceptor with backend detail
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>

      {/* ── Navbar ─────────────────────────────────────────────── */}
      <Box
        component="header"
        sx={{
          backgroundColor: 'white',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.75 }}>
            {/* Logo */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'primary.main',
                  color: 'white',
                }}
              >
                <BarChartIcon sx={{ fontSize: 20 }} />
              </Box>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    fontSize: 17,
                    color: 'text.primary',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.2,
                  }}
                >
                  Document Search Engine
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1, fontSize: 12 }}>
                  TF-IDF · Cosine Similarity
                </Typography>
              </Box>
              {stats?.index && (
                <Chip
                  label={`${stats.index.document_count} docs`}
                  size="small"
                  color={stats.index.is_fitted ? 'primary' : 'default'}
                  sx={{ fontSize: 11, height: 24, fontWeight: 600 }}
                />
              )}
            </Box>

            {/* Nav Actions */}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<DescriptionIcon sx={{ fontSize: 16 }} />}
                onClick={() => { setShowStats(s => !s); if (!showStats) handleLoadStats(); }}
                sx={{ borderRadius: 1.5, textTransform: 'none', fontSize: 13 }}
              >
                {showStats ? 'Hide Stats' : 'Stats'}
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<SpeedIcon sx={{ fontSize: 16 }} />}
                onClick={handleReindex}
                disabled={loading}
                sx={{ borderRadius: 1.5, textTransform: 'none', fontSize: 13 }}
              >
                Reindex
              </Button>
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={() => setUploadOpen(true)}
                sx={{ borderRadius: 1.5, textTransform: 'none', fontSize: 13 }}
              >
                Upload
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ── Hero + Search ──────────────────────────────────────── */}
      <Box
        sx={{
          background: 'linear-gradient(180deg, rgba(13,148,136,0.04) 0%, transparent 100%)',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
          py: 4,
        }}
      >
        <Container maxWidth="lg">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Search Mode Toggle */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
              <SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Mode:
              </Typography>
              <ToggleButtonGroup
                value={searchMode}
                exclusive
                onChange={(_e, v) => { if (v !== null) setSearchMode(v); }}
                size="small"
                aria-label="Search mode"
              >
                <ToggleButton value="standard" sx={{ textTransform: 'none', fontSize: 12, px: 1.5 }}>
                  Standard (AND)
                </ToggleButton>
                <Tooltip title="OR operator — broader results">
                  <span>
                    <ToggleButton value="advanced" sx={{ textTransform: 'none', fontSize: 12, px: 1.5 }}>
                      Advanced (OR)
                    </ToggleButton>
                  </span>
                </Tooltip>
              </ToggleButtonGroup>
            </Box>

            <SearchBar
              onSearch={handleSearch}
              onSuggestionClick={handleSuggestionClick}
              loading={loading}
              disabled={loading}
              recentSearches={recentSearches}
            />
          </motion.div>
        </Container>
      </Box>

      {/* ── Stats Panel ────────────────────────────────────────── */}
      <Container maxWidth="lg" sx={{ mt: 2 }}>
        <AnimatePresence>
          {showStats && stats && (
            <Paper
              component={motion.div}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              sx={{ p: 3, borderRadius: 2, mb: 3, border: '1px solid rgba(13,148,136,0.15)' }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Search Index Statistics
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Chip
                    label={stats.index.is_fitted ? '● Indexed' : '○ Not Indexed'}
                    color={stats.index.is_fitted ? 'success' : 'default'}
                    size="small"
                    sx={{ fontSize: 11 }}
                  />
                  <Button
                    size="small"
                    onClick={() => setShowStats(false)}
                    sx={{ minWidth: 'auto', p: 0.5 }}
                    color="inherit"
                  >
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </Button>
                </Box>
              </Box>

              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                {[
                  { label: 'Documents', value: stats.index.document_count.toLocaleString() },
                  { label: 'Vocabulary Size', value: stats.index.vocabulary_size.toLocaleString() },
                  { label: 'Top-K Results', value: stats.index.top_k },
                  { label: 'Min Score', value: `${(stats.index.min_score * 100).toFixed(2)}%` },
                ].map(({ label, value }) => (
                  <Grid size={{ xs: 6, sm: 3 }} key={label}>
                    <Box sx={{ p: 2, borderRadius: 1.5, backgroundColor: 'grey.50', textAlign: 'center' }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                        {label}
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {value}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>

              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Mode: {stats.configuration?.debug ? 'Development' : 'Production'}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  API: {stats.configuration?.api_prefix}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  v{stats.configuration?.version}
                </Typography>
              </Box>
            </Paper>
          )}
        </AnimatePresence>

        {/* ── Results ──────────────────────────────────────────── */}
        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <ErrorState
              title="Search Failed"
              message={error}
              onRetry={() => lastQuery && handleSearch(lastQuery)}
            />
          </motion.div>
        )}

        {loading && searched && <Loading message="Searching documents..." />}

        {!loading && !error && (
          <AnimatePresence mode="wait">
            {!searched && (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <EmptyState
                  title="Ready to Search"
                  description="Enter a query above to search through indexed documents using TF-IDF ranking and cosine similarity."
                  icon="search"
                  actionText="Upload a Document"
                  onAction={() => setUploadOpen(true)}
                />
              </motion.div>
            )}

            {searched && searchResults.length === 0 && (
              <motion.div
                key="no-results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <EmptyState
                  title="No Results Found"
                  description={`No documents match "${lastQuery}". Try different keywords, switch to Advanced (OR) mode, or upload more documents.`}
                  icon="no-results"
                  actionText="Upload a Document"
                  onAction={() => setUploadOpen(true)}
                />
              </motion.div>
            )}

            {searched && searchResults.length > 0 && (
              <motion.div
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                {/* Result header */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {totalResults} result{totalResults !== 1 ? 's' : ''} found
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    for "<strong>{lastQuery}</strong>"
                  </Typography>
                </Box>

                <Grid container spacing={2}>
                  <AnimatePresence>
                    {searchResults.map((result, index) => (
                      <Grid size={{ xs: 12, md: 6, lg: 4 }} key={`${result.document_id}-${index}`}>
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.3, delay: index * 0.05 }}
                          layout
                        >
                          <SearchResultCard
                            result={result}
                            showSnippet={true}
                          />
                        </motion.div>
                      </Grid>
                    ))}
                  </AnimatePresence>
                </Grid>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </Container>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <Box
        component="footer"
        sx={{
          mt: 8,
          py: 3,
          backgroundColor: 'white',
          borderTop: '1px solid rgba(0,0,0,0.06)',
          textAlign: 'center',
        }}
      >
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5, fontWeight: 500 }}>
          Document Search Engine
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: 12 }}>
          FastAPI · React · Material-UI · TF-IDF · Cosine Similarity
        </Typography>
      </Box>

      {/* ── Upload Modal ───────────────────────────────────────── */}
      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => {
          setUploadOpen(false);
          handleLoadStats();
          toast.success('Document uploaded & indexed!');
        }}
      />
    </Box>
  );
};

export default Home;
