'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function PartnerDetailModal() {
  const { activeModal, closeModal, partners, switchView } = useApp();

  if (activeModal?.type !== 'partnerDetail') return null;

  const partnerId = Number(activeModal.payload?.partnerId);
  const partner = partners.find((p) => p.id === partnerId) || partners[0];
  if (!partner) return null;

  return (
    <div
      className="modal-backdrop open"
      id="partnerDetailModal"
      onClick={(e) => {
        if (e.target.id === 'partnerDetailModal') closeModal();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <span className="badge badge-green">
            <span className="badge-pbi">PBI-04</span> Profil Mitra Terverifikasi
          </span>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>
        <div className="modal-body" id="partnerDetailModalBody">
          <div className="flex items-start gap-4 mb-4">
            <img
              src={partner.logo}
              alt={partner.name}
              className="partner-logo-box"
              style={{ width: '72px', height: '72px' }}
            />
            <div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{partner.name}</h3>
              <p className="text-sm text-green font-semibold mt-1">
                <i className="fa-solid fa-certificate"></i> {partner.verifiedBadge}
              </p>
              <p className="text-xs text-muted mt-1">
                <i className="fa-solid fa-location-dot"></i> {partner.location}
              </p>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="font-bold text-sm mb-1">Profil & Pengalaman Organisasi</h4>
            <p className="text-sm text-muted">{partner.desc}</p>
          </div>

          {/* PBI-02: Dokumen Legalitas Organisasi */}
          <div
            className="dash-panel mb-4"
            style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
              <h4 className="font-bold text-sm" style={{ margin: 0 }}>
                <i className="fa-solid fa-stamp mr-1"></i> Dokumen Legalitas Organisasi (PBI-02)
              </h4>
              <span
                className={`badge ${partner.verified ? 'badge-green' : 'badge-sand'}`}
                style={{ fontSize: '0.7rem' }}
              >
                <i className={`fa-solid ${partner.verified ? 'fa-circle-check' : 'fa-clock'} mr-1`}></i>
                {partner.verified ? 'Terverifikasi Admin' : 'Menunggu Review Admin'}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                fontSize: '0.82rem',
              }}
            >
              <div>
                <strong>Nomor Pokok Wajib Pajak (NPWP):</strong>
                <br />
                <span className="text-muted">{partner.npwp || '01.234.567.8-012.000'}</span>
              </div>
              <div>
                <strong>SK Pengesahan Kemenkumham:</strong>
                <br />
                <span className="text-muted">
                  {partner.kemenkumham || 'AHU-0012345.AH.01.04.Tahun 2018'}
                </span>
              </div>
            </div>

            {/* Banner Penjelasan Alur Role */}
            <div
              style={{
                marginTop: '0.85rem',
                padding: '0.55rem 0.85rem',
                background: '#FFFFFF',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                fontSize: '0.72rem',
                color: 'var(--color-muted-gray)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <i className="fa-solid fa-shield-halved" style={{ color: 'var(--color-primary-green)' }}></i>
              <span>
                Dokumen diunggah oleh <strong>Mitra</strong> dan diverifikasi keabsahannya oleh <strong>Admin Co-Care</strong>.
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <div className="dash-panel text-center" style={{ padding: '1rem' }}>
              <span className="text-xs text-muted">Jejak Rekam</span>
              <p className="font-bold text-base mt-1">{partner.experienceYears} Tahun</p>
            </div>
            <div className="dash-panel text-center" style={{ padding: '1rem' }}>
              <span className="text-xs text-muted">Program Sukses</span>
              <p className="font-bold text-base mt-1">{partner.programsCount} Program</p>
            </div>
            <div className="dash-panel text-center" style={{ padding: '1rem' }}>
              <span className="text-xs text-muted">Skor Kepercayaan</span>
              <p className="font-bold text-base text-green mt-1">{partner.reputationScore} / 100</p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={closeModal}>
            Tutup
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              closeModal();
              switchView('explore');
            }}
          >
            Lihat Program yang Dijalankan
          </button>
        </div>
      </div>
    </div>
  );
}

