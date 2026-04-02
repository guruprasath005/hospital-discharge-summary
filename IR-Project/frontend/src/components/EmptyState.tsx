import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import {
  SearchOff as SearchIcon,
  Description as DescriptionIcon,
  Upload as UploadIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: 'no-results' | 'no-documents' | 'search';
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon = 'no-results',
  actionText = 'Add Documents',
  onAction,
}) => {
  const getIcon = () => {
    switch (icon) {
      case 'no-results':
        return <SearchIcon sx={{ fontSize: 64, color: 'text.disabled' }} />;
      case 'no-documents':
        return <UploadIcon sx={{ fontSize: 64, color: 'text.disabled' }} />;
      case 'search':
        return <DescriptionIcon sx={{ fontSize: 64, color: 'text.disabled' }} />;
      default:
        return <DescriptionIcon sx={{ fontSize: 64, color: 'text.disabled' }} />;
    }
  };

  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 12,
        px: 4,
        textAlign: 'center',
      }}
    >
      <motion.div
        initial={{ y: 20 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        {getIcon()}
      </motion.div>

      <Box sx={{ mt: 4 }}>
        <Typography
          variant="h5"
          gutterBottom
          sx={{
            fontWeight: 600,
            color: 'text.primary',
            mb: 1,
          }}
        >
          {title}
        </Typography>

        <Typography
          variant="body1"
          sx={{
            color: 'text.secondary',
            maxWidth: 500,
            lineHeight: 1.6,
          }}
        >
          {description}
        </Typography>

        {onAction && actionText && (
          <Box sx={{ mt: 4 }}>
            <Button
              variant="contained"
              onClick={onAction}
              startIcon={<UploadIcon sx={{ mr: 1, fontSize: 18 }} />}
              sx={{
                px: 4,
                py: 2,
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: 15,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              }}
              component={motion.button}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {actionText}
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default EmptyState;
