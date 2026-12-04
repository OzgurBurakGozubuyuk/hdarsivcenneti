import React, { useEffect, useRef } from 'react';

const BaseModal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = '680px',
  children,
  footer,
  customHeader,
  className = '',
  zIndex = 1000,
  isDrawer = false,
  drawerPlacement = 'right', // 'right' | 'bottom'
}) => {
  const modalRef = useRef(null);

  // ESC key listener to softly close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll while modal is open
  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={`cine-modal-backdrop ${isDrawer ? `is-drawer drawer-${drawerPlacement}` : ''}`}
      style={{ zIndex }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={modalRef}
        className={`cine-modal-box ${isDrawer ? `is-drawer-box drawer-${drawerPlacement}` : ''} ${className}`}
        style={!isDrawer ? { maxWidth } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {customHeader ? (
          customHeader
        ) : title ? (
          <div className="cine-modal-head">
            <div className="cine-modal-title-group">
              <h3 className="cine-modal-title">
                {icon && <span className="cine-modal-icon">{icon}</span>}
                {title}
              </h3>
              {subtitle && <p className="cine-modal-sub">{subtitle}</p>}
            </div>
            <button
              type="button"
              className="cine-modal-close"
              onClick={onClose}
              title="Kapat (ESC)"
              aria-label="Kapat"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        ) : null}

        <div className="cine-modal-content">
          {children}
        </div>

        {footer && <div className="cine-modal-foot">{footer}</div>}
      </div>
    </div>
  );
};

export default BaseModal;
