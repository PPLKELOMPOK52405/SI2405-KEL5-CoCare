'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function LoginModal() {
  const { activeModal, closeModal, loginUser, showToast } = useApp();

  const [selectedRole, setSelectedRole] = useState('Perusahaan');
  const [email, setEmail] = useState('bambang@pertiwi.co.id');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [demoAccounts, setDemoAccounts] = useState([]);
  const isOpen = activeModal === 'login' || activeModal?.type === 'login';

  useEffect(() => {
    if (isOpen) {
      setErrorMessage('');
      setLoading(false);
      // Fetch demo accounts
      fetch('/api/auth/demo-accounts')
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) setDemoAccounts(data);
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const rolePresets = {
    Perusahaan: {
      email: 'bambang@pertiwi.co.id',
      name: 'Bambang Sudiro',
      org: 'PT Pertiwi Nusantara Tbk',
      icon: 'fa-building',
      desc: 'Penyedia Anggaran CSR & Pemantau Progres',
    },
    Mitra: {
      email: 'siti@hutanlestari.org',
      name: 'Siti Rahmawati, S.Hut',
      org: 'Yayasan Hutan Lestari',
      icon: 'fa-handshake',
      desc: 'Pengusul Program & Pelaksana Lapangan',
    },
    Admin: {
      email: 'admin@cocare.id',
      name: 'Super Admin Co-Care',
      org: 'Co-Care Governance',
      icon: 'fa-shield-halved',
      desc: 'Verifikator Dokumen, Moderasi & Audit Trail',
    },
    Pengunjung: {
      email: 'pengunjung@demo.id',
      name: 'Rizky Ramadhan',
      org: 'Masyarakat Umum',
      icon: 'fa-user',
      desc: 'Eksplorasi Publik & Akses Katalog Bebas',
    },
  };

  const handleSelectRoleTab = (roleKey) => {
    setSelectedRole(roleKey);
    setErrorMessage('');
    if (rolePresets[roleKey]) {
      setEmail(rolePresets[roleKey].email);
      setPassword('password123');
    }
  };

  const handleQuickLogin = async (acc) => {
    setSelectedRole(acc.role);
    setEmail(acc.email);
    setPassword(acc.password || 'password123');
    setLoading(true);
    setErrorMessage('');

    const res = await loginUser({
      email: acc.email,
      password: acc.password || 'password123',
      role: acc.role,
    });
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Login gagal.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Harap isi email dan password.');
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
      setErrorMessage(res.error || 'Email atau password salah.');
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="loginModal"
      onClick={(e) => {
        if (e.target.id === 'loginModal') closeModal();
      }}
      style={{ overflow: 'hidden' }}
    >
      <div
        className="modal-dialog"
        style={{
          maxWidth: '560px',
          width: 'min(560px, 94vw)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          background: 'var(--bg-card)',
        }}
      >
        {/* Modal Header */}
        <div
          className="modal-header"
          style={{
            padding: '1.25rem 1.6rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-surface)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'var(--color-pale-green)',
                color: 'var(--color-primary-green)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.1rem',
              }}
            >
              <i className="fa-solid fa-lock"></i>
            </div>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                Masuk ke Platform Co-Care
              </h3>
              <p className="text-xs text-muted" style={{ margin: 0, marginTop: '2px' }}>
                Pilih role pengguna untuk masuk dan mengakses workspace kerja sama
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={closeModal}
            aria-label="Tutup"
            style={{ fontSize: '1.5rem', lineHeight: 1 }}
          >
            &times;
          </button>
        </div>

        <div className="modal-body" style={{ padding: '1.4rem 1.6rem', overflowY: 'auto', maxHeight: 'calc(85vh - 120px)' }}>
          {/* Role Selector Segmented Tabs */}
          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              PILIH ROLE AKSES:
            </label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.4rem',
                background: 'var(--bg-surface)',
                padding: '0.3rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
              }}
            >
              {Object.keys(rolePresets).map((r) => {
                const isActive = selectedRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleSelectRoleTab(r)}
                    style={{
                      padding: '0.55rem 0.4rem',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      background: isActive ? 'var(--color-primary-green)' : 'transparent',
                      color: isActive ? '#FFF' : 'var(--text-secondary)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.78rem',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.25rem',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                    }}
                  >
                    <i className={`fa-solid ${rolePresets[r].icon}`} style={{ fontSize: '0.9rem' }}></i>
                    <span>{r}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick 1-Click Demo Login Banner */}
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
            <div style={{ flex: 1 }}>
              <div className="flex items-center gap-2">
                <span className="badge badge-green text-xs" style={{ padding: '0.15rem 0.5rem' }}>
                  Demo Akun {selectedRole}
                </span>
                <span className="text-xs font-bold" style={{ color: 'var(--color-deep-green)' }}>
                  {rolePresets[selectedRole]?.name}
                </span>
              </div>
              <p className="text-xs text-muted mt-1" style={{ fontSize: '0.73rem', margin: '3px 0 0 0' }}>
                {rolePresets[selectedRole]?.org} — {rolePresets[selectedRole]?.desc}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={loading}
              onClick={() =>
                handleQuickLogin({
                  role: selectedRole,
                  email: rolePresets[selectedRole].email,
                  password: 'password123',
                })
              }
              style={{
                fontSize: '0.78rem',
                padding: '0.45rem 0.75rem',
                whiteSpace: 'nowrap',
                background: 'var(--color-deep-green)',
                color: '#FFF',
              }}
            >
              <i className="fa-solid fa-bolt"></i> Login Cepat
            </button>
          </div>

          {/* Error Message Box */}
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

          {/* Manual Login Form */}
          <form onSubmit={handleSubmit}>
            <div className="form-group mb-3">
              <label className="form-label" htmlFor="loginEmail" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Email Akun Terdaftar <span className="text-red">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  id="loginEmail"
                  className="form-input"
                  style={{ paddingLeft: '2.4rem', fontSize: '0.875rem' }}
                  placeholder="contoh: user@pertiwi.co.id"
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
                <label className="form-label mb-0" htmlFor="loginPassword" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Password <span className="text-red">*</span>
                </label>
                <span className="text-xs text-muted" style={{ fontSize: '0.72rem' }}>
                  Default demo: <code>password123</code>
                </span>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="loginPassword"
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
                padding: '0.75rem 1rem',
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
                  <i className="fa-solid fa-spinner fa-spin"></i> Memverifikasi Kredensial...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-arrow-right-to-bracket"></i> Masuk Sebagai {selectedRole}
                </>
              )}
            </button>
          </form>

          {/* Quick Selector of Registered Demo Directory */}
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <span className="text-xs text-muted font-bold" style={{ display: 'block', marginBottom: '0.5rem' }}>
              DAFTAR AKUN TERSEDIA (DIREKTORI CO-CARE):
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              {demoAccounts.map((acc, idx) => (
                <div
                  key={idx}
                  onClick={() => handleQuickLogin(acc)}
                  style={{
                    padding: '0.5rem 0.65rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--color-primary-green)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className={`badge ${acc.role === 'Admin' ? 'badge-sand' : 'badge-green'}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                      {acc.role}
                    </span>
                    <strong style={{ fontSize: '0.75rem', color: 'var(--color-charcoal)' }}>{acc.name}</strong>
                  </div>
                  <span className="text-xs text-muted" style={{ fontSize: '0.68rem', display: 'block', marginTop: '2px' }}>
                    {acc.email}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className="modal-footer"
          style={{
            padding: '0.85rem 1.6rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-surface)',
          }}
        >
          <span className="text-xs text-muted" style={{ fontSize: '0.73rem' }}>
            Belum punya akun? <strong style={{ color: 'var(--color-primary-green)' }}>Daftarkan Mitra Baru</strong>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

