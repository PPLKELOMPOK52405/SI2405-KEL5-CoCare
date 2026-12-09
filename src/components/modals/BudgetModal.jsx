'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

const CATEGORY_OPTIONS = [
  'Pembibitan & Penanaman',
  'Proteksi Fisik & Logistik',
  'Pemberdayaan Masyarakat',
  'Monitoring & Pelaporan ESG',
  'Operasional Lapangan',
  'Lainnya',
];

const formatRp = (val) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

export default function BudgetModal() {
  const {
    activeModal,
    closeModal,
    createWorkspaceBudgetItem,
    updateWorkspaceBudgetItem,
    showToast,
  } = useApp();

  const isOpen = activeModal?.type === 'budgetForm';
  const mode = activeModal?.payload?.mode || 'create'; // 'create' | 'edit' | 'history'
  const editingItem = activeModal?.payload?.item || null;

  const [pos, setPos] = useState('');
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [period, setPeriod] = useState('Jan - Des 2026');
  const [plan, setPlan] = useState('');
  const [realized, setRealized] = useState('0');
  const [approvalStatus, setApprovalStatus] = useState('Disetujui');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if ((mode === 'edit' || mode === 'history') && editingItem) {
      setPos(editingItem.pos || '');
      setCategory(editingItem.category || CATEGORY_OPTIONS[0]);
      setPeriod(editingItem.period || 'Jan - Des 2026');
      setPlan(String(editingItem.plan ?? 0));
      setRealized(String(editingItem.realized ?? 0));
      setApprovalStatus(editingItem.approvalStatus || 'Disetujui');
      setReason('');
    } else {
      setPos('');
      setCategory(CATEGORY_OPTIONS[0]);
      setPeriod('Jan - Des 2026');
      setPlan('');
      setRealized('0');
      setApprovalStatus('Disetujui');
      setReason('');
    }
    setIsSubmitting(false);
  }, [isOpen, mode, editingItem]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'history') {
      closeModal();
      return;
    }

    if (!pos.trim()) {
      showToast('Nama pos anggaran wajib diisi.', 'fa-circle-exclamation');
      return;
    }
    if (!category.trim()) {
      showToast('Kategori anggaran wajib diisi.', 'fa-circle-exclamation');
      return;
    }
    if (!period.trim()) {
      showToast('Periode anggaran wajib diisi.', 'fa-circle-exclamation');
      return;
    }

    const planNum = Number(plan);
    const realizedNum = Number(realized === '' ? 0 : realized);
    if (!Number.isFinite(planNum) || planNum < 0) {
      showToast('Rencana anggaran harus berupa angka >= 0.', 'fa-circle-exclamation');
      return;
    }
    if (!Number.isFinite(realizedNum) || realizedNum < 0) {
      showToast('Realisasi anggaran tidak boleh bernilai negatif.', 'fa-circle-exclamation');
      return;
    }

    if (mode === 'edit' && !reason.trim()) {
      showToast('Alasan perubahan anggaran/realisasi wajib diisi.', 'fa-circle-exclamation');
      return;
    }

    setIsSubmitting(true);
    const payload = {
      pos: pos.trim(),
      category: category.trim(),
      period: period.trim(),
      plan: planNum,
      realized: realizedNum,
      approvalStatus,
      reason: reason.trim(),
    };

    if (mode === 'edit' && editingItem) {
      await updateWorkspaceBudgetItem(editingItem.id, payload, { closeOnSuccess: true });
    } else {
      await createWorkspaceBudgetItem(payload);
    }
    setIsSubmitting(false);
  };

  const historyList = Array.isArray(editingItem?.history) ? [...editingItem.history].reverse() : [];
  const refsList = Array.isArray(editingItem?.referencedTransactions)
    ? editingItem.referencedTransactions
    : [];

  return (
    <div
      className="modal-backdrop open"
      id="budgetModal"
      onClick={(e) => {
        if (e.target.id === 'budgetModal') closeModal();
      }}
    >
      <div
        className="modal-dialog modal-dialog-compact"
        style={{
          maxWidth: '620px',
          width: 'min(620px, 94vw)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          className="modal-header modal-header-compact"
          style={{
            padding: '1rem 1.4rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-wallet text-green"></i>
            <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
              {mode === 'history'
                ? 'Riwayat & Jejak Audit Anggaran'
                : mode === 'edit'
                  ? 'Ubah / Revisi Pos Anggaran'
                  : 'Tetapkan Pos Anggaran Proyek'}
            </h3>
            <span className="badge-pbi">PBI-16</span>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={closeModal}
            aria-label="Tutup modal"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div
          className="modal-body"
          style={{ padding: '1.25rem 1.4rem', maxHeight: '75vh', overflowY: 'auto' }}
        >
          {mode === 'history' && editingItem ? (
            <div className="flex flex-col gap-4">
              <div
                style={{
                  background: 'var(--color-pale-green)',
                  border: '1px solid var(--color-soft-green)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.9rem 1rem',
                }}
              >
                <div className="flex justify-between items-start gap-2 flex-wrap">
                  <div>
                    <p className="font-bold text-sm" style={{ color: 'var(--color-charcoal)' }}>
                      {editingItem.pos}
                    </p>
                    <p className="text-xs text-muted mt-1">
                      Kategori: <strong>{editingItem.category}</strong> • Periode:{' '}
                      <strong>{editingItem.period}</strong>
                    </p>
                  </div>
                  <span className="badge badge-green">{editingItem.approvalStatus}</span>
                </div>
                <div className="flex gap-4 flex-wrap mt-2 text-xs">
                  <span>
                    Rencana: <strong>{formatRp(editingItem.plan)}</strong>
                  </span>
                  <span>
                    Realisasi: <strong className="text-green">{formatRp(editingItem.realized)}</strong>
                  </span>
                  <span>
                    Sisa Dana: <strong>{formatRp((editingItem.plan || 0) - (editingItem.realized || 0))}</strong>
                  </span>
                </div>
              </div>

              {refsList.length > 0 && (
                <div>
                  <h4 className="font-bold text-xs uppercase text-muted mb-2">
                    Transaksi yang Mereferensikan Pos Ini
                  </h4>
                  <div className="flex flex-col gap-2">
                    {refsList.map((ref, idx) => (
                      <div
                        key={`${ref.source}-${ref.id}-${idx}`}
                        className="text-xs flex justify-between items-center"
                        style={{
                          padding: '0.6rem 0.8rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          background: '#F9FAFB',
                        }}
                      >
                        <span>
                          <i className="fa-solid fa-receipt text-green"></i> {ref.title}
                        </span>
                        <strong>{ref.amount}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-bold text-xs uppercase text-muted mb-2">
                  Riwayat Perubahan & Jejak Audit ({historyList.length})
                </h4>
                {historyList.length === 0 ? (
                  <p className="text-xs text-muted">Belum ada riwayat perubahan tercatat.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {historyList.map((h) => (
                      <div
                        key={h.id}
                        style={{
                          padding: '0.75rem 0.9rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          borderLeft: '3px solid var(--color-primary-green)',
                          background: 'var(--bg-surface)',
                        }}
                      >
                        <div className="flex justify-between items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs" style={{ color: 'var(--color-charcoal)' }}>
                            {h.action}
                          </span>
                          <span className="text-xs text-muted">
                            {new Date(h.timestamp).toLocaleString('id-ID')}
                          </span>
                        </div>
                        <p className="text-xs mt-1">
                          <strong>Alasan:</strong> {h.reason}
                        </p>
                        <div className="text-xs text-muted mt-1 flex gap-3 flex-wrap">
                          <span>
                            Oleh: <strong>{h.actor}</strong> ({h.actorRole})
                          </span>
                          <span>
                            Rencana: {formatRp(h.previousPlan)} → {formatRp(h.newPlan)}
                          </span>
                          <span>
                            Realisasi: {formatRp(h.previousRealized)} → {formatRp(h.newRealized)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button type="button" className="btn btn-primary btn-sm" onClick={closeModal}>
                  Tutup
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div>
                <label className="form-label text-xs font-bold">
                  Nama Pos Alokasi Anggaran <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: Pengadaan Bibit Mangrove Sektor Selatan"
                  value={pos}
                  onChange={(e) => setPos(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label text-xs font-bold">
                    Kategori Anggaran <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label text-xs font-bold">
                    Periode Berlaku <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: Jul - Des 2026"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label text-xs font-bold">
                    Rencana Anggaran (Rp) <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    className="form-input"
                    placeholder="100000000"
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label text-xs font-bold">
                    Realisasi Terpakai (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    className="form-input"
                    placeholder="0"
                    value={realized}
                    onChange={(e) => setRealized(e.target.value)}
                  />
                  <span className="text-xs text-muted">Nilai tidak boleh negatif (&ge; 0).</span>
                </div>
              </div>

              {mode === 'create' && (
                <div>
                  <label className="form-label text-xs font-bold">Status Penetapan</label>
                  <select
                    className="form-select"
                    value={approvalStatus}
                    onChange={(e) => setApprovalStatus(e.target.value)}
                  >
                    <option value="Disetujui">Disetujui (Langsung Ditetapkan)</option>
                    <option value="Draft">Draft (Belum Disetujui)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="form-label text-xs font-bold">
                  Alasan {mode === 'edit' ? 'Perubahan / Revisi' : 'Penetapan'}{' '}
                  {mode === 'edit' && <span style={{ color: '#DC2626' }}>*</span>}
                </label>
                <textarea
                  className="form-input"
                  rows={2}
                  placeholder={
                    mode === 'edit'
                      ? 'Jelaskan alasan perubahan anggaran atau realisasi untuk riwayat audit...'
                      : 'Opsional: catatan penetapan anggaran...'
                  }
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required={mode === 'edit'}
                />
              </div>

              <div
                className="flex justify-end gap-2 pt-3"
                style={{ borderTop: '1px solid var(--border-color)' }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={closeModal}
                  disabled={isSubmitting}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={isSubmitting}
                >
                  <i className="fa-solid fa-check"></i>{' '}
                  {isSubmitting
                    ? 'Menyimpan...'
                    : mode === 'edit'
                      ? 'Simpan Perubahan & Catat Riwayat'
                      : 'Simpan Pos Anggaran'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
