'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function WorkspaceModal() {
  const {
    activeModal,
    closeModal,
    interests,
    programs,
    partners,
    currentUser,
    createWorkspace,
    updateWorkspace,
    showToast,
  } = useApp();

  const isCreate = activeModal?.type === 'createWorkspace';
  const isEdit = activeModal?.type === 'editWorkspace';

  // Filter mutual matches (ACCEPTED) relevant to the current user
  const mutualMatches = interests.filter(
    (i) => i.status === 'ACCEPTED' || i.status === 'Mutual Match'
  );

  // Form states
  const [matchId, setMatchId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [hasDocuments, setHasDocuments] = useState(false);
  const [hasBudgets, setHasBudgets] = useState(false);
  const [hasReports, setHasReports] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Reset or fill data when modal opens
  useEffect(() => {
    if (isCreate) {
      const defaultMatch = mutualMatches[0];
      const defaultProg = programs.find((p) => p.id === defaultMatch?.programId);
      setMatchId(defaultMatch ? String(defaultMatch.id) : '');
      setName(defaultProg?.title || defaultMatch?.companyName ? `Kolaborasi: ${defaultProg?.title || 'Proyek CSR'}` : '');
      setDescription('');
      setStatus('ACTIVE');
      setStartDate('');
      setEndDate('');
      setHasDocuments(false);
      setHasBudgets(false);
      setHasReports(false);
    } else if (isEdit && activeModal?.payload?.workspace) {
      const w = activeModal.payload.workspace;
      setMatchId(String(w.matchId || ''));
      setName(w.name || '');
      setDescription(w.description || '');
      setStatus(w.status || 'ACTIVE');
      setStartDate(w.startDate || '');
      setEndDate(w.endDate || '');
      setHasDocuments(Boolean(w.hasDocuments));
      setHasBudgets(Boolean(w.hasBudgets));
      setHasReports(Boolean(w.hasReports));
    }
  }, [activeModal, isCreate, isEdit]);

  if (!isCreate && !isEdit) return null;

  const handleMatchSelect = (e) => {
    const selectedId = e.target.value;
    setMatchId(selectedId);
    const m = mutualMatches.find((x) => String(x.id) === String(selectedId));
    if (m) {
      const prog = programs.find((p) => p.id === m.programId);
      if (prog) {
        setName(`Proyek: ${prog.title}`);
        setDescription(`Implementasi kemitraan program CSR "${prog.title}" bersama ${prog.partner}.`);
      }
    }
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const currentName = (name || '').trim() || (typeof document !== 'undefined' ? document.getElementById('inputWorkspaceName')?.value?.trim() : '') || '';
    if (!currentName) {
      showToast('Nama ruang proyek wajib diisi.', 'fa-circle-exclamation');
      return;
    }

    const currentDesc = (description || '').trim() || (typeof document !== 'undefined' ? document.getElementById('inputWorkspaceDesc')?.value?.trim() : '') || '';

    setSubmitting(true);
    try {
      if (isCreate) {
        const currentMatchId = matchId || (typeof document !== 'undefined' ? document.getElementById('selectMutualMatch')?.value : '') || '';
        if (!currentMatchId) {
          showToast('Harap pilih Mutual Match yang valid.', 'fa-circle-exclamation');
          return;
        }
        const selectedMatch =
          mutualMatches.find((m) => String(m.id) === String(currentMatchId)) ||
          interests.find((m) => String(m.id) === String(currentMatchId));
        await createWorkspace({
          matchId: Number(currentMatchId),
          companyId: selectedMatch?.companyId,
          partnerId: selectedMatch?.partnerId,
          name: currentName,
          description: currentDesc,
          startDate: startDate || (typeof document !== 'undefined' ? document.getElementById('inputWorkspaceStartDate')?.value : '') || '',
          endDate: endDate || (typeof document !== 'undefined' ? document.getElementById('inputWorkspaceEndDate')?.value : '') || '',
        });
      } else if (isEdit) {
        const wId = activeModal.payload.workspace.id;
        const currentStatus = status || (typeof document !== 'undefined' ? document.getElementById('selectWorkspaceStatus')?.value : 'ACTIVE') || 'ACTIVE';
        await updateWorkspace(wId, {
          name: currentName,
          description: currentDesc,
          status: currentStatus,
          startDate: startDate || (typeof document !== 'undefined' ? document.getElementById('inputWorkspaceStartDate')?.value : '') || '',
          endDate: endDate || (typeof document !== 'undefined' ? document.getElementById('inputWorkspaceEndDate')?.value : '') || '',
          hasDocuments,
          hasBudgets,
          hasReports,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="workspaceModal"
      onClick={(e) => {
        if (e.target.id === 'workspaceModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '580px' }}>
        <div className="modal-header">
          <h3 className="modal-title">
            <i className={`fa-solid ${isCreate ? 'fa-plus-circle' : 'fa-pen-to-square'}`} style={{ marginRight: 8, color: 'var(--color-primary-green)' }}></i>
            {isCreate ? 'Buat Ruang Proyek Kolaborasi Baru' : 'Edit Metadata Ruang Proyek'}
          </h3>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit}>
          <div className="modal-body">
            {isCreate && (
              <>
                <p className="text-sm text-muted mb-4">
                  Ruang proyek kolaborasi (Workspace) hanya dapat diinisiasi dari kesepakatan yang telah berstatus <strong>Mutual Match (ACCEPTED)</strong>.
                </p>

                {mutualMatches.length === 0 ? (
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1rem',
                      marginBottom: '1rem',
                      textAlign: 'center',
                    }}
                  >
                    <i className="fa-solid fa-triangle-exclamation text-danger" style={{ fontSize: '1.5rem', marginBottom: 6 }}></i>
                    <p className="text-sm font-semibold text-danger">Belum Ada Data Mutual Match</p>
                    <p className="text-xs text-muted mt-1">
                      Anda belum memiliki kesepakatan Mutual Match yang disetujui bersama mitra. Silakan ajukan ketertarikan terlebih dahulu di katalog program.
                    </p>
                  </div>
                ) : (
                  <div className="form-group mb-3">
                    <label className="form-label" htmlFor="selectMutualMatch">
                      Pilih Kesepakatan Mutual Match <span className="text-danger">*</span>
                    </label>
                    <select
                      id="selectMutualMatch"
                      className="form-select"
                      value={matchId}
                      onChange={handleMatchSelect}
                      required
                    >
                      {mutualMatches.map((m) => {
                        const prog = programs.find((p) => p.id === m.programId);
                        return (
                          <option key={m.id} value={m.id}>
                            {prog?.title || `Program #${m.programId}`} • Mitra: {prog?.partner || `Mitra #${m.partnerId}`} (Match #{m.id})
                          </option>
                        );
                      })}
                    </select>
                    <span className="text-xs text-muted mt-1">
                      Hanya menampilkan ketertarikan yang sudah berstatus ACCEPTED.
                    </span>
                  </div>
                )}
              </>
            )}

            {/* Nama Proyek */}
            <div className="form-group mb-3">
              <label className="form-label" htmlFor="inputWorkspaceName">
                Nama Ruang Proyek <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="inputWorkspaceName"
                className="form-input"
                placeholder="Contoh: Restorasi Ekosistem Mangrove Demak 15.000 Pohon"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Deskripsi */}
            <div className="form-group mb-3">
              <label className="form-label" htmlFor="inputWorkspaceDesc">Deskripsi &amp; Ruang Lingkup Proyek</label>
              <textarea
                id="inputWorkspaceDesc"
                className="form-textarea"
                rows={3}
                placeholder="Jelaskan tujuan utama inisiatif kemitraan ini..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              ></textarea>
            </div>

            {/* Status (Hanya pada mode Edit) */}
            {isEdit && (
              <div className="form-group mb-3">
                <label className="form-label" htmlFor="selectWorkspaceStatus">Status Proyek</label>
                <select
                  id="selectWorkspaceStatus"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="ACTIVE">ACTIVE (Sedang Berjalan)</option>
                  <option value="COMPLETED">COMPLETED (Selesai)</option>
                  <option value="ARCHIVED">ARCHIVED (Diarsipkan / Closed)</option>
                </select>
                <span className="text-xs text-muted mt-1">
                  Proyek yang diarsipkan akan dinonaktifkan tanpa menghapus data riwayat.
                </span>
              </div>
            )}

            {/* Timeline Row */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="form-label" htmlFor="inputWorkspaceStartDate">Tanggal Mulai Proyek</label>
                <input
                  type="date"
                  id="inputWorkspaceStartDate"
                  className="form-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label" htmlFor="inputWorkspaceEndDate">Target Selesai</label>
                <input
                  type="date"
                  id="inputWorkspaceEndDate"
                  className="form-input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            {/* Mode Edit: Simulasi Data Terkait (Untuk menguji proteksi delete) */}
            {isEdit && (
              <div
                style={{
                  background: 'var(--color-pale-green)',
                  border: '1px solid var(--color-soft-green)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.85rem 1rem',
                  marginTop: '1rem',
                }}
              >
                <p className="text-xs font-bold text-green mb-2">
                  <i className="fa-solid fa-shield-halved" style={{ marginRight: 5 }}></i>
                  Simulasi Relasi Data Turunan (Proteksi Hard Delete):
                </p>
                <div className="flex flex-col gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      id="checkHasDocuments"
                      checked={hasDocuments}
                      onChange={(e) => setHasDocuments(e.target.checked)}
                    />
                    <span>Memiliki Dokumen Kerjasama (MoU / SPK)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      id="checkHasBudgets"
                      checked={hasBudgets}
                      onChange={(e) => setHasBudgets(e.target.checked)}
                    />
                    <span>Memiliki Pos Anggaran &amp; Realisasi Termin</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      id="checkHasReports"
                      checked={hasReports}
                      onChange={(e) => setHasReports(e.target.checked)}
                    />
                    <span>Memiliki Laporan Progres Triwulan</span>
                  </label>
                </div>
                <span className="text-xs text-muted mt-2 block" style={{ fontSize: '0.72rem' }}>
                  *Jika salah satu dicentang, tombol Hapus Permanen akan ditolak oleh backend dan menyarankan Arsipkan.
                </span>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={closeModal}
              disabled={submitting}
            >
              Batal
            </button>
            <button
              type="submit"
              id="btnSubmitWorkspace"
              className="btn btn-green"
              disabled={submitting || (isCreate && mutualMatches.length === 0)}
            >
              {submitting
                ? 'Menyimpan...'
                : isCreate
                ? 'Buat Ruang Proyek'
                : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

