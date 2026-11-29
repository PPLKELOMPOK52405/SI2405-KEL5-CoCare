import { Suspense } from 'react';
import PartnerProfileManager from '../../components/partner-profile/PartnerProfileManager';

export const metadata = {
  title: 'Profil Mitra Pelaksana — Co-Care',
  description: 'Kelola visi, misi, pengalaman, portofolio, dan legalitas organisasi mitra.',
};

export default function PartnerProfilePage() {
  return (
    <Suspense fallback={<div role="status" style={{ padding: '3rem', color: 'var(--text-secondary)' }}>Memuat profil mitra...</div>}>
      <PartnerProfileManager />
    </Suspense>
  );
}
