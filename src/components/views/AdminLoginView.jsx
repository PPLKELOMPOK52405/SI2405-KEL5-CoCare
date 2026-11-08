'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function AdminLoginView() {
  const { switchView, loginUser } = useApp();

  const [email, setEmail] = useState('admin@cocare.id');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleQuickLogin = async () => {
    setEmail('admin@cocare.id');
    setPassword('password123');
    setLoading(true);
    setErrorMessage('');

    const res = await loginUser({
      email: 'admin@cocare.id',
      password: 'password123',
      role: 'Admin',
    });
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Login Admin gagal.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Harap masukkan email dan password administrator.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    const res = await loginUser({
      email: email.trim(),
      password: password.trim(),
      role: 'Admin',
    });
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Email atau password Super Admin salah.');
    }
  };

  return (
    <main
      className="view-section active"
      id="view-login-admin"
      style={{
        minHeight: '85vh',
        padding: '2.5rem 1rem',
        background: 'var(--bg-surface)',
      }}
    >
      <div className="container-editorial" style={{ maxWidth: '520px', margin: '0 auto' }}>
        {/* Navigation Back */}
        <div className="mb-4 flex justify-between items-center">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => switchView('login')}
            style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <i className="fa-solid fa-arrow-left"></i> Kembali ke Login Pengguna
          </button>
          <button
            type="button"
            className="text-xs text-muted"
            onClick={() => switchView('landing')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
          >
            Beranda Publik
          </button>
        </div>

        {/* Admin Card */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
            border: '2px solid #E2E8F0',
          }}
        >
          {/* Header Admin Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #1E293B, #0F172A)',
              color: '#FFF',
              padding: '2rem 1.8rem',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.2)',
                color: '#EF4444',
                fontSize: '1.5rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                border: '1px solid rgba(239, 68, 68, 0.4)',
              }}
            >
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div className="flex justify-center mb-2">
              <span
                style={{
                  background: 'rgba(239, 68, 68, 0.25)',
                  color: '#FCA5A5',
                  padding: '0.2rem 0.65rem',
                  borderRadius: '9999px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                Akses Terbatas • Super Admin
              </span>
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFF', margin: '0.3rem 0' }}>
              Portal Super Admin Co-Care
            </h1>
            <p style={{ fontSize: '0.8rem', opacity: 0.8, margin: 0, lineHeight: 1.5 }}>
              Otoritas verifikasi legalitas mitra, audit log, kepatuhan PDP, dan moderasi platform
            </p>
          </div>

          <div style={{ padding: '2rem 1.8rem' }}>
            {/* Quick 1-Click Demo Login for Admin */}
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem 1rem',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div>
                <span className="badge badge-sand text-xs" style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem', background: '#FEE2E2', color: '#991B1B' }}>
                  Akun Demo: Super Admin
                </span>
                <p className="text-xs text-muted" style={{ margin: '3px 0 0 0', fontSize: '0.74rem' }}>
                  admin@cocare.id • Hak Akses Penuh
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                disabled={loading}
                onClick={handleQuickLogin}
                style={{
                  fontSize: '0.78rem',
                  padding: '0.45rem 0.75rem',
                  background: '#DC2626',
                  color: '#FFF',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                <i className="fa-solid fa-bolt"></i> Login Cepat Admin
              </button>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FCA5A5',
                  color: '#B91C1C',
                  padding: '0.65rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation"></i>
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Admin Form */}
            <form onSubmit={handleSubmit}>
              <div className="form-group mb-3">
                <label className="form-label" htmlFor="adminEmail" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Email Administrator <span className="text-red">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    id="adminEmail"
                    className="form-input"
                    style={{ paddingLeft: '2.4rem', fontSize: '0.875rem' }}
                    placeholder="admin@cocare.id"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <i
                    className="fa-solid fa-user-shield"
                    style={{
                      position: 'absolute',
                      left: '0.9rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-secondary)',
                    }}
                  ></i>
                </div>
              </div>

              <div className="form-group mb-4">
                <div className="flex justify-between items-center mb-1">
                  <label className="form-label mb-0" htmlFor="adminPassword" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    Password Master <span className="text-red">*</span>
                  </label>
                  <span className="text-xs text-muted" style={{ fontSize: '0.72rem' }}>
                    Demo: <code>password123</code>
                  </span>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="adminPassword"
                    className="form-input"
                    style={{ paddingLeft: '2.4rem', paddingRight: '2.4rem', fontSize: '0.875rem' }}
                    placeholder="Masukkan password admin"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <i
                    className="fa-solid fa-lock"
                    style={{
                      position: 'absolute',
                      left: '0.9rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-secondary)',
                    }}
                  ></i>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                    }}
                    title={showPassword ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn w-full"
                disabled={loading}
                style={{
                  background: '#0F172A',
                  color: '#FFF',
                  padding: '0.8rem 1rem',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Memverifikasi Hak Akses...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-right-to-bracket"></i> Masuk Sebagai Super Admin
                  </>
                )}
              </button>
            </form>

            <div
              className="mt-4 pt-3 text-center"
              style={{ borderTop: '1px solid var(--border-subtle)', fontSize: '0.75rem' }}
            >
              <span className="text-muted">
                Bukan Super Administrator?{' '}
                <button
                  type="button"
                  onClick={() => switchView('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-primary-green)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  Kembali ke Login Perusahaan & Mitra
                </button>
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

