'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';

// 17 Sasaran Pembangunan Berkelanjutan (Sustainable Development Goals / SDGs) Resmi
export const ALL_17_SDGS = [
  {
    id: 1,
    code: 'SDG 1',
    name: 'Tanpa Kemiskinan',
    desc: 'Pengentasan segala bentuk kemiskinan di mana pun.',
    value: 'SDG 1 - Tanpa Kemiskinan',
    color: '#E5243B',
    category: 'Sosial',
  },
  {
    id: 2,
    code: 'SDG 2',
    name: 'Tanpa Kelaparan',
    desc: 'Menghilangkan kelaparan, ketahanan pangan, dan perbaikan gizi.',
    value: 'SDG 2 - Tanpa Kelaparan',
    color: '#DDA63A',
    category: 'Sosial',
  },
  {
    id: 3,
    code: 'SDG 3',
    name: 'Kehidupan Sehat & Sejahtera',
    desc: 'Menjamin kehidupan sehat dan mendukung kesejahteraan bagi semua usia.',
    value: 'SDG 3 - Kehidupan Sehat',
    color: '#4C9F38',
    category: 'Sosial',
  },
  {
    id: 4,
    code: 'SDG 4',
    name: 'Pendidikan Berkualitas',
    desc: 'Menjamin pendidikan inklusif, merata, dan kesempatan belajar seumur hidup.',
    value: 'SDG 4 - Pendidikan Berkualitas',
    color: '#C5192D',
    category: 'Sosial',
  },
  {
    id: 5,
    code: 'SDG 5',
    name: 'Kesetaraan Gender',
    desc: 'Mencapai kesetaraan gender dan memberdayakan perempuan.',
    value: 'SDG 5 - Kesetaraan Gender',
    color: '#FF3A21',
    category: 'Sosial',
  },
  {
    id: 6,
    code: 'SDG 6',
    name: 'Air Bersih & Sanitasi',
    desc: 'Menjamin ketersediaan dan pengelolaan air bersih serta sanitasi berkelanjutan.',
    value: 'SDG 6 - Air Bersih & Sanitasi',
    color: '#26BDE2',
    category: 'Lingkungan',
  },
  {
    id: 7,
    code: 'SDG 7',
    name: 'Energi Bersih & Terjangkau',
    desc: 'Menjamin akses energi yang terjangkau, andal, berkelanjutan, dan modern.',
    value: 'SDG 7 - Energi Bersih',
    color: '#FCC30B',
    category: 'Lingkungan',
  },
  {
    id: 8,
    code: 'SDG 8',
    name: 'Pekerjaan Layak & Ekonomi',
    desc: 'Mendorong pertumbuhan ekonomi yang inklusif, produktif, dan pekerjaan layak.',
    value: 'SDG 8 - Pekerjaan Layak',
    color: '#A21942',
    category: 'Ekonomi',
  },
  {
    id: 9,
    code: 'SDG 9',
    name: 'Industri, Inovasi & Infrastruktur',
    desc: 'Membangun infrastruktur tangguh, industrialisasi inklusif dan inovasi.',
    value: 'SDG 9 - Industri, Inovasi & Infrastruktur',
    color: '#FD6925',
    category: 'Ekonomi',
  },
  {
    id: 10,
    code: 'SDG 10',
    name: 'Berkurangnya Kesenjangan',
    desc: 'Mengurangi kesenjangan pendapatan dan akses di dalam dan antar negara.',
    value: 'SDG 10 - Berkurangnya Kesenjangan',
    color: '#DD1367',
    category: 'Sosial',
  },
  {
    id: 11,
    code: 'SDG 11',
    name: 'Kota & Pemukiman Berkelanjutan',
    desc: 'Menjadikan kota dan pemukiman inklusif, aman, tangguh, dan berkelanjutan.',
    value: 'SDG 11 - Kota & Komunitas Berkelanjutan',
    color: '#FD9D24',
    category: 'Lingkungan',
  },
  {
    id: 12,
    code: 'SDG 12',
    name: 'Konsumsi & Produksi Bertanggung Jawab',
    desc: 'Menjamin pola konsumsi dan produksi sirkular yang berkelanjutan.',
    value: 'SDG 12 - Konsumsi Bertanggung Jawab',
    color: '#BF8B2E',
    category: 'Lingkungan',
  },
  {
    id: 13,
    code: 'SDG 13',
    name: 'Penanganan Perubahan Iklim',
    desc: 'Mengambil tindakan cepat untuk mengatasi perubahan iklim dan dampaknya.',
    value: 'SDG 13 - Iklim',
    color: '#3F7E44',
    category: 'Lingkungan',
  },
  {
    id: 14,
    code: 'SDG 14',
    name: 'Ekosistem Lautan',
    desc: 'Melestarikan dan memanfaatkan laut, samudra, dan sumber daya maritim.',
    value: 'SDG 14 - Ekosistem Laut',
    color: '#0A97D9',
    category: 'Lingkungan',
  },
  {
    id: 15,
    code: 'SDG 15',
    name: 'Ekosistem Daratan',
    desc: 'Melindungi, memulihkan, dan mempromosikan pemanfaatan ekosistem darat.',
    value: 'SDG 15 - Ekosistem Daratan',
    color: '#56C02B',
    category: 'Lingkungan',
  },
  {
    id: 16,
    code: 'SDG 16',
    name: 'Perdamaian, Keadilan & Kelembagaan',
    desc: 'Mendorong masyarakat damai, adil, inklusif, dan kelembagaan yang transparan.',
    value: 'SDG 16 - Perdamaian & Keadilan',
    color: '#00689D',
    category: 'Sosial',
  },
  {
    id: 17,
    code: 'SDG 17',
    name: 'Kemitraan untuk Mencapai Tujuan',
    desc: 'Memperkuat sarana pelaksanaan dan merevitalisasi kemitraan global.',
    value: 'SDG 17 - Kemitraan untuk Mencapai Tujuan',
    color: '#19486A',
    category: 'Ekonomi',
  },
];

