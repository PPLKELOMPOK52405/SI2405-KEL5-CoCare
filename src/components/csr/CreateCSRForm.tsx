'use client';

/**
 * PBI-03 — CreateCSRForm (Create + Edit)
 *
 * Mode dideteksi dari URL search param:
 *   /profile-csr          → mode "create" (POST ke API)
 *   /profile-csr?mode=edit → mode "edit"   (PUT ke API, pre-fill data)
 *
 * Styling 100% CSS Variables Co-Care Design System.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DeleteCSRConfirmDialog from './DeleteCSRConfirmDialog';
import type { CSRProfile } from './CSRProfileCard';

// ─── Types ─────────────────────────────────────────────────────────────────
type FormData = {
  fokusCSR: string;
  temaSDGs: string;
  rentangAnggaran: string;
  wilayahPrioritas: string;
};

type SubmitStatus = 'idle' | 'loading' | 'success' | 'error';
type PageMode     = 'create' | 'edit';

// ─── Konstanta ──────────────────────────────────────────────────────────────
const SDG_OPTIONS = [
  { value: '',   label: '-- Pilih Target SDGs Utama --' },
  { value: '4',  label: 'SDG 4 — Pendidikan Bermutu' },
  { value: '8',  label: 'SDG 8 — Pekerjaan Layak & Pertumbuhan Ekonomi' },
  { value: '13', label: 'SDG 13 — Penanganan Perubahan Iklim' },
];

const EMPTY_FORM: FormData = {
  fokusCSR: '', temaSDGs: '', rentangAnggaran: '', wilayahPrioritas: '',
};

// ─── Shared styles ─────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius-md)',
  padding: '0.85rem 1rem',
  fontSize: '0.92rem',
  color: 'var(--text-primary)',
  outline: 'none',
  transition: 'border-color 0.18s, box-shadow 0.18s, background-color 0.18s',
  fontFamily: 'var(--font-main)',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 600,
  color: 'var(--text-primary)',
  marginBottom: '0.45rem',
  letterSpacing: '-0.01em',
};

const requiredMark = (
  <span style={{ color: 'var(--accent-red)', marginLeft: '0.2rem' }}>*</span>
);

// ─── Komponen utama ────────────────────────────────────────────────────────
export default function CreateCSRForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const mode: PageMode = searchParams.get('mode') === 'edit' ? 'edit' : 'create';

  const [formData,     setFormData]     = useState<FormData>(EMPTY_FORM);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(mode === 'edit');
  const [dataLoadError, setDataLoadError] = useState('');
  const [profileForDelete, setProfileForDelete] = useState<CSRProfile | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  // ── Saat mode edit: load data yang sudah ada untuk pre-fill ──────────────
  const fetchExisting = useCallback(async () => {
    setIsLoadingData(true);
    setDataLoadError('');
    try {
      const res = await fetch('/api/csr-profile', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message ?? 'Gagal memuat data profil.');
      }
      if (json.data) {
        setFormData({
          fokusCSR: json.data.fokusCSR ?? '',
          temaSDGs: json.data.temaSDGs ?? '',
          rentangAnggaran: json.data.rentangAnggaran ?? '',
          wilayahPrioritas: json.data.wilayahPrioritas ?? '',
        });
        setProfileForDelete(json.data);
      } else {
        router.replace('/profile-csr');
      }
    } catch (error) {
      setDataLoadError(error instanceof Error
        ? error.message
        : 'Gagal memuat data profil. Silakan kembali dan coba lagi.');
    } finally {
      setIsLoadingData(false);
    }
  }, [router]);

  useEffect(() => {
    if (mode === 'edit') void fetchExisting();
  }, [mode, fetchExisting]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (submitStatus !== 'idle') {
      setSubmitStatus('idle');
      setStatusMessage('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { fokusCSR, temaSDGs, rentangAnggaran, wilayahPrioritas } = formData;
    if (!fokusCSR.trim() || !temaSDGs || !rentangAnggaran.trim() || !wilayahPrioritas.trim()) {
      setSubmitStatus('error');
      setStatusMessage('Semua kolom wajib diisi sebelum menyimpan.');
      return;
    }

    setSubmitStatus('loading');
    setStatusMessage('');

    const method   = mode === 'edit' ? 'PUT' : 'POST';
    const endpoint = '/api/csr-profile';

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        const successMsg = mode === 'edit'
          ? (result.message ?? 'Profil CSR berhasil diperbarui.')
          : (result.message ?? 'Profil CSR berhasil disimpan.');

        setSubmitStatus('success');
        setStatusMessage(successMsg);
        setTimeout(() => router.push('/dashboard'), 1600);
      } else {
        // Tangani 409 (profil sudah ada di mode create) → redirect ke edit
        if (response.status === 409 && mode === 'create') {
          setSubmitStatus('error');
          setStatusMessage('Profil CSR sudah ada. Halaman akan beralih ke mode Edit...');
          setTimeout(() => router.push('/profile-csr?mode=edit'), 1800);
          return;
        }
        setSubmitStatus('error');
        setStatusMessage(result.message ?? 'Gagal menyimpan. Coba lagi.');
      }
    } catch {
      setSubmitStatus('error');
      setStatusMessage('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    }
  };

  // ── Derived ──────────────────────────────────────────────────────────────
  const getFocusStyle = (field: string): React.CSSProperties =>
    focusedField === field
    ? { borderColor: 'var(--color-primary-green)', boxShadow: 'var(--shadow-card)', backgroundColor: 'var(--bg-card)' }
      : {};

  const isSubmitting = submitStatus === 'loading';
  const isDisabled   = isSubmitting || submitStatus === 'success' || isLoadingData;

  const headerTitle = mode === 'edit' ? 'Edit Prioritas CSR' : 'Prioritas CSR Perusahaan';
  const headerKicker = mode === 'edit' ? 'Perbarui Profil — PBI-03' : 'Pengaturan Profil — PBI-03';
  const submitLabel = isSubmitting
    ? (mode === 'edit' ? 'Memperbarui...' : 'Menyimpan...')
    : submitStatus === 'success'
    ? 'Tersimpan — Kembali ke Dashboard...'
    : (mode === 'edit' ? 'Perbarui Profil CSR' : 'Simpan Preferensi CSR');

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{
      backgroundColor: 'var(--bg-primary)',
      minHeight: '100vh',
      padding: '3.5rem 1.5rem',
      fontFamily: 'var(--font-main)',
    }}>
      <div style={{
        maxWidth: '720px',
        margin: '0 auto',
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-xl)',
        padding: '2.75rem',
        boxShadow: 'var(--shadow-subtle)',
        border: '1px solid var(--border-color)',
      }}>

        {/* ── Mode badge ── */}
        {mode === 'edit' && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            backgroundColor: 'var(--color-soft-green)',
            color: 'var(--color-deep-green)',
            border: '1px solid var(--color-primary-green)',
            borderRadius: 'var(--radius-pill)',
            padding: '0.3rem 0.8rem',
            fontSize: '0.75rem', fontWeight: 700,
            marginBottom: '1.25rem',
          }}>
            <i className="fa-solid fa-pen-to-square" style={{ fontSize: '0.68rem' }} />
            Mode Edit
          </div>
        )}

        {/* ── Header form ── */}
        <div style={{ marginBottom: '2.25rem' }}>
          <span style={{
            display: 'block', fontSize: '0.75rem', fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.06em',
            color: 'var(--color-primary-green)', marginBottom: '0.5rem',
          }}>
            {headerKicker}
          </span>
          <h2 style={{
            margin: 0,
            fontSize: 'clamp(1.4rem, 2.4vw, 1.8rem)',
            fontWeight: 700, letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
          }}>
            {headerTitle}
          </h2>
          <p style={{ marginTop: '0.5rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {mode === 'edit'
              ? 'Perbarui fokus dan preferensi CSR. Perubahan akan langsung diterapkan ke rekomendasi program.'
              : 'Tentukan fokus dan preferensi CSR agar platform menampilkan program yang paling relevan.'}
          </p>
        </div>

        {/* ── Loading skeleton saat pre-fill data ── */}
        {isLoadingData ? (
          <div>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ marginBottom: '1.5rem' }}>
                <div style={skeletonBar('30%', '0.75rem', '0.45rem')} />
                <div style={skeletonBar('100%', '2.85rem')} />
              </div>
            ))}
          </div>
        ) : mode === 'edit' && dataLoadError ? (
          <div role="alert" style={{
            padding: '1rem',
            border: '1px solid var(--accent-red)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--accent-red)',
            backgroundColor: 'var(--bg-surface)',
          }}>
            <p style={{ margin: '0 0 0.85rem' }}>{dataLoadError}</p>
            <button type="button" className="btn btn-secondary" onClick={fetchExisting}>
              Coba Lagi
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>

            {/* Fokus CSR */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="fokusCSR" style={labelStyle}>
                Fokus CSR {requiredMark}
              </label>
              <input
                id="fokusCSR" type="text" name="fokusCSR"
                value={formData.fokusCSR}
                placeholder="Contoh: Pemberdayaan UMKM, Lingkungan, Pendidikan..."
                onChange={handleChange}
                onFocus={() => setFocusedField('fokusCSR')}
                onBlur={() => setFocusedField(null)}
                required disabled={isDisabled} maxLength={200}
                style={{ ...inputStyle, ...getFocusStyle('fokusCSR') }}
              />
            </div>

            {/* Pilar SDGs */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="temaSDGs" style={labelStyle}>
                Pilar SDGs Utama {requiredMark}
              </label>
              <select
                id="temaSDGs" name="temaSDGs"
                value={formData.temaSDGs}
                onChange={handleChange}
                onFocus={() => setFocusedField('temaSDGs')}
                onBlur={() => setFocusedField(null)}
                required disabled={isDisabled}
                style={{ ...inputStyle, ...getFocusStyle('temaSDGs'), appearance: 'auto', cursor: isDisabled ? 'not-allowed' : 'pointer' }}
              >
                {SDG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Grid 2-kolom: Anggaran + Wilayah */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr',
              gap: '1.5rem', marginBottom: '2.25rem',
            }}>
              <div>
                <label htmlFor="rentangAnggaran" style={labelStyle}>
                  Rentang Anggaran {requiredMark}
                </label>
                <input
                  id="rentangAnggaran" type="text" name="rentangAnggaran"
                  value={formData.rentangAnggaran}
                  placeholder="Contoh: Rp 150 jt – Rp 500 jt"
                  onChange={handleChange}
                  onFocus={() => setFocusedField('rentangAnggaran')}
                  onBlur={() => setFocusedField(null)}
                  required disabled={isDisabled} maxLength={100}
                  style={{ ...inputStyle, ...getFocusStyle('rentangAnggaran') }}
                />
              </div>
              <div>
                <label htmlFor="wilayahPrioritas" style={labelStyle}>
                  Wilayah Prioritas {requiredMark}
                </label>
                <input
                  id="wilayahPrioritas" type="text" name="wilayahPrioritas"
                  value={formData.wilayahPrioritas}
                  placeholder="Contoh: Demak, Jawa Tengah"
                  onChange={handleChange}
                  onFocus={() => setFocusedField('wilayahPrioritas')}
                  onBlur={() => setFocusedField(null)}
                  required disabled={isDisabled} maxLength={150}
                  style={{ ...inputStyle, ...getFocusStyle('wilayahPrioritas') }}
                />
              </div>
            </div>

            {/* Status feedback */}
            {submitStatus !== 'idle' && (
              <div
                role="alert" aria-live="polite"
                style={{
                  marginBottom: '1.5rem',
                  padding: '0.85rem 1.1rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.86rem', fontWeight: 500, lineHeight: 1.5,
                  ...(submitStatus === 'success'
                    ? { backgroundColor: 'var(--color-soft-green)', color: 'var(--color-deep-green)', border: '1px solid var(--color-primary-green)' }
                    : submitStatus === 'error'
                    ? { backgroundColor: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA' }
                    : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
                  ),
                }}
              >
                {isSubmitting
                  ? (mode === 'edit' ? 'Memperbarui profil CSR...' : 'Menyimpan preferensi CSR...')
                  : statusMessage}
              </div>
            )}

            {/* Tombol aksi */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => router.push('/dashboard')}
                disabled={isDisabled}
                style={{ padding: '0.85rem 1.4rem' }}
              >
                Batal
              </button>

              {/* Hanya tampilkan tombol Hapus di mode edit */}
              {mode === 'edit' && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setShowDelete(true)}
                  disabled={isDisabled || !profileForDelete}
                  style={{ padding: '0.85rem 1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  title="Hapus profil prioritas CSR"
                >
                  <i className="fa-solid fa-trash-can" />
                  Hapus Prioritas CSR
                </button>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={isDisabled}
                style={{
                  flex: 1, justifyContent: 'center',
                  padding: '0.85rem 1.4rem',
                  opacity: isDisabled ? 0.7 : 1,
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  transition: 'opacity 0.18s',
                }}
              >
                {submitLabel}
              </button>
            </div>

          </form>
        )}
      </div>

      {showDelete && profileForDelete && (
        <DeleteCSRConfirmDialog
          profile={profileForDelete}
          onCancel={() => setShowDelete(false)}
          onDeleted={() => router.push('/dashboard')}
        />
      )}

      {/* Responsive: stack grid 2-col ke 1-col di mobile */}
      <style>{`
        @media (max-width: 540px) {
          div[style*="gridTemplateColumns: '1fr 1fr'"] {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function skeletonBar(width: string, height = '1rem', marginBottom = '0'): React.CSSProperties {
  return {
    width, height, marginBottom,
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-secondary)',
    animation: 'pulse 1.5s ease-in-out infinite',
  };
}
