'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function CreateProgramModal() {
  const { activeModal, closeModal, createProgram, showToast } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Lingkungan');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [beneficiaries, setBeneficiaries] = useState('');
  const [desc, setDesc] = useState('');

  if (activeModal?.type !== 'createProgram') return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !budget || !beneficiaries.trim()) {
      showToast('Harap lengkapi seluruh field program!');
      return;
    }

    createProgram({
      title: title.trim(),
      category,
      location: location.trim(),
      budget: Number(budget),
      beneficiaries: beneficiaries.trim(),
      desc: desc.trim(),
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
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 className="modal-title">Terbitkan Program CSR Baru</h3>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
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

