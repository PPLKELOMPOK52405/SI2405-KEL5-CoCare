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

          <div
            className="dash-panel mb-4"
            style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
          >
            <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
              <h4 className="font-bold text-sm">
                <i className="fa-solid fa-stamp text-green"></i> Dokumen Legalitas Organisasi (PBI-02)
              </h4>
              <span className="badge badge-green text-xs">
                {(partner.legalDocuments || []).length} Berkas Terdaftar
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
                <span className="text-muted font-mono">{partner.npwp || '01.234.567.8-012.000'}</span>
              </div>
              <div>
                <strong>SK Pengesahan Kemenkumham:</strong>
                <br />
                <span className="text-muted font-mono">
                  {partner.kemenkumham || 'AHU-0012345.AH.01.04.Tahun 2018'}
                </span>
              </div>
            </div>

            {(partner.legalDocuments && partner.legalDocuments.length > 0) && (
              <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                <p className="text-xs text-muted mb-2 font-bold">Daftar Dokumen Pendukung:</p>
                <div className="flex flex-col gap-1.5">
                  {partner.legalDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between text-xs p-2 bg-white rounded border"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <div className="flex items-center gap-2">
                        <i className={`fa-solid ${doc.fileName?.endsWith('.pdf') ? 'fa-file-pdf text-red-600' : 'fa-file-image text-blue-600'}`}></i>
                        <span><strong>{doc.title || doc.typeName}</strong> (v{doc.version || 1})</span>
                      </div>
                      <span className={`badge ${doc.status === 'verified' ? 'badge-green' : 'badge-sand'}`}>
                        {doc.status === 'verified' ? 'Terverifikasi' : 'Menunggu Review'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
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

