import React, { useState, useCallback } from 'react';
import {
  Box,
  TextField,
  Button,
  Paper,
  InputAdornment,
  CircularProgress,
  Typography,
  Chip,
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  History as HistoryIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';

interface SearchBarProps {
  onSearch: (query: string) => void;
  onSuggestionClick?: (suggestion: string) => void;
  loading?: boolean;
  placeholder?: string;
  disabled?: boolean;
  recentSearches?: string[];
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  onSuggestionClick,
  loading = false,
  placeholder = 'Search documents...',
  disabled = false,
  recentSearches = [],
}) => {
  const [query, setQuery] = useState('');
  const [showRecent, setShowRecent] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleSearch = useCallback(() => {
    if (query.trim()) {
      onSearch(query.trim());
      setShowSuggestions(false);
      setShowRecent(false);
    }
  }, [query, onSearch]);

  const handleClear = useCallback(() => {
    setQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setShowRecent(false);
  }, []);

  const handleKeyPress = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' && !loading) {
        handleSearch();
      } else if (event.key === 'Escape') {
        setShowSuggestions(false);
        setShowRecent(false);
      }
    },
    [loading, handleSearch]
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      setQuery(suggestion);
      setShowSuggestions(false);
      setShowRecent(false);
      if (onSuggestionClick) {
        onSuggestionClick(suggestion);
      } else {
        onSearch(suggestion);
      }
    },
    [onSuggestionClick, onSearch]
  );

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = (event.target as HTMLInputElement).value;
      setQuery(value);
      setShowRecent(false);

      if (value.length > 2) {
        // Generate local suggestions based on typed text
        setSuggestions([
          value,
          `${value} definition`,
          `${value} examples`,
          `${value} guide`,
        ]);
        setShowSuggestions(true);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
        if (value.length === 0 && recentSearches.length > 0) {
          setShowRecent(true);
        }
      }
    },
    [recentSearches.length]
  );

  const handleFocus = useCallback(() => {
    if (!query && recentSearches.length > 0) {
      setShowRecent(true);
    }
  }, [query, recentSearches.length]);

  return (
    <Box sx={{ mb: 4, position: 'relative' }}>
      <Paper
        component={motion.div}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        sx={{
          p: 2,
          borderRadius: 2,
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          border: '1px solid rgba(0,0,0,0.08)',
          '&:focus-within': {
            borderColor: 'primary.main',
            boxShadow: '0 0 0 2px rgba(13,148,136,0.15)',
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder={placeholder}
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyPress}
            onFocus={handleFocus}
            onBlur={() => setTimeout(() => { setShowSuggestions(false); setShowRecent(false); }, 150)}
            disabled={disabled || loading}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <Button
                    onClick={handleClear}
                    sx={{ minWidth: 'auto', p: 0.5 }}
                    disabled={disabled || loading}
                    color="inherit"
                  >
                    <ClearIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  </Button>
                </InputAdornment>
              ) : null,
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 1.5,
                '&:hover fieldset': { borderColor: 'primary.light' },
                '&.Mui-focused fieldset': { borderColor: 'primary.main' },
              },
              '& .MuiOutlinedInput-input': { py: 1.5, fontSize: 15 },
            }}
          />

          <Button
            variant="contained"
            onClick={handleSearch}
            disabled={!query.trim() || loading || disabled}
            sx={{
              ml: 1,
              px: 3,
              py: 1.5,
              minWidth: 110,
              borderRadius: 1.5,
              textTransform: 'none',
              fontSize: 14,
              fontWeight: 600,
              flexShrink: 0,
            }}
            component={motion.button}
            whileHover={!loading ? { scale: 1.02 } : {}}
            whileTap={!loading ? { scale: 0.98 } : {}}
          >
            {loading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              <>
                <SearchIcon sx={{ mr: 0.5, fontSize: 18 }} />
                Search
              </>
            )}
          </Button>
        </Box>

        {/* Suggestions Dropdown */}
        <AnimatePresence>
          {showSuggestions && suggestions.length > 0 && (
            <Paper
              component={motion.div}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              sx={{
                position: 'absolute',
                top: '100%',
                left: 16,
                right: 16,
                mt: 1,
                zIndex: 50,
                maxHeight: 280,
                overflow: 'auto',
                borderRadius: 1.5,
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                border: '1px solid rgba(0,0,0,0.08)',
              }}
            >
              {suggestions.map((suggestion, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.1, delay: index * 0.04 }}
                  onMouseDown={() => handleSuggestionClick(suggestion)}
                >
                  <Box
                    sx={{
                      px: 2,
                      py: 1.5,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      '&:hover': { backgroundColor: 'action.hover' },
                    }}
                  >
                    <SearchIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                    <Typography variant="body2" sx={{ color: 'text.primary', fontSize: 14 }}>
                      {suggestion}
                    </Typography>
                  </Box>
                </motion.div>
              ))}
            </Paper>
          )}
        </AnimatePresence>

        {/* Recent Searches */}
        <AnimatePresence>
          {showRecent && recentSearches.length > 0 && (
            <Paper
              component={motion.div}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              sx={{
                position: 'absolute',
                top: '100%',
                left: 16,
                right: 16,
                mt: 1,
                zIndex: 50,
                maxHeight: 280,
                overflow: 'auto',
                borderRadius: 1.5,
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                border: '1px solid rgba(0,0,0,0.08)',
              }}
            >
              <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Recent Searches
                </Typography>
              </Box>
              <Box sx={{ p: 1.5, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {recentSearches.slice(0, 8).map((search, index) => (
                  <Chip
                    key={index}
                    label={search}
                    size="small"
                    clickable
                    onMouseDown={() => handleSuggestionClick(search)}
                    sx={{ fontSize: 12 }}
                  />
                ))}
              </Box>
            </Paper>
          )}
        </AnimatePresence>
      </Paper>
    </Box>
  );
};

export default SearchBar;
