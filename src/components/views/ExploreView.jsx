'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';

export default function ExploreView() {
  const {
    programs,
    savedProgramIds,
    toggleBookmark,
    openModal,
    categoryFilter,
    setCategoryFilter,
    searchKeyword,
    setSearchKeyword,
    currentRole,
    matchingCriteria,
  } = useApp();

  const [locationFilter, setLocationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOption, setSortOption] = useState('match');

  // Filtered and sorted programs
  const filteredPrograms = useMemo(() => {
    return programs
      .filter((p) => {
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (locationFilter !== 'all' && !p.location?.toLowerCase().includes(locationFilter.toLowerCase())) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (searchKeyword) {
          const q = searchKeyword.toLowerCase();
          const matchTitle = p.title?.toLowerCase().includes(q);
          const matchPartner = p.partner?.toLowerCase().includes(q);
          const matchDesc = p.desc?.toLowerCase().includes(q);
          const matchLoc = p.location?.toLowerCase().includes(q);
          if (!matchTitle && !matchPartner && !matchDesc && !matchLoc) return false;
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
  }, [programs, categoryFilter, locationFilter, statusFilter, searchKeyword, sortOption]);

  const popularPrograms = useMemo(() => {
    return [...programs].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)).slice(0, 5);
  }, [programs]);

  return (
    <main className="view-section active" id="view-explore">
      <div className="container-editorial">
        {/* Big Minimalist Search Header */}
        <div className="explore-hero-strip">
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
            </div>
          </div>
        </div>

        {/* Popular Carousel */}
        <div style={{ marginBottom: '2.5rem' }}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-lg">Program Populer Teratas</h3>
            <span className="text-xs text-muted">Berdasarkan keselarasan ESG &amp; SDGs tertinggi</span>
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
                    <img src={p.img} alt={p.title} />
                    <button
                      type="button"
                      className={`popular-bookmark-btn ${isSaved ? 'saved' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(p.id);
                      }}
                    >
                      <i className={isSaved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'}></i>
                    </button>
                  </div>
                  <div className="popular-card-meta">
                    <span className="popular-card-category">{p.category}</span>
                    <h4 className="popular-card-title">{p.title}</h4>
                    <div className="popular-card-sub">
                      <span>{p.partner}</span>
                      <span className="meta-dot">·</span>
                      <span>{p.location}</span>
                    </div>
                    <div className="popular-card-footer">
                      <div className="budget-col">
                        <span className="budget-label">Anggaran</span>
                        <span className="budget-val">{p.budgetFormatted || `Rp ${p.budget?.toLocaleString('id-ID')}`}</span>
                      </div>
                      <span className="match-score-badge">{p.matchScore}% Match</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter Controls Panel */}
        <div className="explore-controls-panel">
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
                <option value="Kalimantan">Kalimantan</option>
                <option value="Bali">Bali</option>
                <option value="Sulawesi">Sulawesi</option>
                <option value="NTT">Nusa Tenggara Timur</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status Kemitraan</label>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">Semua Status</option>
                <option value="Membuka Mitra">Membuka Mitra</option>
                <option value="Sedang Berjalan">Sedang Berjalan</option>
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

        {/* Active Matching Criteria Banner (PBI-07) */}
        {matchingCriteria && matchingCriteria.length > 0 && currentRole === 'Perusahaan' && (
          <div
            style={{
              background: 'linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%)',
              border: '1px solid #A7F3D0',
              borderRadius: 'var(--radius-lg)',
              padding: '0.85rem 1.25rem',
              marginBottom: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div className="flex items-center gap-3">
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'var(--color-pale-green)',
                  color: 'var(--color-deep-green)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}
              >
                <i className="fa-solid fa-sliders"></i>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <strong style={{ fontSize: '0.88rem', color: 'var(--color-deep-green)' }}>
                    {matchingCriteria[0].title || 'Kriteria Matching Aktif'}
                  </strong>
                  <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                    Tersimpan
                  </span>
                </div>
                <div className="text-xs text-muted mt-0.5">
                  SDGs: <strong>{matchingCriteria[0].sdgs?.join(', ') || '-'}</strong> • Lokasi:{' '}
                  <strong>{matchingCriteria[0].location || matchingCriteria[0].locations?.join(', ') || '-'}</strong> •
                  Budget: <strong>{matchingCriteria[0].budgetFormatted || `Rp ${matchingCriteria[0].budgetMin?.toLocaleString('id-ID')} - Rp ${matchingCriteria[0].budgetMax?.toLocaleString('id-ID')}`}</strong>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openModal('createMatchingCriteria')}
            >
              <i className="fa-solid fa-pen-to-square"></i> Perbarui Kriteria
            </button>
          </div>
        )}

        {/* Results Count & Program Grid */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-muted">
            Menampilkan <strong>{filteredPrograms.length}</strong> program CSR siap kolaborasi
          </p>
          {(categoryFilter !== 'all' || locationFilter !== 'all' || statusFilter !== 'all' || searchKeyword) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setCategoryFilter('all');
                setLocationFilter('all');
                setStatusFilter('all');
                setSearchKeyword('');
              }}
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="programs-grid">
          {filteredPrograms.map((p) => {
            const isSaved = savedProgramIds.includes(p.id);
            return (
              <div key={p.id} className="program-card">
                <div className="program-card-media">
                  <img src={p.img} alt={p.title} />
                  <span className="badge badge-green card-badge-floating">
                    <i className="fa-solid fa-shield-halved text-xs"></i> Terverifikasi
                  </span>
                  <button
                    type="button"
                    className={`card-bookmark-btn ${isSaved ? 'saved' : ''}`}
                    onClick={() => toggleBookmark(p.id)}
                    title={isSaved ? 'Hapus dari Shortlist' : 'Simpan ke Shortlist'}
                  >
                    <i className={isSaved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'}></i>
                  </button>
                </div>
                <div className="program-card-body">
                  <span className="program-partner-name">
                    <i className="fa-solid fa-building-ngo"></i> {p.partner}
                  </span>
                  <h3 className="program-card-title">{p.title}</h3>
                  <p className="program-card-desc">{p.desc}</p>
                  <div className="program-meta-list">
                    <div className="meta-info-item">
                      <span className="meta-info-label">Target Dana</span>
                      <span className="meta-info-val text-green font-bold">
                        {p.budgetFormatted || `Rp ${p.budget?.toLocaleString('id-ID')}`}
                      </span>
                    </div>
                    <div className="meta-info-item">
                      <span className="meta-info-label">Durasi Proyek</span>
                      <span className="meta-info-val">{p.timeline?.split('(')[1]?.replace(')', '') || '12 Bulan'}</span>
                    </div>
                    <div className="meta-info-item">
                      <span className="meta-info-label">Sasaran</span>
                      <span className="meta-info-val">{p.beneficiaries}</span>
                    </div>
                    <div className="meta-info-item">
                      <span className="meta-info-label">SDGs Terkait</span>
                      <span className="meta-info-val">{p.sdgs?.[0] || 'SDG Teruji'}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-auto">
                    <button
                      className="btn btn-primary w-full"
                      onClick={() => openModal('programDetail', { programId: p.id })}
                    >
                      Lihat Rincian &amp; Kemitraan
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

