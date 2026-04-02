import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Paper,
  Chip,
  Button,
  Divider,
  Skeleton,
  IconButton,
  Tooltip,
  Grid,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Description as DescriptionIcon,
  PictureAsPdf as PdfIcon,
  InsertDriveFile as FileIcon,
  CalendarToday as CalendarIcon,
  Storage as StorageIcon,
  Share as ShareIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { documentsApi } from '../services/api';
import type { Document } from '../services/api';

const DocumentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const docId = Number(id);

  const [document, setDocument] = useState<Document | null>(null);
  const [relatedDocs, setRelatedDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // ── Fetch document ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!docId || isNaN(docId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    const fetchDocument = async () => {
      setLoading(true);
      try {
        const doc = await documentsApi.getById(docId);
        setDocument(doc);

        // Try to load related documents (non-fatal)
        try {
          const related = await documentsApi.searchByDocumentId(docId);
          setRelatedDocs(related.documents.filter(d => d.id !== docId).slice(0, 4));
        } catch {
          // Related docs are optional — silently ignore
        }
      } catch (err: any) {
        if (err?.response?.status === 404) {
          setNotFound(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [docId]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (fileType?: string) => {
    if (fileType?.includes('pdf')) return <PdfIcon sx={{ fontSize: 18, color: 'error.main' }} />;
    if (fileType?.includes('txt')) return <FileIcon sx={{ fontSize: 18, color: 'primary.main' }} />;
    return <DescriptionIcon sx={{ fontSize: 18, color: 'text.secondary' }} />;
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard!');
  };

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        {/* Navbar skeleton */}
        <Box sx={{ backgroundColor: 'white', borderBottom: '1px solid rgba(0,0,0,0.06)', py: 1.75 }}>
          <Container maxWidth="lg">
            <Skeleton width={120} height={36} />
          </Container>
        </Box>

        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Skeleton width={200} height={24} sx={{ mb: 3 }} />
          <Skeleton width="60%" height={44} sx={{ mb: 1 }} />
          <Skeleton width="30%" height={24} sx={{ mb: 3 }} />
          <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} />
        </Container>
      </Box>
    );
  }

  // ── Not found ─────────────────────────────────────────────────────────────
  if (notFound || !document) {
    return (
      <Box sx={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ backgroundColor: 'white', borderBottom: '1px solid rgba(0,0,0,0.06)', py: 1.75 }}>
          <Container maxWidth="lg">
            <Button startIcon={<BackIcon />} onClick={() => navigate(-1)} sx={{ textTransform: 'none' }}>
              Back
            </Button>
          </Container>
        </Box>
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 2 }}>
          <DescriptionIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Document Not Found
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            The document with ID {docId} does not exist or has been deleted.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/')} startIcon={<SearchIcon />} sx={{ mt: 1 }}>
            Back to Search
          </Button>
        </Box>
      </Box>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>

      {/* Sticky Navbar */}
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
            <Button
              startIcon={<BackIcon sx={{ fontSize: 16 }} />}
              onClick={() => navigate(-1)}
              sx={{ textTransform: 'none', fontSize: 13, color: 'text.secondary' }}
            >
              Back to results
            </Button>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Tooltip title="Share this document">
                <IconButton size="small" onClick={handleShare}>
                  <ShareIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
              <Button
                size="small"
                variant="outlined"
                startIcon={<SearchIcon sx={{ fontSize: 15 }} />}
                onClick={() => navigate('/')}
                sx={{ textTransform: 'none', fontSize: 13, borderRadius: 1.5 }}
              >
                New Search
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {/* Document header */}
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1.5,
                  backgroundColor: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {document.file_type
                  ? getFileIcon(document.file_type)
                  : <DescriptionIcon sx={{ fontSize: 20, color: 'white' }} />}
              </Box>
              <Typography
                variant="h4"
                sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.3, flex: 1 }}
              >
                {document.title}
              </Typography>
            </Box>

            {/* Metadata row */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <CalendarIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 12 }}>
                  {formatDate(document.created_at)}
                </Typography>
              </Box>

              {document.file_size && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <StorageIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 12 }}>
                    {formatFileSize(document.file_size)}
                  </Typography>
                </Box>
              )}

              {!document.file_size && document.content && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <StorageIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: 12 }}>
                    {document.content.length.toLocaleString()} characters
                  </Typography>
                </Box>
              )}

              {document.file_type && (
                <Chip
                  label={document.file_type.toUpperCase()}
                  size="small"
                  sx={{ height: 22, fontSize: 10, fontWeight: 700, backgroundColor: 'info.light', color: 'info.dark' }}
                />
              )}

              <Chip
                label={`Doc #${document.id}`}
                size="small"
                variant="outlined"
                sx={{ height: 22, fontSize: 10, fontWeight: 600 }}
              />
            </Box>
          </Box>

          <Divider sx={{ mb: 3 }} />

          {/* Content area */}
          <Paper
            sx={{
              p: { xs: 2.5, md: 4 },
              borderRadius: 2.5,
              border: '1px solid rgba(0,0,0,0.06)',
              mb: 4,
              minHeight: 300,
            }}
          >
            <Typography
              variant="body1"
              component="div"
              sx={{
                lineHeight: 1.8,
                color: 'text.primary',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontSize: 15,
                fontFamily: '"Plus Jakarta Sans", sans-serif',
              }}
            >
              {document.content}
            </Typography>
          </Paper>

          {/* Related Documents */}
          {relatedDocs.length > 0 && (
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: 'text.primary' }}>
                Related Documents
              </Typography>
              <Grid container spacing={2}>
                {relatedDocs.map((rel) => (
                  <Grid size={{ xs: 12, sm: 6 }} key={rel.id}>
                    <Paper
                      component={motion.div}
                      whileHover={{ y: -2, boxShadow: '0 6px 16px rgba(13,148,136,0.12)' }}
                      transition={{ duration: 0.2 }}
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        cursor: 'pointer',
                        border: '1px solid rgba(0,0,0,0.06)',
                      }}
                      onClick={() => navigate(`/documents/${rel.id}`)}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 1,
                            backgroundColor: 'rgba(13,148,136,0.1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <DescriptionIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5, lineHeight: 1.3 }}
                            noWrap
                          >
                            {rel.title}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              color: 'text.secondary',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical' as const,
                              overflow: 'hidden',
                            }}
                          >
                            {rel.content_preview || rel.content?.substring(0, 100)}
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </motion.div>
      </Container>
    </Box>
  );
};

export default DocumentDetailPage;