// Opsi Wilayah Populer di Indonesia
const REGION_OPTIONS = [
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Barat',
  'Jawa Timur',
  'DKI Jakarta',
  'Bali',
  'Kalimantan',
  'Sulawesi',
  'Nusa Tenggara Timur',
  'Sumatera',
  'Papua',
  'Maluku',
];

// Preset Anggaran Cepat
const BUDGET_PRESETS = [
  { label: '< 200 Juta', min: 50000000, max: 200000000 },
  { label: '200 - 500 Juta', min: 200000000, max: 500000000 },
  { label: '500 Jt - 1 Miliar', min: 500000000, max: 1000000000 },
  { label: '> 1 Miliar', min: 1000000000, max: 2500000000 },
];

export default function CreateMatchingCriteriaModal() {
  const {
    activeModal,
    closeModal,
    currentRole,
    currentUser,
    saveMatchingCriteria,
    showToast,
  } = useApp();

  const [title, setTitle] = useState('');
  const [selectedSdgs, setSelectedSdgs] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [customLocation, setCustomLocation] = useState('');
  const [budgetMin, setBudgetMin] = useState('200000000');
  const [budgetMax, setBudgetMax] = useState('800000000');
  const [category, setCategory] = useState('Lingkungan');
  const [notes, setNotes] = useState('');
  const [sdgFilterCategory, setSdgFilterCategory] = useState('Semua');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (activeModal?.type === 'createMatchingCriteria') {
      setTitle('');
      setSelectedSdgs(['SDG 13 - Iklim', 'SDG 6 - Air Bersih & Sanitasi']);
      setSelectedLocations(['Jawa Tengah', 'DI Yogyakarta']);
      setCustomLocation('');
      setBudgetMin('200000000');
      setBudgetMax('800000000');
      setCategory('Lingkungan');
      setNotes('');
      setSdgFilterCategory('Semua');
      setIsSubmitting(false);
    }
  }, [activeModal]);

  // Filter SDG cards based on Category tabs (must be called before any early return)
  const filteredSdgs = useMemo(() => {
    if (sdgFilterCategory === 'Semua') return ALL_17_SDGS;
    return ALL_17_SDGS.filter((s) => s.category === sdgFilterCategory);
  }, [sdgFilterCategory]);

  if (activeModal?.type !== 'createMatchingCriteria') return null;

  const isAuthorizedRole = currentRole === 'Perusahaan' || currentRole === 'Admin';
  const isAccountActive = !currentUser?.status || currentUser.status === 'Aktif';

  const toggleSdg = (sdgValue) => {
    setSelectedSdgs((prev) =>
      prev.includes(sdgValue)
        ? prev.filter((s) => s !== sdgValue)
        : [...prev, sdgValue]
    );
  };

  const selectAllFilteredSdgs = () => {
    const valuesToAdd = filteredSdgs.map((s) => s.value);
    setSelectedSdgs((prev) => Array.from(new Set([...prev, ...valuesToAdd])));
  };

  const clearAllSdgs = () => {
    setSelectedSdgs([]);
  };

  const toggleLocation = (loc) => {
    setSelectedLocations((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const removeLocation = (loc) => {
    setSelectedLocations((prev) => prev.filter((l) => l !== loc));
  };

  const applyBudgetPreset = (preset) => {
    setBudgetMin(String(preset.min));
    setBudgetMax(String(preset.max));
  };

  const handleAddCustomLocation = () => {
    if (!customLocation.trim()) return;
    const trimmed = customLocation.trim();
    if (!selectedLocations.includes(trimmed)) {
      setSelectedLocations((prev) => [...prev, trimmed]);
    }
    setCustomLocation('');
  };

  const handleCustomLocationKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomLocation();
    }
  };

  const numBudgetMin = Number(budgetMin) || 0;
  const numBudgetMax = Number(budgetMax) || 0;
  const isBudgetValid = numBudgetMin >= 0 && numBudgetMax > 0 && numBudgetMin <= numBudgetMax;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthorizedRole) {
      showToast('Akses ditolak: Hanya pengguna dengan peran Perusahaan yang berwenang menyimpan kriteria matching.');
      return;
    }

    if (!isAccountActive) {
      showToast(`Akses ditolak: Akun berstatus '${currentUser?.status}'. Hanya akun Aktif yang dapat menyimpan kriteria.`);
      return;
    }

    if (selectedSdgs.length === 0) {
      showToast('Pilihan SDGs wajib dipilih minimal 1!');
      return;
    }

    const allLocations = [...selectedLocations];
    if (customLocation.trim() && !allLocations.includes(customLocation.trim())) {
      allLocations.push(customLocation.trim());
    }

    if (allLocations.length === 0) {
      showToast('Lokasi target kolaborasi wajib dipilih minimal 1 wilayah!');
      return;
    }

    if (isNaN(numBudgetMin) || numBudgetMin < 0) {
      showToast('Anggaran minimum harus berupa angka 0 atau lebih!');
      return;
    }

    if (isNaN(numBudgetMax) || numBudgetMax <= 0) {
      showToast('Anggaran maksimum harus lebih besar dari 0!');
      return;
    }

    if (numBudgetMin > numBudgetMax) {
      showToast('Rentang anggaran tidak valid: Anggaran minimum tidak boleh melebihi anggaran maksimum!');
      return;
    }

    setIsSubmitting(true);
    const result = await saveMatchingCriteria({
      title: title.trim() || `Kriteria Matching ${selectedSdgs[0] || 'CSR'}`,
      sdgs: selectedSdgs,
      locations: allLocations,
      budgetMin: numBudgetMin,
      budgetMax: numBudgetMax,
      category,
      notes: notes.trim(),
    });
    setIsSubmitting(false);

    if (result.success) {
      closeModal();
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="createMatchingCriteriaModal"
      onClick={(e) => {
        if (e.target.id === 'createMatchingCriteriaModal') closeModal();
      }}
      style={{
        zIndex: 1050,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
      }}
    >
      <div
        className="modal-dialog"
        style={{
          maxWidth: '840px',
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '16px',
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.3)',
          border: '1px solid #E2E8F0',
          animation: 'fadeInModal 0.2s ease-out',
        }}
      >
        {/* Header Modal */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#FAFAF9',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                backgroundColor: 'var(--color-pale-green, #E8F5E9)',
                color: 'var(--color-deep-green, #1E4620)',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 700,
                border: '1px solid #A5D6A7',
                letterSpacing: '0.02em',
              }}
            >
              PBI-07
            </span>
            <div>
              <h2
                style={{
                  fontSize: '1.22rem',
                  fontWeight: 800,
                  margin: 0,
                  color: 'var(--color-charcoal, #1F2937)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <i className="fa-solid fa-sliders text-green" style={{ fontSize: '1.05rem' }}></i>
                Tetapkan Kriteria Matching &amp; Filter CSR
              </h2>
              <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.82rem', color: '#64748B' }}>
                Simpan preferensi 17 SDGs, sebaran wilayah, dan rentang anggaran untuk kurasi kemitraan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Tutup"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#F1F5F9',
              border: 'none',
              cursor: 'pointer',
              color: '#64748B',
              transition: 'all 0.15s ease',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#E2E8F0';
              e.currentTarget.style.color = '#0F172A';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#F1F5F9';
              e.currentTarget.style.color = '#64748B';
            }}
          >
            <i className="fa-solid fa-xmark" style={{ fontSize: '1rem' }}></i>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '1.5rem 1.75rem',
              overflowY: 'auto',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '1.4rem',
            }}
          >
            {/* Corporate Auth Info Card */}
            {!isAuthorizedRole ? (
              <div
                style={{
                  padding: '0.9rem 1.15rem',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: '#991B1B',
                  fontSize: '0.86rem',
                }}
              >
                <i className="fa-solid fa-lock" style={{ fontSize: '1.25rem' }}></i>
                <div>
                  <strong>Akses Terbatas:</strong> Anda saat ini login sebagai role{' '}
                  <span className="badge badge-sand">{currentRole}</span>. Hanya akun{' '}
                  <strong>Perusahaan</strong> yang memiliki otoritas menyimpan kriteria matching CSR.
                </div>
              </div>
            ) : !isAccountActive ? (
              <div
                style={{
                  padding: '0.9rem 1.15rem',
                  backgroundColor: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: '#92400E',
                  fontSize: '0.86rem',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: '1.25rem' }}></i>
                <div>
                  <strong>Status Akun Menunggu Review:</strong> Akun Anda berstatus &apos;{currentUser?.status}&apos;. Hanya akun yang berstatus Aktif yang dapat menyimpan kriteria.
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '0.85rem 1.15rem',
                  backgroundColor: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  borderRadius: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.65rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--color-pale-green, #E8F5E9)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-deep-green, #1E4620)',
                      fontSize: '1rem',
                    }}
                  >
                    <i className="fa-solid fa-building"></i>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#166534' }}>
                      {currentUser?.org || 'PT Pertiwi Nusantara Tbk'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#4B5563' }}>
                      PIC: <strong>{currentUser?.name || 'Bambang Sudiro'}</strong> ({currentUser?.email || 'bambang@pertiwi.co.id'})
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    style={{
                      backgroundColor: '#DCFCE7',
                      color: '#15803D',
                      border: '1px solid #86EFAC',
                      padding: '3px 9px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <i className="fa-solid fa-circle-check"></i> Terverifikasi Aktif
                  </span>
                </div>
              </div>
            )}

            {/* Field: Label / Nama Kriteria */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  color: '#334155',
                  marginBottom: '0.4rem',
                }}
              >
                Nama / Label Kriteria Matching
              </label>
              <input
                type="text"
                placeholder="Contoh: Prioritas CSR Lingkungan &amp; Air Bersih 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.95rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  outline: 'none',
                  transition: 'border 0.2s',
                  backgroundColor: '#FFFFFF',
                }}
                onFocus={(e) => (e.target.style.borderColor = 'var(--color-deep-green, #1E4620)')}
                onBlur={(e) => (e.target.style.borderColor = '#CBD5E1')}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  marginTop: '0.45rem',
                  fontSize: '0.76rem',
                  color: '#64748B',
                  flexWrap: 'wrap',
                }}
              >
                <span>Contoh cepat:</span>
                {[
                  'Prioritas CSR Lingkungan 2026',
                  'Inisiatif Air Bersih & Sanitasi',
                  'Pemberdayaan UMKM & Vokasi',
                ].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTitle(s)}
                    style={{
                      background: '#F1F5F9',
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '2px 7px',
                      fontSize: '0.74rem',
                      cursor: 'pointer',
                      color: '#475569',
                    }}
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Field: Fokus 17 SDGs (Detailed Card Grid) */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.65rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <label
                    style={{
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      color: '#334155',
                      margin: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    <span>Fokus SDGs Target Kolaborasi</span>
                    <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <span
                    style={{
                      marginLeft: '0.5rem',
                      fontSize: '0.78rem',
                      color: selectedSdgs.length > 0 ? '#15803D' : '#64748B',
                      fontWeight: selectedSdgs.length > 0 ? 700 : 400,
                      backgroundColor: selectedSdgs.length > 0 ? '#DCFCE7' : '#F1F5F9',
                      padding: '2px 8px',
                      borderRadius: '999px',
                    }}
                  >
                    {selectedSdgs.length} dari 17 SDGs dipilih
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {/* Category Pills */}
                  <div style={{ display: 'flex', gap: '3px', background: '#F1F5F9', padding: '2px', borderRadius: '6px' }}>
                    {['Semua', 'Lingkungan', 'Sosial', 'Ekonomi'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSdgFilterCategory(cat)}
                        style={{
                          border: 'none',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '0.73rem',
                          fontWeight: sdgFilterCategory === cat ? 700 : 500,
                          cursor: 'pointer',
                          backgroundColor: sdgFilterCategory === cat ? '#FFFFFF' : 'transparent',
                          color: sdgFilterCategory === cat ? '#1E293B' : '#64748B',
                          boxShadow: sdgFilterCategory === cat ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={selectAllFilteredSdgs}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '0.75rem',
                      color: 'var(--color-deep-green, #1E4620)',
                      cursor: 'pointer',
                      fontWeight: 600,
                      textDecoration: 'underline',
                    }}
                  >
                    Pilih Semua
                  </button>
                  {selectedSdgs.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllSdgs}
                      style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '0.75rem',
                        color: '#DC2626',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* 17 SDGs Grid Container */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '0.55rem',
                  maxHeight: '260px',
                  overflowY: 'auto',
                  padding: '0.75rem',
                  backgroundColor: '#FAFAF9',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                }}
              >
                {filteredSdgs.map((sdg) => {
                  const isChecked = selectedSdgs.includes(sdg.value);
                  return (
                    <div
                      key={sdg.id}
                      onClick={() => toggleSdg(sdg.value)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.65rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        border: isChecked ? '1.5px solid #22C55E' : '1px solid #E2E8F0',
                        backgroundColor: isChecked ? '#F0FDF4' : '#FFFFFF',
                        boxShadow: isChecked
                          ? '0 2px 4px rgba(34, 197, 94, 0.12)'
                          : '0 1px 2px rgba(0,0,0,0.02)',
                        transition: 'all 0.15s ease',
                        userSelect: 'none',
                      }}
                      onMouseEnter={(e) => {
                        if (!isChecked) {
                          e.currentTarget.style.borderColor = '#CBD5E1';
                          e.currentTarget.style.backgroundColor = '#F8FAFC';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isChecked) {
                          e.currentTarget.style.borderColor = '#E2E8F0';
                          e.currentTarget.style.backgroundColor = '#FFFFFF';
                        }
                      }}
                    >
                      {/* SDG Number Badge */}
                      <div
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '6px',
                          backgroundColor: sdg.color,
                          color: '#FFFFFF',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '2px',
                        }}
                      >
                        {sdg.id}
                      </div>

                      {/* Content */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: isChecked ? 700 : 600,
                            color: isChecked ? '#15803D' : '#1E293B',
                            lineHeight: 1.25,
                            marginBottom: '2px',
                          }}
                        >
                          {sdg.code}
                        </div>
                        <div
                          style={{
                            fontSize: '0.74rem',
                            color: '#475569',
                            lineHeight: 1.3,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {sdg.name}
                        </div>
                      </div>

                      {/* Checkmark indicator */}
                      <div
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: isChecked ? '1px solid #16A34A' : '1.5px solid #CBD5E1',
                          backgroundColor: isChecked ? '#16A34A' : 'transparent',
                          color: '#FFFFFF',
                          fontSize: '0.65rem',
                          flexShrink: 0,
                          marginTop: '4px',
                        }}
                      >
                        {isChecked && <i className="fa-solid fa-check"></i>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Field: Wilayah / Lokasi Target */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.5rem',
                }}
              >
                <label
                  style={{
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    color: '#334155',
                    margin: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <span>Wilayah / Lokasi Target Kolaborasi</span>
                  <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <span
                  style={{
                    fontSize: '0.78rem',
                    color: selectedLocations.length > 0 ? '#15803D' : '#64748B',
                    fontWeight: 600,
                  }}
                >
                  {selectedLocations.length} wilayah dipilih
                </span>
              </div>

              {/* Quick Region Pills */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.45rem',
                  marginBottom: '0.65rem',
                }}
              >
                {REGION_OPTIONS.map((loc) => {
                  const isChecked = selectedLocations.includes(loc);
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => toggleLocation(loc)}
                      style={{
                        padding: '0.35rem 0.8rem',
                        fontSize: '0.8rem',
                        borderRadius: '999px',
                        cursor: 'pointer',
                        border: isChecked ? '1px solid #16A34A' : '1px solid #CBD5E1',
                        backgroundColor: isChecked ? '#DCFCE7' : '#FFFFFF',
                        color: isChecked ? '#15803D' : '#334155',
                        fontWeight: isChecked ? 700 : 500,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <i className={`fa-solid ${isChecked ? 'fa-check text-green' : 'fa-plus text-muted'}`}></i>
                      {loc}
                    </button>
                  );
                })}
              </div>

              {/* Selected locations badge chips & custom location adder */}
              <div
                style={{
                  display: 'flex',
                  gap: '0.5rem',
                  alignItems: 'center',
                }}
              >
                <div style={{ position: 'relative', flex: 1 }}>
                  <i
                    className="fa-solid fa-location-dot"
                    style={{
                      position: 'absolute',
                      left: '0.9rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#94A3B8',
                      fontSize: '0.85rem',
                    }}
                  ></i>
                  <input
                    type="text"
                    placeholder="Tambah lokasi spesifik lain (cth: Kab. Demak, Sayung, Gunungkidul) lalu tekan Enter..."
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    onKeyDown={handleCustomLocationKeyDown}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.95rem 0.65rem 2.4rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.85rem',
                      outline: 'none',
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomLocation}
                  disabled={!customLocation.trim()}
                  style={{
                    padding: '0.65rem 1rem',
                    backgroundColor: customLocation.trim() ? 'var(--color-deep-green, #1E4620)' : '#E2E8F0',
                    color: customLocation.trim() ? '#FFFFFF' : '#94A3B8',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: customLocation.trim() ? 'pointer' : 'default',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <i className="fa-solid fa-plus" style={{ marginRight: '4px' }}></i> Tambah
                </button>
              </div>

              {/* Removable badges of selected locations */}
              {selectedLocations.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.4rem',
                    marginTop: '0.6rem',
                    padding: '0.5rem 0.65rem',
                    backgroundColor: '#F8FAFC',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <span style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', alignItems: 'center' }}>
                    Daftar Lokasi:
                  </span>
                  {selectedLocations.map((loc) => (
                    <span
                      key={loc}
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: '6px',
                        padding: '2px 8px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        color: '#1E293B',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      {loc}
                      <i
                        className="fa-solid fa-xmark"
                        style={{ cursor: 'pointer', color: '#94A3B8' }}
                        onClick={() => removeLocation(loc)}
                        onMouseOver={(e) => (e.currentTarget.style.color = '#EF4444')}
                        onMouseOut={(e) => (e.currentTarget.style.color = '#94A3B8')}
                      ></i>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Field: Rentang Anggaran (Budget Range) */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.55rem',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                }}
              >
                <label
                  style={{
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    color: '#334155',
                    margin: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <span>Rentang Anggaran CSR (Budget Range)</span>
                  <span style={{ color: '#DC2626' }}>*</span>
                </label>

                {/* Preset Chips */}
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.73rem', color: '#64748B', alignSelf: 'center' }}>Preset:</span>
                  {BUDGET_PRESETS.map((bp) => (
                    <button
                      key={bp.label}
                      type="button"
                      onClick={() => applyBudgetPreset(bp)}
                      style={{
                        border: '1px solid #E2E8F0',
                        backgroundColor:
                          numBudgetMin === bp.min && numBudgetMax === bp.max ? '#DCFCE7' : '#F1F5F9',
                        color:
                          numBudgetMin === bp.min && numBudgetMax === bp.max ? '#15803D' : '#475569',
                        fontWeight: numBudgetMin === bp.min && numBudgetMax === bp.max ? 700 : 500,
                        padding: '2px 7px',
                        borderRadius: '4px',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      {bp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Two Column Range Inputs */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1rem',
                  backgroundColor: '#FAFAF9',
                  padding: '1rem 1.15rem',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#475569',
                      marginBottom: '0.35rem',
                    }}
                  >
                    Anggaran Minimum (Rp)
                  </span>
                  <div style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748B',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                      }}
                    >
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="10000000"
                      value={budgetMin}
                      onChange={(e) => setBudgetMin(e.target.value)}
                      placeholder="Contoh: 100000000"
                      required
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem 0.65rem 2.4rem',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        color: '#0F172A',
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: '#15803D',
                      fontWeight: 600,
                      marginTop: '0.3rem',
                    }}
                  >
                    Rp {numBudgetMin.toLocaleString('id-ID')}
                  </div>
                </div>

                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#475569',
                      marginBottom: '0.35rem',
                    }}
                  >
                    Anggaran Maksimum (Rp)
                  </span>
                  <div style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748B',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                      }}
                    >
                      Rp
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="10000000"
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value)}
                      placeholder="Contoh: 800000000"
                      required
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.85rem 0.65rem 2.4rem',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        color: '#0F172A',
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: isBudgetValid ? '#15803D' : '#DC2626',
                      fontWeight: 600,
                      marginTop: '0.3rem',
                    }}
                  >
                    Rp {numBudgetMax.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {!isBudgetValid && numBudgetMax > 0 && numBudgetMin > numBudgetMax && (
                <div
                  style={{
                    color: '#DC2626',
                    fontSize: '0.78rem',
                    marginTop: '0.4rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <i className="fa-solid fa-circle-exclamation"></i>
                  Anggaran minimum tidak boleh melebihi anggaran maksimum!
                </div>
              )}
            </div>

            {/* Field: Kategori Utama & Catatan Preferensi */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 2fr',
                gap: '1rem',
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    color: '#334155',
                    marginBottom: '0.35rem',
                  }}
                >
                  Kategori Utama Program
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    backgroundColor: '#FFFFFF',
                    color: '#1E293B',
                  }}
                >
                  <option value="Lingkungan">Lingkungan &amp; Konservasi</option>
                  <option value="Air Bersih">Air Bersih &amp; Sanitasi</option>
                  <option value="Pendidikan">Pendidikan &amp; Vokasi</option>
                  <option value="Pemberdayaan UMKM">Pemberdayaan UMKM</option>
                  <option value="Energi Terbarukan">Energi Terbarukan</option>
                  <option value="Kesehatan">Kesehatan &amp; Gizi</option>
                  <option value="Infrastruktur Desa">Infrastruktur Desa</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    color: '#334155',
                    marginBottom: '0.35rem',
                  }}
                >
                  Catatan Preferensi / Kebutuhan Kemitraan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Mengutamakan mitra yang memiliki rekam jejak survival rate penanaman >80%..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.85rem',
                    backgroundColor: '#FFFFFF',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div
            style={{
              padding: '1rem 1.75rem',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#FAFAF9',
              flexShrink: 0,
            }}
          >
            {/* Live Summary Text */}
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
              <span>Ringkasan: </span>
              <strong style={{ color: '#15803D' }}>{selectedSdgs.length} SDGs</strong> •{' '}
              <strong style={{ color: '#1E293B' }}>{selectedLocations.length} Wilayah</strong> •{' '}
              <span style={{ color: '#0F172A', fontWeight: 600 }}>
                Rp {numBudgetMin.toLocaleString('id-ID')} s/d Rp {numBudgetMax.toLocaleString('id-ID')}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={closeModal}
                disabled={isSubmitting}
                style={{
                  padding: '0.6rem 1.25rem',
                  fontSize: '0.86rem',
                  borderRadius: '8px',
                }}
              >
                Batal
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting || !isAuthorizedRole || !isAccountActive || selectedSdgs.length === 0}
                style={{
                  minWidth: '180px',
                  padding: '0.6rem 1.4rem',
                  fontSize: '0.86rem',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--color-deep-green, #1E4620)',
                  borderColor: 'var(--color-deep-green, #1E4620)',
                }}
              >
                {isSubmitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-floppy-disk"></i>
                    <span>Simpan Kriteria</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
