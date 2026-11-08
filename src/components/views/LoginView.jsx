'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';

export default function LoginView() {
  const { switchView, loginUser } = useApp();

  const [selectedRole, setSelectedRole] = useState('Perusahaan');
  const [email, setEmail] = useState('bambang@pertiwi.co.id');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const rolePresets = {
    Perusahaan: {
      email: 'bambang@pertiwi.co.id',
      name: 'Bambang Sudiro',
      org: 'PT Pertiwi Nusantara Tbk',
      icon: 'fa-building',
      desc: 'Penyedia Anggaran CSR & Pemantau Progres Program',
      badgeClass: 'badge-green',
    },
    Mitra: {
      email: 'siti@hutanlestari.org',
      name: 'Siti Rahmawati, S.Hut',
      org: 'Yayasan Hutan Lestari',
      icon: 'fa-handshake',
      desc: 'Pengusul Program & Pelaksana Lapangan di Seluruh Indonesia',
      badgeClass: 'badge-sand',
    },
  };

  const handleSelectRole = (r) => {
    setSelectedRole(r);
    setErrorMessage('');
    if (rolePresets[r]) {
      setEmail(rolePresets[r].email);
      setPassword('password123');
    }
  };

  const handleQuickLogin = async (roleKey) => {
    const acc = rolePresets[roleKey];
    if (!acc) return;
    setSelectedRole(roleKey);
    setEmail(acc.email);
    setPassword('password123');
    setLoading(true);
    setErrorMessage('');

    const res = await loginUser({
      email: acc.email,
      password: 'password123',
      role: roleKey,
    });
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Login gagal.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Harap masukkan email dan password akun.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    const res = await loginUser({
      email: email.trim(),
      password: password.trim(),
      role: selectedRole,
    });
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Email atau password yang Anda masukkan salah.');
    }
  };

  return (
    <main className="view-section active" id="view-login" style={{ minHeight: '85vh', padding: '2.5rem 1rem' }}>
      <div className="container-editorial" style={{ maxWidth: '960px', margin: '0 auto' }}>
        {/* Top Back Navigation */}
        <div className="mb-4">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => switchView('landing')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}
          >
            <i className="fa-solid fa-arrow-left"></i> Kembali ke Beranda Publik
          </button>
        </div>

        {/* 2-Column Login Layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1.25fr',
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.1)',
            border: '1px solid var(--border-color)',
          }}
        >
          {/* Left Hero Card / Brand Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, var(--color-deep-green), var(--color-primary-green))',
              color: '#FFF',
              padding: '2.5rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  background: 'rgba(255, 255, 255, 0.15)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  marginBottom: '1.5rem',
                }}
              >
                <i className="fa-solid fa-leaf"></i> Co-Care Platform
              </div>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.02em', color: '#FFF' }}>
                Kolaborasi Nyata untuk Masa Depan Berkelanjutan
              </h2>
              <p style={{ fontSize: '0.88rem', opacity: 0.9, marginTop: '1rem', lineHeight: 1.6 }}>
                Masuk ke ruang kerja digital untuk menghubungkan inisiatif CSR perusahaan dengan program sosial-lingkungan mitra pelaksana di seluruh Indonesia.
              </p>
            </div>

            <div style={{ marginTop: '2rem', borderTop: '1px solid rgba(255, 255, 255, 0.2)', paddingTop: '1.25rem' }}>
              <div className="flex items-center gap-3">
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <i className="fa-solid fa-shield-check text-green"></i>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700 }}>Data Terverifikasi & Aman</p>
                  <p style={{ margin: 0, fontSize: '0.72rem', opacity: 0.8 }}>Sesuai standar transparansi ESG & Kemenkumham</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Login Form */}
          <div style={{ padding: '2.5rem 2.25rem', background: 'var(--bg-card)' }}>
            <div className="mb-4">
              <span className="badge badge-green mb-2" style={{ fontSize: '0.75rem' }}>
                Portal Masuk Akun
              </span>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.2rem 0', letterSpacing: '-0.02em' }}>
                Selamat Datang Kembali
              </h1>
              <p className="text-muted text-xs">
                Pilih jenis akun Anda untuk mengakses dashboard dan ruang kerja kolaborasi
              </p>
            </div>

            {/* Role Switcher: Only Perusahaan & Mitra */}
            <div className="mb-4">
              <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                PILIH JENIS AKUN:
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  background: 'var(--bg-surface)',
                  padding: '0.35rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleSelectRole('Perusahaan')}
                  style={{
                    padding: '0.65rem 0.75rem',
                    border: 'none',
                    borderRadius: 'var(--radius-sm)',
                    background: selectedRole === 'Perusahaan' ? 'var(--color-primary-green)' : 'transparent',
                    color: selectedRole === 'Perusahaan' ? '#FFF' : 'var(--text-secondary)',
                    fontWeight: selectedRole === 'Perusahaan' ? 700 : 500,
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                >
                  <i className="fa-solid fa-building"></i>
                  <span>Perusahaan (CSR)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectRole('Mitra')}
                  style={{
                    padding: '0.65rem 0.75rem',
                    border: 'none',
                    borderRadius: 'var(--radius-sm)',
                    background: selectedRole === 'Mitra' ? 'var(--color-primary-green)' : 'transparent',
                    color: selectedRole === 'Mitra' ? '#FFF' : 'var(--text-secondary)',
                    fontWeight: selectedRole === 'Mitra' ? 700 : 500,
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                >
                  <i className="fa-solid fa-handshake"></i>
                  <span>Mitra Pelaksana</span>
                </button>
              </div>
            </div>

            {/* Quick 1-Click Demo Login Box */}
            <div
              style={{
                background: 'var(--color-pale-green)',
                border: '1px solid var(--color-soft-green)',
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div>
                <span className="badge badge-green text-xs" style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem' }}>
                  Akun Demo: {rolePresets[selectedRole]?.name}
                </span>
                <p className="text-xs text-muted" style={{ margin: '3px 0 0 0', fontSize: '0.74rem' }}>
                  {rolePresets[selectedRole]?.org}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={loading}
                onClick={() => handleQuickLogin(selectedRole)}
                style={{
                  fontSize: '0.78rem',
                  padding: '0.45rem 0.75rem',
                  background: 'var(--color-deep-green)',
                  color: '#FFF',
                  whiteSpace: 'nowrap',
                }}
              >
                <i className="fa-solid fa-bolt"></i> Login Cepat
              </button>
            </div>

            {/* Error Message */}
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

            {/* Form Fields */}
            <form onSubmit={handleSubmit}>
              <div className="form-group mb-3">
                <label className="form-label" htmlFor="loginEmailInput" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Email Akun Terdaftar <span className="text-red">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    id="loginEmailInput"
                    className="form-input"
                    style={{ paddingLeft: '2.4rem', fontSize: '0.875rem' }}
                    placeholder={selectedRole === 'Perusahaan' ? 'bambang@pertiwi.co.id' : 'siti@hutanlestari.org'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <i
                    className="fa-regular fa-envelope"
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
                  <label className="form-label mb-0" htmlFor="loginPasswordInput" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    Password <span className="text-red">*</span>
                  </label>
                  <span className="text-xs text-muted" style={{ fontSize: '0.72rem' }}>
                    Demo: <code>password123</code>
                  </span>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="loginPasswordInput"
                    className="form-input"
                    style={{ paddingLeft: '2.4rem', paddingRight: '2.4rem', fontSize: '0.875rem' }}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <i
                    className="fa-solid fa-key"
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
                className="btn btn-primary w-full"
                disabled={loading}
                style={{
                  padding: '0.8rem 1rem',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Memverifikasi...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-arrow-right-to-bracket"></i> Masuk Sebagai {selectedRole}
                  </>
                )}
              </button>
            </form>

              {/* Link Daftar Akun Baru */}
              <div
                className="mt-3 pt-3 text-center"
                style={{ borderTop: '1px solid var(--border-subtle)', fontSize: '0.82rem' }}
              >
                <span className="text-muted">Belum memiliki akun Co-Care? </span>
                <Link
                  href="/register"
                  onClick={(e) => {
                    e.preventDefault();
                    switchView('register');
                  }}
                  style={{
                    color: 'var(--color-primary-green)',
                    fontWeight: 700,
                    textDecoration: 'underline',
                  }}
                >
                  Daftar Akun Baru di sini →
                </Link>
              </div>

              {/* Separate Super Admin Link */}
              <div
                className="mt-2 text-center"
                style={{ fontSize: '0.78rem' }}
              >
                <span className="text-muted">Akses tata kelola platform? </span>
                <button
                  type="button"
                  onClick={() => switchView('login-admin')}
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
                  <i className="fa-solid fa-user-shield"></i> Masuk sebagai Super Admin →
                </button>
              </div>
          </div>
        </div>
      </div>
    </main>
  );
}

