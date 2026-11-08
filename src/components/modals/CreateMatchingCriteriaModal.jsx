'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

const SDG_OPTIONS = [
  'SDG 2 - Tanpa Kelaparan',
  'SDG 3 - Kehidupan Sehat',
  'SDG 4 - Pendidikan Berkualitas',
  'SDG 6 - Air Bersih & Sanitasi',
  'SDG 7 - Energi Bersih',
  'SDG 8 - Pekerjaan Layak',
  'SDG 10 - Berkurangnya Kesenjangan',
  'SDG 12 - Konsumsi Bertanggung Jawab',
  'SDG 13 - Iklim',
  'SDG 14 - Ekosistem Laut',
  'SDG 15 - Ekosistem Daratan',
];

const LOCATION_OPTIONS = [
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Barat',
  'Jawa Timur',
  'DKI Jakarta',
  'Kalimantan',
  'Bali',
  'Sulawesi',
  'Nusa Tenggara Timur',
  'Sumatera',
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
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [category, setCategory] = useState('Lingkungan');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (activeModal?.type === 'createMatchingCriteria') {
      setTitle('');
      setSelectedSdgs(['SDG 13 - Iklim']);
      setSelectedLocations(['Jawa Tengah']);
      setCustomLocation('');
      setBudgetMin('100000000');
      setBudgetMax('500000000');
      setCategory('Lingkungan');
      setNotes('');
      setIsSubmitting(false);
    }
  }, [activeModal]);

  if (activeModal?.type !== 'createMatchingCriteria') return null;

  const isAuthorizedRole = currentRole === 'Perusahaan' || currentRole === 'Admin';
  const isAccountActive = !currentUser?.status || currentUser.status === 'Aktif';

  const toggleSdg = (sdg) => {
    setSelectedSdgs((prev) =>
      prev.includes(sdg) ? prev.filter((s) => s !== sdg) : [...prev, sdg]
    );
  };

  const toggleLocation = (loc) => {
    setSelectedLocations((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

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
      showToast('Lokasi target kolaborasi wajib dipilih minimal 1!');
      return;
    }

    const min = Number(budgetMin);
    const max = Number(budgetMax);

    if (isNaN(min) || min < 0) {
      showToast('Anggaran minimum harus berupa angka 0 atau lebih!');
      return;
    }

    if (isNaN(max) || max <= 0) {
      showToast('Anggaran maksimum harus lebih besar dari 0!');
      return;
    }

    if (min > max) {
      showToast('Anggaran minimum tidak boleh melebihi anggaran maksimum!');
      return;
    }

    setIsSubmitting(true);
    const result = await saveMatchingCriteria({
      title: title.trim() || `Kriteria Matching ${selectedSdgs[0]}`,
      sdgs: selectedSdgs,
      locations: allLocations,
      budgetMin: min,
      budgetMax: max,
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
      style={{ overflow: 'hidden' }}
    >
      <div
        className="modal-dialog modal-dialog-compact"
        style={{
          maxWidth: '640px',
          width: 'min(640px, 95vw)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        {/* Header */}
        <div
          className="modal-header modal-header-compact"
          style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <div className="flex items-center gap-2">
            <span className="badge-pbi">PBI-07</span>
            <div>
              <h3 className="modal-title" style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                Tetapkan Kriteria Matching &amp; Filter CSR
              </h3>
              <p className="text-xs text-muted" style={{ margin: 0 }}>
                Simpan preferensi SDGs, lokasi, dan anggaran untuk pencocokan program CSR
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={closeModal}
            aria-label="Tutup"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.2rem',
              cursor: 'pointer',
              color: 'var(--text-muted)',
            }}
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1 }}>
            {/* Role & Status Notice */}
            {!isAuthorizedRole ? (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  background: '#FEE2E2',
                  border: '1px solid #FECACA',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: '#991B1B',
                  fontSize: '0.85rem',
                }}
              >
                <i className="fa-solid fa-lock" style={{ fontSize: '1.1rem' }}></i>
                <div>
                  <strong>Akses Terbatas:</strong> Anda saat ini login sebagai{' '}
                  <span className="badge badge-sand">{currentRole}</span>. Hanya akun{' '}
                  <strong>Perusahaan</strong> yang berwenang menetapkan kriteria matching.
                </div>
              </div>
            ) : !isAccountActive ? (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: '#92400E',
                  fontSize: '0.85rem',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: '1.1rem' }}></i>
                <div>
                  <strong>Status Akun Belum Aktif:</strong> Akun Anda berstatus &apos;{currentUser?.status}&apos;. Hanya akun berstatus Aktif yang dapat menyimpan kriteria.
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  background: 'var(--color-pale-green)',
                  border: '1px solid var(--color-mint)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: 'var(--color-deep-green)',
                  fontSize: '0.83rem',
                }}
              >
                <i className="fa-solid fa-building text-green"></i>
                <div>
                  Perusahaan:{' '}
                  <strong>{currentUser?.org || 'PT Pertiwi Nusantara Tbk'}</strong>{' '}
                  <span className="badge badge-green" style={{ marginLeft: '4px', fontSize: '0.7rem' }}>
                    Terotorisasi
                  </span>
                </div>
              </div>
            )}

            {/* Input: Nama / Label Kriteria */}
            <div className="form-group" style={{ marginBottom: '1.1rem' }}>
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                Nama / Label Kriteria Matching
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Contoh: Prioritas CSR Lingkungan &amp; Air Bersih 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.88rem',
                }}
              />
            </div>

            {/* Input: Fokus SDGs */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <div className="flex justify-between items-center" style={{ marginBottom: '0.45rem' }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', margin: 0 }}>
                  Fokus SDGs Target Kolaborasi <span className="text-red">*</span>
                </label>
                <span className="text-xs text-muted">
                  {selectedSdgs.length} dipilih
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '0.45rem',
                  maxHeight: '160px',
                  overflowY: 'auto',
                  padding: '0.6rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-subtle, #FAFAF9)',
                }}
              >
                {SDG_OPTIONS.map((sdg) => {
                  const checked = selectedSdgs.includes(sdg);
                  return (
                    <label
                      key={sdg}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        padding: '0.3rem 0.5rem',
                        borderRadius: '4px',
                        background: checked ? 'var(--color-pale-green)' : 'transparent',
                        color: checked ? 'var(--color-deep-green)' : 'var(--text-color)',
                        fontWeight: checked ? 600 : 400,
                        userSelect: 'none',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSdg(sdg)}
                        style={{ accentColor: 'var(--color-deep-green)' }}
                      />
                      <span>{sdg}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Input: Lokasi Target Kolaborasi */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <div className="flex justify-between items-center" style={{ marginBottom: '0.45rem' }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', margin: 0 }}>
                  Wilayah / Lokasi Target <span className="text-red">*</span>
                </label>
                <span className="text-xs text-muted">
                  {selectedLocations.length} dipilih
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                  marginBottom: '0.5rem',
                }}
              >
                {LOCATION_OPTIONS.map((loc) => {
                  const checked = selectedLocations.includes(loc);
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => toggleLocation(loc)}
                      className={`btn btn-sm ${checked ? 'btn-primary' : 'btn-secondary'}`}
                      style={{
                        padding: '0.25rem 0.65rem',
                        fontSize: '0.78rem',
                        borderRadius: '999px',
                      }}
                    >
                      <i className={`fa-solid ${checked ? 'fa-check' : 'fa-plus'}`} style={{ marginRight: '4px' }}></i>
                      {loc}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                className="form-control"
                placeholder="Lokasi spesifik lainnya (cth: Kab. Demak, Pesisir Sayung, Gunungkidul)..."
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.85rem',
                }}
              />
            </div>

            {/* Input: Rentang Anggaran (Budget Range) */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                Rentang Anggaran CSR (Budget Range) <span className="text-red">*</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <span className="text-xs text-muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                    Anggaran Minimum (Rp)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="10000000"
                    className="form-control"
                    placeholder="Contoh: 100000000"
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.85rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.88rem',
                    }}
                  />
                  {budgetMin && (
                    <span className="text-xs text-muted" style={{ display: 'block', marginTop: '0.25rem' }}>
                      Rp {Number(budgetMin).toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-xs text-muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                    Anggaran Maksimum (Rp)
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="10000000"
                    className="form-control"
                    placeholder="Contoh: 800000000"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.85rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.88rem',
                    }}
                  />
                  {budgetMax && (
                    <span className="text-xs text-muted" style={{ display: 'block', marginTop: '0.25rem' }}>
                      Rp {Number(budgetMax).toLocaleString('id-ID')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Input: Kategori & Catatan Tambahan */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.85rem', marginBottom: '0.5rem' }}>
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                  Kategori Utama
                </label>
                <select
                  className="filter-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                  }}
                >
                  <option value="Lingkungan">Lingkungan</option>
                  <option value="Air Bersih">Air Bersih</option>
                  <option value="Pendidikan">Pendidikan</option>
                  <option value="Pemberdayaan UMKM">Pemberdayaan UMKM</option>
                  <option value="Energi Terbarukan">Energi Terbarukan</option>
                  <option value="Kesehatan">Kesehatan</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem', display: 'block' }}>
                  Catatan Preferensi (Opsional)
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Contoh: Mengutamakan program yang melibatkan kelompok nelayan pesisir..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div
            className="modal-footer"
            style={{
              padding: '1rem 1.5rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              background: 'var(--bg-subtle, #FAFAF9)',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={closeModal}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || !isAuthorizedRole || !isAccountActive}
              style={{ minWidth: '160px' }}
            >
              {isSubmitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '6px' }}></i>
                  Menyimpan...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-floppy-disk" style={{ marginRight: '6px' }}></i>
                  Simpan Kriteria
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

