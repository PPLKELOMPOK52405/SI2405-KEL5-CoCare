'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function MitraView() {
  const { partners, openModal, showToast } = useApp();

  return (
    <main className="view-section active" id="view-mitra">
      <div className="container-editorial">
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
            onClick={() => showToast('Form registrasi mitra baru dibuka!')}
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

