'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function DeletePartnerModal() {
  const { activeModal, closeModal, partners, programs, workspaceData, deletePartner, togglePartnerStatus } = useApp();

  if (activeModal?.type !== 'deletePartner') return null;

  const partnerId = Number(activeModal.payload?.partnerId);
  const partner = partners.find((p) => p.id === partnerId);
  if (!partner) return null;

  // Relational integrity check
  const activePrograms = programs.filter(
    (p) => (p.partnerId === partner.id || p.partner === partner.name) && p.status !== 'Selesai'
  );
  const hasActiveWorkspace =
    workspaceData?.partner === partner.name && workspaceData?.status === 'Sedang Berjalan';

  const hasActiveRelations = activePrograms.length > 0 || hasActiveWorkspace;
  const isInactive = partner.status === 'inactive';

  const handleDelete = async () => {
    try {
      await deletePartner(partner.id);
    } catch {
      // toast already handled
    }
  };

  const handleToggle = async () => {
    try {
      await togglePartnerStatus(partner.id);
    } catch {
      // toast already handled
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="deletePartnerModal"
      onClick={(e) => {
        if (e.target.id === 'deletePartnerModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '540px' }}>
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <span className="badge badge-sand">
              <span className="badge-pbi">PBI-01</span> Kelola Integritas Organisasi
            </span>
          </div>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <div className="modal-body" id="deletePartnerModalBody">
          {hasActiveRelations ? (
            <div>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: '#FEF3C7',
                  color: '#D97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.4rem',
                  marginBottom: '1rem',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation"></i>
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                Penghapusan Ditolak: Memiliki Relasi Aktif
              </h3>
              <p className="text-xs text-muted mb-3" style={{ lineHeight: 1.6 }}>
                Profil organisasi <strong>{partner.name}</strong> tidak dapat dihapus karena masih
                terhubung dengan transaksi aktif platform demi menjaga audit trail dan integritas data.
              </p>

              <div
                className="dash-panel p-3 mb-3 text-xs"
                style={{ background: '#FFFBEB', border: '1px solid #FDE68A' }}
              >
                <p className="font-bold text-amber-900 mb-1">
                  <i className="fa-solid fa-link"></i> Relasi Aktif Terdeteksi:
                </p>
                <ul style={{ paddingLeft: '1.25rem', margin: 0, color: '#92400E' }}>
                  {activePrograms.map((p) => (
                    <li key={p.id}>
                      Program CSR: <strong>{p.title}</strong> ({p.status})
                    </li>
                  ))}
                  {hasActiveWorkspace && (
                    <li>
                      Ruang Kolaborasi Aktif: <strong>{workspaceData.projectName}</strong>
                    </li>
                  )}
                </ul>
              </div>

              <p className="text-xs text-muted">
                <strong>Solusi Direkomendasikan:</strong> Anda dapat mengubah status operasional organisasi
                menjadi <em>Nonaktif</em> agar tidak menerima pengajuan baru tanpa merusak riwayat transaksi.
              </p>
            </div>
          ) : (
            <div>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: '#FEE2E2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.4rem',
                  marginBottom: '1rem',
                }}
              >
                <i className="fa-solid fa-trash-can"></i>
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                Hapus Profil Organisasi Secara Permanen?
              </h3>
              <p className="text-xs text-muted mb-4" style={{ lineHeight: 1.6 }}>
                Apakah Anda yakin ingin menghapus profil organisasi <strong>"{partner.name}"</strong>?
                Organisasi ini tidak memiliki program atau transaksi aktif, sehingga aman untuk dihapus.
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
          )}
        </div>

        <div className="modal-footer" id="deletePartnerModalFooter">
          <button type="button" className="btn btn-secondary" onClick={closeModal}>
            Batal
          </button>
          {hasActiveRelations ? (
            <button
              type="button"
              className="btn btn-primary"
              id="btnTogglePartnerStatus"
              onClick={handleToggle}
            >
              <i className={`fa-solid ${isInactive ? 'fa-circle-check' : 'fa-ban'}`}></i>{' '}
              {isInactive ? 'Aktifkan Kembali Organisasi' : 'Nonaktifkan Profil Sementara'}
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              id="btnConfirmDeletePartner"
              style={{ background: '#DC2626', borderColor: '#DC2626', color: '#FFFFFF' }}
              onClick={handleDelete}
            >
              <i className="fa-solid fa-trash"></i> Hapus Permanen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
