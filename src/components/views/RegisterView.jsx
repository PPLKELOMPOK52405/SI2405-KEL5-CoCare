'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';

export default function RegisterView() {
  const { switchView, registerUser } = useApp();

  const [selectedRole, setSelectedRole] = useState('Perusahaan');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim() || !email.trim() || !org.trim() || !password.trim()) {
      setErrorMessage('Harap lengkapi semua bidang bertanda bintang (*).');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password minimal terdiri dari 6 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak cocok dengan password yang dimasukkan.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Anda harus menyetujui Ketentuan Layanan & Kebijakan Privasi Co-Care.');
      return;
    }

    setLoading(true);
    const res = await registerUser({
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
      role: selectedRole,
      org: org.trim(),
      phone: phone.trim(),
    });
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.error || 'Pendaftaran gagal. Silakan coba kembali.');
    }
  };

  return (
    <main
      className="view-section active"
      id="view-register"
      style={{
        minHeight: 'calc(100vh - 120px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2.5rem 1.25rem',
        background: 'linear-gradient(180deg, var(--bg-surface) 0%, rgba(240, 246, 243, 0.6) 100%)',
      }}
    >
      <div style={{ maxWidth: '580px', width: '100%' }}>
        {/* Header Title */}
        <div className="text-center mb-4">
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              background: 'var(--color-pale-green)',
              color: 'var(--color-primary-green)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.4rem',
              marginBottom: '0.75rem',
            }}
          >
            <i className="fa-solid fa-user-plus"></i>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.85rem',
              fontWeight: 700,
              color: 'var(--color-charcoal)',
              letterSpacing: '-0.02em',
              marginBottom: '0.25rem',
            }}
          >
            Daftar Akun Baru
          </h1>
          <p className="text-xs text-muted">
            Bergabunglah dalam ekosistem kolaborasi program sosial & keberlanjutan ESG Co-Care
          </p>
        </div>

        {/* Register Card */}
        <div
          className="card"
          style={{
            padding: '2rem',
            borderRadius: 'var(--radius-xl)',
            boxShadow: '0 20px 45px -15px rgba(0, 0, 0, 0.1)',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-card)',
          }}
        >
          {/* Role Selection Tabs */}
          <div className="form-group mb-4">
            <label
              className="form-label"
              style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-charcoal)' }}
            >
              DAFTAR SEBAGAI ENTTAS / ROLE:
            </label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                marginTop: '0.35rem',
              }}
            >
              {/* Role Option 1: Perusahaan */}
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('Perusahaan');
                  setErrorMessage('');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border:
                    selectedRole === 'Perusahaan'
                      ? '2px solid var(--color-primary-green)'
                      : '1px solid var(--border-color)',
                  background:
                    selectedRole === 'Perusahaan'
                      ? 'var(--color-pale-green)'
                      : 'var(--bg-surface)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'var(--transition)',
                }}
              >
                <i
                  className="fa-solid fa-building"
                  style={{
                    fontSize: '1.25rem',
                    color:
                      selectedRole === 'Perusahaan'
                        ? 'var(--color-deep-green)'
                        : 'var(--text-secondary)',
                  }}
                ></i>
                <div>
                  <strong
                    style={{
                      display: 'block',
                      fontSize: '0.86rem',
                      color:
                        selectedRole === 'Perusahaan'
                          ? 'var(--color-deep-green)'
                          : 'var(--color-charcoal)',
                    }}
                  >
                    Perusahaan CSR
                  </strong>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    Penyedia Dana & Sponsor
                  </span>
                </div>
              </button>

              {/* Role Option 2: Mitra */}
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('Mitra');
                  setErrorMessage('');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border:
                    selectedRole === 'Mitra'
                      ? '2px solid var(--color-primary-green)'
                      : '1px solid var(--border-color)',
                  background:
                    selectedRole === 'Mitra'
                      ? 'var(--color-pale-green)'
                      : 'var(--bg-surface)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'var(--transition)',
                }}
              >
                <i
                  className="fa-solid fa-handshake"
                  style={{
                    fontSize: '1.25rem',
                    color:
                      selectedRole === 'Mitra'
                        ? 'var(--color-deep-green)'
                        : 'var(--text-secondary)',
                  }}
                ></i>
                <div>
                  <strong
                    style={{
                      display: 'block',
                      fontSize: '0.86rem',
                      color:
                        selectedRole === 'Mitra'
                          ? 'var(--color-deep-green)'
                          : 'var(--color-charcoal)',
                    }}
                  >
                    Mitra Pelaksana
                  </strong>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    Yayasan / Komunitas Lapangan
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div
              style={{
                padding: '0.75rem 1rem',
                marginBottom: '1.2rem',
                borderRadius: 'var(--radius-md)',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#DC2626',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              <i className="fa-solid fa-circle-exclamation text-base"></i>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form Register */}
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-3">
              {/* Nama PIC */}
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="regName" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Nama Lengkap PIC <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="regName"
                  className="form-input form-input-sm"
                  placeholder="Nama penanggung jawab"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              {/* Email Resmi */}
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="regEmail" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Email Akun Resmi <span className="text-red">*</span>
                </label>
                <input
                  type="email"
                  id="regEmail"
                  className="form-input form-input-sm"
                  placeholder="nama@organisasi.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-3">
              {/* Nama Organisasi / Perusahaan */}
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="regOrg" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  {selectedRole === 'Perusahaan' ? 'Nama Perusahaan CSR' : 'Nama Yayasan / Lembaga'}{' '}
                  <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="regOrg"
                  className="form-input form-input-sm"
                  placeholder={
                    selectedRole === 'Perusahaan'
                      ? 'PT Pertiwi Nusantara Tbk'
                      : 'Yayasan Konservasi Alam'
                  }
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  required
                />
              </div>

              {/* No Kontak / Telepon */}
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="regPhone" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  No. Telepon / WhatsApp <span className="text-xs text-muted font-normal">(Opsional)</span>
                </label>
                <input
                  type="tel"
                  id="regPhone"
                  className="form-input form-input-sm"
                  placeholder="081234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-3">
              {/* Password */}
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="regPassword" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Password <span className="text-red">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="regPassword"
                    className="form-input form-input-sm"
                    placeholder="Min. 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      padding: 0,
                    }}
                  >
                    <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              {/* Konfirmasi Password */}
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="regConfirmPassword" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Konfirmasi Password <span className="text-red">*</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="regConfirmPassword"
                  className="form-input form-input-sm"
                  placeholder="Ulangi password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Checkbox Syarat & Ketentuan */}
            <div className="mb-4 mt-2">
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  lineHeight: 1.4,
                }}
              >
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  style={{ marginTop: '2px', accentColor: 'var(--color-primary-green)' }}
                />
                <span>
                  Saya menyetujui <strong>Ketentuan Layanan</strong> dan{' '}
                  <strong>Kebijakan Privasi</strong> platform Co-Care untuk kerja sama CSR.
                </span>
              </label>
            </div>

            {/* Submit Button */}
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
                  <i className="fa-solid fa-spinner fa-spin"></i> Mendaftarkan Akun...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-user-check"></i> Daftar Sebagai {selectedRole}
                </>
              )}
            </button>
          </form>

          {/* Link ke Halaman Login */}
          <div
            className="mt-4 pt-3 text-center"
            style={{ borderTop: '1px solid var(--border-subtle)', fontSize: '0.82rem' }}
          >
            <span className="text-muted">Sudah memiliki akun terdaftar? </span>
            <Link
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                switchView('login');
              }}
              style={{
                color: 'var(--color-primary-green)',
                fontWeight: 700,
                textDecoration: 'underline',
              }}
            >
              Masuk / Login di sini →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

