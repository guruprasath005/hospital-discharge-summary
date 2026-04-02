import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Chip,
  Box,
  Paper,
  Tooltip,
  Divider,
  IconButton,
  Button,
} from '@mui/material';
import {
  Description as DescriptionIcon,
  Visibility as ViewIcon,
  Share as ShareIcon,
  BookmarkBorder as BookmarkIcon,
  Bookmark as BookmarkFilledIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

interface SearchResultDocument {
  id: number;
  title: string;
  content: string;
  content_preview?: string;
  created_at: string;
  file_type?: string;
  file_size?: number;
}

interface SearchResult {
  document_id: number;
  score: number;
  score_percentage: number;
  query_terms: string[];
  matched_terms: string[];
  snippet?: string;
  document?: SearchResultDocument;
}

interface SearchResultCardProps {
  result: SearchResult;
  onViewDocument?: (id: number) => void;
  onBookmark?: (id: number) => void;
  showSnippet?: boolean;
}

export const SearchResultCard: React.FC<SearchResultCardProps> = ({
  result,
  onViewDocument,
  onBookmark,
  showSnippet = true,
}) => {
  const navigate = useNavigate();
  const [bookmarked, setBookmarked] = React.useState(false);
  const [showFullContent, setShowFullContent] = React.useState(false);

  const handleView = () => {
    if (onViewDocument) {
      onViewDocument(result.document_id);
    } else {
      navigate(`/documents/${result.document_id}`);
    }
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarked(!bookmarked);
    if (onBookmark) onBookmark(result.document_id);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/documents/${result.document_id}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return '#2e7d32';
    if (score >= 0.6) return '#4caf50';
    if (score >= 0.4) return '#ff9800';
    return '#f44336';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 0.8) return 'Excellent';
    if (score >= 0.6) return 'Good';
    if (score >= 0.4) return 'Fair';
    return 'Low';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const days = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    return `${Math.floor(days / 30)}mo ago`;
  };

  const scoreRatio = result.score_percentage / 100;
  const scoreColor = getScoreColor(scoreRatio);
  // Prefer snippet (with highlighting) over raw content preview
  const hasSnippet = !!result.snippet;
  const contentText = hasSnippet ? '' : (result.document?.content_preview || result.document?.content || '');

  return (
    <Card
      component={motion.div}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      sx={{
        mb: 2,
        borderRadius: 2,
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        border: '1px solid rgba(0,0,0,0.06)',
        backgroundColor: 'white',
        overflow: 'hidden',
        '&:hover': {
          boxShadow: '0 4px 12px rgba(13,148,136,0.12)',
          borderColor: 'rgba(13,148,136,0.2)',
          transform: 'translateY(-2px)',
        },
        transition: 'all 0.2s ease',
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        {/* Score Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            {/* Score Badge */}
            <Tooltip title={`Cosine similarity: ${result.score.toFixed(4)}`}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: `${scoreColor}14`,
                  border: `1px solid ${scoreColor}30`,
                }}
              >
                <Typography variant="body2" sx={{ color: scoreColor, fontWeight: 700, fontSize: 14, lineHeight: 1.2 }}>
                  {Math.round(result.score_percentage)}%
                </Typography>
                <Typography variant="caption" sx={{ color: scoreColor, fontSize: 9, fontWeight: 600 }}>
                  {getScoreLabel(scoreRatio)}
                </Typography>
              </Box>
            </Tooltip>

            <Chip
              label={getScoreLabel(scoreRatio)}
              size="small"
              sx={{
                backgroundColor: `${scoreColor}12`,
                color: scoreColor,
                fontWeight: 600,
                fontSize: 11,
                border: `1px solid ${scoreColor}30`,
                display: { xs: 'none', sm: 'flex' },
              }}
            />
          </Box>

          {/* Bookmark Button */}
          <Tooltip title={bookmarked ? 'Remove bookmark' : 'Add bookmark'}>
            <IconButton onClick={handleBookmark} size="small" sx={{ color: bookmarked ? 'primary.main' : 'action.disabled' }}>
              {bookmarked ? <BookmarkFilledIcon sx={{ fontSize: 18 }} /> : <BookmarkIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          </Tooltip>
        </Box>

        {/* Document Title */}
        <Typography
          variant="h6"
          sx={{
            fontWeight: 600,
            fontSize: 15,
            color: 'text.primary',
            mb: 1,
            lineHeight: 1.4,
            cursor: 'pointer',
            '&:hover': { color: 'primary.main' },
          }}
          onClick={handleView}
        >
          {result.document?.title ?? `Document #${result.document_id}`}
        </Typography>

        {/* Matched Terms */}
        {result.matched_terms && result.matched_terms.length > 0 && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" sx={{ color: 'text.disabled', mb: 0.5, display: 'block' }}>
              Matched terms:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {result.matched_terms.slice(0, 6).map((term, index) => (
                <Chip
                  key={index}
                  label={term}
                  size="small"
                  sx={{
                    backgroundColor: 'rgba(13,148,136,0.12)',
                    color: 'primary.dark',
                    fontSize: 10,
                    fontWeight: 600,
                    height: 22,
                  }}
                />
              ))}
              {result.matched_terms.length > 6 && (
                <Chip
                  label={`+${result.matched_terms.length - 6} more`}
                  size="small"
                  variant="outlined"
                  sx={{ fontSize: 10, height: 20 }}
                />
              )}
            </Box>
          </Box>
        )}

        {/* Content Preview / Snippet with highlighting */}
        {showSnippet && (hasSnippet || contentText) && (
          hasSnippet ? (
            <Paper
              component={motion.div}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              elevation={0}
              sx={{
                p: 1.5,
                mb: 1.5,
                backgroundColor: 'grey.50',
                borderRadius: 1,
                border: '1px solid rgba(0,0,0,0.04)',
              }}
            >
              <Typography
                variant="body2"
                component="div"
                sx={{
                  lineHeight: 1.65,
                  color: 'text.secondary',
                  fontSize: 13,
                  '& mark': {
                    backgroundColor: 'rgba(13,148,136,0.2)',
                    color: 'primary.dark',
                    fontWeight: 600,
                    padding: '0 3px',
                    borderRadius: 0.5,
                  },
                }}
                dangerouslySetInnerHTML={{ __html: result.snippet ?? '' }}
              />
            </Paper>
          ) : showFullContent ? (
            <Paper
              component={motion.div}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              sx={{ p: 1.5, mb: 1.5, backgroundColor: 'grey.50', borderRadius: 1 }}
            >
              <Typography variant="body2" sx={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 13 }}>
                {contentText}
              </Typography>
            </Paper>
          ) : (
            <Typography
              variant="body2"
              sx={{
                lineHeight: 1.6,
                color: 'text.secondary',
                fontSize: 13,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical' as const,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {contentText.substring(0, 250)}
              {contentText.length > 250 ? '...' : ''}
            </Typography>
          )
        )}

        {/* Document Meta */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1.5 }}>
          {result.document?.created_at && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <DescriptionIcon sx={{ fontSize: 13, color: 'text.disabled' }} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 11 }}>
                {formatDate(result.document.created_at)}
              </Typography>
            </Box>
          )}
          {result.document?.file_type && (
            <Chip
              label={result.document.file_type.toUpperCase()}
              size="small"
              sx={{ backgroundColor: 'info.light', color: 'info.dark', fontSize: 10, height: 18 }}
            />
          )}
          <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: 11, ml: 'auto' }}>
            {result.document?.file_size
              ? `${(result.document.file_size / 1024).toFixed(1)} KB`
              : `${(result.document?.content?.length || 0).toLocaleString()} chars`}
          </Typography>
        </Box>

        {/* Expand/Collapse */}
        {showSnippet && contentText.length > 250 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
            <Button
              size="small"
              onClick={() => setShowFullContent(!showFullContent)}
              sx={{ borderRadius: 1, textTransform: 'none', fontSize: 12 }}
            >
              {showFullContent ? 'Show Less' : 'Read More'}
            </Button>
          </Box>
        )}
      </CardContent>

      <Divider sx={{ borderColor: 'rgba(0,0,0,0.06)' }} />
      <CardActions sx={{ p: 1.5, backgroundColor: 'grey.50', borderTop: '1px solid rgba(0,0,0,0.04)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
          <Button
            size="small"
            onClick={handleView}
            startIcon={<ViewIcon sx={{ fontSize: 14 }} />}
            variant="contained"
            sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 600, fontSize: 12 }}
          >
            View Document
          </Button>

          <Tooltip title="Share result">
            <IconButton size="small" onClick={handleShare}>
              <ShareIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </CardActions>
    </Card>
  );
};

export default SearchResultCard;
