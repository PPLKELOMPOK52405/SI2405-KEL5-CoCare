'use client';

import React from 'react';
import Link from 'next/link';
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
      case 'reports': return 'Laporan Penyalahgunaan Saya';
      case 'login': return 'Masuk Akun Pengguna';
      case 'login-admin': return 'Portal Super Admin';
      case 'register': return 'Daftar Akun Baru';
      default: return 'Beranda';
    }
  };

  return (
    <div
      className={`context-breadcrumb-bar${currentView === 'dash-admin' ? ' is-admin' : ''}`}
    >
      <div className="context-breadcrumb-inner">
        <div className="breadcrumb-trail" id="breadcrumbTrail">
          <Link href="/" onClick={(e) => { e.preventDefault(); switchView('landing'); }}>Co-Care</Link>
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

