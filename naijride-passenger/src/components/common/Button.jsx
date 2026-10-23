// naijride-passenger/src/components/common/Button.jsx
import React from 'react';
import { motion } from 'framer-motion';
import '../../styles/components.css';

const Button = React.forwardRef(({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isDisabled = false,
  className = '',
  onClick,
  ...props
}, ref) => {
  const classes = `btn btn-${variant} btn-${size} ${className}`;

  return (
    <motion.button
      ref={ref}
      className={classes}
      disabled={isLoading || isDisabled}
      whileHover={{ y: -2 }}
      whileTap={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      onClick={onClick}
      {...props}
    >
      {isLoading ? (
        <span className="btn__loader">
          <span className="spinner spinner-sm" />
        </span>
      ) : (
        children
      )}
    </motion.button>
  );
});

Button.displayName = 'Button';
export default Button;
