'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';

export default function SavedView() {
  const {
    programs,
    savedProgramIds,
    shortlists,
    recommendations,
    addToShortlist,
    updateShortlist,
    removeFromShortlist,
    reorderShortlist,
    interests,
    workspaceData,
    switchView,
    openModal,
  } = useApp();

  const [subTab, setSubTab] = useState('saved');
  const [selectedCompareIds, setSelectedCompareIds] = useState([]);
  const [editingNotesId, setEditingNotesId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [expandedReasonsId, setExpandedReasonsId] = useState(null);

  // Fallback enriched shortlist data
  const shortlistItems = useMemo(() => {
    const list =
      Array.isArray(shortlists) && shortlists.length > 0
        ? shortlists
        : (programs || [])
          .filter((p) => (savedProgramIds || []).includes(p.id))
          .map((p, idx) => ({
            ...p,
            shortlistId: p.id,
            programId: p.id,
            order: idx + 1,
            notes: '',
            matchScore: p.matchScore || 90,
            matchReasons: [
              'Mitra pengelola telah diverifikasi resmi oleh Governance Co-Care.',
              `Fokus SDGs sejalan dengan target: ${(p.sdgs || []).join(', ')}.`,
            ],
            partnerVerified: Boolean(p.verified),
          }));

    return [...list].sort((a, b) => {
      const orderDiff = (a?.order || 0) - (b?.order || 0);
      if (orderDiff !== 0) return orderDiff;
      const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeA - timeB;
    });
  }, [shortlists, programs, savedProgramIds]);

  // Candidates for comparison
  const comparisonCandidates = useMemo(() => {
    if (selectedCompareIds.length >= 2) {
      return selectedCompareIds
        .map((id) => {
          const fromShortlist = shortlistItems.find((s) => s.id === id || s.programId === id);
          if (fromShortlist) return fromShortlist;
          const fromRec = (recommendations || []).find((r) => r.id === id);
          if (fromRec) return fromRec;
          return (programs || []).find((p) => p.id === id);
        })
        .filter(Boolean);
    }
    // Default: first 2 items of shortlist if available
    if (shortlistItems.length >= 2) {
      return shortlistItems.slice(0, 2);
    }
    return shortlistItems;
  }, [selectedCompareIds, shortlistItems, recommendations, programs]);

  const toggleCompareId = (id) => {
    setSelectedCompareIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleMoveOrder = async (index, direction) => {
    const newItems = [...shortlistItems];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;

    const orderedIds = newItems.map((item) => item.shortlistId || item.id);
    await reorderShortlist(orderedIds);
  };

  const handleSaveNotes = async (id) => {
    await updateShortlist(id, { notes: notesDraft });
    setEditingNotesId(null);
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
              title="Kembali ke Beranda"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>

          {/* Shortlist Hub Editorial Header */}
          <div className="saved-hub-hero">
            <div className="saved-hub-badge">
              <span className="hub-pill-tag">
                <i className="fa-solid fa-layer-group text-green"></i> Partner Recommendation & Shortlist
              </span>
            </div>
            <h2 className="saved-hub-title">Shortlist Kandidat & Rekomendasi Mitra CSR</h2>
            <p className="saved-hub-subtitle">
              Kelola kandidat mitra CSR pilihan dalam shortlist privat, evaluasi skor kecocokan beserta alasan rekomendasi, bandingkan kandidat secara komparatif, dan sesuaikan prioritas kolaborasi Anda.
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
              <span>Shortlist Privat</span>
              <span className="tab-counter" id="darkSavedCounter">
                {shortlistItems.length}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'recommendations' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('recommendations')}
            >
              <i className="fa-solid fa-wand-magic-sparkles text-green"></i>
              <span>Rekomendasi Cerdas</span>
              <span className="tab-counter highlight">
                {recommendations.length > 0 ? recommendations.length : 'Baru'}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'compare' ? 'active-pill' : ''}`}
              onClick={() => setSubTab('compare')}
            >
              <i className="fa-solid fa-code-compare"></i>
              <span>Bandingkan Kandidat</span>
              {selectedCompareIds.length >= 2 && (
                <span className="tab-counter highlight">{selectedCompareIds.length}</span>
              )}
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

          {/* Results Container */}
          <div className="saved-results-container">
            <div className="saved-results-header">
              <h3 style={{ color: '#FFF', fontSize: '1.25rem' }}>
                {subTab === 'saved' && 'Daftar Shortlist Privat Kandidat Mitra CSR'}
                {subTab === 'recommendations' && 'Rekomendasi Mitra & Program Aktif Terverifikasi'}
                {subTab === 'compare' && 'Matriks Komparasi Kandidat Mitra CSR'}
                {subTab === 'interests' && 'Pengajuan Ketertarikan yang Dikirim'}
                {subTab === 'mutual' && 'Mutual Match (Saling Tertarik & Siap Kolaborasi)'}
                {subTab === 'collabs' && 'Proyek Kolaborasi yang Sedang Berjalan'}
              </h3>
              <div className="flex items-center gap-2">
                {subTab === 'saved' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ background: 'rgba(255,255,255,0.08)', color: '#FFF', borderColor: 'rgba(255,255,255,0.2)' }}
                    onClick={() => setSubTab('recommendations')}
                  >
                    <i className="fa-solid fa-plus text-xs"></i> Tambah dari Rekomendasi
                  </button>
                )}
                {subTab === 'recommendations' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ background: 'rgba(255,255,255,0.08)', color: '#FFF', borderColor: 'rgba(255,255,255,0.2)' }}
                    onClick={() => openModal('createMatchingCriteria')}
                  >
                    <i className="fa-solid fa-sliders text-xs text-green"></i> Atur Kriteria Matching
                  </button>
                )}
                <span
                  className="badge badge-sand"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#FFF' }}
                >
                  <span className="badge-pbi">PBI-08</span> Shortlist & Rekomendasi
                </span>
              </div>
            </div>

            <div id="savedResultsContainer">
              {/* SUBTAB 1: SHORTLIST PRIVAT */}
              {subTab === 'saved' && (
                shortlistItems.length === 0 ? (
                  <div className="empty-state-editorial">
                    <div className="empty-state-icon">
                      <i className="fa-regular fa-bookmark text-muted"></i>
                    </div>
                    <h3 style={{ color: '#FFF' }}>Shortlist Privat Masih Kosong</h3>
                    <p className="text-dark-secondary text-sm mt-1">
                      Belum ada kandidat program atau mitra yang disimpan. Telusuri rekomendasi cerdas mitra terverifikasi untuk menambahkan kandidat ke shortlist privat Anda.
                    </p>
                    <div className="flex gap-2 justify-center mt-4">
                      <button
                        type="button"
                        className="btn btn-green btn-sm"
                        onClick={() => setSubTab('recommendations')}
                      >
                        <i className="fa-solid fa-wand-magic-sparkles"></i> Buka Rekomendasi Cerdas
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => switchView('explore')}
                      >
                        Jelajahi Katalog Program
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="saved-items-grid">
                    {shortlistItems.map((prog, index) => {
                      const isCompareSelected = selectedCompareIds.includes(prog.programId || prog.id);
                      const isExpandedReasons = expandedReasonsId === (prog.shortlistId || prog.id);
                      const isEditingThisNote = editingNotesId === (prog.shortlistId || prog.id);

                      return (
                        <div
                          className="dark-program-card"
                          key={prog.shortlistId || prog.id}
                          style={{
                            position: 'relative',
                            border: isCompareSelected ? '2px solid var(--accent-green)' : '1px solid var(--border-dark)',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={prog.img} alt={prog.title} />
                            <div className="card-badge-floating flex items-center gap-1.5" style={{ top: '12px', left: '12px' }}>
                              <span className="badge badge-green" style={{ fontWeight: 700, padding: '4px 8px' }}>
                                <i className="fa-solid fa-sparkles text-xs"></i> {prog.matchScore}% Match
                              </span>
                              <span className="badge badge-sand" style={{ background: 'rgba(0,0,0,0.6)', color: '#FFF' }}>
                                #{prog.order || index + 1} Prioritas
                              </span>
                            </div>
                            <span className="badge badge-sand card-badge-floating" style={{ top: '12px', right: '12px' }}>
                              {prog.category}
                            </span>
                          </div>

                          <div className="dark-card-body">
                            <div className="flex justify-between items-start gap-2 mb-1">
                              <h4 className="dark-card-title" style={{ fontSize: '1rem', lineHeight: '1.4' }}>
                                {prog.title}
                              </h4>
                            </div>

                            <p className="dark-card-org" style={{ marginBottom: '8px' }}>
                              <i className="fa-solid fa-building-ngo text-green text-xs"></i> {prog.partner}
                              {prog.partnerVerified !== false && (
                                <span className="text-green ml-1" title="Mitra Terverifikasi">
                                  <i className="fa-solid fa-circle-check text-xs"></i>
                                </span>
                              )}
                              <span className="text-muted mx-1">•</span>
                              <i className="fa-solid fa-location-dot text-xs text-muted"></i> {prog.location}
                            </p>

                            <p className="text-sm text-green font-semibold mb-2">
                              {prog.budgetFormatted || `Rp ${Number(prog.budget || 0).toLocaleString('id-ID')}`}
                            </p>

                            {/* SDGs Tags */}
                            {Array.isArray(prog.sdgs) && prog.sdgs.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-3">
                                {prog.sdgs.map((sdg, sIdx) => (
                                  <span
                                    key={sIdx}
                                    style={{
                                      fontSize: '0.68rem',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      background: 'rgba(255,255,255,0.06)',
                                      color: '#E0E0E0',
                                    }}
                                  >
                                    {sdg}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Match Reasons Toggle */}
                            <div className="mb-3" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '8px' }}>
                              <button
                                type="button"
                                className="flex items-center justify-between w-full text-xs text-dark-secondary hover:text-green"
                                style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
                                onClick={() => setExpandedReasonsId(isExpandedReasons ? null : (prog.shortlistId || prog.id))}
                              >
                                <span className="font-semibold text-green">
                                  <i className="fa-solid fa-circle-info mr-1"></i>
                                  {prog.matchReasons?.length || 2} Alasan Rekomendasi
                                </span>
                                <i className={`fa-solid ${isExpandedReasons ? 'fa-chevron-up' : 'fa-chevron-down'} text-xs`}></i>
                              </button>

                              {isExpandedReasons && (
                                <ul className="mt-2 space-y-1 pl-3 text-xs text-dark-secondary" style={{ listStyleType: 'disc' }}>
                                  {(prog.matchReasons || [
                                    'Mitra pengelola telah diverifikasi resmi oleh Governance Co-Care.',
                                    'Program aktif dan membuka peluang kemitraan CSR.',
                                  ]).map((reason, rIdx) => (
                                    <li key={rIdx} style={{ lineHeight: '1.4' }}>{reason}</li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            {/* Private Notes Section */}
                            <div
                              className="mb-3 p-2.5 rounded"
                              style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.07)',
                              }}
                            >
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-semibold text-muted flex items-center gap-1">
                                  <i className="fa-regular fa-note-sticky text-green"></i> Catatan Privat Perusahaan
                                </span>
                                {!isEditingThisNote && (
                                  <button
                                    type="button"
                                    className="text-xs text-green hover:underline"
                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                                    onClick={() => {
                                      setEditingNotesId(prog.shortlistId || prog.id);
                                      setNotesDraft(prog.notes || '');
                                    }}
                                  >
                                    <i className="fa-solid fa-pen-to-square"></i> {prog.notes ? 'Edit' : 'Tambah'}
                                  </button>
                                )}
                              </div>

                              {isEditingThisNote ? (
                                <div className="space-y-2 mt-1">
                                  <textarea
                                    className="w-full text-xs p-2 rounded"
                                    style={{
                                      background: 'rgba(0,0,0,0.3)',
                                      color: '#FFF',
                                      border: '1px solid var(--accent-green)',
                                      minHeight: '60px',
                                      resize: 'vertical',
                                    }}
                                    placeholder="Tulis catatan evaluasi internal tim CSR Anda untuk kandidat ini..."
                                    value={notesDraft}
                                    onChange={(e) => setNotesDraft(e.target.value)}
                                  />
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                                      onClick={() => setEditingNotesId(null)}
                                    >
                                      Batal
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-green btn-sm"
                                      style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                                      onClick={() => handleSaveNotes(prog.shortlistId || prog.id)}
                                    >
                                      Simpan
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-dark-secondary italic" style={{ margin: 0 }}>
                                  {prog.notes || 'Belum ada catatan privat untuk kandidat ini.'}
                                </p>
                              )}
                            </div>

                            {/* Order adjustment & Comparison Checkbox */}
                            <div className="flex justify-between items-center mb-3 text-xs">
                              <label className="flex items-center gap-1.5 cursor-pointer text-muted hover:text-white">
                                <input
                                  type="checkbox"
                                  checked={isCompareSelected}
                                  onChange={() => toggleCompareId(prog.programId || prog.id)}
                                />
                                <span>Pilih Bandingkan</span>
                              </label>

                              <div className="flex items-center gap-1">
                                <span className="text-muted text-xs mr-1">Urutan:</span>
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '2px 6px', fontSize: '0.7rem', opacity: index === 0 ? 0.4 : 1 }}
                                  onClick={() => handleMoveOrder(index, 'up')}
                                  title="Naikkan Prioritas"
                                >
                                  <i className="fa-solid fa-chevron-up"></i>
                                </button>
                                <button
                                  type="button"
                                  disabled={index === shortlistItems.length - 1}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '2px 6px', fontSize: '0.7rem', opacity: index === shortlistItems.length - 1 ? 0.4 : 1 }}
                                  onClick={() => handleMoveOrder(index, 'down')}
                                  title="Turunkan Prioritas"
                                >
                                  <i className="fa-solid fa-chevron-down"></i>
                                </button>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="dark-card-actions">
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => removeFromShortlist(prog.shortlistId || prog.id)}
                              >
                                <i className="fa-solid fa-trash-can text-xs"></i> Hapus
                              </button>
                              <button
                                type="button"
                                className="btn btn-green btn-sm"
                                onClick={() => openModal('programDetail', { programId: prog.programId || prog.id })}
                              >
                                Buka Detail & Ajukan
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {/* SUBTAB 2: REKOMENDASI CERDAS MITRA */}
              {subTab === 'recommendations' && (
                <div>
                  <div
                    className="p-4 rounded-lg mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3"
                    style={{
                      background: 'linear-gradient(135deg, rgba(46,125,50,0.15) 0%, rgba(27,94,32,0.05) 100%)',
                      border: '1px solid rgba(76,175,80,0.3)',
                    }}
                  >
                    <div>
                      <h4 className="text-white font-semibold flex items-center gap-2">
                        <i className="fa-solid fa-wand-magic-sparkles text-green"></i> Algoritma Matching Mitra Aktif & Terverifikasi
                      </h4>
                      <p className="text-xs text-dark-secondary mt-1">
                        Menampilkan program aktif dari organisasi berstatus Verified yang telah diurutkan berdasarkan kesesuaian target SDGs, wilayah operasional, dan pagu anggaran perusahaan Anda.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm whitespace-nowrap"
                      style={{ background: 'rgba(255,255,255,0.1)', color: '#FFF', borderColor: 'rgba(255,255,255,0.2)' }}
                      onClick={() => openModal('createMatchingCriteria')}
                    >
                      <i className="fa-solid fa-sliders text-green"></i> Sesuaikan Kriteria CSR
                    </button>
                  </div>

                  <div className="saved-items-grid">
                    {(recommendations.length > 0 ? recommendations : programs.filter((p) => p.verified && p.status !== 'Selesai')).map((prog) => {
                      const isShortlisted = savedProgramIds.includes(prog.id) || prog.isShortlisted;
                      const isCompareSelected = selectedCompareIds.includes(prog.id);

                      return (
                        <div
                          className="dark-program-card"
                          key={prog.id}
                          style={{
                            border: isShortlisted
                              ? '1px solid rgba(76,175,80,0.4)'
                              : '1px solid var(--border-dark)',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={prog.img} alt={prog.title} />
                            <div className="card-badge-floating flex items-center gap-1.5" style={{ top: '12px', left: '12px' }}>
                              <span className="badge badge-green" style={{ fontWeight: 700, padding: '4px 8px' }}>
                                <i className="fa-solid fa-sparkles text-xs"></i> {prog.matchScore || 95}% Match
                              </span>
                              <span className="badge badge-sand" style={{ background: 'rgba(0,0,0,0.6)', color: '#FFF' }}>
                                <i className="fa-solid fa-circle-check text-green text-xs mr-1"></i> Verified
                              </span>
                            </div>
                            <span className="badge badge-sand card-badge-floating" style={{ top: '12px', right: '12px' }}>
                              {prog.category}
                            </span>
                          </div>

                          <div className="dark-card-body">
                            <h4 className="dark-card-title" style={{ fontSize: '1rem', lineHeight: '1.4' }}>
                              {prog.title}
                            </h4>
                            <p className="dark-card-org" style={{ marginBottom: '8px' }}>
                              <i className="fa-solid fa-building-ngo text-green text-xs"></i> {prog.partner} • {prog.location}
                            </p>
                            <p className="text-sm text-green font-semibold mb-2">
                              {prog.budgetFormatted || `Rp ${Number(prog.budget || 0).toLocaleString('id-ID')}`}
                            </p>

                            {/* SDGs Tags */}
                            {Array.isArray(prog.sdgs) && (
                              <div className="flex flex-wrap gap-1 mb-3">
                                {prog.sdgs.map((sdg, sIdx) => (
                                  <span
                                    key={sIdx}
                                    style={{
                                      fontSize: '0.68rem',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      background: 'rgba(255,255,255,0.06)',
                                      color: '#E0E0E0',
                                    }}
                                  >
                                    {sdg}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Recommendation Reasons */}
                            <div
                              className="mb-3 p-2.5 rounded text-xs"
                              style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.06)',
                              }}
                            >
                              <div className="font-semibold text-green mb-1.5 flex items-center gap-1">
                                <i className="fa-solid fa-circle-check"></i> Mengapa Direkomendasikan:
                              </div>
                              <ul className="space-y-1 pl-3 text-dark-secondary" style={{ listStyleType: 'disc' }}>
                                {(prog.matchReasons || [
                                  'Mitra resmi berstatus Terverifikasi oleh Co-Care.',
                                  'Kebutuhan pendanaan sesuai pagu anggaran perusahaan.',
                                ]).slice(0, 3).map((reason, rIdx) => (
                                  <li key={rIdx} style={{ lineHeight: '1.35' }}>{reason}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="flex justify-between items-center mb-3 text-xs">
                              <label className="flex items-center gap-1.5 cursor-pointer text-muted hover:text-white">
                                <input
                                  type="checkbox"
                                  checked={isCompareSelected}
                                  onChange={() => toggleCompareId(prog.id)}
                                />
                                <span>Pilih Bandingkan</span>
                              </label>
                            </div>

                            <div className="dark-card-actions">
                              {isShortlisted ? (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ background: 'rgba(76,175,80,0.15)', color: '#A5D6A7', borderColor: 'rgba(76,175,80,0.3)' }}
                                  onClick={() => removeFromShortlist(prog.id)}
                                >
                                  <i className="fa-solid fa-bookmark text-xs"></i> Di Shortlist (Hapus)
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-green btn-sm"
                                  onClick={() => addToShortlist({ programId: prog.id })}
                                >
                                  <i className="fa-solid fa-plus text-xs"></i> Tambah Shortlist
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ background: 'rgba(255,255,255,0.08)', color: '#FFF' }}
                                onClick={() => openModal('programDetail', { programId: prog.id })}
                              >
                                Detail
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SUBTAB 3: BANDINGKAN KANDIDAT */}
              {subTab === 'compare' && (
                <div>
                  {comparisonCandidates.length < 2 ? (
                    <div className="empty-state-editorial">
                      <div className="empty-state-icon">
                        <i className="fa-solid fa-code-compare text-muted"></i>
                      </div>
                      <h3 style={{ color: '#FFF' }}>Pilih Minimal 2 Kandidat untuk Perbandingan</h3>
                      <p className="text-dark-secondary text-sm mt-1">
                        Centang kotak <strong>"Pilih Bandingkan"</strong> pada 2 atau lebih program dari tab Shortlist atau Rekomendasi untuk melihat perbandingan matriks komparatif secara berdampingan.
                      </p>
                      {shortlistItems.length >= 2 && (
                        <button
                          type="button"
                          className="btn btn-green btn-sm mt-4"
                          onClick={() => {
                            setSelectedCompareIds([
                              shortlistItems[0].programId || shortlistItems[0].id,
                              shortlistItems[1].programId || shortlistItems[1].id,
                            ]);
                          }}
                        >
                          <i className="fa-solid fa-sparkles"></i> Bandingkan 2 Kandidat Teratas Shortlist
                        </button>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs text-dark-secondary">
                          Membandingkan <strong>{comparisonCandidates.length} kandidat program</strong> berdampingan.
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '3px 10px', fontSize: '0.75rem' }}
                          onClick={() => setSelectedCompareIds([])}
                        >
                          <i className="fa-solid fa-rotate-left"></i> Reset Perbandingan
                        </button>
                      </div>

                      <div
                        className="cream-table-card"
                        style={{
                          overflowX: 'auto',
                          padding: 0,
                        }}
                      >
                        <table className="editorial-table-cream has-attr-col" style={{ width: '100%', minWidth: '760px', margin: 0 }}>
                          <thead>
                            <tr>
                              <th style={{ width: '220px' }}>Atribut Evaluasi</th>
                              {comparisonCandidates.map((cand) => (
                                <th key={cand.programId || cand.id} style={{ minWidth: '240px' }}>
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={cand.img}
                                      alt={cand.title}
                                      style={{ width: '38px', height: '38px', borderRadius: '6px', objectFit: 'cover' }}
                                    />
                                    <div>
                                      <strong style={{ fontSize: '0.9rem', color: '#1E3A2B', display: 'block' }}>{cand.title}</strong>
                                      <span className="text-xs" style={{ color: '#4B5563' }}>{cand.partner}</span>
                                    </div>
                                  </div>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td><strong>Skor Kecocokan (Match Score)</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-score-${cand.programId || cand.id || cIdx}`}>
                                  <div className="flex items-center gap-2">
                                    <span className="badge badge-green font-bold text-sm">
                                      {cand.matchScore || 95}% Match
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      width: '100%',
                                      height: '6px',
                                      background: '#E5E7EB',
                                      borderRadius: '3px',
                                      marginTop: '6px',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: `${cand.matchScore || 95}%`,
                                        height: '100%',
                                        background: '#2E7D32',
                                      }}
                                    ></div>
                                  </div>
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Alasan Rekomendasi Utama</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-reasons-${cand.programId || cand.id || cIdx}`}>
                                  <ul className="text-xs pl-3 space-y-1" style={{ listStyleType: 'disc', color: '#374151' }}>
                                    {(cand.matchReasons || [
                                      'Mitra terverifikasi resmi oleh Governance Co-Care.',
                                      'Fokus program sesuai target SDGs CSR.',
                                    ]).slice(0, 3).map((r, i) => (
                                      <li key={i}>{r}</li>
                                    ))}
                                  </ul>
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Fokus SDGs</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-sdgs-${cand.programId || cand.id || cIdx}`}>
                                  <div className="flex flex-wrap gap-1">
                                    {(cand.sdgs || []).map((s, i) => (
                                      <span key={i} className="badge badge-sand" style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
                                        {s}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Wilayah / Lokasi</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-loc-${cand.programId || cand.id || cIdx}`} style={{ color: '#1F2937' }}>
                                  <i className="fa-solid fa-location-dot text-green mr-1"></i>
                                  {cand.location}
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Kebutuhan Anggaran</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-budget-${cand.programId || cand.id || cIdx}`}>
                                  <span style={{ color: '#1E3A2B', fontWeight: 700 }}>
                                    {cand.budgetFormatted || `Rp ${Number(cand.budget || 0).toLocaleString('id-ID')}`}
                                  </span>
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Target Penerima Manfaat</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-beneficiaries-${cand.programId || cand.id || cIdx}`} className="text-xs" style={{ color: '#374151' }}>
                                  {cand.beneficiaries || `${cand.beneficiariesCount || 0} Penerima Manfaat`}
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Jadwal & Durasi Program</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-timeline-${cand.programId || cand.id || cIdx}`} className="text-xs" style={{ color: '#374151' }}>
                                  {cand.timeline || 'Januari 2026 - Desember 2026'}
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Target Indikator (KPI)</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-kpi-${cand.programId || cand.id || cIdx}`} className="text-xs" style={{ color: '#374151' }}>
                                  {cand.kpi || 'Peningkatan dampak keberlanjutan dan pemberdayaan komunitas target.'}
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Status Verifikasi Mitra</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-verified-${cand.programId || cand.id || cIdx}`}>
                                  <span className="badge badge-green text-xs">
                                    <i className="fa-solid fa-circle-check mr-1"></i> Terverifikasi
                                  </span>
                                </td>
                              ))}
                            </tr>
                            <tr>
                              <td><strong>Catatan Privat Perusahaan</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-notes-${cand.programId || cand.id || cIdx}`} className="text-xs italic" style={{ color: '#4B5563' }}>
                                  {cand.notes || cand.shortlistNotes || 'Belum ada catatan internal.'}
                                </td>
                              ))}
                            </tr>
                            <tr style={{ background: '#F0ECE1' }}>
                              <td><strong>Tindakan Lanjutan</strong></td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-action-${cand.programId || cand.id || cIdx}`}>
                                  <button
                                    type="button"
                                    className="btn btn-green btn-sm w-full mb-1"
                                    onClick={() => openModal('programDetail', { programId: cand.programId || cand.id })}
                                  >
                                    Ajukan Ketertarikan
                                  </button>
                                </td>
                              ))}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 4: KETERTARIKAN */}
              {subTab === 'interests' && (
                <div
                  className="cream-table-card"
                  style={{
                    overflowX: 'auto',
                    padding: 0,
                  }}
                >
                  <table className="editorial-table-cream" style={{ width: '100%', minWidth: '650px', margin: 0 }}>
                    <thead>
                      <tr>
                        <th>Program CSR</th>
                        <th>Tanggal Pengajuan</th>
                        <th>Status Respon</th>
                        <th>Catatan Proposal</th>
                        <th style={{ textAlign: 'right' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interests.map((item) => {
                        const prog =
                          programs.find((p) => p.id === item.programId) || programs[0];
                        return (
                          <tr key={item.id}>
                            <td>
                              <strong style={{ color: '#1E3A2B', fontSize: '0.9rem' }}>{prog.title}</strong>
                              <br />
                              <span className="text-xs" style={{ color: '#4B5563' }}>{prog.partner}</span>
                            </td>
                            <td style={{ color: '#374151', fontSize: '0.85rem' }}>{item.date}</td>
                            <td>
                              <span className="badge badge-green font-semibold">{item.status}</span>
                            </td>
                            <td className="text-xs" style={{ color: '#4B5563', maxWidth: '280px' }}>{item.note}</td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ background: '#EAE4D5', color: '#1E3A2B', borderColor: '#D6CEBE' }}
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

              {/* SUBTAB 5: MUTUAL MATCH */}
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

              {/* SUBTAB 6: KOLABORASI AKTIF */}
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

          {/* Floating Comparison Action Bar */}
          {selectedCompareIds.length >= 2 && subTab !== 'compare' && (
            <div
              style={{
                position: 'fixed',
                bottom: '24px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: '#1F2937',
                border: '1px solid var(--accent-green)',
                borderRadius: '999px',
                padding: '10px 24px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                zIndex: 100,
              }}
            >
              <span className="text-sm text-white font-semibold flex items-center gap-2">
                <i className="fa-solid fa-code-compare text-green"></i> {selectedCompareIds.length} Kandidat Terpilih
              </span>
              <button
                type="button"
                className="btn btn-green btn-sm"
                style={{ borderRadius: '999px', padding: '6px 16px' }}
                onClick={() => setSubTab('compare')}
              >
                Bandingkan Sekarang
              </button>
              <button
                type="button"
                className="text-xs text-muted hover:text-white"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                onClick={() => setSelectedCompareIds([])}
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
