'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function Breadcrumb() {
  const { currentView, switchView } = useApp();

  if (currentView === 'landing') return null;

  const getViewTitle = () => {
    switch (currentView) {
      case 'explore': return 'Jelajahi Program';
      case 'mitra': return 'Direktori Mitra CSR';
      case 'saved': return 'Program Tersimpan & Minat';
      case 'dash-company': return 'Dashboard Perusahaan';
      case 'workspace': return 'Ruang Kolaborasi Proyek';
      case 'dash-admin': return 'Portal Tata Kelola & Admin';
      case 'partner-profile': return 'Profil Mitra Pelaksana';
      case 'login': return 'Masuk Akun Pengguna';
      case 'login-admin': return 'Portal Super Admin';
      default: return 'Beranda';
    }
  };

  return (
    <div className="context-breadcrumb-bar">
      <div className="context-breadcrumb-inner">
        <div className="breadcrumb-trail" id="breadcrumbTrail">
          <a href="javascript:void(0)" onClick={() => switchView('landing')}>Co-Care</a>
          <i className="fa-solid fa-chevron-right text-xs text-muted" style={{ fontSize: '0.65rem' }}></i>
          <span className="font-semibold text-primary">{getViewTitle()}</span>
        </div>
        <div>
          <span className="text-xs text-muted">
            <i className="fa-solid fa-shield-halved text-green"></i> Platform Kolaborasi CSR Terverifikasi
          </span>
        </div>
      </div>
    </div>
  );
}

