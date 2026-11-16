'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  viewProposalDocument,
  downloadProposalDocument,
} from '../../utils/proposalGenerator';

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
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  if (activeModal?.type !== 'programDetail') return null;

  const programId = Number(activeModal.payload?.programId);
  const prog = programs.find((p) => p.id === programId) || programs[0];
  if (!prog) return null;

  const isSaved = savedProgramIds.includes(prog.id);

  const handleClose = () => {
    setIsReviewOpen(false);
    closeModal();
  };

  const handleDownload = () => {
    downloadProposalDocument(prog);
    showToast(
      `Dokumen "${prog.proposalFile || 'Proposal_Program.pdf'}" berhasil diunduh ke komputer Anda.`,
      'fa-circle-check'
    );
  };

  return (
    <div
      className="modal-backdrop open"
      id="programDetailModal"
      onClick={(e) => {
        if (e.target.id === 'programDetailModal') handleClose();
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
          <button type="button" className="modal-close-btn" onClick={handleClose}>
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

              {/* Proposal Document Card with Review & Download */}
              <div
                className="dash-panel mb-4"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <div className="flex justify-between items-center flex-wrap gap-3">
                  <div
                    className="flex items-center gap-3"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setIsReviewOpen(true)}
                    title="Klik untuk meninjau / review isi proposal"
                  >
                    <i className="fa-regular fa-file-pdf text-3xl text-red"></i>
                    <div>
                      <h5
                        className="font-bold text-sm"
                        style={{ color: 'var(--color-primary-green)' }}
                      >
                        {prog.proposalFile || 'Proposal_Program.pdf'}
                      </h5>
                      <p className="text-xs text-muted">
                        Dokumen Proposal Lengkap • 4.2 MB • <span className="text-green font-bold">Siap Ditinjau</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      id="btnReviewProposal"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setIsReviewOpen(true)}
                      title="Lihat / Review dokumen proposal lengkap"
                    >
                      <i className="fa-solid fa-eye"></i> Review Dokumen
                    </button>
                    <button
                      type="button"
                      id="btnDownloadProposal"
                      className="btn btn-green btn-sm"
                      onClick={handleDownload}
                      title="Unduh dokumen proposal resmi ke komputer"
                    >
                      <i className="fa-solid fa-download"></i> Unduh Proposal
                    </button>
                  </div>
                </div>
              </div>

              {/* Pratinjau Alokasi & Validasi Proposal */}
              <div
                className="dash-panel"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <div className="flex justify-between items-center mb-3">
                  <h5 className="font-bold text-sm flex items-center gap-2">
                    <i className="fa-solid fa-file-lines text-green"></i> Rencana Anggaran Biaya (RAB) & Validasi Dokumen
                  </h5>
                  <button
                    type="button"
                    className="btn btn-link text-xs font-bold text-green p-0"
                    onClick={() => setIsReviewOpen(true)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Buka Lembar Lengkap <i className="fa-solid fa-arrow-up-right-from-square ml-1"></i>
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-xs text-muted font-bold block mb-1">OPERASIONAL LAPANGAN</span>
                    <span className="text-sm font-bold text-green">60%</span>
                    <span className="text-xs text-muted block mt-1">Pengadaan & Logistik</span>
                  </div>
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-xs text-muted font-bold block mb-1">PELATIHAN KOMUNITAS</span>
                    <span className="text-sm font-bold text-green">25%</span>
                    <span className="text-xs text-muted block mt-1">Workshop & Edukasi</span>
                  </div>
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-xs text-muted font-bold block mb-1">MONITORING & ESG</span>
                    <span className="text-sm font-bold text-green">15%</span>
                    <span className="text-xs text-muted block mt-1">Audit & Laporan Dampak</span>
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <i className="fa-solid fa-circle-check text-green"></i>
                    <span>Telah diverifikasi oleh Direktorat Tata Kelola Governance Co-Care.</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm text-xs"
                    onClick={() => setIsReviewOpen(true)}
                  >
                    <i className="fa-solid fa-magnifying-glass"></i> Baca Dokumen Lengkap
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
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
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

      {/* Review / Pratinjau Dokumen Modal (PBI-05) */}
      {isReviewOpen && (
        <div
          className="modal-backdrop open"
          id="proposalReviewModal"
          style={{ zIndex: 1100 }}
          onClick={(e) => {
            if (e.target.id === 'proposalReviewModal') setIsReviewOpen(false);
          }}
        >
          <div
            className="modal-dialog"
            style={{
              maxWidth: '860px',
              width: '95vw',
              maxHeight: '92vh',
              background: '#FAF7F0',
            }}
          >
            {/* Review Header Bar */}
            <div
              className="modal-header"
              style={{
                background: '#FFFFFF',
                borderBottom: '1px solid var(--border-color)',
                position: 'sticky',
                top: 0,
                zIndex: 10,
              }}
            >
              <div>
                <span className="badge badge-sand mb-1">
                  <span className="badge-pbi">PBI-05</span> Tinjauan Dokumen Proposal CSR
                </span>
                <h3 className="modal-title" style={{ fontSize: '1.15rem' }}>
                  {prog.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => viewProposalDocument(prog)}
                  title="Buka tampilan cetak resmi di jendela baru"
                >
                  <i className="fa-solid fa-print"></i> Format Cetak
                </button>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  onClick={handleDownload}
                  title="Unduh dokumen proposal resmi"
                >
                  <i className="fa-solid fa-download"></i> Unduh Berkas
                </button>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setIsReviewOpen(false)}
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Review Paper Content */}
            <div className="modal-body" style={{ padding: '1.5rem' }}>
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid #E5DFD3',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                  padding: '2.5rem',
                  color: '#1F2937',
                  fontFamily: 'inherit',
                }}
              >
                {/* Header Seal */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '3px double #1B382B',
                    paddingBottom: '1.25rem',
                    marginBottom: '1.5rem',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <h2
                      style={{
                        fontSize: '1.35rem',
                        fontWeight: 800,
                        color: '#1B382B',
                        margin: 0,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      CO-CARE COLLABORATION PLATFORM
                    </h2>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#64748B',
                        marginTop: '2px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        fontWeight: 600,
                      }}
                    >
                      Platform Tata Kelola Kemitraan CSR Terpadu & Berkelanjutan
                    </div>
                  </div>
                  <div
                    style={{
                      background: '#DCFCE7',
                      border: '1px solid #86EFAC',
                      color: '#166534',
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <i className="fa-solid fa-circle-check"></i> DOKUMEN RESMI TERVERIFIKASI
                  </div>
                </div>

                {/* Meta Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '0.75rem',
                    background: '#FAF7F0',
                    border: '1px solid #EBE4D6',
                    borderRadius: '8px',
                    padding: '1rem 1.25rem',
                    marginBottom: '1.75rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Nomor Dokumen:
                    </strong>
                    <span>
                      COC-PROP/{new Date().getFullYear()}/{String(prog.id || 1).padStart(4, '0')}
                    </span>
                  </div>
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Tanggal Terbit:
                    </strong>
                    <span>
                      {new Date().toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Mitra Pengusul:
                    </strong>
                    <span>{prog.partner}</span>
                  </div>
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Status Legalitas:
                    </strong>
                    <span style={{ color: '#15803D', fontWeight: 700 }}>
                      Terverifikasi Resmi Governance
                    </span>
                  </div>
                </div>

                {/* Document Title */}
                <h1
                  style={{
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: '#1B382B',
                    lineHeight: 1.35,
                    margin: '0 0 1.25rem',
                  }}
                >
                  {prog.title}
                </h1>

                {/* Section 1: Ringkasan Eksekutif */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    1. Ringkasan Eksekutif Inisiatif
                  </h4>
                  <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#374151', margin: 0 }}>
                    {prog.desc}
                  </p>
                </div>

                {/* Section 2: Latar Belakang */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    2. Latar Belakang & Analisis Permasalahan Lapangan
                  </h4>
                  <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#374151', margin: 0 }}>
                    {prog.background}
                  </p>
                </div>

                {/* Section 3: SDGs */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    3. Kesesuaian Sasaran SDGs
                  </h4>
                  <div className="flex gap-2 flex-wrap" style={{ marginTop: '6px' }}>
                    {(prog.sdgs || []).map((s, idx) => (
                      <span
                        key={idx}
                        style={{
                          background: '#FAF7F0',
                          border: '1px solid #EBE4D6',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: '#1B382B',
                        }}
                      >
                        <i className="fa-solid fa-bullseye text-green"></i> {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Section 4: Tujuan Strategis & Target Dampak */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    4. Tujuan Strategis & Target Dampak
                  </h4>
                  <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#374151', margin: 0 }}>
                    {prog.objectives}
                  </p>
                </div>

                {/* Section 5: Rencana Anggaran Biaya (RAB) */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    5. Rencana Anggaran Biaya (RAB) & Alokasi Dana
                  </h4>
                  <div style={{ overflowX: 'auto' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '0.8rem',
                        marginTop: '8px',
                      }}
                    >
                      <thead>
                        <tr style={{ background: '#F0ECE1', color: '#1B382B' }}>
                          <th style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'left' }}>
                            Komponen Anggaran
                          </th>
                          <th style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'left' }}>
                            Rincian Alokasi Kegiatan
                          </th>
                          <th style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center' }}>
                            Porsi
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', fontWeight: 600 }}>
                            Operasional & Implementasi Lapangan
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3' }}>
                            Pengadaan logistik, bibit/material, dan perlengkapan teknis lapangan
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center', fontWeight: 600 }}>
                            60%
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', fontWeight: 600 }}>
                            Pemberdayaan & Pelatihan Komunitas
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3' }}>
                            Workshop, modul edukasi, sertifikasi, dan pendampingan kader lokal
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center', fontWeight: 600 }}>
                            25%
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', fontWeight: 600 }}>
                            Monitoring, Evaluasi & Audit ESG
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3' }}>
                            Pelaporan berkala, dokumentasi dampak terukur, dan audit kepatuhan
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center', fontWeight: 600 }}>
                            15%
                          </td>
                        </tr>
                        <tr style={{ background: '#FAF7F0', fontWeight: 700 }}>
                          <td colSpan={2} style={{ padding: '10px 12px', border: '1px solid #E5DFD3' }}>
                            TOTAL USULAN ESTIMASI ANGGARAN (IDR)
                          </td>
                          <td
                            style={{
                              padding: '10px 12px',
                              border: '1px solid #E5DFD3',
                              textAlign: 'center',
                              color: '#15803D',
                              fontSize: '0.9rem',
                              fontWeight: 800,
                            }}
                          >
                            {prog.budgetFormatted}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 6: Profil Wilayah & Penerima */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    6. Profil Wilayah & Sasaran Penerima Manfaat
                  </h4>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '1rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div
                      style={{
                        background: '#FAF7F0',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: '1px solid #EBE4D6',
                      }}
                    >
                      <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>
                        WILAYAH / LOKASI PELAKSANAAN
                      </span>
                      <strong style={{ color: '#1B382B', fontSize: '0.9rem' }}>{prog.location}</strong>
                    </div>
                    <div
                      style={{
                        background: '#FAF7F0',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: '1px solid #EBE4D6',
                      }}
                    >
                      <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>
                        TARGET PENERIMA MANFAAT
                      </span>
                      <strong style={{ color: '#1B382B', fontSize: '0.9rem' }}>{prog.beneficiaries}</strong>
                    </div>
                  </div>
                </div>

                {/* Section 7: Timeline & KPI */}
                <div style={{ marginBottom: '1.75rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    7. Timeline Pelaksanaan & Indikator Keberhasilan (KPI)
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: '#374151', margin: '0 0 6px' }}>
                    <strong>Timeline:</strong> {prog.timeline}
                  </p>
                  <p style={{ fontSize: '0.82rem', color: '#374151', margin: 0 }}>
                    <strong>Indikator Kunci (KPI):</strong> {prog.kpi}
                  </p>
                </div>

                {/* Section 8: Signatures */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '2rem',
                    paddingTop: '1.5rem',
                    borderTop: '1px solid #E5DFD3',
                    textAlign: 'center',
                    fontSize: '0.78rem',
                  }}
                >
                  <div>
                    <div style={{ color: '#64748B', marginBottom: '4px' }}>Diajukan Secara Resmi Oleh:</div>
                    <div style={{ fontWeight: 700, color: '#1B382B' }}>{prog.partner}</div>
                    <div
                      style={{
                        height: '50px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#059669',
                        fontStyle: 'italic',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                      }}
                    >
                      [Tanda Tangan Digital Terverifikasi]
                    </div>
                    <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: '4px', fontWeight: 600 }}>
                      Tim Manajemen Kemitraan Mitra
                    </div>
                  </div>

                  <div>
                    <div style={{ color: '#64748B', marginBottom: '4px' }}>Divalidasi & Diverifikasi Oleh:</div>
                    <div style={{ fontWeight: 700, color: '#1B382B' }}>Co-Care Platform Governance</div>
                    <div
                      style={{
                        height: '50px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#0284C7',
                        fontStyle: 'italic',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                      }}
                    >
                      [Verifikasi Dokumen Legal Aktif]
                    </div>
                    <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: '4px', fontWeight: 600 }}>
                      Direktorat Tata Kelola & ESG Co-Care
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Review Footer */}
            <div
              className="modal-footer"
              style={{
                background: '#FFFFFF',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <span className="text-xs text-muted">
                <i className="fa-solid fa-shield-halved text-green"></i> Dokumen resmi terdaftar di repositori kepatuhan CSR Co-Care.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsReviewOpen(false)}
                >
                  Tutup Pratinjau
                </button>
                <button
                  type="button"
                  className="btn btn-green"
                  onClick={handleDownload}
                >
                  <i className="fa-solid fa-download"></i> Unduh Dokumen ({prog.proposalFile || 'Proposal_Program.pdf'})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
  );
}

