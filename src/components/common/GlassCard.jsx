import React from 'react';

export function GlassCard({ children, className = '', hover = false, as: Component = 'div', ...rest }) {
  return (
    <Component
      className={`glass-surface rounded-xl ${hover ? 'glass-surface-hover' : ''} ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}

export default GlassCard;
