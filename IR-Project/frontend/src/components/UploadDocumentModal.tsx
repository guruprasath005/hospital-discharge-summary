import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  LinearProgress,
  Chip,
  Alert,
  IconButton,
  Divider,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Close as CloseIcon,
  InsertDriveFile as FileIcon,
  TextFields as TextIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { documentsApi } from '../services/api';

interface UploadDocumentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type InputMode = 'text' | 'file';

const UploadDocumentModal: React.FC<UploadDocumentModalProps> = ({ open, onClose, onSuccess }) => {
  const [mode, setMode] = useState<InputMode>('text');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    if (loading) return;
    setTitle('');
    setContent('');
    setFile(null);
    setError(null);
    setMode('text');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    if (!title) {
      setTitle(f.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (!f) return;
    setFile(f);
    if (!title) {
      setTitle(f.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleSubmit = async () => {
    setError(null);

    if (!title.trim()) {
      setError('Please provide a document title.');
      return;
    }

    if (mode === 'text' && !content.trim()) {
      setError('Please provide document content.');
      return;
    }

    if (mode === 'file' && !file) {
      setError('Please select a file to upload.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'file' && file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title.trim());
        await documentsApi.create(formData);
      } else {
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('content', content.trim());
        await documentsApi.create(formData);
      }

      // Trigger reindex so the new doc is searchable
      try {
        await documentsApi.reindex(false);
      } catch {
        // Non-fatal — doc created, index may auto-rebuild
      }

      onSuccess();
      handleClose();
    } catch (err: unknown) {
      console.error('Upload error:', err);
      setError('Failed to upload document. Please check the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        component: motion.div,
        initial: { opacity: 0, scale: 0.95, y: 20 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.95, y: 20 },
        transition: { duration: 0.2 },
        sx: { borderRadius: 3 },
      }}
    >
      {/* Header */}
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <UploadIcon sx={{ color: 'primary.main', fontSize: 24 }} />
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 17 }}>
              Upload Document
            </Typography>
          </Box>
          <IconButton onClick={handleClose} size="small" disabled={loading}>
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2.5 }}>
        {/* Mode Toggle */}
        <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
          <Chip
            label="Paste Text"
            icon={<TextIcon sx={{ fontSize: 14 }} />}
            onClick={() => setMode('text')}
            color={mode === 'text' ? 'primary' : 'default'}
            clickable
            sx={{ fontWeight: 600 }}
          />
          <Chip
            label="Upload File (.txt / .pdf)"
            icon={<FileIcon sx={{ fontSize: 14 }} />}
            onClick={() => setMode('file')}
            color={mode === 'file' ? 'primary' : 'default'}
            clickable
            sx={{ fontWeight: 600 }}
          />
        </Box>

        {/* Title */}
        <TextField
          label="Document Title"
          fullWidth
          value={title}
          onChange={e => setTitle(e.target.value)}
          disabled={loading}
          required
          sx={{ mb: 2.5 }}
          placeholder="e.g. Introduction to Machine Learning"
        />

        <AnimatePresence mode="wait">
          {mode === 'text' ? (
            <motion.div
              key="text"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.15 }}
            >
              <TextField
                label="Document Content"
                fullWidth
                multiline
                rows={8}
                value={content}
                onChange={e => setContent(e.target.value)}
                disabled={loading}
                required
                placeholder="Paste or type document content here..."
                sx={{ mb: 1 }}
              />
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                {content.length.toLocaleString()} characters
              </Typography>
            </motion.div>
          ) : (
            <motion.div
              key="file"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              <Box
                onDragOver={e => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                sx={{
                  border: '2px dashed',
                  borderColor: file ? 'primary.main' : 'divider',
                  borderRadius: 2,
                  p: 4,
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: file ? 'primary.light' : 'grey.50',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: 'primary.main',
                    backgroundColor: 'primary.light',
                  },
                }}
              >
                {file ? (
                  <Box>
                    <FileIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                    <Typography variant="body1" sx={{ fontWeight: 600, color: 'primary.main' }}>
                      {file.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {(file.size / 1024).toFixed(1)} KB · Click to change
                    </Typography>
                  </Box>
                ) : (
                  <Box>
                    <UploadIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="body1" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                      Drop file here or click to browse
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                      Supports .txt and .pdf files (max 10MB)
                    </Typography>
                  </Box>
                )}
              </Box>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.pdf"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Alert severity="error" sx={{ mt: 2, borderRadius: 1.5 }}>
                {error}
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload progress */}
        {loading && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
              Uploading & indexing...
            </Typography>
            <LinearProgress sx={{ borderRadius: 1 }} />
          </Box>
        )}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={handleClose} disabled={loading} sx={{ textTransform: 'none', borderRadius: 1.5 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading || !title.trim() || (mode === 'text' && !content.trim()) || (mode === 'file' && !file)}
          startIcon={<UploadIcon />}
          sx={{ textTransform: 'none', borderRadius: 1.5, fontWeight: 600, px: 3 }}
          component={motion.button}
          whileHover={!loading ? { scale: 1.02 } : {}}
          whileTap={!loading ? { scale: 0.98 } : {}}
        >
          {loading ? 'Uploading…' : 'Upload Document'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default UploadDocumentModal;
