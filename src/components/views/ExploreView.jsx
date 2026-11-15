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
    matchingCriteria,
    currentUser,
    currentRole,
  } = useApp();

  const [locationFilter, setLocationFilter] = useState('all');
  const [budgetRangeFilter, setBudgetRangeFilter] = useState('all');
  const [sdgFilter, setSdgFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOption, setSortOption] = useState('match');

  // Filtered and sorted programs based on Category, SDGs, Location, and Budget Range
  const filteredPrograms = useMemo(() => {
    return programs
      .filter((p) => {
        // 1. Kategori Umum
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;

        // 2. Lokasi Wilayah
        if (locationFilter !== 'all' && !p.location?.toLowerCase().includes(locationFilter.toLowerCase())) return false;

        // 3. Status Kemitraan
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;

        // 4. Rentang Anggaran (Budget Range)
        if (budgetRangeFilter !== 'all') {
          const b = Number(p.budget) || 0;
          if (budgetRangeFilter === 'under-200' && b >= 200000000) return false;
          if (budgetRangeFilter === '200-500' && (b < 200000000 || b > 500000000)) return false;
          if (budgetRangeFilter === '500-1000' && (b < 500000000 || b > 1000000000)) return false;
          if (budgetRangeFilter === 'over-1000' && b <= 1000000000) return false;
        }

        // 5. Sasaran SDGs Spesifik (17 SDGs)
        if (sdgFilter !== 'all') {
          const target = sdgFilter.toLowerCase().replace(/[^a-z0-9]/g, '');
          const progSdgs = Array.isArray(p.sdgs) ? p.sdgs : [p.category || ''];
          const matchSdg = progSdgs.some((s) => {
            const cleanS = s.toLowerCase().replace(/[^a-z0-9]/g, '');
            return cleanS.includes(target) || target.includes(cleanS);
          }) || (p.desc && p.desc.toLowerCase().includes(sdgFilter.toLowerCase()));
          if (!matchSdg) return false;
        }

        // 6. Pencarian Kata Kunci
        if (searchKeyword) {
          const q = searchKeyword.toLowerCase();
          const matchTitle = p.title?.toLowerCase().includes(q);
          const matchPartner = p.partner?.toLowerCase().includes(q);
          const matchDesc = p.desc?.toLowerCase().includes(q);
          const matchLoc = p.location?.toLowerCase().includes(q);
          const matchSdgs = Array.isArray(p.sdgs) && p.sdgs.some((s) => s.toLowerCase().includes(q));
          if (!matchTitle && !matchPartner && !matchDesc && !matchLoc && !matchSdgs) return false;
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
  }, [programs, categoryFilter, locationFilter, statusFilter, budgetRangeFilter, sdgFilter, searchKeyword, sortOption]);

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

        {/* Banner Kriteria Matching CSR Perusahaan (PBI-07 & 08) */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            backgroundColor: 'var(--color-pale-green)',
            border: '1px solid var(--color-primary-green)',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '1.75rem',
            boxShadow: 'var(--shadow-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                <span className="badge badge-green">
                  <i className="fa-solid fa-sliders"></i> PBI-07 &amp; 08 Kriteria Matching Prioritas
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-deep-green)', fontWeight: 700 }}>
                  Profil Perusahaan: {currentUser?.org || 'PT Pertiwi Nusantara'}
                </span>
              </div>
              <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 800 }}>
                {matchingCriteria?.title || 'Kriteria Prioritas ESG & Sasaran SDGs'}
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>
                  <strong>SDGs:</strong> {matchingCriteria?.sdgs?.join(', ') || 'Semua SDGs'}
                </span>
                <span>•</span>
                <span>
                  <strong>Wilayah:</strong> {matchingCriteria?.locations?.join(', ') || 'Nasional'}
                </span>
                <span>•</span>
                <span>
                  <strong>Plafon Anggaran:</strong> Rp {(matchingCriteria?.budgetMin || 0).toLocaleString('id-ID')} - Rp {(matchingCriteria?.budgetMax || 0).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                id="btn-open-matching-criteria"
                data-testid="btn-open-matching-criteria"
                className="btn btn-primary"
                onClick={() => openModal('createMatchingCriteria')}
                style={{ fontSize: '0.84rem' }}
              >
                <i className="fa-solid fa-sliders"></i> Atur Kriteria Matching CSR
              </button>
            </div>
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
              <label className="filter-label">Rentang Anggaran</label>
              <select
                className="filter-select"
                id="filterBudgetRange"
                value={budgetRangeFilter}
                onChange={(e) => setBudgetRangeFilter(e.target.value)}
              >
                <option value="all">Semua Anggaran</option>
                <option value="under-200">&lt; Rp 200 Juta</option>
                <option value="200-500">Rp 200 - 500 Juta</option>
                <option value="500-1000">Rp 500 Jt - 1 Miliar</option>
                <option value="over-1000">&gt; Rp 1 Miliar</option>
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Sasaran SDGs (1-17)</label>
              <select
                className="filter-select"
                id="filterSdgTarget"
                value={sdgFilter}
                onChange={(e) => setSdgFilter(e.target.value)}
              >
                <option value="all">Semua Sasaran SDGs</option>
                <option value="SDG 1">SDG 1 — Tanpa Kemiskinan</option>
                <option value="SDG 2">SDG 2 — Tanpa Kelaparan</option>
                <option value="SDG 3">SDG 3 — Kehidupan Sehat &amp; Sejahtera</option>
                <option value="SDG 4">SDG 4 — Pendidikan Berkualitas</option>
                <option value="SDG 5">SDG 5 — Kesetaraan Gender</option>
                <option value="SDG 6">SDG 6 — Air Bersih &amp; Sanitasi</option>
                <option value="SDG 7">SDG 7 — Energi Bersih &amp; Terjangkau</option>
                <option value="SDG 8">SDG 8 — Pekerjaan Layak &amp; Ekonomi</option>
                <option value="SDG 9">SDG 9 — Industri, Inovasi &amp; Infrastruktur</option>
                <option value="SDG 10">SDG 10 — Berkurangnya Kesenjangan</option>
                <option value="SDG 11">SDG 11 — Kota &amp; Komunitas Berkelanjutan</option>
                <option value="SDG 12">SDG 12 — Konsumsi &amp; Produksi Bertanggung Jawab</option>
                <option value="SDG 13">SDG 13 — Penanganan Perubahan Iklim</option>
                <option value="SDG 14">SDG 14 — Ekosistem Lautan</option>
                <option value="SDG 15">SDG 15 — Ekosistem Daratan</option>
                <option value="SDG 16">SDG 16 — Perdamaian, Keadilan &amp; Kelembagaan</option>
                <option value="SDG 17">SDG 17 — Kemitraan untuk Mencapai Tujuan</option>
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

            <div className="filter-group flex items-end">
              <button
                className="btn btn-green w-full"
                onClick={() => openModal('createProgram')}
                title="Tambah Program CSR Baru (PBI-05 & PBI-06)"
              >
                <i className="fa-solid fa-plus"></i> Usulkan Program
              </button>
            </div>
          </div>
        </div>

        {/* Results Count & Program Grid */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-muted" id="exploreResultCounter">
            Menampilkan <strong>{filteredPrograms.length}</strong> program CSR siap kolaborasi
          </p>
          {(categoryFilter !== 'all' ||
            locationFilter !== 'all' ||
            statusFilter !== 'all' ||
            budgetRangeFilter !== 'all' ||
            sdgFilter !== 'all' ||
            searchKeyword) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setCategoryFilter('all');
                setLocationFilter('all');
                setStatusFilter('all');
                setBudgetRangeFilter('all');
                setSdgFilter('all');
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
                      id={`btn-detail-${p.id}`}
                      data-testid={`btn-detail-${p.id}`}
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => openModal('programDetail', { programId: p.id })}
                    >
                      Lihat Rincian &amp; Kemitraan
                    </button>
                    <button
                      id={`btn-interest-${p.id}`}
                      data-testid={`btn-interest-${p.id}`}
                      className="btn btn-green"
                      style={{ padding: '0 0.85rem' }}
                      onClick={() => openModal('interest', { programId: p.id })}
                      title="Kirim Ketertarikan Langsung (PBI-09)"
                    >
                      <i className="fa-solid fa-paper-plane"></i>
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

