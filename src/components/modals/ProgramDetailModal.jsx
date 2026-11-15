'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function ProgramDetailModal() {
  const {
    activeModal,
    closeModal,
    programs,
    savedProgramIds,
    toggleBookmark,
    openModal,
    showToast,
  } = useApp();

  const [innerTab, setInnerTab] = useState('overview');

  if (activeModal?.type !== 'programDetail') return null;

  const programId = Number(activeModal.payload?.programId);
  const prog = programs.find((p) => p.id === programId) || programs[0];
  if (!prog) return null;

  const isSaved = savedProgramIds.includes(prog.id);

  return (
    <div
      className="modal-backdrop open"
      id="programDetailModal"
      onClick={(e) => {
        if (e.target.id === 'programDetailModal') closeModal();
      }}
    >
      <div className="modal-dialog">
        {/* Modal Header */}
        <div className="modal-header">
          <div>
            <span className="badge badge-sand mb-1">
              <span className="badge-pbi">PBI-05</span> Rincian Program CSR
            </span>
            <h3 className="modal-title" id="modalProgramHeaderTitle">
              {prog.title}
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        {/* Structured Modal Sub-Tabs */}
        <div className="modal-tabs-header">
          <button
            type="button"
            className={`modal-tab-pill ${innerTab === 'overview' ? 'active' : ''}`}
            onClick={() => setInnerTab('overview')}
          >
            <i className="fa-solid fa-circle-info"></i> Ikhtisar & Masalah
          </button>
          <button
            type="button"
            className={`modal-tab-pill ${innerTab === 'beneficiaries' ? 'active' : ''}`}
            onClick={() => setInnerTab('beneficiaries')}
          >
            <i className="fa-solid fa-users"></i> Penerima Manfaat & KPI (PBI-06 & 20)
          </button>
          <button
            type="button"
            className={`modal-tab-pill ${innerTab === 'budget' ? 'active' : ''}`}
            onClick={() => setInnerTab('budget')}
          >
            <i className="fa-solid fa-file-invoice-dollar"></i> Anggaran & Proposal
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body">
          {innerTab === 'overview' && (
            <div className="modal-subtab-pane active" id="modalTabOverview">
              <div
                style={{
                  height: '240px',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  position: 'relative',
                  marginBottom: '1.25rem',
                }}
              >
                <img
                  src={prog.img}
                  alt={prog.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span
                  className="badge badge-sand"
                  style={{ position: 'absolute', top: '1rem', left: '1rem' }}
                >
                  {prog.category}
                </span>
              </div>

              <div className="mb-4">
                <h4 className="font-bold text-sm mb-1">Deskripsi Inisiatif</h4>
                <p className="text-sm text-muted">{prog.desc}</p>
              </div>

              <div className="mb-4">
                <h4 className="font-bold text-sm mb-1">Latar Belakang & Permasalahan Lapangan</h4>
                <p className="text-sm text-muted">{prog.background}</p>
              </div>

              <div>
                <h4 className="font-bold text-sm mb-2">Kesesuaian Sasaran SDGs</h4>
                <div className="flex gap-2 flex-wrap">
                  {(prog.sdgs || []).map((s, idx) => (
                    <span className="badge badge-sand text-xs" key={idx}>
                      <i className="fa-solid fa-bullseye text-green"></i> {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {innerTab === 'beneficiaries' && (
            <div className="modal-subtab-pane active" id="modalTabBeneficiaries">
              <div
                className="dash-panel mb-4"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                  <div>
                    <span className="text-xs text-muted font-bold">PENERIMA MANFAAT</span>
                    <p className="text-base font-bold">{prog.beneficiaries}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted font-bold">LOKASI PELAKSANAAN</span>
                    <p className="text-base font-bold">{prog.location}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted font-bold">AI MATCH SCORE</span>
                    <p className="text-base font-bold text-green">{prog.matchScore}% Kesesuaian</p>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <h4 className="font-bold text-sm mb-1">Tujuan & Target Dampak</h4>
                <p className="text-sm text-muted">{prog.objectives}</p>
              </div>

              <div className="mb-4">
                <h4 className="font-bold text-sm mb-1">Timeline Pelaksanaan</h4>
                <p className="text-sm text-muted">
                  <i className="fa-regular fa-calendar-check text-green"></i> {prog.timeline}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-sm mb-1">Indikator Keberhasilan (KPI)</h4>
                <p className="text-sm text-muted">
                  <i className="fa-solid fa-chart-line text-green"></i> {prog.kpi}
                </p>
              </div>
            </div>
          )}

          {innerTab === 'budget' && (
            <div className="modal-subtab-pane active" id="modalTabBudget">
              <div
                className="dash-panel mb-4"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <span className="text-xs text-muted font-bold">ESTIMASI TOTAL ANGGARAN</span>
                <p className="text-2xl font-bold text-green mt-1">{prog.budgetFormatted}</p>
                <span className="badge badge-green text-xs mt-2">
                  Dukungan Termin & Pelaporan ESG Lengkap
                </span>
              </div>

              <div
                className="dash-panel"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <i className="fa-regular fa-file-pdf text-2xl text-red"></i>
                    <div>
                      <h5 className="font-bold text-sm">{prog.proposalFile || 'Proposal_Program.pdf'}</h5>
                      <p className="text-xs text-muted">Dokumen Proposal Lengkap • 4.2 MB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => showToast('Mengunduh dokumen proposal...')}
                  >
                    <i className="fa-solid fa-download"></i> Unduh Proposal
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={(e) => toggleBookmark(prog.id, e)}
          >
            <i className={isSaved ? 'fa-solid fa-bookmark text-green' : 'fa-regular fa-bookmark'}></i>{' '}
            {isSaved ? 'Hapus dari Shortlist' : 'Simpan ke Shortlist'}
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              Tutup
            </button>
            <button
              type="button"
              id="btnOpenInterestModal"
              data-testid="btn-open-interest-modal"
              className="btn btn-green"
              onClick={() => openModal('interest', { programId: prog.id })}
            >
              <i className="fa-solid fa-paper-plane"></i> Ajukan Ketertarikan (PBI-09)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

