'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function InterestModal() {
  const { activeModal, closeModal, programs, sendInterest, showToast, currentUser, selectRole } = useApp();
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (activeModal?.type !== 'interest') return null;

  const isCompany = currentUser?.role === 'Perusahaan';
  const programId = Number(activeModal.payload?.programId);
  const prog = programs.find((p) => p.id === programId) || programs[0];

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const domVal = typeof document !== 'undefined' ? (document.getElementById('interestNote')?.value || '') : '';
    const currentNote = (note || domVal).trim();
    if (!isCompany) {
      showToast('Akses ditolak: Hanya akun Perusahaan yang dapat mengajukan ketertarikan resmi.', 'fa-circle-exclamation');
      return;
    }
    if (!currentNote) {
      showToast('Harap masukkan pesan atau proposal ketertarikan Anda.', 'fa-circle-exclamation');
      return;
    }
    setSubmitting(true);
    try {
      await sendInterest({
        programId: prog?.id,
        partnerId: prog?.partnerId,
        note: currentNote,
      });
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  const companyLabel = currentUser?.org || currentUser?.name || 'Belum Login sebagai Perusahaan';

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
        <form noValidate onSubmit={handleSubmit}>
          <div className="modal-body">
            {!isCompany && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  color: '#ef4444',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 6 }}></i>
                Hanya akun dengan role <strong>Perusahaan</strong> yang dapat mengirim ketertarikan resmi.
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'block', marginTop: '0.5rem', width: '100%' }}
                  onClick={() => selectRole('Perusahaan')}
                >
                  <i className="fa-solid fa-right-to-bracket"></i> Masuk sebagai Perusahaan (Demo)
                </button>
              </div>
            )}
            <p className="text-sm text-muted mb-4">
              Anda akan mengirimkan sinyal ketertarikan resmi kepada mitra pelaksana program{' '}
              <strong>{prog?.title}</strong>.
            </p>
            <div className="form-group mb-3">
              <label className="form-label">Entitas Perusahaan Anda</label>
              <input
                type="text"
                className="form-input"
                value={companyLabel}
                readOnly
              />
            </div>
            <div className="form-group mb-3">
              <label className="form-label">Mitra Pelaksana</label>
              <input
                type="text"
                className="form-input"
                value={prog?.partner || '-'}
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
            <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={submitting}>
              Batal
            </button>
            <button
              type="submit"
              id="btnSubmitInterest"
              data-testid="btn-submit-interest"
              className="btn btn-green"
              disabled={submitting || !isCompany}
            >
              {submitting ? 'Mengirim...' : 'Kirim Ketertarikan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
