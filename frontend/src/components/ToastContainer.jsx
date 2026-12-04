import React from 'react';

const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <div className="toast-container">
      {toasts.map((toast) => {
        let iconClass = 'fa-solid fa-circle-info';
        if (toast.type === 'success') iconClass = 'fa-solid fa-circle-check';
        if (toast.type === 'error') iconClass = 'fa-solid fa-circle-exclamation';

        return (
          <div key={toast.id} className={`toast toast-${toast.type || 'info'}`} onClick={() => removeToast(toast.id)}>
            <i className={iconClass}></i>
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
