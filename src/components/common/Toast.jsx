'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toasts } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-container" id="toastContainer">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.variant || 'success'}`} role="status">
          <i
            className={`fa-solid ${t.icon} ${
              t.variant === 'error' ? 'text-red' : 'text-green'
            }`}
          ></i>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

