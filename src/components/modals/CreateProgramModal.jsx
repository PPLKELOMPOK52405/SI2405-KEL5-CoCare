'use client';

import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';

const DEFAULT_CATEGORY_IMAGES = {
  Lingkungan: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
  'Air Bersih': 'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=800&q=80',
  Pendidikan: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80',
  'Pemberdayaan UMKM': 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80',
  'Energi Terbarukan': 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80',
  Kesehatan: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=800&q=80',
};

export default function CreateProgramModal() {
  const { activeModal, closeModal, createProgram, showToast } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Lingkungan');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [beneficiaries, setBeneficiaries] = useState('');
  const [desc, setDesc] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoName, setPhotoName] = useState('');
  const fileInputRef = useRef(null);

  if (activeModal?.type !== 'createProgram') return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Harap unggah file berformat gambar (JPG, PNG, WebP)!', 'fa-circle-exclamation');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal adalah 5MB!', 'fa-circle-exclamation');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setPhoto(event.target.result);
      setPhotoName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !budget || !beneficiaries.trim()) {
      showToast('Harap lengkapi seluruh field wajib program!');
      return;
    }

    createProgram({
      title: title.trim(),
      category,
      location: location.trim(),
      budget: Number(budget),
      beneficiaries: beneficiaries.trim(),
      desc: desc.trim(),
      img: photo || DEFAULT_CATEGORY_IMAGES[category] || DEFAULT_CATEGORY_IMAGES['Lingkungan'],
    });

    closeModal();
  };

  return (
    <div
      className="modal-backdrop open"
      id="createProgramModal"
      onClick={(e) => {
        if (e.target.id === 'createProgramModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h3 className="modal-title">Terbitkan Program CSR Baru</h3>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="modal-body" style={{ overflowY: 'auto', maxHeight: 'calc(92vh - 130px)' }}>
            <div className="form-group mb-3">
              <label className="form-label">Judul Program CSR</label>
              <input
                type="text"
                id="newProgTitle"
                className="form-input"
                placeholder="Contoh: Pengadaan Instalasi Air Bersih Pedalaman"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Kategori Program</label>
              <select
                id="newProgCategory"
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Lingkungan">Lingkungan</option>
                <option value="Air Bersih">Air Bersih</option>
                <option value="Pendidikan">Pendidikan</option>
                <option value="Pemberdayaan UMKM">Pemberdayaan UMKM</option>
                <option value="Energi Terbarukan">Energi Terbarukan</option>
                <option value="Kesehatan">Kesehatan</option>
              </select>
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Lokasi Pelaksanaan</label>
              <input
                type="text"
                id="newProgLocation"
                className="form-input"
                placeholder="Contoh: Gunungkidul, DI Yogyakarta"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Target Anggaran (Rupiah)</label>
              <input
                type="number"
                id="newProgBudget"
                className="form-input"
                placeholder="Contoh: 500000000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Target Penerima Manfaat (PBI-06)</label>
              <input
                type="text"
                id="newProgBeneficiaries"
                className="form-input"
                placeholder="Contoh: 850 KK Warga Desa"
                value={beneficiaries}
                onChange={(e) => setBeneficiaries(e.target.value)}
                required
              />
            </div>

            {/* Optional Photo Upload */}
            <div className="form-group mb-3">
              <label
                className="form-label"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span>Foto Utama Program</span>
                <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 'normal' }}>
                  (Opsional)
                </span>
              </label>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />

              {!photo ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed #CBD5E1',
                    borderRadius: '10px',
                    padding: '1.1rem 1rem',
                    textAlign: 'center',
                    backgroundColor: '#F8FAFC',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#1E3A2B';
                    e.currentTarget.style.backgroundColor = '#F0F5F1';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#CBD5E1';
                    e.currentTarget.style.backgroundColor = '#F8FAFC';
                  }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#E2E8F0',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '0.4rem',
                      color: '#475569',
                    }}
                  >
                    <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: '1.1rem' }}></i>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>
                    Klik untuk unggah foto program
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>
                    JPG, PNG, atau WebP (Maks. 5 MB) • Bila dikosongkan, gambar otomatis disesuaikan
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#F8FAFC',
                  }}
                >
                  <img
                    src={photo}
                    alt="Preview Program"
                    style={{
                      width: '72px',
                      height: '52px',
                      objectFit: 'cover',
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: '#1E293B',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {photoName || 'Foto Terpilih'}
                    </div>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        color: '#15803D',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        marginTop: '2px',
                      }}
                    >
                      <i className="fa-solid fa-circle-check"></i> Siap diterbitkan
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                      style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={removePhoto}
                      style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem', color: '#DC2626' }}
                      title="Hapus foto"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="form-group mb-0">
              <label className="form-label">Deskripsi Singkat Program</label>
              <textarea
                id="newProgDesc"
                className="form-textarea"
                rows={3}
                placeholder="Jelaskan garis besar inisiatif dan tujuan yang ingin dicapai..."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              ></textarea>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              Batal
            </button>
            <button type="submit" className="btn btn-green">
              Terbitkan Program
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

