// naijride-passenger/src/components/common/Toast.jsx
import React, { useEffect } from 'react';
import { motion } from 'framer-motion';

const Toast = ({ 
  message, 
  type = 'info',
  duration = 4000,
  onClose 
}) => {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const typeIcons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ⓘ',
  };

  return (
    <motion.div
      className={`toast toast-${type}`}
      initial={{ opacity: 0, x: 400 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 400 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <span className="toast-icon">{typeIcons[type]}</span>
      <span className="toast-message">{message}</span>
      <button 
        className="toast-close"
        onClick={onClose}
        aria-label="Close notification"
      >
        ✕
      </button>
    </motion.div>
  );
};

export default Toast;
