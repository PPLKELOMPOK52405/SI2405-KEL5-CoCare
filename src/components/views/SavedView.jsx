'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function SavedView() {
  const {
    programs,
    savedProgramIds,
    toggleBookmark,
    interests,
    workspaceData,
    switchView,
    openModal,
  } = useApp();

  const [subTab, setSubTab] = useState('saved');

  const savedPrograms = programs.filter((p) => savedProgramIds.includes(p.id));

  return (
    <main className="view-section active" id="view-saved">
      <div className="saved-dark-view">
        <div className="dark-page-container">
          {/* Top row with minimal mark & close button */}
          <div className="dark-header-row">
            <div className="dark-brand-mark">
              <i className="fa-solid fa-bookmark"></i>
            </div>
            <span
              className="badge badge-sand"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#FFF' }}
            >
              Co-Care Shortlist Hub
            </span>
            <button
              type="button"
              className="menu-trigger-btn"
              style={{
                background: 'transparent',
                borderColor: 'rgba(255,255,255,0.2)',
                color: '#FFF',
              }}
              onClick={() => switchView('landing')}
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>

          {/* Shortlist Hub Editorial Header */}
          <div className="saved-hub-hero">
            <div className="saved-hub-badge">
              <span className="hub-pill-tag">
                <i className="fa-solid fa-layer-group text-green"></i> Workspace Pipeline
              </span>
            </div>
            <h2 className="saved-hub-title">Program Pilihan & Jalur Kolaborasi</h2>
            <p className="saved-hub-subtitle">
              Kelola shortlist program CSR yang tersimpan, pantau status pengajuan ketertarikan, dan
              akses mutual match kolaborasi Anda.
            </p>
          </div>

          {/* Clean Segmented Navigation Tab Bar */}
          <div className="saved-nav-segmented-tabs">
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'saved' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('saved')}
            >
              <i className="fa-regular fa-bookmark"></i>
              <span>Tersimpan</span>
              <span className="tab-counter" id="darkSavedCounter">
                {savedPrograms.length}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'interests' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('interests')}
            >
              <i className="fa-regular fa-paper-plane"></i>
              <span>Ketertarikan</span>
              <span className="tab-counter">{interests.length}</span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'mutual' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('mutual')}
            >
              <i className="fa-solid fa-handshake"></i>
              <span>Mutual Match</span>
              <span className="tab-counter highlight">1</span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'collabs' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('collabs')}
            >
              <i className="fa-solid fa-spinner"></i>
              <span>Kolaborasi Aktif</span>
              <span className="tab-counter">1</span>
            </button>
          </div>

          {/* Saved Results Section */}
          <div className="saved-results-container">
            <div className="saved-results-header">
              <h3 style={{ color: '#FFF', fontSize: '1.25rem' }}>
                {subTab === 'saved' && 'Daftar Program Tersimpan (Shortlist)'}
                {subTab === 'interests' && 'Pengajuan Ketertarikan yang Dikirim'}
                {subTab === 'mutual' && 'Mutual Match (Saling Tertarik & Siap Kolaborasi)'}
                {subTab === 'collabs' && 'Proyek Kolaborasi yang Sedang Berjalan'}
              </h3>
              <span
                className="badge badge-sand"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#FFF' }}
              >
                <span className="badge-pbi">PBI-08 & PBI-09</span> Shortlist & Matching
              </span>
            </div>

            <div id="savedResultsContainer">
              {subTab === 'saved' && (
                savedPrograms.length === 0 ? (
                  <div className="empty-state-editorial">
                    <div className="empty-state-icon">
                      <i className="fa-regular fa-bookmark text-muted"></i>
                    </div>
                    <h3 style={{ color: '#FFF' }}>Belum Ada Program yang Disimpan</h3>
                    <p className="text-dark-secondary text-sm mt-1">
                      Jelajahi program CSR di katalog dan klik ikon bookmark untuk memasukkannya ke
                      shortlist.
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm mt-4"
                      onClick={() => switchView('explore')}
                    >
                      Jelajahi Program Sekarang
                    </button>
                  </div>
                ) : (
                  <div className="saved-items-grid">
                    {savedPrograms.map((prog) => (
                      <div className="dark-program-card" key={prog.id}>
                        <div className="dark-card-media">
                          <img src={prog.img} alt={prog.title} />
                          <span className="badge badge-sand card-badge-floating">
                            {prog.category}
                          </span>
                        </div>
                        <div className="dark-card-body">
                          <h4 className="dark-card-title">{prog.title}</h4>
                          <p className="dark-card-org">
                            {prog.partner} • {prog.location}
                          </p>
                          <p className="text-sm text-green font-semibold mb-2">
                            {prog.budgetFormatted}
                          </p>
                          <div className="dark-card-actions">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={(e) => toggleBookmark(prog.id, e)}
                            >
                              <i className="fa-solid fa-trash-can text-xs"></i> Hapus
                            </button>
                            <button
                              type="button"
                              className="btn btn-green btn-sm"
                              onClick={() => openModal('programDetail', { programId: prog.id })}
                            >
                              Buka Detail & Ajukan
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {subTab === 'interests' && (
                <div
                  className="dash-panel"
                  style={{
                    background: 'var(--bg-dark-surface)',
                    borderColor: 'var(--border-dark)',
                  }}
                >
                  <table className="editorial-table" style={{ color: '#FFF' }}>
                    <thead>
                      <tr style={{ borderColor: 'var(--border-dark)' }}>
                        <th>Program CSR</th>
                        <th>Tanggal Pengajuan</th>
                        <th>Status Respon</th>
                        <th>Catatan Proposal</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interests.map((item) => {
                        const prog =
                          programs.find((p) => p.id === item.programId) || programs[0];
                        return (
                          <tr key={item.id}>
                            <td>
                              <strong>{prog.title}</strong>
                              <br />
                              <span className="text-xs text-dark-secondary">{prog.partner}</span>
                            </td>
                            <td>{item.date}</td>
                            <td>
                              <span className="badge badge-green">{item.status}</span>
                            </td>
                            <td className="text-xs text-dark-secondary">{item.note}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  openModal('programDetail', { programId: prog.id })
                                }
                              >
                                Tinjau
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {subTab === 'mutual' && (
                <div className="saved-items-grid">
                  <div
                    className="dark-program-card"
                    style={{ borderColor: 'var(--accent-green)' }}
                  >
                    <div className="dark-card-media">
                      <img src={programs[0]?.img} alt="Mutual Match" />
                      <span className="badge badge-green card-badge-floating">
                        <i className="fa-solid fa-handshake"></i> Mutual Match 98%
                      </span>
                    </div>
                    <div className="dark-card-body">
                      <h4 className="dark-card-title">{programs[0]?.title}</h4>
                      <p className="dark-card-org">{programs[0]?.partner}</p>
                      <p className="text-sm text-dark-secondary mb-3">
                        Kedua belah pihak telah menyetujui kriteria kolaborasi. Ruang kerja bersama
                        siap digunakan.
                      </p>
                      <div className="dark-card-actions">
                        <button
                          type="button"
                          className="btn btn-green w-full"
                          onClick={() => switchView('workspace')}
                        >
                          <i className="fa-solid fa-arrow-right-to-bracket"></i> Masuk Ruang
                          Kolaborasi
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {subTab === 'collabs' && (
                <div
                  className="dash-panel"
                  style={{
                    background: 'var(--bg-dark-surface)',
                    borderColor: 'var(--border-dark)',
                  }}
                >
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h4 style={{ color: '#FFF' }}>{workspaceData.projectName}</h4>
                      <p className="text-xs text-dark-secondary">
                        Kemitraan: {workspaceData.company} & {workspaceData.partner}
                      </p>
                    </div>
                    <span className="badge badge-green">
                      Progress: {workspaceData.progressPercent}% Selesai
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-green btn-sm"
                    onClick={() => switchView('workspace')}
                  >
                    <i className="fa-solid fa-arrow-right"></i> Buka Workspace Proyek
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

