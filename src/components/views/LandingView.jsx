'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';

export default function LandingView() {
  const {
    programs,
    partners,
    switchView,
    openModal,
    categoryFilter,
    setCategoryFilter,
    setSearchKeyword,
    savedProgramIds,
    toggleBookmark,
  } = useApp();

  const [landingSearch, setLandingSearch] = useState('');

  const handleSearchSubmit = (e) => {
    if (e && e.key && e.key !== 'Enter') return;
    setSearchKeyword(landingSearch);
    switchView('explore');
  };

  const handleCategorySelect = (cat) => {
    setCategoryFilter(cat);
    switchView('explore');
  };

  // Popular programs for carousel (sorted by matchScore)
  const popularPrograms = [...programs].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)).slice(0, 6);

  // Calculate metrics
  const totalPrograms = programs.length;
  const categoriesCount = new Set(programs.map((p) => p.category)).size;
  const partnersCount = partners.length;
  const beneficiariesCount = programs.reduce((acc, p) => acc + (p.beneficiariesCount || 0), 0);

  return (
    <main className="view-section active" id="view-landing">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="hero-editorial-card">
          {/* Left Column: Editorial Typography */}
          <div className="hero-editorial-left">
            <div className="hero-editorial-content">
              <div className="hero-editorial-kicker">
                <svg className="line-icon"><use href="#icon-sprout"></use></svg>
                <span>Platform Kolaborasi CSR &amp; ESG</span>
              </div>
              <h1 className="hero-main-heading">
                Program baik,<br /><span className="highlight">dampak yang terasa.</span>
              </h1>
              <p className="hero-lead-text">
                Temukan inisiatif sosial dan lingkungan yang nyata, kenali mitra pelaksananya, dan wujudkan kolaborasi terukur yang memberi manfaat langsung bagi masyarakat.
              </p>
              <div className="hero-btn-row">
                <button className="btn btn-primary" onClick={() => switchView('explore')}>
                  Jelajahi program <svg className="line-icon"><use href="#icon-arrow"></use></svg>
                </button>
                <button className="btn btn-secondary" onClick={() => switchView('mitra')}>
                  Kenali mitra pelaksana
                </button>
              </div>
            </div>

            <div className="hero-proof-row">
              <svg className="line-icon text-green"><use href="#icon-shield"></use></svg>
              <span>Seluruh mitra pelaksana dan program melalui proses kurasi serta verifikasi legalitas resmi.</span>
            </div>
          </div>

          {/* Right Column: Visual & Story Card */}
          <div className="hero-editorial-right">
            <img
              src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80"
              alt="Konservasi Lingkungan Indonesia"
              className="hero-cover-image"
            />
            <div className="hero-floating-card">
              <div className="floating-thumb-row">
                <img
                  src="https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=200&q=80"
                  alt="Program Unggulan"
                  className="floating-thumb-img"
                />
                <div className="floating-info">
                  <span className="floating-stats-pill">
                    <svg className="line-icon"><use href="#icon-leaf"></use></svg> Cerita Program Pilihan
                  </span>
                  <h4 className="floating-title">Pulihkan pesisir, jaga mata pencaharian nelayan</h4>
                  <p className="floating-location">Demak, Jawa Tengah</p>
                </div>
              </div>
              <p className="floating-desc">
                Inisiatif penanaman 15.000 mangrove untuk menahan abrasi pesisir dan memberdayakan tambak silvofishery kelompok nelayan lokal.
              </p>
              <button className="btn btn-primary btn-sm w-full" onClick={() => openModal('programDetail', { programId: 1 })}>
                Pelajari Rincian Program
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery / Search Card */}
      <section className="landing-search-container">
        <div className="landing-discovery-card">
          <div className="discovery-header">
            <div className="discovery-title-wrap">
              <h2 className="discovery-heading">Temukan Program &amp; Mitra Terverifikasi</h2>
              <p className="discovery-subheading">Cari berdasarkan kata kunci topik, nama yayasan, atau pilih kategori fokus di bawah.</p>
            </div>
          </div>
          <div className="editorial-search-bar">
            <svg className="line-icon search-icon" aria-hidden="true"><use href="#icon-search"></use></svg>
            <input
              type="text"
              className="editorial-search-input"
              id="landingSearchInput"
              placeholder="Ketik topik: mangrove, air bersih, beasiswa coding, UMKM..."
              value={landingSearch}
              onChange={(e) => setLandingSearch(e.target.value)}
              onKeyDown={handleSearchSubmit}
            />
            <button className="btn btn-primary btn-sm" onClick={handleSearchSubmit}>
              Cari Program
            </button>
          </div>

          {/* Category Chips */}
          <div className="category-chips-wrap">
            <div className="category-chips-row">
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'all' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('all')}
              >
                Semua Kategori
              </button>
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'Lingkungan' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('Lingkungan')}
              >
                <svg className="line-icon"><use href="#icon-tree"></use></svg> Lingkungan
              </button>
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'Air Bersih' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('Air Bersih')}
              >
                <svg className="line-icon"><use href="#icon-water"></use></svg> Air Bersih
              </button>
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'Pendidikan' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('Pendidikan')}
              >
                <svg className="line-icon"><use href="#icon-book"></use></svg> Pendidikan
              </button>
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'Pemberdayaan UMKM' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('Pemberdayaan UMKM')}
              >
                <svg className="line-icon"><use href="#icon-store"></use></svg> Pemberdayaan UMKM
              </button>
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'Energi Terbarukan' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('Energi Terbarukan')}
              >
                <svg className="line-icon"><use href="#icon-sun"></use></svg> Energi Terbarukan
              </button>
              <button
                type="button"
                className={`category-chip ${categoryFilter === 'Kesehatan' ? 'active' : ''}`}
                onClick={() => handleCategorySelect('Kesehatan')}
              >
                <svg className="line-icon"><use href="#icon-heart"></use></svg> Kesehatan
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Programs Carousel */}
      <section className="showcase-strip-wrap">
        <div className="section-editorial-header">
          <div>
            <span className="editorial-section-tag">Kurasi Pilihan</span>
            <h2 className="section-editorial-title">Inisiatif Siap Didanai</h2>
            <p className="section-editorial-subtitle">Program dengan proposal matang, timeline terukur, dan kesesuaian dampak SDGs yang teruji.</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => switchView('explore')}>
            Lihat Semua Program <i className="fa-solid fa-arrow-right text-xs"></i>
          </button>
        </div>

        <div className="popular-cards-carousel" id="landingPopularCarousel">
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
                    title={isSaved ? 'Hapus dari Shortlist' : 'Simpan ke Shortlist'}
                  >
                    <i className={isSaved ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark'}></i>
                  </button>
                </div>
                <div className="popular-card-meta">
                  <span className="popular-card-category">{p.category}</span>
                  <h3 className="popular-card-title">{p.title}</h3>
                  <div className="popular-card-sub">
                    <span>{p.partner}</span>
                    <span className="meta-dot">·</span>
                    <span>{p.location}</span>
                  </div>
                  <div className="popular-card-footer">
                    <div className="budget-col">
                      <span className="budget-label">Target Dana</span>
                      <span className="budget-val">{p.budgetFormatted || `Rp ${p.budget?.toLocaleString('id-ID')}`}</span>
                    </div>
                    <span className="match-score-badge">{p.matchScore}% Match</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Impact Metrics Strip */}
      <section className="landing-metrics-strip">
        <div className="metrics-grid">
          <div className="metric-item">
            <div className="metric-number">{totalPrograms}</div>
            <div className="metric-label">Program Siap Berjalan</div>
            <div className="metric-sub">Inisiatif terkurasi dalam platform Co-Care</div>
          </div>
          <div className="metric-item">
            <div className="metric-number">{categoriesCount}</div>
            <div className="metric-label">Fokus Isu Pembangunan</div>
            <div className="metric-sub">Mencakup lingkungan, pendidikan, sanitasi, hingga ESG</div>
          </div>
          <div className="metric-item">
            <div className="metric-number">{partnersCount}</div>
            <div className="metric-label">Mitra Pelaksana</div>
            <div className="metric-sub">Organisasi dan yayasan terverifikasi legalitasnya</div>
          </div>
          <div className="metric-item">
            <div className="metric-number">{beneficiariesCount.toLocaleString('id-ID')}+</div>
            <div className="metric-label">Penerima Manfaat Sasaran</div>
            <div className="metric-sub">Keluarga nelayan, pelajar vokasi, dan warga desa</div>
          </div>
        </div>
      </section>

      {/* Editorial Workflow Strip */}
      <section className="landing-workflow-strip">
        <div className="section-editorial-header">
          <div>
            <span className="editorial-section-tag">Alur Kolaborasi</span>
            <h2 className="section-editorial-title">Dari Pencarian Hingga Laporan Dampak</h2>
            <p className="section-editorial-subtitle">Setiap tahap kerja sama terdokumentasi rapi dari pemilihan mitra hingga pelaporan ESG.</p>
          </div>
        </div>
        <div className="workflow-steps-grid">
          <div className="workflow-step-card">
            <span className="workflow-step-num">01</span>
            <h3 className="workflow-step-title">Tetapkan Prioritas &amp; Cari Program</h3>
            <p className="workflow-step-desc">Saring inisiatif berdasarkan pilar SDGs, wilayah sasaran, dan rentang anggaran perusahaan Anda.</p>
          </div>
          <div className="workflow-step-card">
            <span className="workflow-step-num">02</span>
            <h3 className="workflow-step-title">Shortlist &amp; Mutual Match</h3>
            <p className="workflow-step-desc">Simpan kandidat pilihan, bandingkan kecocokan, lalu kirim ketertarikan hingga disepakati bersama mitra.</p>
          </div>
          <div className="workflow-step-card">
            <span className="workflow-step-num">03</span>
            <h3 className="workflow-step-title">Pantau di Ruang Kolaborasi</h3>
            <p className="workflow-step-desc">Kelola MoU, termin pencairan dana, bukti pengeluaran, laporan progres, dan indikator ESG dalam satu tempat.</p>
          </div>
        </div>
      </section>

      {/* Editorial CTA */}
      <section className="landing-cta-container">
        <div className="landing-editorial-cta">
          <h2 className="cta-heading">
            Wujudkan Kolaborasi CSR yang Transparan &amp; Berdampak Nyata
          </h2>
          <p className="cta-description">
            Hubungkan dana CSR perusahaan Anda dengan mitra pelaksana tepercaya, pantau setiap milestone proyek secara terstruktur, dan laporkan metrik ESG secara akuntabel.
          </p>
          <div className="cta-buttons-wrap">
            <button className="btn btn-primary cta-btn-main" onClick={() => openModal('role')}>
              <svg className="line-icon"><use href="#icon-user"></use></svg> Mulai Berkolaborasi
            </button>
            <button className="btn btn-secondary cta-btn-sub" onClick={() => switchView('mitra')}>
              <svg className="line-icon"><use href="#icon-store"></use></svg> Lihat Direktori Mitra
            </button>
          </div>
        </div>
      </section>

      {/* Site Footer */}
      <footer className="site-footer">
        <div className="footer-shell">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <div className="brand-area">
                <div className="brand-logo-icon footer-logo-icon">
                  <svg className="line-icon"><use href="#icon-leaf"></use></svg>
                </div>
                <div className="brand-text footer-brand-text">
                  Co-<strong>Care</strong>
                  <span>CSR Collaboration Platform</span>
                </div>
              </div>
              <p className="footer-desc">
                Platform kolaborasi CSR &amp; ESG yang menghubungkan perusahaan dengan mitra pelaksana terverifikasi secara transparan dan terukur.
              </p>
            </div>

            <div className="footer-nav-col">
              <h4 className="footer-col-title">Jelajahi</h4>
              <div className="footer-col-links">
                <Link href="/" onClick={(e) => { e.preventDefault(); switchView('landing'); }}>Beranda</Link>
                <Link href="/explore" onClick={(e) => { e.preventDefault(); switchView('explore'); }}>Jelajahi Program</Link>
                <Link href="/mitra" onClick={(e) => { e.preventDefault(); switchView('mitra'); }}>Mitra Pelaksana</Link>
              </div>
            </div>

            <div className="footer-nav-col">
              <h4 className="footer-col-title">Akses Platform</h4>
              <div className="footer-col-links">
                <Link href="/login" onClick={(e) => { e.preventDefault(); switchView('login'); }}>Masuk Akun</Link>
                <Link href="/register" onClick={(e) => { e.preventDefault(); switchView('register'); }}>Daftar Organisasi</Link>
                <Link href="/workspace" onClick={(e) => { e.preventDefault(); switchView('workspace'); }}>Ruang Kolaborasi</Link>
                <Link href="/admin" onClick={(e) => { e.preventDefault(); switchView('dash-admin'); }}>Tata Kelola &amp; Audit</Link>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span className="footer-copy">© 2026 Co-Care. Seluruh mitra melalui verifikasi legalitas resmi.</span>
            <span className="footer-tagline">Transparan • Akuntabel • Berdampak</span>
          </div>
        </div>
      </footer>
    </main>
  );
}

