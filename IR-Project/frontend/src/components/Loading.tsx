import React from 'react';
import { Box, Typography, CircularProgress } from '@mui/material';
import { motion } from 'framer-motion';

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export const Loading: React.FC<LoadingProps> = ({
  message = 'Loading...',
  fullScreen = false,
}) => {
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        ...(fullScreen && {
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          zIndex: 9999,
        }),
      }}
    >
      <CircularProgress
        size={60}
        sx={{
          color: 'primary.main',
          mb: 2,
        }}
      />
      <Typography
        variant="h6"
        sx={{
          color: 'text.secondary',
          textAlign: 'center',
        }}
      >
        {message}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: 'text.disabled',
          textAlign: 'center',
          mt: 1,
        }}
      >
        Please wait...
      </Typography>
    </Box>
  );
};

export default Loading;
