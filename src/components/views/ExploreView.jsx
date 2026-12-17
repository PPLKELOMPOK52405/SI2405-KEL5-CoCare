'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';

export default function ExploreView() {
  const {
    programs,
    partners,
    savedProgramIds,
    toggleBookmark,
    openModal,
    categoryFilter,
    setCategoryFilter,
    searchKeyword,
    setSearchKeyword,
    currentRole,
    currentUser,
    matchingCriteria,
    deleteProgram,
    showToast,
  } = useApp();

  const [locationFilter, setLocationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [sortOption, setSortOption] = useState('match');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Filtered and sorted programs (PBI-05 & PBI-07)
  const filteredPrograms = useMemo(() => {
    return programs
      .filter((p) => {
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (locationFilter !== 'all' && !p.location?.toLowerCase().includes(locationFilter.toLowerCase())) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;

        // Filter Rentang Anggaran
        if (budgetFilter !== 'all') {
          const b = Number(p.budget) || 0;
          if (budgetFilter === 'under-300' && b >= 300000000) return false;
          if (budgetFilter === '300-600' && (b < 300000000 || b > 600000000)) return false;
          if (budgetFilter === 'above-600' && b <= 600000000) return false;
        }

        // Filter Kata Kunci
        if (searchKeyword) {
          const q = searchKeyword.toLowerCase();
          const matchTitle = p.title?.toLowerCase().includes(q);
          const matchPartner = (p.partner_name || p.partner)?.toLowerCase().includes(q);
          const matchDesc = (p.objectives || p.desc)?.toLowerCase().includes(q);
          const matchLoc = p.location?.toLowerCase().includes(q);
          const matchCat = p.category?.toLowerCase().includes(q);
          if (!matchTitle && !matchPartner && !matchDesc && !matchLoc && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOption === 'match') return (b.matchScore || 0) - (a.matchScore || 0);
        if (sortOption === 'budget-asc') return (a.budget || 0) - (b.budget || 0);
        if (sortOption === 'budget-desc') return (b.budget || 0) - (a.budget || 0);
        if (sortOption === 'beneficiaries') return (b.beneficiariesCount || 0) - (a.beneficiariesCount || 0);
        return 0;
      });
  }, [programs, categoryFilter, locationFilter, statusFilter, budgetFilter, searchKeyword, sortOption]);

  const popularPrograms = useMemo(() => {
    return [...programs].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)).slice(0, 5);
  }, [programs]);

  const myPartner = useMemo(() => {
    const org = (currentUser?.org || '').trim().toLowerCase();
    if (!org) return null;
    return (
      (partners || []).find((pt) => {
        const pName = (pt.name || '').trim().toLowerCase();
        return pName === org || pName.startsWith(`${org} `) || org.startsWith(`${pName} `);
      }) || null
    );
  }, [partners, currentUser?.org]);

  const myDerivedPartnerId = useMemo(() => {
    if (myPartner?.id) return String(myPartner.id);
    if (currentRole === 'Mitra' && currentUser?.id) return String(1000 + Number(currentUser.id));
    return null;
  }, [myPartner, currentRole, currentUser?.id]);

  const canManageProgram = (program) => {
    if (currentRole === 'Admin') return true;
    if (currentRole !== 'Mitra' || !currentUser) return false;
    const progPartnerId = String(program.partner_id ?? program.partnerId ?? '');
    if (myDerivedPartnerId && progPartnerId === myDerivedPartnerId) return true;
    const org = (currentUser.org || '').trim().toLowerCase();
    const progPartnerName = (program.partner_name || program.partner || '').trim().toLowerCase();
    if (!org || !progPartnerName) return false;
    return (
      progPartnerName === org ||
      progPartnerName.startsWith(`${org} `) ||
      org.startsWith(`${progPartnerName} `)
    );
  };

  const canProposeOrManage = currentRole === 'Mitra' || currentRole === 'Admin';

  // Handle Delete with AC-4 Active Project Protection & Ownership Check
  const handleDelete = async (program, e) => {
    e.stopPropagation();
    if (!canManageProgram(program)) {
      showToast('Akses ditolak: Anda hanya dapat menghapus program milik organisasi Anda sendiri.', 'fa-circle-exclamation');
      return;
    }

    if (program.has_active_project || program.status === 'Sedang Berjalan') {
      showToast(
        'Penghapusan ditolak (AC-4): Program sedang terikat dalam proyek kolaborasi aktif. Program hanya dapat dinonaktifkan.',
        'fa-triangle-exclamation'
      );
      return;
    }

    if (window.confirm(`Hapus program CSR "${program.title}"? Data akan dihapus dari sistem.`)) {
      await deleteProgram(program.id);
    }
  };

  const handleEdit = (program, e) => {
    e.stopPropagation();
    if (!canManageProgram(program)) {
      showToast('Akses ditolak: Anda hanya dapat mengubah program milik organisasi Anda sendiri.', 'fa-circle-exclamation');
      return;
    }
    openModal('editProgram', { program });
  };

  return (
    <main className="view-section active" id="view-explore">
      <div className="container-editorial">
        {/* Top Breadcrumb & Status Tag */}
        <div className="flex justify-between items-center mb-3">
          <div className="breadcrumb-nav text-xs text-muted">
            <span>Co-Care</span> <span className="mx-1">&gt;</span>{' '}
            <span className="text-charcoal font-bold">Katalog Program CSR</span>
          </div>
          <span className="badge badge-sand text-xs">
            <i className="fa-solid fa-seedling"></i> Ekosistem Program &amp; Sasaran Dampak
          </span>
        </div>

        {/* Big Minimalist Search Header (Figma PBI-07 Match) */}
        <div className="explore-hero-strip app-hero">
          <div className="explore-big-search-box">
            <h1 className="explore-search-title">
              Temukan <span>program yang tepat</span>
            </h1>
            <div className="explore-input-wrap">
              <i className="fa-solid fa-magnifying-glass text-muted" style={{ marginRight: '0.85rem' }}></i>
              <input
                type="text"
                id="exploreSearchInput"
                placeholder="Cari berdasarkan nama program, yayasan, lokasi, atau SDGs..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
              />
              {searchKeyword && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', marginRight: '0.5rem' }}
                  onClick={() => setSearchKeyword('')}
                >
                  Batal
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Popular Carousel */}
        <div style={{ marginBottom: '2.5rem' }}>
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="font-bold text-lg text-charcoal">Program Populer Teratas</h3>
              <p className="text-xs text-muted">Berdasarkan keselarasan ESG &amp; SDGs tertinggi platform</p>
            </div>
            <span className="badge badge-green text-xs">
              <i className="fa-solid fa-fire text-amber"></i> Pilihan Mitra Unggulan
            </span>
          </div>
          <div className="popular-cards-carousel">
            {popularPrograms.map((p) => {
              const isSaved = savedProgramIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  className="popular-item-card"
                  onClick={() => openModal('programDetail', { programId: p.id })}
                >
                  <div className="popular-card-media">
                    <img src={p.img || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80'} alt={p.title} />
                    <button
                      type="button"
                      className={`popular-bookmark-btn ${isSaved ? 'saved' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(p.id);
                      }}
                      title={isSaved ? 'Hapus dari Shortlist' : 'Simpan ke Shortlist'}
                    >
                      <i className={isSaved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'}></i>
                    </button>
                  </div>
                  <div className="popular-card-meta">
                    <span className="popular-card-category">{p.category}</span>
                    <h4 className="popular-card-title">{p.title}</h4>
                    <div className="popular-card-sub">
                      <span>{p.partner || p.partner_name}</span>
                      <span className="meta-dot">·</span>
                      <span>{p.location}</span>
                    </div>
                    <div className="popular-card-footer">
                      <div className="budget-col">
                        <span className="budget-label">Anggaran</span>
                        <span className="budget-val">{p.budgetFormatted || `Rp ${Number(p.budget).toLocaleString('id-ID')}`}</span>
                      </div>
                      <span className="match-score-badge">{p.matchScore || 95}% Match</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter Controls Panel */}
        <div className="explore-controls-panel mb-6">
          <div className="filter-grid-row">
            <div className="filter-group">
              <label className="filter-label">Fokus Kategori</label>
              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">Semua Kategori</option>
                <option value="Lingkungan">Lingkungan</option>
                <option value="Air Bersih">Air Bersih</option>
                <option value="Pendidikan">Pendidikan</option>
                <option value="Pemberdayaan UMKM">Pemberdayaan UMKM</option>
                <option value="Energi Terbarukan">Energi Terbarukan</option>
                <option value="Kesehatan">Kesehatan</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Lokasi Wilayah</label>
              <select
                className="filter-select"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
              >
                <option value="all">Semua Wilayah</option>
                <option value="Jawa">Jawa</option>
                <option value="Yogyakarta">DI Yogyakarta</option>
                <option value="Demak">Demak</option>
                <option value="Kalimantan">Kalimantan</option>
                <option value="Bali">Bali</option>
                <option value="Sulawesi">Sulawesi</option>
                <option value="NTT">Nusa Tenggara Timur</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Rentang Anggaran</label>
              <select
                className="filter-select"
                value={budgetFilter}
                onChange={(e) => setBudgetFilter(e.target.value)}
              >
                <option value="all">Semua Anggaran</option>
                <option value="under-300">&lt; Rp 300 Juta</option>
                <option value="300-600">Rp 300 - 600 Juta</option>
                <option value="above-600">&gt; Rp 600 Juta</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status Program</label>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">Semua Status</option>
                <option value="Membuka Mitra">Membuka Mitra</option>
                <option value="Sedang Berjalan">Sedang Berjalan</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Urutan</label>
              <select
                className="filter-select"
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
              >
                <option value="match">Match Score Tertinggi</option>
                <option value="budget-asc">Anggaran: Rendah ke Tinggi</option>
                <option value="budget-desc">Anggaran: Tinggi ke Rendah</option>
                <option value="beneficiaries">Penerima Manfaat Terbanyak</option>
              </select>
            </div>

            <div className="filter-group flex items-end gap-2">
              <button
                type="button"
                className="btn btn-green"
                onClick={() => openModal('createProgram')}
                title="Tambah Program CSR Baru (PBI-05 & PBI-06)"
              >
                <i className="fa-solid fa-plus"></i> Usulkan
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openModal('createMatchingCriteria')}
                title="Tetapkan Kriteria Matching & Filter CSR (PBI-07)"
              >
                <i className="fa-solid fa-sliders"></i> Kriteria Matching
              </button>
            </div>
          </div>
        </div>

        {/* Results Header with View Mode Switcher (Grid Kartu vs Tabel PBI-05) */}
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <div>
            <p className="text-sm text-charcoal font-bold" id="exploreResultCounter">
              Menampilkan {filteredPrograms.length} Program CSR Siap Kolaborasi
            </p>
            <p className="text-xs text-muted">
              Terhubung ke backend API Express.js &amp; MySQL dengan proteksi status verifikasi organisasi.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(categoryFilter !== 'all' || locationFilter !== 'all' || statusFilter !== 'all' || budgetFilter !== 'all' || searchKeyword) && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setCategoryFilter('all');
                  setLocationFilter('all');
                  setStatusFilter('all');
                  setBudgetFilter('all');
                  setSearchKeyword('');
                }}
              >
                <i className="fa-solid fa-rotate-left"></i> Reset Filter
              </button>
            )}

            {/* View Mode Toggle Button Group */}
            <div
              style={{
                display: 'inline-flex',
                backgroundColor: 'var(--color-white)',
                border: '1px solid var(--color-border-neutral)',
                borderRadius: 'var(--radius-pill)',
                padding: '3px',
              }}
            >
              <button
                type="button"
                className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'}`}
                style={{
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.8rem',
                }}
                onClick={() => setViewMode('grid')}
              >
                <i className="fa-solid fa-grip"></i> Grid
              </button>
              {canProposeOrManage && (
                <button
                  type="button"
                  data-testid="btn-table-manajemen"
                  className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    padding: '0.35rem 0.85rem',
                    fontSize: '0.8rem',
                  }}
                  onClick={() => setViewMode('table')}
                >
                  <i className="fa-solid fa-table-list"></i> Tabel Manajemen
                </button>
              )}
            </div>

            {/* Action Button: Tambah / Usulkan Program CSR */}
            {canProposeOrManage && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                data-testid="btn-add-program"
                onClick={() => openModal('createProgram')}
                style={{
                  borderRadius: 'var(--radius-pill)',
                  padding: '0.45rem 1.1rem',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
                title="Tambah & Usulkan Program CSR Baru"
              >
                <i className="fa-solid fa-plus"></i> Usulkan Program
              </button>
            )}
          </div>
        </div>

        {/* MODE 1: GRID VIEW (Katalog Kartu) */}
        {viewMode === 'grid' && (
          <div className="programs-grid">
            {filteredPrograms.map((p) => {
              const isSaved = savedProgramIds.includes(p.id);
              return (
                <div key={p.id} className="program-card">
                  <div className="program-card-media">
                    <img src={p.img || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80'} alt={p.title} />
                    <span className="badge badge-green card-badge-floating">
                      <i className="fa-solid fa-shield-halved text-xs"></i> Terverifikasi
                    </span>
                    <button
                      type="button"
                      className={`card-bookmark-btn ${isSaved ? 'saved' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(p.id);
                      }}
                      title={isSaved ? 'Hapus dari Shortlist' : 'Simpan ke Shortlist'}
                    >
                      <i className={isSaved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'}></i>
                    </button>
                  </div>
                  <div className="program-card-body">
                    <div className="flex justify-between items-center mb-1">
                      <span className="program-partner-name">
                        <i className="fa-solid fa-building-ngo"></i> {p.partner || p.partner_name}
                      </span>
                      <span className="badge badge-sand text-xs font-bold">{p.category}</span>
                    </div>

                    {p.location && (
                      <p className="text-xs text-muted mb-2 flex items-center gap-1">
                        <i className="fa-solid fa-location-dot text-green"></i> {p.location}
                      </p>
                    )}

                    <h3 className="program-card-title">{p.title}</h3>
                    <p className="program-card-desc">{p.objectives || p.desc}</p>

                    <div className="program-meta-list">
                      <div className="meta-info-item">
                        <span className="meta-info-label">Target Dana</span>
                        <span className="meta-info-val text-green font-bold">
                          {p.budgetFormatted || `Rp ${Number(p.budget).toLocaleString('id-ID')}`}
                        </span>
                      </div>
                      <div className="meta-info-item">
                        <span className="meta-info-label">Durasi Proyek</span>
                        <span className="meta-info-val">{p.timeline?.split('(')[1]?.replace(')', '') || p.timeline || '12 Bulan'}</span>
                      </div>
                      <div className="meta-info-item">
                        <span className="meta-info-label">Sasaran (PBI-06)</span>
                        <span className="meta-info-val">{p.beneficiaries || `${p.beneficiariesCount || 0} Jiwa / KK`}</span>
                      </div>
                      <div className="meta-info-item">
                        <span className="meta-info-label">SDGs Terkait</span>
                        <span className="meta-info-val">{p.sdgs?.[0] || 'SDG Teruji'}</span>
                      </div>
                    </div>

                    {/* Action Buttons Row */}
                    <div className="flex items-center gap-2 mt-auto pt-2 border-t border-border-neutral">
                      <button
                        id={`btn-detail-${p.id}`}
                        data-testid={`btn-detail-${p.id}`}
                        className="btn btn-primary flex-1 btn-sm"
                        onClick={() => openModal('programDetail', { programId: p.id, initialTab: 'beneficiaries' })}
                        title="Buka rincian lengkap program dan target penerima manfaat (PBI-06)"
                      >
                        <i className="fa-solid fa-circle-info"></i> {'Detail & Sasaran'}
                      </button>
                      <button
                        id={`btn-interest-${p.id}`}
                        data-testid={`btn-interest-${p.id}`}
                        className="btn btn-green btn-sm"
                        style={{ padding: '0.4rem 0.65rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal('interest', { programId: p.id });
                        }}
                        title="Kirim Ketertarikan Langsung (PBI-09)"
                      >
                        <i className="fa-solid fa-paper-plane"></i>
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.4rem 0.6rem' }}
                        onClick={(e) => handleEdit(p, e)}
                        title="Edit"
                        aria-label="Edit"
                      >
                        <i className="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button
                        className="btn btn-secondary btn-sm text-red"
                        style={{ padding: '0.4rem 0.6rem' }}
                        onClick={(e) => handleDelete(p, e)}
                        title="Hapus"
                        aria-label="Hapus"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODE 2: TABLE VIEW (Tabel Manajemen Program CSR PBI-05) */}
        {viewMode === 'table' && (
          <div
            className="dash-panel mb-6"
            style={{
              backgroundColor: 'var(--color-white)',
              border: '1px solid var(--color-border-neutral)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
            }}
          >
            {/* Table Header Bar */}
            <div
              className="flex justify-between items-center p-4 border-b border-border-neutral"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            >
              <div>
                <span className="badge badge-sand text-xs mb-1">
                  <span className="badge-pbi">PBI-05</span> Manajemen Program &amp; Proposal
                </span>
                <h4 className="font-bold text-base text-charcoal">Tabel Direktori Program CSR</h4>
                <p className="text-xs text-muted">
                  Daftar program CSR yang terdaftar dalam platform beserta status validasi, relasi mitra, dan proposal.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                data-testid="btn-add-program-table"
                onClick={() => openModal('createProgram')}
              >
                <i className="fa-solid fa-plus"></i> Tambah Program
              </button>
            </div>

            {/* Table Content */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#354B36', textAlign: 'left' }}>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                      Program &amp; Proposal
                    </th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                      Mitra Pelaksana
                    </th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                      Kategori &amp; Lokasi
                    </th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                      Kebutuhan Anggaran
                    </th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                      Status
                    </th>
                    <th style={{ padding: '0.85rem 1rem', fontWeight: 700, textAlign: 'right', color: '#F4EFE3' }}>
                      Aksi (PBI-05 &amp; PBI-06)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrograms.map((p, idx) => (
                    <tr
                      key={p.id}
                      style={{
                        borderTop: '1px solid var(--color-border-neutral)',
                        backgroundColor: idx % 2 === 0 ? 'var(--color-white)' : 'var(--bg-surface)',
                      }}
                    >
                      <td style={{ padding: '0.85rem 1rem', maxWidth: '280px' }}>
                        <strong className="text-charcoal block text-sm">{p.title}</strong>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted">
                            <i className="fa-regular fa-file-pdf text-red"></i> {p.proposalFile || p.proposal_file || 'Proposal.pdf'}
                          </span>
                          <span className="text-muted">·</span>
                          <span className="text-xs text-muted">{p.timeline}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span className="font-bold text-sm text-charcoal block">{p.partner || p.partner_name}</span>
                        <span className="badge badge-green text-xs mt-1">
                          <i className="fa-solid fa-shield-halved text-xs"></i> Verified
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span className="badge badge-sand text-xs block mb-1">{p.category}</span>
                        <span className="text-xs text-muted">
                          <i className="fa-solid fa-location-dot"></i> {p.location}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--color-primary-green)' }}>
                        {p.budgetFormatted || `Rp ${Number(p.budget).toLocaleString('id-ID')}`}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span
                          className={`badge ${p.status === 'Sedang Berjalan'
                              ? 'badge-blue'
                              : p.status === 'Membuka Mitra'
                                ? 'badge-green'
                                : 'badge-outline'
                            } text-xs`}
                        >
                          <i className="fa-solid fa-circle-dot text-xs"></i> {p.status || 'Membuka Mitra'}
                        </span>
                        {p.has_active_project && (
                          <span className="text-xs text-muted block mt-0.5" title="Program terikat proyek aktif">
                            <i className="fa-solid fa-lock text-xs"></i> Terikat Proyek
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            data-testid="btn-detail-sasaran-table"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                            onClick={() => openModal('programDetail', { programId: p.id, initialTab: 'beneficiaries' })}
                            title="Buka detail & kelola target penerima manfaat (PBI-06)"
                          >
                            <i className="fa-solid fa-users"></i> {'Detail & Sasaran'}
                          </button>
                          {canManageProgram(p) ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                                onClick={(e) => handleEdit(p, e)}
                                title="Edit"
                                aria-label="Edit"
                              >
                                <i className="fa-solid fa-pen-to-square"></i>
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm text-red"
                                style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                                onClick={(e) => handleDelete(p, e)}
                                title="Hapus"
                                aria-label="Hapus"
                              >
                                <i className="fa-solid fa-trash"></i>
                              </button>
                            </>
                          ) : (
                            <span className="badge badge-outline text-xs" title="Hanya organisasi pemilik yang dapat mengubah program ini">
                              <i className="fa-solid fa-lock text-xs"></i> Hanya Lihat
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
