'use client';

/**
 * PBI-03 — CSRProfileCard
 * Komponen READ: Menampilkan profil CSR yang tersimpan di dashboard perusahaan.
 * - Fetch otomatis saat mount
 * - Empty state jika belum ada profil
 * - Loading skeleton
 * - Tombol Edit → navigasi ke /profile-csr?mode=edit
 * - Tombol Hapus → membuka dialog konfirmasi
 * - Styling 100% CSS Variables Co-Care Design System
 */

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import DeleteCSRConfirmDialog from './DeleteCSRConfirmDialog';

// ─── Types ─────────────────────────────────────────────────────────────────
export type CSRProfile = {
  fokusCsr: string;
  pilarSdgs: string;
  fokusCSR?: string;
  temaSDGs?: string;
  temaSDGsLabel?: string;
  rentangAnggaran: string;
  wilayahPrioritas: string;
  createdAt?: string;
  updatedAt?: string;
};

type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

// ─── SDG badge color map ───────────────────────────────────────────────────
const SDG_BADGE: Record<string, { bg: string; color: string; border: string }> = {
  '4':  { bg: 'var(--bg-surface)', color: 'var(--accent-amber)', border: 'var(--border-color)' },
  '8':  { bg: 'var(--bg-surface)', color: 'var(--accent-blue)', border: 'var(--border-color)' },
  '13': { bg: 'var(--color-soft-green)', color: 'var(--color-deep-green)', border: 'var(--color-primary-green)' },
};

