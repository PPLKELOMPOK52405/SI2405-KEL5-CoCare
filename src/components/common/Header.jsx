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
    const orgLabel = currentUser?.org?.trim();
    switch (currentRole) {
      case 'Perusahaan':
        return orgLabel ? `Perusahaan (${orgLabel})` : 'Perusahaan';
      case 'Mitra':
        return orgLabel ? `Mitra (${orgLabel})` : 'Mitra';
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
                  href="/explore"
                  className={`nav-link ${currentView === 'explore' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('explore'); }}
                >
                  <i className="fa-solid fa-compass"></i> Katalog Program
                </Link>
                <Link
                  href="/mitra"
                  className={`nav-link ${currentView === 'mitra' ? 'active' : ''}`}
                  onClick={(e) => { e.preventDefault(); switchView('mitra'); }}
                >
                  <i className="fa-solid fa-id-card"></i> Profil &amp; Direktori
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
                  <div className="account-trigger-copy" style={{ textAlign: 'left', lineHeight: 1.15 }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: 'var(--color-charcoal)',
                        maxWidth: '140px',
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
                        fontSize: '0.66rem',
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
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
                  <div className="account-menu" role="menu">
                    <div className="account-menu-head">
                      <span
                        className="account-menu-avatar"
                        style={{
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
                        }}
                      >
                        {getInitials(currentUser.name)}
                      </span>
                      <div className="account-menu-identity">
                        <strong>{currentUser.name}</strong>
                        <span>{currentUser.email}</span>
                        <span
                          className={`badge ${
                            currentUser.role === 'Admin'
                              ? 'badge-sand'
                              : 'badge-green'
                          }`}
                        >
                          {currentUser.role} — {currentUser.org || 'Pengguna'}
                        </span>
                      </div>
                    </div>

                    <div className="account-menu-body">
                      <p className="account-menu-eyebrow">Ringkasan akun</p>
                      <div className="account-menu-stats">
                        <div className="account-menu-stat">
                          <strong>{savedProgramIds.length}</strong>
                          <span>Program tersimpan</span>
                        </div>
                        <div className="account-menu-stat">
                          <strong>{currentUser.status || 'Aktif'}</strong>
                          <span>Status akun</span>
                        </div>
                      </div>

                      <p className="account-menu-eyebrow">Pintasan</p>
                      <div className="account-menu-list">
                        {currentUser.role === 'Perusahaan' && (
                          <>
                            <button
                              type="button"
                              className="account-menu-action"
                              role="menuitem"
                              onClick={() => {
                                setIsDropdownOpen(false);
                                switchView('saved');
                              }}
                            >
                              <i className="fa-solid fa-bookmark"></i>
                              <span>Shortlist Saya</span>
                            </button>
                            <button
                              type="button"
                              className="account-menu-action"
                              role="menuitem"
                              onClick={() => {
                                setIsDropdownOpen(false);
                                switchView('profile-csr');
                              }}
                            >
                              <i className="fa-solid fa-address-card"></i>
                              <span>Profil CSR</span>
                            </button>
                          </>
                        )}

                        {currentUser.role === 'Mitra' && (
                          <button
                            type="button"
                            className="account-menu-action"
                            role="menuitem"
                            onClick={() => {
                              setIsDropdownOpen(false);
                              switchView('partner-profile');
                            }}
                          >
                            <i className="fa-solid fa-building-user"></i>
                            <span>Profil Mitra</span>
                          </button>
                        )}

                        {['Perusahaan', 'Mitra'].includes(currentUser.role) && (
                          <button
                            type="button"
                            className="account-menu-action"
                            role="menuitem"
                            onClick={() => {
                              setIsDropdownOpen(false);
                              switchView('workspace');
                            }}
                          >
                            <i className="fa-solid fa-diagram-project"></i>
                            <span>Ruang Kolaborasi</span>
                          </button>
                        )}

                        {currentUser.role === 'Admin' && (
                          <>
                            <button
                              type="button"
                              className="account-menu-action"
                              role="menuitem"
                              onClick={() => {
                                setIsDropdownOpen(false);
                                switchView('dash-admin');
                              }}
                            >
                              <i className="fa-solid fa-user-shield"></i>
                              <span>Portal Admin</span>
                            </button>
                            <button
                              type="button"
                              className="account-menu-action"
                              role="menuitem"
                              onClick={() => {
                                setIsDropdownOpen(false);
                                switchView('partner-profile');
                              }}
                            >
                              <i className="fa-solid fa-file-circle-check"></i>
                              <span>Verifikasi Mitra</span>
                            </button>
                          </>
                        )}

                        {['Perusahaan', 'Mitra'].includes(currentUser.role) && (
                          <button
                            type="button"
                            className="account-menu-action"
                            role="menuitem"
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
                            role="menuitem"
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
                      </div>

                      <div className="account-menu-divider" aria-hidden="true"></div>

                      <div className="account-menu-list">
                        <button
                          type="button"
                          className="account-menu-action"
                          role="menuitem"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            logoutUser('login');
                          }}
                        >
                          <i className="fa-solid fa-users-gear"></i>
                          <span>Keluar & Ganti Role Akun</span>
                        </button>

                        <button
                          type="button"
                          className="account-menu-action account-menu-action-danger"
                          role="menuitem"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            logoutUser('landing');
                          }}
                        >
                          <i className="fa-solid fa-arrow-right-from-bracket"></i>
                          <span>Keluar (Logout)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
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
