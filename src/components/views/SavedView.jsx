'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
    workspaces,
    setSelectedWorkspaceId,
    createWorkspace,
    fetchInterests,
    fetchWorkspaces,
    workspaceData,
    switchView,
    openModal,
  } = useApp();

  const [subTab, setSubTab] = useState('saved');
  const [selectedCompareIds, setSelectedCompareIds] = useState([]);
  const [editingNotesId, setEditingNotesId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [expandedReasonsId, setExpandedReasonsId] = useState(null);

  useEffect(() => {
    if (fetchInterests) fetchInterests();
    if (fetchWorkspaces) fetchWorkspaces();
  }, [fetchInterests, fetchWorkspaces]);

  // Derived mutual matches (ACCEPTED interests)
  const mutualMatches = useMemo(() => {
    return (interests || [])
      .filter((item) => {
        const s = String(item?.status || '').toUpperCase();
        return s === 'ACCEPTED' || s === 'MUTUAL MATCH';
      })
      .map((item) => {
        const prog = (programs || []).find((p) => p.id === item.programId) || {};
        return {
          ...item,
          program: prog,
        };
      });
  }, [interests, programs]);

  // Derived active workspaces ensuring all accepted mutual matches have an active workspace
  const activeWorkspaces = useMemo(() => {
    const list = [...(workspaces || [])];
    (mutualMatches || []).forEach((match) => {
      const exists = list.some(
        (w) => String(w.matchId) === String(match.id) || (match.program?.title && w.name === match.program?.title)
      );
      if (!exists) {
        list.push({
          id: match.id === 102 ? 2 : `match-${match.id}`,
          matchId: match.id,
          companyId: match.companyId,
          partnerId: match.partnerId,
          name: match.program?.title || match.note || 'Ruang Kolaborasi',
          description: match.note || match.program?.desc || '',
          status: 'ACTIVE',
          hasDocuments: false,
          hasBudgets: false,
          hasReports: false,
        });
      }
    });
    return list;
  }, [workspaces, mutualMatches]);

  const handleEnterWorkspace = async (match, prog) => {
    const existingWs = (activeWorkspaces || []).find(
      (w) => String(w.matchId) === String(match.id) || (prog?.title && w.name === prog?.title)
    );
    if (existingWs) {
      if (setSelectedWorkspaceId) setSelectedWorkspaceId(existingWs.id);
      switchView('workspace');
      return;
    }

    if (createWorkspace) {
      try {
        const newWs = await createWorkspace({
          matchId: match.id,
          name: prog?.title || match.note || 'Ruang Kolaborasi',
          description: match.note || prog?.desc || 'Kolaborasi proyek CSR.',
          startDate: new Date().toISOString().slice(0, 10),
        });
        if (newWs && setSelectedWorkspaceId) {
          setSelectedWorkspaceId(newWs.id);
        }
      } catch (err) {
        console.warn('Gagal membuat workspace otomatis:', err);
      }
    }
    switchView('workspace');
  };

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
      <div className="saved-cream-view" style={{ background: 'var(--color-warm-cream, #F1E9E0)', minHeight: 'calc(100vh - 110px)', padding: '2.5rem 1.5rem 5rem' }}>
        <div className="dark-page-container">
          {/* Top row with minimal mark & close button */}
          <div className="dark-header-row">
            <div className="dark-brand-mark" style={{ background: '#354B36', color: '#FFF' }}>
              <i className="fa-solid fa-bookmark"></i>
            </div>
            <span
              className="badge badge-sand"
              style={{ background: '#FFFFFF', color: '#354B36', border: '1px solid #DDD5CB', fontWeight: 700 }}
            >
              Co-Care Shortlist Hub
            </span>
            <button
              type="button"
              className="menu-trigger-btn"
              style={{
                background: '#FFFFFF',
                borderColor: '#DDD5CB',
                color: '#191C1D',
              }}
              onClick={() => switchView('landing')}
              title="Kembali ke Beranda"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>

          {/* Shortlist Hub Editorial Header */}
          <div className="saved-hub-hero app-hero is-centered">
            <div className="saved-hub-badge">
              <span className="hub-pill-tag" style={{ background: '#FFFFFF', border: '1px solid #DDD5CB', color: '#354B36', fontWeight: 700 }}>
                <i className="fa-solid fa-layer-group text-green"></i> Partner Recommendation & Shortlist
              </span>
            </div>
            <h2 className="saved-hub-title" style={{ color: '#FBF7EE' }}>Shortlist Kandidat & Rekomendasi Mitra CSR</h2>
            <p className="saved-hub-subtitle" style={{ color: 'rgba(246, 241, 230, 0.78)' }}>
              Kelola kandidat mitra CSR pilihan dalam shortlist privat, evaluasi skor kecocokan beserta alasan rekomendasi, bandingkan kandidat secara komparatif, dan sesuaikan prioritas kolaborasi Anda.
            </p>
          </div>

          {/* Clean Segmented Navigation Tab Bar */}
          <div className="saved-nav-segmented-tabs" style={{ background: '#FFFFFF', border: '1px solid #DDD5CB' }}>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'saved' ? 'active-pill' : ''}`}
              style={{
                backgroundColor: subTab === 'saved' ? '#1E3A2B' : 'transparent',
                color: subTab === 'saved' ? '#FFFFFF' : '#1E3A2B',
                fontWeight: 700,
                boxShadow: subTab === 'saved' ? '0 4px 14px rgba(30, 58, 43, 0.25)' : 'none',
              }}
              onClick={() => setSubTab('saved')}
            >
              <i className="fa-regular fa-bookmark" style={{ color: subTab === 'saved' ? '#FFFFFF' : '#1E3A2B' }}></i>
              <span style={{ color: subTab === 'saved' ? '#FFFFFF' : '#1E3A2B', fontWeight: 700 }}>Shortlist Privat</span>
              <span
                className="tab-counter"
                id="darkSavedCounter"
                style={{
                  backgroundColor: subTab === 'saved' ? 'rgba(255, 255, 255, 0.25)' : '#E2E9DE',
                  color: subTab === 'saved' ? '#FFFFFF' : '#1E3A2B',
                }}
              >
                {shortlistItems.length}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'recommendations' ? 'active-pill' : ''}`}
              style={{
                backgroundColor: subTab === 'recommendations' ? '#1E3A2B' : 'transparent',
                color: subTab === 'recommendations' ? '#FFFFFF' : '#1E3A2B',
                fontWeight: 700,
                boxShadow: subTab === 'recommendations' ? '0 4px 14px rgba(30, 58, 43, 0.25)' : 'none',
              }}
              onClick={() => setSubTab('recommendations')}
            >
              <i className="fa-solid fa-wand-magic-sparkles" style={{ color: subTab === 'recommendations' ? '#FFFFFF' : '#1E3A2B' }}></i>
              <span style={{ color: subTab === 'recommendations' ? '#FFFFFF' : '#1E3A2B', fontWeight: 700 }}>Rekomendasi Cerdas</span>
              <span
                className="tab-counter highlight"
                style={{
                  backgroundColor: subTab === 'recommendations' ? '#22C55E' : '#DCFCE7',
                  color: subTab === 'recommendations' ? '#FFFFFF' : '#166534',
                }}
              >
                {recommendations.length > 0 ? recommendations.length : 'Baru'}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'compare' ? 'active-pill' : ''}`}
              style={{
                backgroundColor: subTab === 'compare' ? '#1E3A2B' : 'transparent',
                color: subTab === 'compare' ? '#FFFFFF' : '#1E3A2B',
                fontWeight: 700,
                boxShadow: subTab === 'compare' ? '0 4px 14px rgba(30, 58, 43, 0.25)' : 'none',
              }}
              onClick={() => setSubTab('compare')}
            >
              <i className="fa-solid fa-code-compare" style={{ color: subTab === 'compare' ? '#FFFFFF' : '#1E3A2B' }}></i>
              <span style={{ color: subTab === 'compare' ? '#FFFFFF' : '#1E3A2B', fontWeight: 700 }}>Bandingkan Kandidat</span>
              {selectedCompareIds.length >= 2 && (
                <span
                  className="tab-counter highlight"
                  style={{
                    backgroundColor: subTab === 'compare' ? '#22C55E' : '#DCFCE7',
                    color: subTab === 'compare' ? '#FFFFFF' : '#166534',
                  }}
                >
                  {selectedCompareIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'interests' ? 'active-pill' : ''}`}
              style={{
                backgroundColor: subTab === 'interests' ? '#1E3A2B' : 'transparent',
                color: subTab === 'interests' ? '#FFFFFF' : '#1E3A2B',
                fontWeight: 700,
                boxShadow: subTab === 'interests' ? '0 4px 14px rgba(30, 58, 43, 0.25)' : 'none',
              }}
              onClick={() => setSubTab('interests')}
            >
              <i className="fa-regular fa-paper-plane" style={{ color: subTab === 'interests' ? '#FFFFFF' : '#1E3A2B' }}></i>
              <span style={{ color: subTab === 'interests' ? '#FFFFFF' : '#1E3A2B', fontWeight: 700 }}>Ketertarikan</span>
              <span
                className="tab-counter"
                style={{
                  backgroundColor: subTab === 'interests' ? 'rgba(255, 255, 255, 0.25)' : '#E2E9DE',
                  color: subTab === 'interests' ? '#FFFFFF' : '#1E3A2B',
                }}
              >
                {interests.length}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'mutual' ? 'active-pill' : ''}`}
              style={{
                backgroundColor: subTab === 'mutual' ? '#1E3A2B' : 'transparent',
                color: subTab === 'mutual' ? '#FFFFFF' : '#1E3A2B',
                fontWeight: 700,
                boxShadow: subTab === 'mutual' ? '0 4px 14px rgba(30, 58, 43, 0.25)' : 'none',
              }}
              onClick={() => setSubTab('mutual')}
            >
              <i className="fa-solid fa-handshake" style={{ color: subTab === 'mutual' ? '#FFFFFF' : '#1E3A2B' }}></i>
              <span style={{ color: subTab === 'mutual' ? '#FFFFFF' : '#1E3A2B', fontWeight: 700 }}>Mutual Match</span>
              <span
                className="tab-counter highlight"
                style={{
                  backgroundColor: subTab === 'mutual' ? '#22C55E' : '#DCFCE7',
                  color: subTab === 'mutual' ? '#FFFFFF' : '#166534',
                }}
              >
                {mutualMatches.length}
              </span>
            </button>
            <button
              type="button"
              className={`saved-tab-pill ${subTab === 'collabs' ? 'active-pill' : ''}`}
              style={{
                backgroundColor: subTab === 'collabs' ? '#1E3A2B' : 'transparent',
                color: subTab === 'collabs' ? '#FFFFFF' : '#1E3A2B',
                fontWeight: 700,
                boxShadow: subTab === 'collabs' ? '0 4px 14px rgba(30, 58, 43, 0.25)' : 'none',
              }}
              onClick={() => setSubTab('collabs')}
            >
              <i className="fa-solid fa-spinner" style={{ color: subTab === 'collabs' ? '#FFFFFF' : '#1E3A2B' }}></i>
              <span style={{ color: subTab === 'collabs' ? '#FFFFFF' : '#1E3A2B', fontWeight: 700 }}>Kolaborasi Aktif</span>
              <span
                className="tab-counter"
                style={{
                  backgroundColor: subTab === 'collabs' ? 'rgba(255, 255, 255, 0.25)' : '#E2E9DE',
                  color: subTab === 'collabs' ? '#FFFFFF' : '#1E3A2B',
                }}
              >
                {activeWorkspaces.length}
              </span>
            </button>
          </div>

          {/* Results Container */}
          <div className="saved-results-container">
            <div className="saved-results-header" style={{ borderBottom: '1px solid #DDD5CB' }}>
              <h3 style={{ color: '#1E3A2B', fontSize: '1.25rem', fontWeight: 800 }}>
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
                    style={{ background: '#FFFFFF', color: '#191C1D', borderColor: '#DDD5CB', fontWeight: 600 }}
                    onClick={() => setSubTab('recommendations')}
                  >
                    <i className="fa-solid fa-plus text-xs"></i> Tambah dari Rekomendasi
                  </button>
                )}
                {subTab === 'recommendations' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ background: '#FFFFFF', color: '#191C1D', borderColor: '#DDD5CB', fontWeight: 600 }}
                    onClick={() => openModal('createMatchingCriteria')}
                  >
                    <i className="fa-solid fa-sliders text-xs text-green"></i> Atur Kriteria Matching
                  </button>
                )}
                <span
                  className="badge badge-sand"
                  style={{ background: '#FFFFFF', color: '#354B36', border: '1px solid #DDD5CB', fontWeight: 700 }}
                >
                  <span className="badge-pbi">PBI-08</span> Shortlist & Rekomendasi
                </span>
              </div>
            </div>

            <div id="savedResultsContainer">
              {/* SUBTAB 1: SHORTLIST PRIVAT */}
              {subTab === 'saved' && (
                shortlistItems.length === 0 ? (
                  <div className="empty-state-editorial" style={{ background: '#FFFFFF', border: '1px solid #DDD5CB', borderRadius: '16px', padding: '3.5rem 1.5rem' }}>
                    <div className="empty-state-icon" style={{ background: '#E2E9DE', color: '#354B36' }}>
                      <i className="fa-regular fa-bookmark"></i>
                    </div>
                    <h3 style={{ color: '#191C1D', fontWeight: 800 }}>Shortlist Privat Masih Kosong</h3>
                    <p className="text-sm mt-1" style={{ color: '#4B5563' }}>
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
                        style={{ background: '#FFFFFF', color: '#191C1D', borderColor: '#DDD5CB' }}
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
                            background: '#FFFFFF',
                            border: isCompareSelected ? '2px solid #536F50' : '1px solid #DDD5CB',
                            borderRadius: '16px',
                            boxShadow: '0 4px 18px rgba(53, 75, 54, 0.06)',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={prog.img} alt={prog.title} />
                            <div className="card-badge-floating flex items-center gap-1.5" style={{ top: '12px', left: '12px' }}>
                              <span className="badge badge-green" style={{ fontWeight: 700, padding: '4px 8px' }}>
                                <i className="fa-solid fa-sparkles text-xs"></i> {prog.matchScore}% Match
                              </span>
                              <span className="badge badge-sand" style={{ background: '#FFFFFF', color: '#191C1D', border: '1px solid #DDD5CB', fontWeight: 700 }}>
                                #{prog.order || index + 1} Prioritas
                              </span>
                            </div>
                            <span className="badge badge-sand card-badge-floating" style={{ top: '12px', right: '12px', background: '#FFFFFF', color: '#191C1D', border: '1px solid #DDD5CB' }}>
                              {prog.category}
                            </span>
                          </div>

                          <div className="dark-card-body">
                            <div className="flex justify-between items-start gap-2 mb-1">
                              <h4 style={{ color: '#191C1D', fontWeight: 800, fontSize: '1.02rem', lineHeight: '1.35' }}>
                                {prog.title}
                              </h4>
                            </div>

                            <p style={{ marginBottom: '8px', color: '#4B5563', fontSize: '0.85rem' }}>
                              <i className="fa-solid fa-building-ngo text-green text-xs"></i> {prog.partner}
                              {prog.partnerVerified !== false && (
                                <span className="text-green ml-1" title="Mitra Terverifikasi">
                                  <i className="fa-solid fa-circle-check text-xs"></i>
                                </span>
                              )}
                              <span className="text-muted mx-1">•</span>
                              <i className="fa-solid fa-location-dot text-xs text-muted"></i> {prog.location}
                            </p>

                            <p className="text-sm font-bold mb-2" style={{ color: '#1B5E20' }}>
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
                                      padding: '3px 7px',
                                      borderRadius: '4px',
                                      background: '#F0F3EC',
                                      border: '1px solid #E2E9DE',
                                      color: '#2D4A2F',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {sdg}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Match Reasons Toggle */}
                            <div className="mb-3" style={{ borderTop: '1px solid #E8E2D9', paddingTop: '8px' }}>
                              <button
                                type="button"
                                className="flex items-center justify-between w-full text-xs"
                                style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', color: '#1E3A2B' }}
                                onClick={() => setExpandedReasonsId(isExpandedReasons ? null : (prog.shortlistId || prog.id))}
                              >
                                <span className="font-bold flex items-center gap-1" style={{ color: '#1E3A2B' }}>
                                  <i className="fa-solid fa-circle-info text-green"></i>
                                  {prog.matchReasons?.length || 2} Alasan Rekomendasi
                                </span>
                                <i className={`fa-solid ${isExpandedReasons ? 'fa-chevron-up' : 'fa-chevron-down'} text-xs`} style={{ color: '#1E3A2B' }}></i>
                              </button>

                              {isExpandedReasons && (
                                <ul className="mt-2 space-y-1 pl-4 text-xs" style={{ listStyleType: 'disc', color: '#4B5563' }}>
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
                                background: '#FDFBF7',
                                border: '1px solid #E5DFD3',
                              }}
                            >
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-bold flex items-center gap-1" style={{ color: '#1E3A2B' }}>
                                  <i className="fa-regular fa-note-sticky text-green"></i> Catatan Privat Perusahaan
                                </span>
                                {!isEditingThisNote && (
                                  <button
                                    type="button"
                                    className="text-xs font-semibold hover:underline"
                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#2E7D32' }}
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
                                      background: '#FFFFFF',
                                      color: '#191C1D',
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
                                      style={{ padding: '3px 8px', fontSize: '0.72rem', background: '#FFFFFF', borderColor: '#DDD5CB', color: '#191C1D' }}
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
                                <p className="text-xs italic" style={{ margin: 0, color: '#4B5563' }}>
                                  {prog.notes || 'Belum ada catatan privat untuk kandidat ini.'}
                                </p>
                              )}
                            </div>

                            {/* Order adjustment & Comparison Checkbox */}
                            <div className="flex justify-between items-center mb-3 text-xs" style={{ color: '#374151' }}>
                              <label className="flex items-center gap-1.5 cursor-pointer font-medium hover:text-green">
                                <input
                                  type="checkbox"
                                  checked={isCompareSelected}
                                  onChange={() => toggleCompareId(prog.programId || prog.id)}
                                />
                                <span>Pilih Bandingkan</span>
                              </label>

                              <div className="flex items-center gap-1">
                                <span className="text-xs mr-1" style={{ color: '#5A6258' }}>Urutan:</span>
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '2px 6px', fontSize: '0.7rem', background: '#FFFFFF', borderColor: '#DDD5CB', color: '#191C1D', opacity: index === 0 ? 0.4 : 1 }}
                                  onClick={() => handleMoveOrder(index, 'up')}
                                  title="Naikkan Prioritas"
                                >
                                  <i className="fa-solid fa-chevron-up"></i>
                                </button>
                                <button
                                  type="button"
                                  disabled={index === shortlistItems.length - 1}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '2px 6px', fontSize: '0.7rem', background: '#FFFFFF', borderColor: '#DDD5CB', color: '#191C1D', opacity: index === shortlistItems.length - 1 ? 0.4 : 1 }}
                                  onClick={() => handleMoveOrder(index, 'down')}
                                  title="Turunkan Prioritas"
                                >
                                  <i className="fa-solid fa-chevron-down"></i>
                                </button>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="dark-card-actions" style={{ borderTop: '1px solid #E8E2D9' }}>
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
                  <div className="saved-items-grid">
                    {(recommendations.length > 0 ? recommendations : programs.filter((p) => p.verified && p.status !== 'Selesai')).map((prog) => {
                      const isShortlisted = savedProgramIds.includes(prog.id) || prog.isShortlisted;
                      const isCompareSelected = selectedCompareIds.includes(prog.id);

                      return (
                        <div
                          className="dark-program-card"
                          key={prog.id}
                          style={{
                            background: '#FFFFFF',
                            border: isShortlisted
                              ? '2px solid #2E7D32'
                              : '1px solid #DDD5CB',
                            borderRadius: '16px',
                            boxShadow: '0 4px 18px rgba(53, 75, 54, 0.06)',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={prog.img} alt={prog.title} />
                            <div className="card-badge-floating flex items-center gap-1.5" style={{ top: '12px', left: '12px' }}>
                              <span className="badge badge-green" style={{ fontWeight: 700, padding: '4px 8px' }}>
                                <i className="fa-solid fa-sparkles text-xs"></i> {prog.matchScore || 95}% Match
                              </span>
                              <span className="badge badge-sand" style={{ background: '#FFFFFF', color: '#1B5E20', border: '1px solid #C8E6C9', fontWeight: 700 }}>
                                <i className="fa-solid fa-circle-check text-green text-xs mr-1"></i> Verified
                              </span>
                            </div>
                            <span className="badge badge-sand card-badge-floating" style={{ top: '12px', right: '12px', background: '#FFFFFF', color: '#191C1D', border: '1px solid #DDD5CB' }}>
                              {prog.category}
                            </span>
                          </div>

                          <div className="dark-card-body">
                            <h4 style={{ color: '#191C1D', fontWeight: 800, fontSize: '1.02rem', lineHeight: '1.35', marginBottom: '0.35rem' }}>
                              {prog.title}
                            </h4>
                            <p style={{ marginBottom: '8px', color: '#4B5563', fontSize: '0.85rem' }}>
                              <i className="fa-solid fa-building-ngo text-green text-xs"></i> {prog.partner} • {prog.location}
                            </p>
                            <p className="text-sm font-bold mb-2" style={{ color: '#1B5E20' }}>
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
                                      padding: '3px 7px',
                                      borderRadius: '4px',
                                      background: '#F0F3EC',
                                      border: '1px solid #E2E9DE',
                                      color: '#2D4A2F',
                                      fontWeight: 600,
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
                                background: '#F8FAF7',
                                border: '1px solid #E2E9DE',
                              }}
                            >
                              <div className="font-bold text-green mb-1.5 flex items-center gap-1" style={{ color: '#1B5E20' }}>
                                <i className="fa-solid fa-circle-check"></i> Mengapa Direkomendasikan:
                              </div>
                              <ul className="space-y-1 pl-4" style={{ listStyleType: 'disc', color: '#4B5563' }}>
                                {(prog.matchReasons || [
                                  'Mitra resmi berstatus Terverifikasi oleh Co-Care.',
                                  'Kebutuhan pendanaan sesuai pagu anggaran perusahaan.',
                                ]).slice(0, 3).map((reason, rIdx) => (
                                  <li key={rIdx} style={{ lineHeight: '1.35' }}>{reason}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="flex justify-between items-center mb-3 text-xs" style={{ color: '#374151' }}>
                              <label className="flex items-center gap-1.5 cursor-pointer font-medium hover:text-green">
                                <input
                                  type="checkbox"
                                  checked={isCompareSelected}
                                  onChange={() => toggleCompareId(prog.id)}
                                />
                                <span>Pilih Bandingkan</span>
                              </label>
                            </div>

                            <div className="dark-card-actions" style={{ borderTop: '1px solid #E8E2D9' }}>
                              {isShortlisted ? (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ background: '#E8F5E9', color: '#1B5E20', borderColor: '#C8E6C9', fontWeight: 600 }}
                                  onClick={() => removeFromShortlist(prog.id)}
                                >
                                  <i className="fa-solid fa-bookmark text-xs"></i> Di Shortlist (Hapus)
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-green btn-sm font-semibold"
                                  onClick={() => addToShortlist({ programId: prog.id })}
                                >
                                  <i className="fa-solid fa-plus text-xs"></i> Tambah Shortlist
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ background: '#FFFFFF', color: '#191C1D', borderColor: '#DDD5CB', fontWeight: 600 }}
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
                    <div className="empty-state-editorial" style={{ background: '#FFFFFF', border: '1px solid #DDD5CB', borderRadius: '16px', padding: '3.5rem 1.5rem' }}>
                      <div className="empty-state-icon" style={{ background: '#E2E9DE', color: '#354B36' }}>
                        <i className="fa-solid fa-code-compare"></i>
                      </div>
                      <h3 style={{ color: '#191C1D', fontWeight: 800 }}>Pilih Minimal 2 Kandidat untuk Perbandingan</h3>
                      <p className="text-sm mt-1" style={{ color: '#4B5563' }}>
                        Centang kotak <strong>&ldquo;Pilih Bandingkan&rdquo;</strong> pada 2 atau lebih program dari tab Shortlist atau Rekomendasi untuk melihat perbandingan matriks komparatif secara berdampingan.
                      </p>
                      {shortlistItems.length >= 2 && (
                        <button
                          type="button"
                          className="btn btn-green btn-sm mt-4 font-bold"
                          onClick={() => {
                            setSelectedCompareIds([
                              shortlistItems[0].programId || shortlistItems[0].id,
                              shortlistItems[1].programId || shortlistItems[1].id,
                            ]);
                          }}
                        >
                          <i className="fa-solid fa-sparkles mr-1"></i> Bandingkan 2 Kandidat Teratas Shortlist
                        </button>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs" style={{ color: '#4B5563' }}>
                          Membandingkan <strong style={{ color: '#191C1D' }}>{comparisonCandidates.length} kandidat program</strong> berdampingan.
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 12px', fontSize: '0.75rem', background: '#FFFFFF', color: '#191C1D', borderColor: '#DDD5CB', fontWeight: 600 }}
                          onClick={() => setSelectedCompareIds([])}
                        >
                          <i className="fa-solid fa-rotate-left mr-1"></i> Reset Perbandingan
                        </button>
                      </div>

                      <div
                        className="cream-table-card"
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #DDD5CB',
                          borderRadius: '18px',
                          overflowX: 'auto',
                          padding: 0,
                          boxShadow: '0 6px 24px rgba(53, 75, 54, 0.07)',
                        }}
                      >
                        <table className="editorial-table-cream has-attr-col" style={{ width: '100%', minWidth: '780px', margin: 0, background: '#FFFFFF', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ background: '#EAE5D8', borderBottom: '2px solid #536F50' }}>
                              <th style={{ width: '240px', padding: '1.25rem 1.1rem', color: '#1E3A2B', fontWeight: 800, background: '#EAE5D8' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-list-check text-green text-sm"></i>
                                  <span style={{ letterSpacing: '0.04em', textTransform: 'uppercase', fontSize: '0.8rem' }}>Atribut Evaluasi</span>
                                </div>
                              </th>
                              {comparisonCandidates.map((cand) => (
                                <th
                                  key={cand.programId || cand.id}
                                  style={{
                                    minWidth: '270px',
                                    padding: '1.25rem 1.1rem',
                                    background: '#F4EFE6',
                                    borderLeft: '1px solid #DDD5CB',
                                    borderBottom: '2px solid #536F50',
                                  }}
                                >
                                  <div style={{ background: '#FFFFFF', padding: '12px 14px', borderRadius: '12px', border: '1px solid #DDD5CB', boxShadow: '0 2px 8px rgba(53,75,54,0.06)' }}>
                                    <div className="flex items-center gap-3">
                                      <img
                                        src={cand.img}
                                        alt={cand.title}
                                        style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0, border: '1px solid #E2DDD0' }}
                                      />
                                      <div style={{ minWidth: 0, textAlign: 'left' }}>
                                        <strong style={{ fontSize: '0.94rem', color: '#1E3A2B', display: 'block', lineHeight: 1.35, fontWeight: 800 }}>
                                          {cand.title}
                                        </strong>
                                        <span className="text-xs font-semibold flex items-center gap-1.5 mt-1" style={{ color: '#5A6258' }}>
                                          <i className="fa-solid fa-building-ngo text-green text-xs"></i>
                                          <span className="truncate">{cand.partner}</span>
                                          <i className="fa-solid fa-circle-check text-green text-xs" title="Terverifikasi"></i>
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-bullseye text-green text-sm"></i>
                                  <span>Skor Kecocokan</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-score-${cand.programId || cand.id || cIdx}`} style={{ background: '#FFFFFF', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3' }}>
                                  <div className="flex items-center gap-2">
                                    <span className="badge badge-green font-bold text-sm" style={{ padding: '4px 10px', fontSize: '0.85rem' }}>
                                      <i className="fa-solid fa-sparkles mr-1 text-xs"></i>
                                      {cand.matchScore || 95}% Match
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      width: '100%',
                                      height: '8px',
                                      background: '#E5E7EB',
                                      borderRadius: '4px',
                                      marginTop: '8px',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: `${cand.matchScore || 95}%`,
                                        height: '100%',
                                        background: 'linear-gradient(90deg, #536F50 0%, #2E7D32 100%)',
                                      }}
                                    ></div>
                                  </div>
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-circle-info text-green text-sm"></i>
                                  <span>Alasan Rekomendasi Utama</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-reasons-${cand.programId || cand.id || cIdx}`} style={{ background: '#FAF8F3', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3' }}>
                                  <ul className="text-xs pl-4 space-y-1.5" style={{ listStyleType: 'disc', color: '#2D3748', margin: 0 }}>
                                    {(cand.matchReasons || [
                                      'Mitra terverifikasi resmi oleh Governance Co-Care.',
                                      'Fokus program sesuai target SDGs CSR.',
                                    ]).slice(0, 3).map((r, i) => (
                                      <li key={i} style={{ lineHeight: 1.45, fontWeight: 500 }}>{r}</li>
                                    ))}
                                  </ul>
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-earth-americas text-green text-sm"></i>
                                  <span>Fokus SDGs Target</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-sdgs-${cand.programId || cand.id || cIdx}`} style={{ background: '#FFFFFF', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3' }}>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(cand.sdgs || []).map((s, i) => (
                                      <span
                                        key={i}
                                        style={{
                                          fontSize: '0.72rem',
                                          padding: '3px 8px',
                                          borderRadius: '4px',
                                          background: '#F0F3EC',
                                          border: '1px solid #D1E0CE',
                                          color: '#1E3A2B',
                                          fontWeight: 700,
                                        }}
                                      >
                                        {s}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-location-dot text-green text-sm"></i>
                                  <span>Wilayah / Lokasi Target</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-loc-${cand.programId || cand.id || cIdx}`} style={{ background: '#FAF8F3', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3', color: '#1F2937', fontWeight: 600 }}>
                                  <i className="fa-solid fa-location-dot mr-1.5" style={{ color: '#2E7D32' }}></i>
                                  {cand.location}
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-coins text-green text-sm"></i>
                                  <span>Kebutuhan Anggaran CSR</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-budget-${cand.programId || cand.id || cIdx}`} style={{ background: '#FFFFFF', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3' }}>
                                  <span style={{ color: '#1B5E20', fontWeight: 800, fontSize: '1rem' }}>
                                    {cand.budgetFormatted || `Rp ${Number(cand.budget || 0).toLocaleString('id-ID')}`}
                                  </span>
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-users text-green text-sm"></i>
                                  <span>Target Penerima Manfaat</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-beneficiaries-${cand.programId || cand.id || cIdx}`} style={{ background: '#FAF8F3', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3', color: '#2D3748', fontSize: '0.88rem', fontWeight: 500 }}>
                                  {cand.beneficiaries || `${cand.beneficiariesCount || 0} Penerima Manfaat`}
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-calendar-days text-green text-sm"></i>
                                  <span>Jadwal & Durasi Program</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-timeline-${cand.programId || cand.id || cIdx}`} style={{ background: '#FFFFFF', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3', color: '#2D3748', fontSize: '0.88rem', fontWeight: 500 }}>
                                  {cand.timeline || 'Januari 2026 - Desember 2026'}
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-chart-line text-green text-sm"></i>
                                  <span>Target Indikator (KPI)</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-kpi-${cand.programId || cand.id || cIdx}`} style={{ background: '#FAF8F3', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3', color: '#2D3748', fontSize: '0.88rem', fontWeight: 500 }}>
                                  {cand.kpi || 'Peningkatan dampak keberlanjutan dan pemberdayaan komunitas target.'}
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-shield-halved text-green text-sm"></i>
                                  <span>Status Verifikasi Mitra</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-verified-${cand.programId || cand.id || cIdx}`} style={{ background: '#FFFFFF', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3' }}>
                                  <span className="badge badge-green text-xs font-bold" style={{ padding: '4px 10px', fontSize: '0.8rem' }}>
                                    <i className="fa-solid fa-circle-check mr-1.5 text-green"></i> Terverifikasi Resmi
                                  </span>
                                </td>
                              ))}
                            </tr>
                            <tr style={{ borderBottom: '1px solid #E5DFD3' }}>
                              <td style={{ background: '#F5F2EB', color: '#1E3A2B', fontWeight: 700, padding: '1rem 1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-regular fa-note-sticky text-green text-sm"></i>
                                  <span>Catatan Privat Perusahaan</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-notes-${cand.programId || cand.id || cIdx}`} style={{ background: '#FAF8F3', padding: '1rem 1.1rem', borderLeft: '1px solid #E5DFD3', color: '#4B5563', fontStyle: 'italic', fontSize: '0.88rem' }}>
                                  {cand.notes || cand.shortlistNotes || 'Belum ada catatan internal.'}
                                </td>
                              ))}
                            </tr>
                            <tr style={{ background: '#EAE5D8', borderTop: '2px solid #DDD5CB' }}>
                              <td style={{ background: '#E2DDD0', color: '#1E3A2B', fontWeight: 800, padding: '1.1rem', borderRight: '2px solid #DDD5CB' }}>
                                <div className="flex items-center gap-2">
                                  <i className="fa-solid fa-handshake text-green text-sm"></i>
                                  <span>Tindakan Lanjutan</span>
                                </div>
                              </td>
                              {comparisonCandidates.map((cand, cIdx) => (
                                <td key={`comp-action-${cand.programId || cand.id || cIdx}`} style={{ background: '#EAE5D8', padding: '1.1rem', borderLeft: '1px solid #DDD5CB' }}>
                                  <button
                                    type="button"
                                    className="btn btn-green btn-sm w-full font-bold"
                                    style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem' }}
                                    onClick={() => openModal('programDetail', { programId: cand.programId || cand.id })}
                                  >
                                    <i className="fa-solid fa-paper-plane mr-1.5"></i> Ajukan Ketertarikan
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
                interests.length === 0 ? (
                  <div
                    className="cream-empty-state text-center p-8"
                    style={{
                      background: '#FFFFFF',
                      border: '1px dashed #DDD5CB',
                      borderRadius: '16px',
                      padding: '3rem 2rem',
                    }}
                  >
                    <i className="fa-regular fa-paper-plane text-4xl mb-3" style={{ color: '#8C9A8E' }}></i>
                    <h4 className="font-bold mb-1" style={{ color: '#191C1D', fontSize: '1.1rem' }}>
                      Belum Ada Pengajuan Ketertarikan
                    </h4>
                    <p className="text-sm" style={{ color: '#5A6258', maxWidth: '460px', margin: '0 auto' }}>
                      Pengajuan ketertarikan yang Anda kirimkan ke program mitra akan muncul di sini beserta status responnya.
                    </p>
                    <button
                      type="button"
                      className="btn btn-green btn-sm font-semibold mt-4"
                      onClick={() => switchView('explore')}
                    >
                      <i className="fa-solid fa-compass mr-1"></i> Jelajahi Program CSR
                    </button>
                  </div>
                ) : (
                  <div className="saved-items-grid">
                    {interests.map((item) => {
                      const prog =
                        programs.find((p) => p.id === item.programId) || programs[0] || {};
                      const progImg = prog.img || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80';
                      const progTitle = prog.title || item.note || 'Program Kolaborasi';
                      const progPartner = prog.partner || item.partnerName || 'Mitra Co-Care';
                      const status = String(item.status || '').toUpperCase();
                      const isAccepted = status === 'ACCEPTED' || status === 'MUTUAL MATCH';
                      const isRejected = status === 'REJECTED' || status === 'DECLINED';
                      const statusBadgeClass = isAccepted
                        ? 'badge badge-green'
                        : isRejected
                          ? 'badge badge-danger'
                          : 'badge badge-warning';
                      const statusIcon = isAccepted
                        ? 'fa-circle-check'
                        : isRejected
                          ? 'fa-circle-xmark'
                          : 'fa-hourglass-half';

                      return (
                        <div
                          key={item.id}
                          className="dark-program-card"
                          style={{
                            background: '#FFFFFF',
                            border: isAccepted ? '2px solid #536F50' : '1px solid #DDD5CB',
                            borderRadius: '16px',
                            boxShadow: '0 4px 18px rgba(53, 75, 54, 0.06)',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={progImg} alt={progTitle} />
                            <span className={`${statusBadgeClass} card-badge-floating`} style={{ fontWeight: 700 }}>
                              <i className={`fa-solid ${statusIcon}`}></i> {item.status}
                            </span>
                          </div>
                          <div className="dark-card-body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                            <h4 style={{ color: '#191C1D', fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.35rem', lineHeight: 1.35 }}>
                              {progTitle}
                            </h4>
                            <p style={{ color: '#5A6258', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                              <i className="fa-solid fa-building-ngo text-green text-xs"></i> {progPartner}
                              <span className="text-muted" style={{ margin: '0 0.35rem' }}>•</span>
                              <i className="fa-regular fa-calendar text-xs"></i>{' '}
                              <span style={{ whiteSpace: 'nowrap' }}>{item.date || '-'}</span>
                            </p>
                            <p className="text-sm mb-3" style={{ color: '#374151', lineHeight: 1.5, flexGrow: 1 }}>
                              {item.note || 'Belum ada catatan proposal untuk pengajuan ini.'}
                            </p>
                            <div className="dark-card-actions" style={{ borderTop: '1px solid #E8E2D9', marginTop: 'auto', paddingTop: '1rem' }}>
                              <button
                                type="button"
                                className="btn btn-green w-full font-bold"
                                onClick={() => openModal('programDetail', { programId: prog.id })}
                              >
                                <i className="fa-solid fa-arrow-right-to-bracket mr-1"></i> Tinjau Program
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {/* SUBTAB 5: MUTUAL MATCH */}
              {subTab === 'mutual' && (
                mutualMatches.length === 0 ? (
                  <div
                    className="cream-empty-state text-center p-8"
                    style={{
                      background: '#FFFFFF',
                      border: '1px dashed #DDD5CB',
                      borderRadius: '16px',
                      padding: '3rem 2rem',
                    }}
                  >
                    <i className="fa-solid fa-handshake text-4xl mb-3" style={{ color: '#8C9A8E' }}></i>
                    <h4 className="font-bold mb-1" style={{ color: '#191C1D', fontSize: '1.1rem' }}>
                      Belum Ada Mutual Match
                    </h4>
                    <p className="text-sm" style={{ color: '#5A6258', maxWidth: '460px', margin: '0 auto' }}>
                      Pengajuan ketertarikan yang telah disetujui (ACCEPTED) oleh mitra akan otomatis muncul di sini dan siap untuk kolaborasi.
                    </p>
                  </div>
                ) : (
                  <div className="saved-items-grid">
                    {mutualMatches.map((match) => {
                      const prog = match.program || {};
                      const progImg = prog.img || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80';
                      const progTitle = prog.title || match.note || 'Program Kolaborasi';
                      const progPartner = prog.partner || match.companyName || 'Mitra Co-Care';
                      const matchScore = prog.matchScore || match.matchScore || 98;

                      return (
                        <div
                          key={match.id}
                          className="dark-program-card"
                          style={{
                            background: '#FFFFFF',
                            border: '2px solid #536F50',
                            borderRadius: '16px',
                            boxShadow: '0 4px 18px rgba(53, 75, 54, 0.06)',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          <div className="dark-card-media">
                            <img src={progImg} alt={progTitle} />
                            <span className="badge badge-green card-badge-floating">
                              <i className="fa-solid fa-handshake"></i> Mutual Match {matchScore}%
                            </span>
                          </div>
                          <div className="dark-card-body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                            <h4 style={{ color: '#191C1D', fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.35rem' }}>
                              {progTitle}
                            </h4>
                            <p style={{ color: '#5A6258', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                              {progPartner}
                            </p>
                            <p className="text-sm mb-3" style={{ color: '#374151', lineHeight: 1.5, flexGrow: 1 }}>
                              {match.reason
                                ? match.reason
                                : 'Kedua belah pihak telah menyetujui kriteria kolaborasi. Ruang kerja bersama siap digunakan.'}
                            </p>
                            <div className="dark-card-actions" style={{ borderTop: '1px solid #E8E2D9', marginTop: 'auto', paddingTop: '1rem' }}>
                              <button
                                type="button"
                                className="btn btn-green w-full font-bold"
                                onClick={() => handleEnterWorkspace(match, prog)}
                              >
                                <i className="fa-solid fa-arrow-right-to-bracket mr-1"></i> Masuk Ruang Kolaborasi
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {/* SUBTAB 6: KOLABORASI AKTIF */}
              {subTab === 'collabs' && (
                (!activeWorkspaces || activeWorkspaces.length === 0) ? (
                  <div
                    className="cream-empty-state text-center p-8"
                    style={{
                      background: '#FFFFFF',
                      border: '1px dashed #DDD5CB',
                      borderRadius: '16px',
                      padding: '3rem 2rem',
                    }}
                  >
                    <i className="fa-solid fa-spinner text-4xl mb-3" style={{ color: '#8C9A8E' }}></i>
                    <h4 className="font-bold mb-1" style={{ color: '#191C1D', fontSize: '1.1rem' }}>
                      Belum Ada Proyek Kolaborasi Aktif
                    </h4>
                    <p className="text-sm" style={{ color: '#5A6258' }}>
                      Masuk ke tab Mutual Match dan buka Ruang Kolaborasi untuk memulai proyek.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {activeWorkspaces.map((ws) => {
                      const match = (interests || []).find((i) => String(i.id) === String(ws.matchId));
                      const prog = (programs || []).find((p) => p.id === match?.programId || p.title === ws.name);
                      const partnerName = prog?.partner || ws.partnerName || workspaceData.partner;
                      const companyName = match?.companyName || workspaceData.company;
                      const isMangrove = String(ws.id) === '1' || String(ws.matchId) === '101';
                      const progressStatus = isMangrove ? '68% Selesai • Sedang Berjalan' : '0% Selesai • Persiapan Kolaborasi';

                      return (
                        <div
                          key={ws.id}
                          className="dash-panel"
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #DDD5CB',
                            borderRadius: '16px',
                            padding: '1.5rem',
                            boxShadow: '0 4px 20px rgba(53, 75, 54, 0.06)',
                          }}
                        >
                          <div className="flex justify-between items-center mb-4">
                            <div>
                              <h4 style={{ color: '#191C1D', fontWeight: 800, fontSize: '1.1rem' }}>
                                {ws.name || prog?.title || workspaceData.projectName}
                              </h4>
                              <p className="text-xs mt-1" style={{ color: '#5A6258' }}>
                                Kemitraan: {companyName} & {partnerName}
                              </p>
                            </div>
                            <span className="badge badge-green font-bold">
                              {progressStatus}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-green btn-sm font-semibold"
                            onClick={() => {
                              if (setSelectedWorkspaceId) setSelectedWorkspaceId(ws.id);
                              switchView('workspace');
                            }}
                          >
                            <i className="fa-solid fa-arrow-right mr-1"></i> Buka Workspace Proyek
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )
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
                boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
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
