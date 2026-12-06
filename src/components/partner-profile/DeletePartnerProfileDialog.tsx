'use client';

import React, { useEffect, useRef, useState } from 'react';

type PartnerProfile = {
  id: number | string;
  organizationName: string;
  visi: string;
};

type Props = {
  profile: PartnerProfile;
  onCancel: () => void;
  onDeleted: () => void;
};

export default function DeletePartnerProfileDialog({
  profile,
  onCancel,
  onDeleted,
}: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isDeleting, onCancel]);

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMessage('');
    try {
      const token = localStorage.getItem('cocare_token');
      const response = await fetch(`/api/partner-profiles/${profile.id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const result = await response.json();
      if (!response.ok) {
        setErrorMessage(result.message || 'Gagal menghapus profil mitra.');
        return;
      }
      onDeleted();
    } catch {
      setErrorMessage('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-partner-profile-title"
      data-testid="dialog-hapus-mitra"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        backgroundColor: 'color-mix(in srgb, var(--text-primary) 55%, transparent)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isDeleting) onCancel();
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '1.75rem',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-xl)',
          backgroundColor: 'var(--bg-card)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <h2
          id="delete-partner-profile-title"
          style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.2rem' }}
        >
          Hapus Profil Mitra?
        </h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Profil {profile.organizationName} akan dihapus. Profil yang masih terikat
          pada proyek aktif tidak dapat dihapus.
        </p>
        <div
          style={{
            padding: '1rem',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
          }}
        >
          {profile.visi}
        </div>

        {errorMessage && (
          <div
            role="alert"
            data-testid="error-message"
            style={{
              marginTop: '1rem',
              padding: '0.85rem 1rem',
              border: '1px solid var(--accent-red)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--accent-red)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {errorMessage}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.4rem' }}>
          <button
            ref={cancelButtonRef}
            id="btn-batal-hapus-mitra"
            name="cancelDelete"
            data-testid="btn-batal-hapus-mitra"
            type="button"
            className="btn btn-secondary"
            disabled={isDeleting}
            onClick={onCancel}
          >
            Batal
          </button>
          <button
            id="btn-confirm-hapus"
            name="confirmDelete"
            data-testid="btn-confirm-hapus"
            type="button"
            className="btn btn-danger"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? 'Menghapus...' : 'Ya, Hapus Profil'}
          </button>
        </div>
      </section>
    </div>
  );
}
