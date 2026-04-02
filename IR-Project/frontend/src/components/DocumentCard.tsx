import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Box,
  Chip,
  Button,
  IconButton,
  Avatar,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Edit as EditIcon,
  Share as ShareIcon,
  BookmarkBorder as BookmarkIcon,
  Bookmark as BookmarkFilledIcon,
  Description as DescriptionIcon,
  InsertDriveFile as FileIcon,
  PictureAsPdf as PictureAsPdfIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

interface Document {
  id: number;
  title: string;
  content: string;
  content_preview?: string;
  created_at: string;
  file_type?: string;
  file_size?: number;
}

interface DocumentCardProps {
  document: Document;
  onEdit?: (id: number) => void;
  onDelete?: (id: number) => void;
  onView?: (id: number) => void;
  showActions?: boolean;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({
  document,
  onEdit,
  onDelete,
  onView,
  showActions = true,
}) => {
  const navigate = useNavigate();
  const [bookmarked, setBookmarked] = useState(false);
  const [showFullContent, setShowFullContent] = useState(false);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${document.title}"?`)) {
      if (onDelete) onDelete(document.id);
    }
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) onEdit(document.id);
  };

  const handleView = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onView) {
      onView(document.id);
    } else {
      navigate(`/documents/${document.id}`);
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/documents/${document.id}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const days = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    return `${Math.floor(days / 30)} months ago`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (fileType?: string) => {
    if (fileType?.includes('pdf')) return <PictureAsPdfIcon sx={{ color: 'error.main' }} />;
    if (fileType?.includes('txt')) return <FileIcon sx={{ color: 'primary.main' }} />;
    return <DescriptionIcon sx={{ color: 'text.secondary' }} />;
  };

  const getAvatarColor = (title: string) => {
    const colors = ['#f44336', '#e91e63', '#2196f3', '#9c27b0', '#f7b731', '#00b8d4', '#83a698'];
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = title.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const previewText = document.content_preview || document.content;

  return (
    <Card
      component={motion.div}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      sx={{
        mb: 2,
        borderRadius: 2,
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        border: '1px solid rgba(0,0,0,0.08)',
        '&:hover': {
          boxShadow: '0 8px 20px rgba(102,126,234,0.15)',
          transform: 'translateY(-2px)',
        },
        transition: 'all 0.2s ease-in-out',
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        {/* Header with Avatar */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
          <Avatar
            sx={{
              width: 48,
              height: 48,
              mr: 2,
              flexShrink: 0,
              backgroundColor: getAvatarColor(document.title),
              color: 'white',
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            {document.title.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: 'text.primary',
                fontSize: 16,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {document.title}
            </Typography>
            {document.file_type && (
              <Chip
                size="small"
                label={document.file_type.toUpperCase()}
                icon={getFileIcon(document.file_type)}
                sx={{
                  mt: 0.5,
                  height: 20,
                  backgroundColor: 'info.light',
                  color: 'info.dark',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            )}
          </Box>
        </Box>

        {/* Content Preview */}
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
            lineHeight: 1.7,
            display: '-webkit-box',
            WebkitLineClamp: showFullContent ? 'unset' : 3,
            WebkitBoxOrient: 'vertical' as const,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {showFullContent
            ? previewText
            : previewText.substring(0, 300) + (previewText.length > 300 ? '...' : '')}
        </Typography>

        {previewText.length > 300 && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
            <Button
              size="small"
              onClick={() => setShowFullContent(!showFullContent)}
              sx={{ borderRadius: 1, textTransform: 'none', fontSize: 12 }}
            >
              {showFullContent ? 'Show Less' : 'Show More'}
            </Button>
          </Box>
        )}

        {/* Document Metadata */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2, pt: 2, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <DescriptionIcon sx={{ fontSize: 13, color: 'text.disabled' }} />
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {formatDate(document.created_at)}
            </Typography>
          </Box>
          {document.file_size && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <FileIcon sx={{ fontSize: 13, color: 'text.disabled' }} />
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {formatFileSize(document.file_size)}
              </Typography>
            </Box>
          )}
          {!document.file_size && (
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {previewText.length.toLocaleString()} chars
            </Typography>
          )}
        </Box>
      </CardContent>

      {showActions && (
        <>
          <Divider />
          <CardActions sx={{ p: 1, justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              <Tooltip title="Edit document">
                <Button size="small" onClick={handleEdit} startIcon={<EditIcon sx={{ fontSize: 14 }} />} sx={{ borderRadius: 1, textTransform: 'none', fontSize: 12 }}>
                  Edit
                </Button>
              </Tooltip>
              <Tooltip title="Delete document">
                <Button size="small" onClick={handleDelete} startIcon={<DeleteIcon sx={{ fontSize: 14 }} />} color="error" sx={{ borderRadius: 1, textTransform: 'none', fontSize: 12 }}>
                  Delete
                </Button>
              </Tooltip>
              <Tooltip title="View full document">
                <Button size="small" onClick={handleView} startIcon={<DescriptionIcon sx={{ fontSize: 14 }} />} variant="contained" sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 600, fontSize: 12 }}>
                  View
                </Button>
              </Tooltip>
              <Tooltip title="Share document link">
                <Button size="small" onClick={handleShare} startIcon={<ShareIcon sx={{ fontSize: 14 }} />} sx={{ borderRadius: 1, textTransform: 'none', fontSize: 12 }}>
                  Share
                </Button>
              </Tooltip>
            </Box>

            <Tooltip title={bookmarked ? 'Remove bookmark' : 'Add bookmark'}>
              <IconButton
                onClick={(e) => { e.stopPropagation(); setBookmarked(!bookmarked); }}
                size="small"
                sx={{ color: bookmarked ? 'primary.main' : 'action.disabled' }}
              >
                {bookmarked ? <BookmarkFilledIcon sx={{ fontSize: 18 }} /> : <BookmarkIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </Tooltip>
          </CardActions>
        </>
      )}
    </Card>
  );
};

export default DocumentCard;
