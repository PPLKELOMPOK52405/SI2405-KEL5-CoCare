'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toasts } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-container" id="toastContainer">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <i className={`fa-solid ${t.icon} text-green`}></i>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

