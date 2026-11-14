'use client';

/**
 * PBI-03 — Dashboard Page
 *
 * CSRProfileCard menentukan sendiri empty state atau ringkasan berdasarkan GET API.
 */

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
        <div style={{ marginBottom: '0.85rem' }}>
          <span style={{
            fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--color-primary-green)',
          }}>
            Profil & Prioritas CSR
          </span>
        </div>

        <CSRProfileCard />
      </div>

      <CompanyDashboardView />

    </div>
  );
}
