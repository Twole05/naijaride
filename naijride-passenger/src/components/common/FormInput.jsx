// naijride-passenger/src/components/common/FormInput.jsx
import React from 'react';
import { motion } from 'framer-motion';

const FormInput = React.forwardRef(({
  label,
  error,
  helperText,
  className = '',
  ...props
}, ref) => {
  return (
    <div className="form-group">
      {label && (
        <motion.label
          className="form-label"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {label}
        </motion.label>
      )}
      <motion.input
        ref={ref}
        className={`form-input ${error ? 'form-input--error' : ''} ${className}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, delay: 0.05 }}
        {...props}
      />
      {error && (
        <motion.span
          className="form-error"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {error}
        </motion.span>
      )}
      {helperText && !error && (
        <span className="form-helper">{helperText}</span>
      )}
    </div>
  );
});

FormInput.displayName = 'FormInput';
export default FormInput;
