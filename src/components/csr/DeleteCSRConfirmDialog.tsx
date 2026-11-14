'use client';

/**
 * PBI-03 — DeleteCSRConfirmDialog
 * Modal konfirmasi sebelum menghapus profil CSR.
 * - Styling: modal overlay Design System Co-Care
 * - Tangani error "matching aktif" dari server
 * - Tombol konfirmasi danger (merah) + tombol batal
 */

import React, { useState, useEffect, useRef } from 'react';
import type { CSRProfile } from './CSRProfileCard';

type DeleteState = 'idle' | 'loading' | 'error';

type Props = {
  profile: CSRProfile;
  onCancel: () => void;
  onDeleted: () => void;
};

export default function DeleteCSRConfirmDialog({ profile, onCancel, onDeleted }: Props) {
  const [deleteState, setDeleteState] = useState<DeleteState>('idle');
  const [errorMsg, setErrorMsg]       = useState('');
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  // Fokus ke tombol Batal saat dialog terbuka (aksesibilitas)
  useEffect(() => {
    cancelBtnRef.current?.focus();

    // Tutup dialog dengan Escape
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && deleteState !== 'loading') onCancel();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onCancel, deleteState]);

  const handleDelete = async () => {
    setDeleteState('loading');
    setErrorMsg('');

    try {
      const res  = await fetch('/api/csr-profile', { method: 'DELETE' });
      const json = await res.json();

      if (res.ok) {
        onDeleted();
      } else {
        setDeleteState('error');
        setErrorMsg(json.message ?? 'Gagal menghapus profil. Coba lagi.');
      }
    } catch {
      setDeleteState('error');
      setErrorMsg('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    }
  };

  const isLoading = deleteState === 'loading';

  return (
    /* ── Overlay ── */
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-csr-title"
      data-testid="dialog-hapus-csr"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'color-mix(in srgb, var(--text-primary) 55%, transparent)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
      onClick={(e) => {
        // Klik di luar panel = tutup (kecuali sedang loading)
        if (e.target === e.currentTarget && !isLoading) onCancel();
      }}
    >
      {/* ── Modal Panel ── */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-float)',
          maxWidth: '480px',
          width: '100%',
          overflow: 'hidden',
          animation: 'fadeUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.4rem 1.6rem 1.2rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '1rem',
        }}>
          {/* Ikon danger */}
          <div style={{
            width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
            backgroundColor: 'var(--bg-surface)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <i className="fa-solid fa-trash-can" style={{ fontSize: '1.1rem', color: 'var(--accent-red)' }} />
          </div>

          <div>
            <h2
              id="delete-csr-title"
              style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}
            >
              Hapus Profil Prioritas CSR?
            </h2>
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Tindakan ini tidak dapat dibatalkan. Data berikut akan dihapus permanen:
            </p>
          </div>
        </div>

        {/* Body: ringkasan data yang akan dihapus */}
        <div style={{ padding: '1.2rem 1.6rem' }}>
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            padding: '0.9rem 1.1rem',
            marginBottom: '1.25rem',
          }}>
            <DataRow label="Fokus CSR"       value={profile.fokusCsr} />
            <DataRow label="Pilar SDGs"       value={profile.temaSDGsLabel ?? profile.pilarSdgs} />
            <DataRow label="Rentang Anggaran" value={profile.rentangAnggaran} />
            <DataRow label="Wilayah Prioritas" value={profile.wilayahPrioritas} last />
          </div>

          {/* Error state dari server (mis. matching aktif) */}
          {deleteState === 'error' && (
            <div
              role="alert"
              data-testid="error-message"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--accent-red)',
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                fontSize: '0.84rem',
                color: 'var(--accent-red)',
                lineHeight: 1.55,
              }}
            >
              <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '0.5rem' }} />
              {errorMsg}
            </div>
          )}

          {/* Row tombol aksi */}
          <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'flex-end' }}>
            <button
              ref={cancelBtnRef}
              type="button"
              data-testid="btn-batal-hapus-csr"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isLoading}
              style={{ padding: '0.65rem 1.25rem' }}
            >
              Batal
            </button>

            <button
              type="button"
              data-testid="btn-confirm-hapus"
              className="btn btn-danger"
              onClick={handleDelete}
              disabled={isLoading}
              style={{
                padding: '0.65rem 1.4rem',
                opacity: isLoading ? 0.7 : 1,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              {isLoading
                ? (<><i className="fa-solid fa-spinner fa-spin" /> Menghapus...</>)
                : (<><i className="fa-solid fa-trash-can" /> Ya, Hapus Profil</>)
              }
            </button>
          </div>
        </div>
      </div>

      {/* Animasi panel */}
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

// ─── Sub-komponen: satu baris data di dalam summary box ────────────────────
function DataRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: '0.75rem',
      paddingBottom: last ? 0 : '0.6rem',
      marginBottom: last ? 0 : '0.6rem',
      borderBottom: last ? 'none' : '1px solid var(--border-subtle)',
    }}>
      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600, flexShrink: 0 }}>
        {label}
      </span>
      <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', textAlign: 'right' }}>
        {value}
      </span>
    </div>
  );
}
