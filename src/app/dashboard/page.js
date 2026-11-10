'use client';

/**
 * PBI-03 — Dashboard Page
 *
 * Menyisipkan CSRProfileCard (READ + DELETE trigger) sebagai widget
 * di atas konten dashboard utama, plus Floating Action Button untuk
 * akses cepat ke form edit.
 *
 * CompanyDashboardView tidak dimodifikasi.
 */

import React from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import CompanyDashboardView from '../../components/views/CompanyDashboardView';

// Lazy-load card agar tidak memblokir hydration awal dashboard
const CSRProfileCard = dynamic(
  () => import('../../components/csr/CSRProfileCard'),
  { ssr: false }
);

export default function DashboardPage() {
  return (
    <div style={{ position: 'relative' }}>

      {/* ── Widget CSR Profile (READ) — PBI-03 ───────────────────────────── */}
      <div style={{
        maxWidth: '1360px',
        margin: '0 auto',
        padding: '1.75rem 1.5rem 0',
      }}>
        {/* Label section */}
        <div style={{ marginBottom: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{
            fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--color-primary-green)',
          }}>
            Profil & Prioritas CSR
          </span>
          <Link
            href="/profile-csr?mode=edit"
            style={{
              fontSize: '0.78rem', fontWeight: 600,
              color: 'var(--color-primary-green)',
              textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
            }}
          >
            <i className="fa-solid fa-pen-to-square" style={{ fontSize: '0.68rem' }} />
            Kelola Profil
          </Link>
        </div>

        <CSRProfileCard />
      </div>

      {/* ── FAB: akses cepat buat profil baru (hanya tampil jika belum ada) ── */}
      <Link
        href="/profile-csr"
        className="btn btn-primary"
        title="Atur Prioritas & Fokus CSR Perusahaan"
        style={{
          position: 'fixed',
          bottom: '2.5rem',
          right: '2.5rem',
          zIndex: 999,
          boxShadow: '0 4px 20px rgba(83, 111, 80, 0.35)',
          padding: '0.85rem 1.5rem',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.875rem',
          fontWeight: 600,
          textDecoration: 'none',
        }}
      >
        <i className="fa-solid fa-sliders" />
        Atur Prioritas CSR
      </Link>

      {/* ── Dashboard utama — tidak diubah ──────────────────────────────── */}
      <CompanyDashboardView />

    </div>
  );
}