// ─── Helpers ───────────────────────────────────────────────────────────────
function formatDate(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ─── Komponen ──────────────────────────────────────────────────────────────
export default function CSRProfileCard() {
  const [profile, setProfile]       = useState<CSRProfile | null>(null);
  const [loadState, setLoadState]   = useState<LoadState>('idle');
  const [loadError, setLoadError]   = useState('');
  const [showDelete, setShowDelete] = useState(false);

  const fetchProfile = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');
    try {
      const res  = await fetch('/api/csr-profile', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message ?? 'Gagal memuat profil CSR.');
      }
      setProfile(json.data ? {
        ...json.data,
        fokusCsr: json.data.fokusCsr ?? json.data.fokusCSR ?? '',
        pilarSdgs: json.data.pilarSdgs ?? json.data.temaSDGs ?? '',
      } : null);
      setLoadState('loaded');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Gagal memuat profil CSR.');
      setLoadState('error');
    }
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  // Dipanggil oleh DeleteCSRConfirmDialog setelah delete berhasil
  const handleDeleted = () => {
    setProfile(null);
    setShowDelete(false);
  };

  // ── Loading Skeleton ─────────────────────────────────────────────────────
  if (loadState === 'loading' || loadState === 'idle') {
    return (
      <div style={cardStyle}>
        <div style={skeletonStyle('60%')} />
        <div style={{ ...skeletonStyle('40%'), marginTop: '0.6rem' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.25rem' }}>
          <div style={skeletonStyle('100%', '2.5rem')} />
          <div style={skeletonStyle('100%', '2.5rem')} />
        </div>
      </div>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (loadState === 'error') {
    return (
      <div style={{ ...cardStyle, border: '1px solid var(--accent-red)', backgroundColor: 'var(--bg-card)' }}>
        <p role="alert" style={{ fontSize: '0.86rem', color: 'var(--accent-red)', margin: 0 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '0.5rem' }} />
          {loadError}
        </p>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={fetchProfile}
          style={{ marginTop: '0.85rem' }}
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  // ── Empty State ───────────────────────────────────────────────────────────
  if (!profile) {
    return (
      <div data-testid="csr-profile-empty-state" style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        {/* Ikon ilustrasi */}
        <div style={{
          width: 52, height: 52,
          borderRadius: '50%',
          background: 'var(--color-pale-green)',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '1rem',
        }}>
          <i className="fa-regular fa-clipboard" style={{ fontSize: '1.4rem', color: 'var(--color-primary-green)' }} />
        </div>
        <h4 style={{ fontSize: '1rem', fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 0.4rem' }}>
          Profil CSR Belum Diisi
        </h4>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '30ch', margin: '0 auto 1.25rem' }}>
          Tambahkan fokus, pilar SDGs, dan wilayah prioritas agar Co-Care bisa menampilkan program yang relevan.
        </p>
        <Link href="/profile-csr" className="btn btn-primary btn-sm" data-testid="btn-buat-csr">
          <i className="fa-solid fa-plus" />
          Buat Profil CSR
        </Link>
      </div>
    );
  }

  // ── Profil tersedia ───────────────────────────────────────────────────────
  const badge = SDG_BADGE[profile.pilarSdgs] ?? SDG_BADGE['13'];

  return (
    <>
      <div style={cardStyle} data-testid="csr-profile-card">

        {/* Header kartu */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
          <div>
            <span style={{
              fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.06em', color: 'var(--color-primary-green)',
            }}>
              Prioritas CSR Aktif
            </span>
            <h3 data-testid="csr-profile-fokus" style={{ margin: '0.3rem 0 0', fontSize: '1rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              {profile.fokusCsr}
            </h3>
          </div>

          {/* Aksi: Edit & Hapus */}
          <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
            <Link
              href="/profile-csr?mode=edit"
              data-testid="btn-edit-csr"
              className="btn btn-secondary btn-sm"
              title="Edit Profil CSR"
              style={{ gap: '0.35rem' }}
            >
              <i className="fa-solid fa-pen-to-square" />
              Kelola Profil
            </Link>
            <button
              type="button"
              id="btn-hapus-csr"
              data-testid="btn-hapus-csr"
              className="btn btn-danger btn-sm"
              title="Hapus Profil CSR"
              onClick={() => setShowDelete(true)}
              style={{ gap: '0.35rem' }}
            >
              <i className="fa-solid fa-trash-can" />
              Hapus
            </button>
          </div>
        </div>

        {/* Grid detail */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '0.85rem',
        }}>
          <MetaItem icon="fa-seedling" label="Pilar SDGs">
            <span data-testid="csr-profile-pilar-sdgs" style={{
              display: 'inline-block',
              padding: '0.25rem 0.65rem',
              borderRadius: 'var(--radius-pill)',
              fontSize: '0.75rem', fontWeight: 600,
              backgroundColor: badge.bg,
              color: badge.color,
              border: `1px solid ${badge.border}`,
            }}>
              {profile.temaSDGsLabel ?? profile.pilarSdgs}
            </span>
          </MetaItem>

          <MetaItem icon="fa-coins" label="Rentang Anggaran">
            <span data-testid="csr-profile-rentang-anggaran" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--color-deep-green)' }}>
              {profile.rentangAnggaran}
            </span>
          </MetaItem>

          <MetaItem icon="fa-location-dot" label="Wilayah Prioritas">
            <span data-testid="csr-profile-wilayah-prioritas" style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 500 }}>
              {profile.wilayahPrioritas}
            </span>
          </MetaItem>

          <MetaItem icon="fa-clock-rotate-left" label="Terakhir Diperbarui">
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {formatDate(profile.updatedAt)}
            </span>
          </MetaItem>
        </div>

      </div>

      {/* Dialog Konfirmasi Hapus */}
      {showDelete && (
        <DeleteCSRConfirmDialog
          profile={profile}
          onCancel={() => setShowDelete(false)}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}

// ─── Sub-komponen ──────────────────────────────────────────────────────────
function MetaItem({ icon, label, children }: {
  icon: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      backgroundColor: 'var(--bg-surface)',
      borderRadius: 'var(--radius-md)',
      padding: '0.75rem 0.9rem',
      border: '1px solid var(--border-subtle)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
        <i className={`fa-solid ${icon}`} style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }} />
        <span style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)' }}>
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

// ─── Shared styles ─────────────────────────────────────────────────────────
const cardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card)',
  borderRadius: 'var(--radius-xl)',
  border: '1px solid var(--border-color)',
  padding: '1.5rem',
  boxShadow: 'var(--shadow-subtle)',
};

function skeletonStyle(width: string, height = '1rem'): React.CSSProperties {
  return {
    width,
    height,
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-secondary)',
    animation: 'pulse 1.5s ease-in-out infinite',
  };
}
