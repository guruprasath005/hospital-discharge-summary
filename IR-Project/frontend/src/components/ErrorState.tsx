import React from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
} from '@mui/material';
import {
  ErrorOutline as ErrorIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
}) => {
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        py: 8,
        px: 4,
      }}
    >
      <Paper
        component={motion.div}
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.3 }}
        sx={{
          p: 4,
          borderRadius: 2,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          maxWidth: 600,
          width: '100%',
          backgroundColor: 'error.light',
          border: '1px solid',
          borderColor: 'error.main',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            <ErrorIcon
              sx={{
                fontSize: 64,
                color: 'error.main',
                mb: 2,
              }}
            />
          </motion.div>
        </Box>

        <Typography
          variant="h5"
          align="center"
          sx={{
            fontWeight: 600,
            color: 'text.primary',
            mb: 2,
          }}
        >
          {title}
        </Typography>

        <Typography
          variant="body1"
          align="center"
          sx={{
            color: 'text.secondary',
            mb: 3,
            maxWidth: 500,
          }}
        >
          {message}
        </Typography>

        {onRetry && (
          <motion.div
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Button
              variant="contained"
              onClick={onRetry}
              startIcon={<RefreshIcon />}
              sx={{
                px: 4,
                py: 2,
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
              }}
            >
              Try Again
            </Button>
          </motion.div>
        )}
      </Paper>
    </Box>
  );
};

export default ErrorState;
