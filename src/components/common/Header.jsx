'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function Header() {
  const { currentRole, currentView, switchView, savedProgramIds, openModal } = useApp();

  const getRoleLabel = () => {
    switch (currentRole) {
      case 'Perusahaan': return 'Perusahaan (PT Pertiwi)';
      case 'Mitra': return 'Mitra (Yayasan Hutan Lestari)';
      case 'Admin': return 'Super Admin Platform';
      default: return 'Pengunjung';
    }
  };

  return (
    <header className="site-header" id="siteHeader">
      <div className="header-inner">
        {/* Brand Logo */}
        <a href="javascript:void(0)" className="brand-area" onClick={() => switchView('landing')}>
          <div className="brand-logo-icon">
            <svg className="line-icon"><use href="#icon-leaf"></use></svg>
          </div>
          <div className="brand-text">
            Co-<strong>Care</strong>
            <span>CSR Collaboration Platform</span>
          </div>
        </a>

        {/* Structured Navigation Hub */}
        <nav className="main-nav-hub" id="mainNavHub">
          {currentRole === 'Pengunjung' && (
            <div className="nav-cluster">
              <a href="javascript:void(0)" className={`nav-link ${currentView === 'landing' ? 'active' : ''}`} onClick={() => switchView('landing')}>Beranda</a>
              <a href="javascript:void(0)" className={`nav-link ${currentView === 'explore' ? 'active' : ''}`} onClick={() => switchView('explore')}>Jelajahi program</a>
              <a href="javascript:void(0)" className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`} onClick={() => switchView('mitra')}>Mitra pelaksana</a>
            </div>
          )}

          {currentRole === 'Perusahaan' && (
            <>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'landing' ? 'active' : ''}`} onClick={() => switchView('landing')}>Beranda</a>
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'explore' ? 'active' : ''}`} onClick={() => switchView('explore')}>Jelajahi Program</a>
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`} onClick={() => switchView('mitra')}>Mitra CSR</a>
              </div>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'saved' ? 'active' : ''}`} onClick={() => switchView('saved')}>
                  Shortlist
                  <span className="badge-counter" id="savedNavBadge">{savedProgramIds.length}</span>
                </a>
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'workspace' ? 'active' : ''}`} onClick={() => switchView('workspace')}>
                  <i className="fa-solid fa-handshake"></i> Ruang Kolaborasi
                </a>
              </div>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'dash-company' ? 'active' : ''}`} onClick={() => switchView('dash-company')}>
                  <i className="fa-solid fa-chart-pie"></i> Dashboard Saya
                </a>
              </div>
            </>
          )}

          {currentRole === 'Mitra' && (
            <>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'landing' ? 'active' : ''}`} onClick={() => switchView('landing')}>Beranda</a>
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`} onClick={() => switchView('mitra')}>
                  <i className="fa-solid fa-id-card"></i> Profil & Direktori
                </a>
              </div>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'workspace' ? 'active' : ''}`} onClick={() => switchView('workspace')}>
                  <i className="fa-solid fa-handshake"></i> Ruang Kolaborasi
                </a>
              </div>
            </>
          )}

          {currentRole === 'Admin' && (
            <>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'landing' ? 'active' : ''}`} onClick={() => switchView('landing')}>Beranda</a>
              </div>
              <div className="nav-cluster">
                <a href="javascript:void(0)" className={`nav-link ${currentView === 'dash-admin' ? 'active' : ''}`} onClick={() => switchView('dash-admin')}>
                  <i className="fa-solid fa-user-shield"></i> Portal Admin
                </a>
              </div>
            </>
          )}
        </nav>

        {/* Navigation Actions / Role Switcher */}
        <div className="nav-actions">
          <div
            className={`role-badge-selector ${currentRole === 'Admin' ? 'role-admin-active' : ''}`}
            onClick={() => openModal('role')}
            title="Ganti Role Simulasi Demo"
          >
            <svg className="line-icon" id="currentRoleIcon"><use href="#icon-user"></use></svg>
            <span id="currentRoleText">{getRoleLabel()}</span>
            <svg className="line-icon chevron-icon"><use href="#icon-chevron"></use></svg>
          </div>
        </div>
      </div>
    </header>
  );
}

