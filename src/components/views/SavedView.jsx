'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function SavedView() {
  const {
    programs,
    partners,
    savedProgramIds,
    toggleBookmark,
    interests,
    workspaces,
    fetchWorkspaces,
    createWorkspace,
    setSelectedWorkspaceId,
    workspaceData,
    switchView,
    openModal,
    currentUser,
    fetchInterests,
    updateInterestStatus,
    deleteInterestData,
  } = useApp();

  const [subTab, setSubTab] = useState('saved');
  const [actionId, setActionId] = useState(null);
  const [openingWorkspace, setOpeningWorkspace] = useState(false);

  const savedPrograms = programs.filter((p) => savedProgramIds.includes(p.id));
  const mutualMatches = interests.filter((i) => i.status === 'ACCEPTED' || i.status === 'Mutual Match');
  const activeWorkspaces = workspaces.filter(
    (w) => w.status === 'ACTIVE' || !w.status || w.status === 'Sedang Berjalan'
  );

  // Fetch interests & workspaces on mount
  useEffect(() => {
    if (currentUser?.id) {
      fetchInterests({ companyId: currentUser.id });
    } else {
      fetchInterests({});
    }
    fetchWorkspaces();
  }, [currentUser?.id, fetchInterests, fetchWorkspaces]);

  // Handle entering workspace for a specific mutual match
  const handleEnterWorkspace = async (m) => {
    setOpeningWorkspace(true);
    try {
      let targetWs = workspaces.find((w) => String(w.matchId) === String(m.id));
      if (!targetWs) {
        const prog = programs.find((p) => p.id === m.programId);
        const partner = partners.find((p) => String(p.id) === String(m.partnerId));
        const payload = {
          matchId: m.id,
          companyId: m.companyId,
          partnerId: m.partnerId,
          name: prog?.title || 'Ruang Kolaborasi Proyek',
          description:
            m.note ||
            m.reason ||
            `Inisiatif kolaborasi terverifikasi antara ${m.companyName || 'Perusahaan'} dan ${partner?.name || 'Mitra'}.`,
          startDate: new Date().toISOString().split('T')[0],
          endDate: '2027-12-31',
        };
        targetWs = await createWorkspace(payload);
      }
      if (targetWs?.id) {
        setSelectedWorkspaceId(targetWs.id);
      }
      switchView('workspace');
    } finally {
      setOpeningWorkspace(false);
    }
  };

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
              <span className="tab-counter highlight">{mutualMatches.length}</span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'collabs' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('collabs')}
            >
              <i className="fa-solid fa-spinner"></i>
              <span>Kolaborasi Aktif</span>
              <span className={`tab-counter ${activeWorkspaces.length > 0 ? 'highlight' : ''}`}>
                {activeWorkspaces.length}
              </span>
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
                interests.length === 0 ? (
                  <div className="empty-state-editorial">
                    <div className="empty-state-icon">
                      <i className="fa-regular fa-paper-plane text-muted"></i>
                    </div>
                    <h3 style={{ color: '#FFF' }}>Belum Ada Ketertarikan yang Dikirim</h3>
                    <p className="text-dark-secondary text-sm mt-1">
                      Jelajahi program CSR dan kirim minat Anda untuk memulai inisiatif kolaborasi bersama mitra.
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
                    {interests.map((item) => {
                      const prog =
                        programs.find((p) => p.id === item.programId) || programs[0];
                      const status = item.status || 'PENDING';
                      const isPending = status === 'PENDING' || status === 'Menunggu Respon Mitra';
                      const isAccepted = status === 'ACCEPTED' || status === 'Mutual Match';
                      const isRejected = status === 'REJECTED';
                      const isCancelled = status === 'CANCELLED';

                      return (
                        <div
                          key={item.id}
                          className="dark-program-card"
                          style={{
                            borderColor: isAccepted
                              ? 'var(--accent-green)'
                              : isPending
                              ? 'rgba(234, 179, 8, 0.4)'
                              : 'var(--border-dark)',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={prog?.img} alt={prog?.title || 'Program CSR'} />
                            {isAccepted && (
                              <span className="badge badge-green card-badge-floating">
                                <i className="fa-solid fa-handshake"></i> Mutual Match
                              </span>
                            )}
                            {isPending && (
                              <span
                                className="badge card-badge-floating"
                                style={{ background: '#FEF3C7', color: '#92400E', fontWeight: 700 }}
                              >
                                <i className="fa-solid fa-clock"></i> Menunggu Respon Mitra
                              </span>
                            )}
                            {isRejected && (
                              <span className="badge badge-danger card-badge-floating">
                                <i className="fa-solid fa-circle-xmark"></i> Ditolak Mitra
                              </span>
                            )}
                            {isCancelled && (
                              <span
                                className="badge card-badge-floating"
                                style={{
                                  background: 'rgba(15, 23, 42, 0.8)',
                                  color: '#94A3B8',
                                  border: '1px solid #475569',
                                }}
                              >
                                <i className="fa-solid fa-ban"></i> Dibatalkan
                              </span>
                            )}
                          </div>

                          <div className="dark-card-body">
                            <h4 className="dark-card-title">{prog?.title || 'Program CSR'}</h4>
                            <p className="dark-card-org">
                              {prog?.partner || 'Mitra Pelaksana'} •{' '}
                              <span style={{ color: '#94A3B8' }}>{item.date || 'Baru Saja'}</span>
                            </p>

                            {/* Note / Pesan Minat */}
                            <div
                              style={{
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                borderRadius: 'var(--radius-md)',
                                padding: '0.65rem 0.85rem',
                                marginBottom: '0.75rem',
                              }}
                            >
                              <p
                                className="text-xs"
                                style={{ color: '#94A3B8', marginBottom: '0.25rem', fontWeight: 600 }}
                              >
                                <i className="fa-regular fa-comment-dots" style={{ marginRight: 5 }}></i>
                                Catatan Pengajuan:
                              </p>
                              <p
                                className="text-sm"
                                style={{
                                  color: '#E2E8F0',
                                  lineHeight: 1.45,
                                  fontStyle: item.note ? 'normal' : 'italic',
                                }}
                              >
                                {item.note || 'Tidak ada catatan tambahan.'}
                              </p>
                            </div>

                            {/* Respon / Alasan dari Mitra jika ada */}
                            {item.reason && (
                              <div
                                style={{
                                  background: isAccepted
                                    ? 'rgba(74, 222, 128, 0.1)'
                                    : 'rgba(239, 68, 68, 0.1)',
                                  border: isAccepted
                                    ? '1px solid rgba(74, 222, 128, 0.3)'
                                    : '1px solid rgba(239, 68, 68, 0.3)',
                                  borderRadius: 'var(--radius-md)',
                                  padding: '0.65rem 0.85rem',
                                  marginBottom: '0.75rem',
                                }}
                              >
                                <p
                                  className="text-xs"
                                  style={{
                                    color: isAccepted ? '#86EFAC' : '#FCA5A5',
                                    marginBottom: '0.25rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  <i
                                    className={`fa-solid ${isAccepted ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
                                    style={{ marginRight: 5 }}
                                  ></i>
                                  {isAccepted ? 'Catatan Mitra (Diterima):' : 'Alasan Penolakan:'}
                                </p>
                                <p
                                  className="text-sm"
                                  style={{ color: '#F8FAFC', lineHeight: 1.45 }}
                                >
                                  {item.reason}
                                </p>
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="dark-card-actions">
                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    disabled={actionId === item.id}
                                    onClick={async () => {
                                      setActionId(item.id);
                                      await updateInterestStatus(item.id, 'CANCELLED');
                                      setActionId(null);
                                    }}
                                  >
                                    <i className="fa-solid fa-ban text-xs"></i>{' '}
                                    {actionId === item.id ? 'Membatalkan...' : 'Batalkan'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() =>
                                      openModal('programDetail', { programId: prog.id })
                                    }
                                  >
                                    Detail Program
                                  </button>
                                </>
                              )}

                              {isAccepted && (
                                <button
                                  type="button"
                                  className="btn btn-green btn-sm w-full"
                                  disabled={openingWorkspace}
                                  onClick={() => handleEnterWorkspace(item)}
                                >
                                  <i className="fa-solid fa-arrow-right-to-bracket"></i>{' '}
                                  {openingWorkspace ? 'Membuka...' : 'Masuk Ruang Kolaborasi'}
                                </button>
                              )}

                              {(isRejected || isCancelled) && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={actionId === item.id}
                                    onClick={async () => {
                                      setActionId(item.id);
                                      await deleteInterestData(item.id);
                                      setActionId(null);
                                    }}
                                  >
                                    <i className="fa-solid fa-trash-can text-xs"></i>{' '}
                                    {actionId === item.id ? 'Menghapus...' : 'Hapus Riwayat'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() =>
                                      openModal('programDetail', { programId: prog.id })
                                    }
                                  >
                                    Detail Program
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {subTab === 'mutual' && (
                mutualMatches.length === 0 ? (
                  <div className="empty-state-editorial">
                    <div className="empty-state-icon">
                      <i className="fa-solid fa-handshake text-muted"></i>
                    </div>
                    <h3 style={{ color: '#FFF' }}>Belum Ada Mutual Match</h3>
                    <p className="text-dark-secondary text-sm mt-1">
                      Mutual match akan terbentuk setelah mitra menyetujui (ACCEPT) pengajuan ketertarikan Anda.
                    </p>
                  </div>
                ) : (
                  <div className="saved-items-grid">
                    {mutualMatches.map((m) => {
                      const prog = programs.find((p) => p.id === m.programId) || programs[0];
                      return (
                        <div
                          key={m.id}
                          className="dark-program-card"
                          style={{ borderColor: 'var(--accent-green)' }}
                        >
                          <div className="dark-card-media">
                            <img src={prog?.img} alt="Mutual Match" />
                            <span className="badge badge-green card-badge-floating">
                              <i className="fa-solid fa-handshake"></i> Mutual Match
                            </span>
                          </div>
                          <div className="dark-card-body">
                            <h4 className="dark-card-title">{prog?.title}</h4>
                            <p className="dark-card-org">{prog?.partner}</p>
                            <p className="text-sm text-dark-secondary mb-3">
                              {m.reason || 'Kedua belah pihak telah menyetujui kriteria kolaborasi. Ruang kerja bersama siap digunakan.'}
                            </p>
                            <div className="dark-card-actions">
                              <button
                                type="button"
                                className="btn btn-green w-full"
                                disabled={openingWorkspace}
                                onClick={() => handleEnterWorkspace(m)}
                              >
                                <i className="fa-solid fa-arrow-right-to-bracket"></i>{' '}
                                {openingWorkspace ? 'Membuka...' : 'Masuk Ruang Kolaborasi'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {subTab === 'collabs' && (
                activeWorkspaces.length === 0 ? (
                  <div className="empty-state-editorial">
                    <div className="empty-state-icon">
                      <i className="fa-solid fa-folder-open text-muted"></i>
                    </div>
                    <h3 style={{ color: '#FFF' }}>Belum Ada Kolaborasi Aktif</h3>
                    <p className="text-dark-secondary text-sm mt-1">
                      Buka tab <strong>Mutual Match</strong> dan klik tombol &quot;Masuk Ruang Kolaborasi&quot; untuk mengaktifkan ruang proyek.
                    </p>
                  </div>
                ) : (
                  <div className="saved-items-grid">
                    {activeWorkspaces.map((ws) => {
                      const match = interests.find((i) => String(i.id) === String(ws.matchId));
                      const prog = programs.find((p) => p.id === match?.programId);
                      const partner = partners.find(
                        (p) => String(p.id) === String(ws.partnerId || match?.partnerId)
                      );
                      const sponsor = match?.companyName || currentUser?.org || 'PT Pertiwi Nusantara';

                      return (
                        <div
                          key={ws.id}
                          className="dash-panel"
                          style={{
                            background: 'var(--bg-dark-surface)',
                            borderColor: 'var(--border-dark)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div>
                            <div className="flex justify-between items-start mb-3">
                              <span className="badge badge-green">
                                <i className="fa-solid fa-circle-check" style={{ marginRight: 4 }}></i>
                                Proyek Aktif
                              </span>
                              <span className="text-xs text-muted">
                                {ws.startDate || '2026'} &mdash; {ws.endDate || '2027'}
                              </span>
                            </div>
                            <h4 style={{ color: '#FFF', fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                              {ws.name}
                            </h4>
                            <p className="text-xs text-dark-secondary mb-3">
                              Kemitraan: <strong>{sponsor}</strong> &amp;{' '}
                              <strong style={{ color: '#86EFAC' }}>{partner?.name || 'Yayasan Mitra'}</strong>
                            </p>
                            <p className="text-xs text-muted mb-4" style={{ lineHeight: 1.45 }}>
                              {ws.description || prog?.desc || 'Ruang kerja proyek kolaborasi resmi.'}
                            </p>
                          </div>

                          <div className="pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                            <button
                              type="button"
                              className="btn btn-green btn-sm w-full"
                              onClick={() => {
                                setSelectedWorkspaceId(ws.id);
                                switchView('workspace');
                              }}
                            >
                              <i className="fa-solid fa-arrow-right-to-bracket"></i> Buka Ruang Kerja
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

