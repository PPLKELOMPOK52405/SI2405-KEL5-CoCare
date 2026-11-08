'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function InterestModal() {
  const { activeModal, closeModal, programs, submitInterest, showToast } = useApp();
  const [note, setNote] = useState('');

  if (activeModal?.type !== 'interest') return null;

  const programId = Number(activeModal.payload?.programId);
  const prog = programs.find((p) => p.id === programId) || programs[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!note.trim()) {
      showToast('Harap masukkan pesan atau proposal ketertarikan Anda.');
      return;
    }
    submitInterest(prog?.id || 1, note.trim());
    setNote('');
    closeModal();
  };

  return (
    <div
      className="modal-backdrop open"
      id="interestModal"
      onClick={(e) => {
        if (e.target.id === 'interestModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '520px' }}>
        <div className="modal-header">
          <h3 className="modal-title">Ajukan Ketertarikan</h3>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <p className="text-sm text-muted mb-4">
              Anda akan mengirimkan sinyal ketertarikan resmi kepada mitra pelaksana program{' '}
              <strong>{prog?.title}</strong>.
            </p>
            <div className="form-group mb-3">
              <label className="form-label">Entitas Perusahaan Anda</label>
              <input
                type="text"
                className="form-input"
                value="PT Pertiwi Nusantara Tbk"
                readOnly
              />
            </div>
            <div className="form-group mb-0">
              <label className="form-label">Pesan / Minat Pendanaan</label>
              <textarea
                className="form-textarea"
                id="interestNote"
                rows={4}
                placeholder="Tuliskan rencana kolaborasi atau alokasi anggaran yang ingin didiskusikan..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required
              ></textarea>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              Batal
            </button>
            <button type="submit" className="btn btn-green">
              Kirim Ketertarikan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

