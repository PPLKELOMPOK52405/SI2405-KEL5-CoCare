/**
 * PBI-03 — Profil & Prioritas CSR Perusahaan
 * Route: /profile-csr
 *
 * Halaman ini hanya menjadi shell untuk komponen form.
 * Autentikasi & otorisasi ditangani oleh RouteSecurityGuard di AppShell.
 * Styling menggunakan Design System Co-Care (CSS variables), bukan Tailwind.
 */
import { Suspense } from 'react';
import CreateCSRForm from '../../components/csr/CreateCSRForm';

export const metadata = {
  title: 'Prioritas CSR Perusahaan — Co-Care',
  description: 'Atur fokus, pilar SDGs, anggaran, dan wilayah prioritas CSR perusahaan Anda.',
};

export default function ProfilCSRPage() {
  return (
    <Suspense fallback={<div role="status" style={{ padding: '3rem', color: 'var(--text-secondary)' }}>Memuat formulir CSR...</div>}>
      <CreateCSRForm />
    </Suspense>
  );
}
