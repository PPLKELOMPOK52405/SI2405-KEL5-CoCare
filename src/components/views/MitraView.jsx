'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function MitraView() {
  const { partners, openModal, showToast, currentUser, switchView } = useApp();
  const [verifiedProfiles, setVerifiedProfiles] = React.useState([]);
  const [isLoadingProfiles, setIsLoadingProfiles] = React.useState(true);
  const [profileLoadError, setProfileLoadError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    async function loadVerifiedProfiles() {
      setIsLoadingProfiles(true);
      setProfileLoadError('');
      try {
        const response = await fetch('/api/partner-profiles?verifiedOnly=true', {
          cache: 'no-store',
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Gagal memuat mitra terverifikasi.');
        if (active) setVerifiedProfiles(result.data || []);
      } catch (error) {
        if (active) {
          setProfileLoadError(
            error instanceof Error ? error.message : 'Gagal memuat mitra terverifikasi.',
          );
        }
      } finally {
        if (active) setIsLoadingProfiles(false);
      }
    }

    void loadVerifiedProfiles();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="view-section active" id="view-mitra">
      <div className="container-editorial">
        <section
          data-testid="verified-partner-directory"
          style={{
            marginBottom: '2.5rem',
            padding: '1.5rem',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-xl)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div className="flex justify-between items-center flex-wrap gap-3 mb-4">
            <div>
              <span className="badge badge-green mb-2">PBI-04 · Mitra Terverifikasi</span>
              <h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.35rem' }}>
                Profil Mitra Pelaksana
              </h2>
            </div>
            {currentUser?.role === 'Mitra' && (
              <button
                id="btn-kelola-profil-mitra"
                name="managePartnerProfile"
                data-testid="btn-kelola-profil-mitra"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => switchView('partner-profile')}
              >
                Kelola Profil Saya
              </button>
            )}
          </div>

          {isLoadingProfiles && (
            <p role="status" className="text-muted text-sm">Memuat profil mitra terverifikasi...</p>
          )}
          {profileLoadError && (
            <p role="alert" data-testid="error-message" style={{ color: 'var(--accent-red)' }}>
              {profileLoadError}
            </p>
          )}
          {!isLoadingProfiles && !profileLoadError && verifiedProfiles.length === 0 && (
            <p data-testid="verified-partner-empty" className="text-muted text-sm">
              Belum ada profil mitra PBI-04 yang terverifikasi.
            </p>
          )}
          {verifiedProfiles.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                gap: '1rem',
              }}
            >
              {verifiedProfiles.map((profile) => (
                <article
                  key={profile.id}
                  data-testid="verified-partner-profile"
                  style={{
                    padding: '1.1rem',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <span className="badge badge-green">{profile.verificationStatus}</span>
                  <h3 style={{ margin: '0.75rem 0 0.4rem', color: 'var(--text-primary)' }}>
                    {profile.organizationName}
                  </h3>
                  <p className="text-sm text-muted"><strong>Visi:</strong> {profile.visi}</p>
                  <p className="text-sm text-muted"><strong>Misi:</strong> {profile.misi}</p>
                  <p className="text-sm text-muted"><strong>Pengalaman:</strong> {profile.pengalaman}</p>
                  {profile.portofolio && (
                    <p className="text-sm text-muted"><strong>Portofolio:</strong> {profile.portofolio}</p>
                  )}
                  <p className="text-xs text-muted">
                    <strong>Legalitas:</strong> {profile.informasiLegalitas}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
          <div>
            <span className="badge badge-green mb-2">
              <i className="fa-solid fa-users"></i> Direktori Mitra Pelaksana
            </span>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Organisasi & Mitra Terverifikasi
            </h1>
            <p className="text-muted text-sm mt-1">
              Lembaga nirlaba, yayasan, dan pelaksana program sosial teruji di seluruh Indonesia.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (currentUser?.role === 'Mitra') {
                switchView('partner-profile');
              } else {
                showToast('Silakan masuk dengan akun Mitra untuk mendaftarkan profil.');
              }
            }}
          >
            <i className="fa-solid fa-plus"></i> Daftarkan Mitra Baru
          </button>
        </div>

        <div className="partners-grid" id="partnersGridContainer">
          {partners.map((partner) => (
            <div className="partner-card" key={partner.id}>
              <div className="partner-card-head">
                <img src={partner.logo} alt={partner.name} className="partner-logo-box" />
                <div>
                  <h3 className="partner-name">{partner.name}</h3>
                  <p className="partner-focus-badge">
                    <i className="fa-solid fa-certificate"></i> {partner.verifiedBadge}
                  </p>
                  <p className="text-xs text-muted">{partner.location}</p>
                </div>
              </div>

              <p className="partner-desc">{partner.desc}</p>

              <div className="partner-stats-row">
                <div>
                  <span className="text-xs text-muted">Pengalaman</span>
                  <p className="font-bold text-sm">{partner.experienceYears} Tahun</p>
                </div>
                <div>
                  <span className="text-xs text-muted">Program Sukses</span>
                  <p className="font-bold text-sm">{partner.programsCount} Program</p>
                </div>
                <div>
                  <span className="text-xs text-muted">Kredibilitas</span>
                  <p className="font-bold text-sm text-green">{partner.reputationScore}/100</p>
                </div>
              </div>

              <div className="flex justify-between items-center mt-2">
                <span className="badge badge-outline text-xs">
                  {partner.legalStatus ? partner.legalStatus.split('&')[0] : 'Yayasan'}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openModal('partnerDetail', { partnerId: partner.id })}
                >
                  Lihat Profil Lengkap
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

