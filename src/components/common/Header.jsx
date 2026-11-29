'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';

export default function Header() {
  const {
    currentRole,
    currentView,
    switchView,
    savedProgramIds,
    currentUser,
    logoutUser,
    setAdminTab,
  } = useApp();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getRoleLabel = () => {
    switch (currentRole) {
      case 'Perusahaan':
        return 'Perusahaan (PT Pertiwi)';
      case 'Mitra':
        return 'Mitra (Yayasan Hutan)';
      case 'Admin':
        return 'Super Admin Platform';
      default:
        return 'Pengunjung';
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="site-header" id="siteHeader">
      <div className="header-inner">
        {/* Brand Logo */}
        <Link href="/" className="brand-area" onClick={(e) => { e.preventDefault(); switchView('landing'); }}>
          <div className="brand-logo-icon">
            <svg className="line-icon">
              <use href="#icon-leaf"></use>
            </svg>
          </div>
          <div className="brand-text">
            Co-<strong>Care</strong>
            <span>CSR Collaboration Platform</span>
          </div>
        </Link>

        {/* Structured Navigation Hub */}
        <nav className="main-nav-hub" id="mainNavHub">
          {!currentUser && (
            <div className="nav-cluster">
              <Link
                href="/"
                className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); switchView('landing'); }}
              >
                Beranda
              </Link>
              <Link
                href="/explore"
                className={`nav-link ${currentView === 'explore' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); switchView('explore'); }}
              >
                Jelajahi program
              </Link>
              <Link
                href="/mitra"
                className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); switchView('mitra'); }}
              >
                Mitra pelaksana
              </Link>
            </div>
          )}

          {currentUser?.role === 'Perusahaan' && (
            <>
              <div className="nav-cluster">
                <Link
                  href="/"
                  className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('landing'); }}
                >
                  Beranda
                </Link>
                <Link
                  href="/explore"
                  className={`nav-link ${currentView === 'explore' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('explore'); }}
                >
                  Jelajahi Program
                </Link>
                <Link
                  href="/mitra"
                  className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('mitra'); }}
                >
                  Mitra CSR
                </Link>
              </div>
              <div className="nav-cluster">
                <Link
                  href="/saved"
                  className={`nav-link ${currentView === 'saved' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('saved'); }}
                >
                  Shortlist
                  <span className="badge-counter" id="savedNavBadge">
                    {savedProgramIds.length}
                  </span>
                </Link>
                <Link
                  href="/workspace"
                  className={`nav-link ${currentView === 'workspace' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('workspace'); }}
                >
                  <i className="fa-solid fa-handshake"></i> Ruang Kolaborasi
                </Link>
              </div>
              <div className="nav-cluster">
                <Link
                  href="/dashboard"
                  className={`nav-link ${currentView === 'dash-company' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('dash-company'); }}
                >
                  <i className="fa-solid fa-chart-pie"></i> Dashboard Saya
                </Link>
                <Link
                  href="/reports"
                  className={`nav-link ${currentView === 'reports' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('reports'); }}
                >
                  <i className="fa-solid fa-shield-heart"></i> Laporan Saya
                </Link>
              </div>
            </>
          )}

          {currentUser?.role === 'Mitra' && (
            <>
              <div className="nav-cluster">
                <Link
                  href="/"
                  className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('landing'); }}
                >
                  Beranda
                </Link>
                <Link
                  href="/mitra"
                  className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('mitra'); }}
                >
                  <i className="fa-solid fa-id-card"></i> Profil & Direktori
                </Link>
                <Link
                  href="/partner-profile"
                  className={`nav-link ${currentView === 'partner-profile' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('partner-profile'); }}
                >
                  <i className="fa-solid fa-building-user"></i> Profil Mitra
                </Link>
              </div>
              <div className="nav-cluster">
                <Link
                  href="/workspace"
                  className={`nav-link ${currentView === 'workspace' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('workspace'); }}
                >
                  <i className="fa-solid fa-handshake"></i> Ruang Kolaborasi
                </Link>
                <Link
                  href="/reports"
                  className={`nav-link ${currentView === 'reports' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('reports'); }}
                >
                  <i className="fa-solid fa-shield-heart"></i> Laporan Saya
                </Link>
              </div>
            </>
          )}

          {currentUser?.role === 'Admin' && (
            <>
              <div className="nav-cluster">
                <Link
                  href="/"
                  className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('landing'); }}
                >
                  Beranda
                </Link>
              </div>
              <div className="nav-cluster">
                <Link
                  href="/admin"
                  className={`nav-link ${currentView === 'dash-admin' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('dash-admin'); }}
                >
                  <i className="fa-solid fa-user-shield"></i> Portal Admin
                </Link>
                <Link
                  href="/partner-profile"
                  className={`nav-link ${currentView === 'partner-profile' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('partner-profile'); }}
                >
                  <i className="fa-solid fa-file-circle-check"></i> Verifikasi Mitra & Legalitas
                </Link>
              </div>
            </>
          )}
        </nav>

        {/* Navigation Actions */}
        <div className="nav-actions flex items-center gap-2">
          {/* User Account / Login Button */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              <div className="relative" ref={dropdownRef} style={{ position: 'relative' }}>
                <div
                  className="account-trigger"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.35rem 0.7rem',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                  title="Akun Saya"
                  role="button"
                  tabIndex={0}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background:
                        currentUser.role === 'Admin'
                          ? '#FEE2E2'
                          : currentUser.role === 'Perusahaan'
                          ? 'var(--color-pale-green)'
                          : '#FEF3C7',
                      color:
                        currentUser.role === 'Admin'
                          ? '#DC2626'
                          : currentUser.role === 'Perusahaan'
                          ? 'var(--color-deep-green)'
                          : '#B45309',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {getInitials(currentUser.name)}
                  </div>
                  <div className="account-trigger-copy" style={{ textAlign: 'left', lineHeight: 1.1 }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: 'var(--color-charcoal)',
                        maxWidth: '120px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {currentUser.name}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.65rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {getRoleLabel()}
                    </span>
                  </div>
                  <i
                    className="fa-solid fa-chevron-down text-xs text-muted"
                    style={{ fontSize: '0.65rem', marginLeft: '2px' }}
                  ></i>
                </div>

                {/* Profile Dropdown Menu */}
                {isDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 8px)',
                      width: '240px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                      zIndex: 100,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        padding: '0.85rem 1rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        background: 'var(--bg-surface)',
                      }}
                    >
                      <p
                        style={{
                          margin: 0,
                          fontWeight: 800,
                          fontSize: '0.85rem',
                          color: 'var(--color-charcoal)',
                        }}
                      >
                        {currentUser.name}
                      </p>
                      <p style={{ margin: '2px 0 0 0', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        {currentUser.email}
                      </p>
                      <div style={{ marginTop: '0.35rem' }}>
                        <span
                          className={`badge ${
                            currentUser.role === 'Admin'
                              ? 'badge-sand'
                              : 'badge-green'
                          }`}
                          style={{ fontSize: '0.65rem', padding: '0.1rem 0.45rem' }}
                        >
                          {currentUser.role} — {currentUser.org || 'Pengguna'}
                        </span>
                      </div>
                    </div>

                    <div style={{ padding: '0.4rem 0' }}>
                      {['Perusahaan', 'Mitra'].includes(currentUser.role) && (
                        <button
                          type="button"
                          className="account-menu-action"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            switchView('reports');
                          }}
                        >
                          <i className="fa-solid fa-shield-heart"></i>
                          <span>Laporan Penyalahgunaan Saya</span>
                        </button>
                      )}

                      {currentUser.role === 'Admin' && (
                        <button
                          type="button"
                          className="account-menu-action"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            setAdminTab('adm-moderasi');
                            switchView('dash-admin');
                          }}
                        >
                          <i className="fa-solid fa-scale-balanced"></i>
                          <span>Moderasi &amp; Laporan</span>
                        </button>
                      )}

                      <button
                        type="button"
                        className="account-menu-action"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          logoutUser('login');
                        }}
                        style={{
                          borderTop: '1px solid var(--border-subtle)',
                        }}
                      >
                        <i className="fa-solid fa-users-gear text-muted" style={{ width: '16px' }}></i>
                        <span>Keluar & Ganti Role Akun</span>
                      </button>

                      <button
                        type="button"
                        className="account-menu-action account-menu-action-danger"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          logoutUser('landing');
                        }}
                        style={{
                          borderTop: '1px solid var(--border-subtle)',
                          marginTop: '0.2rem',
                        }}
                      >
                        <i className="fa-solid fa-arrow-right-from-bracket" style={{ width: '16px' }}></i>
                        <span>Keluar (Logout)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm header-logout-button"
                onClick={() => logoutUser('landing')}
                title="Keluar dari akun role saat ini"
                style={{
                  fontSize: '0.78rem',
                  padding: '0.4rem 0.75rem',
                  color: '#DC2626',
                  borderColor: '#FECACA',
                  background: '#FEF2F2',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontWeight: 700,
                }}
              >
                <i className="fa-solid fa-arrow-right-from-bracket text-xs"></i>
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => switchView('login')}
              style={{
                fontSize: '0.82rem',
                padding: '0.45rem 0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 700,
              }}
            >
              <i className="fa-solid fa-arrow-right-to-bracket text-xs"></i>
              <span>Masuk / Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
