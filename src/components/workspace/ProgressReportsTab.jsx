'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';

function PortalModal({ children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

const STATUS_BADGE_STYLES = {
  Draft: { background: '#F3F4F6', color: '#4B5563', border: '1px solid #E5E7EB' },
  Terkirim: { background: '#DBEAFE', color: '#1D4ED8', border: '1px solid #BFDBFE' },
  'Perlu Revisi': { background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' },
  Disetujui: { background: '#E2E9DE', color: '#354B36', border: '1px solid #C3CEC0' },
  Ditarik: { background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA' },
};

function formatDateTime(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function isHttpUrl(val) {
  return /^https?:\/\//i.test(String(val || '').trim());
}

export default function ProgressReportsTab({ workspaceId, programId }) {
  const { currentRole, currentUser, showToast } = useApp();

  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');

  // Form Modal (Create / Edit / Revise)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [periodInput, setPeriodInput] = useState('');
  const [achievementsInput, setAchievementsInput] = useState('');
  const [challengesInput, setChallengesInput] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [actualNoteInput, setActualNoteInput] = useState('');
  const [revisionNoteInput, setRevisionNoteInput] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detail & History Modal
  const [detailReport, setDetailReport] = useState(null);

  // Delete Confirmation Modal (Draft only)
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Withdraw Modal (Terkirim -> Ditarik)
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Review Modal (Perusahaan: Disetujui / Perlu Revisi)
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('Disetujui');
  const [reviewNoteInput, setReviewNoteInput] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);

  const canMitraManage = currentRole === 'Mitra' || currentRole === 'Admin';
  const canCompanyReview = currentRole === 'Perusahaan' || currentRole === 'Admin';

  const buildHeaders = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('cocare_token') : null;
    const headers = {
      'Content-Type': 'application/json',
      'x-user-role': currentRole || 'Pengunjung',
    };
    if (currentUser?.email) headers['x-user-email'] = currentUser.email;
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [currentRole, currentUser]);

  const fetchReports = useCallback(async () => {
    if (!workspaceId) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams({ workspaceId: String(workspaceId) });
      const res = await fetch(`/api/workspace/progressReports?${params.toString()}`, {
        headers: buildHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat daftar laporan progres.');
      }
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(err.message || 'Terjadi kesalahan saat memuat laporan progres.');
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId, buildHeaders]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const filteredReports = useMemo(() => {
    if (statusFilter === 'Semua') return reports;
    return reports.filter((r) => r.status === statusFilter);
  }, [reports, statusFilter]);

  const openCreateModal = () => {
    setEditingReport(null);
    setPeriodInput('');
    setAchievementsInput('');
    setChallengesInput('');
    setEvidenceInput('');
    setActualNoteInput('');
    setRevisionNoteInput('');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditModal = (report) => {
    setEditingReport(report);
    setPeriodInput(report.period || '');
    setAchievementsInput(report.achievements || '');
    setChallengesInput(report.challenges || '');
    setEvidenceInput(report.evidence || '');
    setActualNoteInput(report.actualNote ?? '');
    setRevisionNoteInput('');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSaveReport = async (targetStatus) => {
    setFormError('');
    const period = periodInput.trim();
    const achievements = achievementsInput.trim();
    const challenges = challengesInput.trim();
    const evidence = evidenceInput.trim();
    const actualNote = actualNoteInput.trim();

    if (!period) {
      setFormError('Periode pelaporan wajib diisi (contoh: Bulan 1 - Jan 2026).');
      return;
    }

    if (targetStatus === 'Terkirim') {
      const missing = [];
      if (!achievements) missing.push('Capaian Program');
      if (!challenges) missing.push('Kendala Lapangan');
      if (!evidence) missing.push('Bukti/Tautan Dokumentasi');
      if (missing.length > 0) {
        setFormError(`Field wajib belum lengkap untuk dikirim: ${missing.join(', ')}.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        workspaceId,
        programId: programId ?? null,
        period,
        achievements,
        challenges,
        evidence,
        actualNote: actualNote === '' ? null : actualNote,
        status: targetStatus,
      };
      if (editingReport?.status === 'Perlu Revisi' && revisionNoteInput.trim()) {
        payload.revisionNote = revisionNoteInput.trim();
      }

      const url = editingReport
        ? `/api/workspace/progressReports/${editingReport.id}`
        : '/api/workspace/progressReports';
      const method = editingReport ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: buildHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan laporan progres.');
      }

      setIsFormOpen(false);
      await fetchReports();
      showToast(
        targetStatus === 'Draft'
          ? 'Laporan progres disimpan sebagai Draft.'
          : editingReport?.status === 'Perlu Revisi'
            ? `Revisi laporan v${data.version} berhasil dikirim!`
            : 'Laporan progres berhasil dikirim ke Perusahaan!'
      );
    } catch (err) {
      setFormError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/workspace/progressReports/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal menghapus draft laporan.');
      }
      setDeleteTarget(null);
      await fetchReports();
      showToast('Draft laporan progres berhasil dihapus.');
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmWithdraw = async (e) => {
    e.preventDefault();
    setWithdrawError('');
    if (!withdrawReason.trim()) {
      setWithdrawError('Alasan penarikan laporan wajib diisi untuk audit trail.');
      return;
    }
    setIsWithdrawing(true);
    try {
      const res = await fetch(`/api/workspace/progressReports/${withdrawTarget.id}/withdraw`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ reason: withdrawReason.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menarik laporan progres.');
      }
      setWithdrawTarget(null);
      setWithdrawReason('');
      await fetchReports();
      showToast('Laporan progres berhasil ditarik dan tercatat di riwayat.');
    } catch (err) {
      setWithdrawError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    const note = reviewNoteInput.trim();
    if (reviewDecision === 'Perlu Revisi' && !note) {
      setReviewError('Catatan revisi wajib diisi saat meminta revisi kepada Mitra.');
      return;
    }

    setIsReviewing(true);
    try {
      const res = await fetch(`/api/workspace/progressReports/${reviewTarget.id}/review`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({
          status: reviewDecision,
          reviewNote: note,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses review laporan.');
      }
      setReviewTarget(null);
      setReviewNoteInput('');
      await fetchReports();
      showToast(
        reviewDecision === 'Disetujui'
          ? 'Laporan progres telah disetujui.'
          : 'Permintaan revisi telah dikirim ke Mitra.'
      );
    } catch (err) {
      setReviewError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsReviewing(false);
    }
  };

  return (
    <div className="ws-tab-content active" id="ws-laporan" data-testid="pbi19-progress-reports-tab">
      <div className="dash-panel">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base">Laporan Kemajuan Program CSR (PBI-19)</h3>
            <p className="text-xs text-muted">
              Pelaporan berkala capaian, kendala, bukti lapangan, dan riwayat revisi terverifikasi.
            </p>
          </div>
          {canMitraManage && (
            <button
              type="button"
              id="btnOpenCreateReport"
              data-testid="btn-add-progress-report"
              className="btn btn-primary btn-sm"
              onClick={openCreateModal}
            >
              <i className="fa-solid fa-file-circle-plus"></i> Unggah Laporan Progres
            </button>
          )}
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-4">
          {['Semua', 'Draft', 'Terkirim', 'Perlu Revisi', 'Disetujui', 'Ditarik'].map((st) => {
            if (currentRole === 'Perusahaan' && st === 'Draft') return null;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(st)}
                style={{ fontSize: '0.76rem', padding: '0.3rem 0.75rem' }}
              >
                {st}
              </button>
            );
          })}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-8 text-muted" data-testid="progress-reports-loading">
            <i className="fa-solid fa-spinner fa-spin mr-2"></i> Memuat laporan progres program...
          </div>
        )}

        {/* Error State */}
        {!isLoading && loadError && (
          <div
            role="alert"
            data-testid="error-message"
            className="p-4 mb-4 flex justify-between items-center"
            style={{
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              border: '1px solid #FECACA',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <span className="text-sm font-semibold">
              <i className="fa-solid fa-triangle-exclamation mr-2"></i>
              {loadError}
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fetchReports}>
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !loadError && filteredReports.length === 0 && (
          <div
            className="text-center py-10"
            data-testid="progress-reports-empty"
            style={{
              background: '#FAF7F0',
              borderRadius: '12px',
              border: '1px dashed #DDD5CB',
            }}
          >
            <i className="fa-solid fa-file-lines text-3xl mb-2" style={{ color: '#8C9A8E' }}></i>
            <p className="font-bold text-sm text-charcoal mb-1">
              Belum ada laporan kemajuan program yang diunggah.
            </p>
            <p className="text-xs text-muted">
              {canMitraManage
                ? 'Klik "Unggah Laporan Progres" untuk membuat draft atau mengirim laporan periode.'
                : 'Laporan progres yang telah dikirim oleh Mitra akan tampil di sini.'}
            </p>
          </div>
        )}

        {/* Table State */}
        {!isLoading && !loadError && filteredReports.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="editorial-table" data-testid="progress-reports-table">
              <thead>
                <tr>
                  <th>Periode &amp; Versi</th>
                  <th>Capaian, Kendala &amp; Realisasi</th>
                  <th>Bukti Lampiran</th>
                  <th>Status &amp; Catatan Review</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => {
                  const badgeStyle = STATUS_BADGE_STYLES[report.status] || STATUS_BADGE_STYLES.Draft;
                  return (
                    <tr key={report.id} data-testid={`progress-report-row-${report.id}`}>
                      <td style={{ minWidth: '170px' }}>
                        <div className="font-bold text-charcoal">{report.period}</div>
                        <div className="text-xs text-muted mt-1">
                          Versi <span className="font-semibold">v{report.version || 1}</span> •{' '}
                          {formatDateTime(report.updatedAt)}
                        </div>
                      </td>
                      <td style={{ maxWidth: '340px' }}>
                        <div className="text-xs mb-1">
                          <span className="font-bold text-charcoal">Capaian:</span>{' '}
                          {report.achievements || <span className="text-muted italic">Belum diisi</span>}
                        </div>
                        <div className="text-xs mb-1">
                          <span className="font-bold text-charcoal">Kendala:</span>{' '}
                          {report.challenges || <span className="text-muted italic">Belum diisi</span>}
                        </div>
                        <div className="text-xs">
                          <span className="font-bold text-charcoal">Realisasi:</span>{' '}
                          {report.actualNote ? (
                            <span>{report.actualNote}</span>
                          ) : (
                            <span className="italic text-muted" data-testid={`actual-unreported-${report.id}`}>
                              Belum dilaporkan
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ maxWidth: '200px' }}>
                        {report.evidence ? (
                          isHttpUrl(report.evidence) ? (
                            <a
                              href={report.evidence}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold underline"
                              style={{ color: 'var(--color-primary-green)', wordBreak: 'break-all' }}
                            >
                              <i className="fa-solid fa-arrow-up-right-from-square mr-1"></i>
                              Lihat Bukti
                            </a>
                          ) : (
                            <span className="text-xs text-charcoal" style={{ wordBreak: 'break-word' }}>
                              <i className="fa-solid fa-paperclip mr-1 text-muted"></i>
                              {report.evidence}
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-muted italic">Belum ada bukti</span>
                        )}
                      </td>
                      <td style={{ minWidth: '190px' }}>
                        <span
                          className="badge text-xs"
                          data-testid={`report-status-${report.id}`}
                          style={badgeStyle}
                        >
                          {report.status}
                        </span>
                        {report.reviewNote && (
                          <div className="text-xs text-muted mt-1.5" style={{ lineHeight: 1.4 }}>
                            <strong>Catatan:</strong> {report.reviewNote}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            data-testid={`btn-detail-report-${report.id}`}
                            onClick={() => setDetailReport(report)}
                            title="Detail & Riwayat Versi"
                          >
                            <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                          </button>

                          {canMitraManage && ['Draft', 'Perlu Revisi'].includes(report.status) && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              data-testid={`btn-edit-report-${report.id}`}
                              onClick={() => openEditModal(report)}
                            >
                              <i className="fa-solid fa-pen-to-square"></i>{' '}
                              {report.status === 'Perlu Revisi' ? 'Revisi' : 'Edit'}
                            </button>
                          )}

                          {canMitraManage && report.status === 'Draft' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm text-red"
                              data-testid={`btn-delete-report-${report.id}`}
                              onClick={() => setDeleteTarget(report)}
                            >
                              <i className="fa-solid fa-trash"></i> Hapus
                            </button>
                          )}

                          {canMitraManage && report.status === 'Terkirim' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm text-red"
                              data-testid={`btn-withdraw-report-${report.id}`}
                              onClick={() => {
                                setWithdrawTarget(report);
                                setWithdrawReason('');
                                setWithdrawError('');
                              }}
                            >
                              <i className="fa-solid fa-rotate-left"></i> Tarik
                            </button>
                          )}

                          {canCompanyReview && report.status === 'Terkirim' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              data-testid={`btn-review-report-${report.id}`}
                              onClick={() => {
                                setReviewTarget(report);
                                setReviewDecision('Disetujui');
                                setReviewNoteInput('');
                                setReviewError('');
                              }}
                            >
                              <i className="fa-solid fa-clipboard-check"></i> Review
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: FORM TAMBAH / EDIT / REVISI LAPORAN PROGRES */}
      {isFormOpen && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setIsFormOpen(false)}>
            <div
              className="modal-dialog modal-lg"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3 className="font-bold text-base">
                  {editingReport
                    ? editingReport.status === 'Perlu Revisi'
                      ? `Revisi Laporan Progres (v${editingReport.version} → v${(editingReport.version || 1) + 1})`
                      : 'Edit Draft Laporan Progres'
                    : 'Unggah Laporan Progres Program'}
                </h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setIsFormOpen(false)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <div className="modal-body">
                {formError && (
                  <div
                    role="alert"
                    data-testid="error-message"
                    style={{
                      backgroundColor: '#FEE2E2',
                      color: '#DC2626',
                      border: '1px solid #FECACA',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.65rem 0.9rem',
                      marginBottom: '1rem',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                    {formError}
                  </div>
                )}

                {editingReport?.status === 'Perlu Revisi' && editingReport.reviewNote && (
                  <div
                    className="p-3 mb-4 text-xs"
                    style={{
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      border: '1px solid #FDE68A',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <strong>Catatan Revisi Perusahaan:</strong> {editingReport.reviewNote}
                  </div>
                )}

                <div className="form-group mb-3">
                  <label htmlFor="reportPeriod" className="form-label text-xs font-bold">
                    Periode Pelaporan <span className="text-red">*</span>
                  </label>
                  <input
                    type="text"
                    id="reportPeriod"
                    name="period"
                    data-testid="input-report-period"
                    className="form-input text-sm"
                    placeholder="Contoh: Bulan 1 - Jan 2026 atau Triwulan III (Jul - Sep 2026)"
                    value={periodInput}
                    onChange={(e) => setPeriodInput(e.target.value)}
                  />
                </div>

                <div className="form-group mb-3">
                  <label htmlFor="reportAchievements" className="form-label text-xs font-bold">
                    Capaian Program <span className="text-red">*</span>
                  </label>
                  <textarea
                    id="reportAchievements"
                    name="achievements"
                    data-testid="input-report-achievements"
                    rows={3}
                    className="form-input text-sm"
                    placeholder="Jelaskan aktivitas dan hasil capaian utama pada periode ini..."
                    value={achievementsInput}
                    onChange={(e) => setAchievementsInput(e.target.value)}
                  />
                </div>

                <div className="form-group mb-3">
                  <label htmlFor="reportChallenges" className="form-label text-xs font-bold">
                    Kendala Lapangan &amp; Mitigasi <span className="text-red">*</span>
                  </label>
                  <textarea
                    id="reportChallenges"
                    name="challenges"
                    data-testid="input-report-challenges"
                    rows={2}
                    className="form-input text-sm"
                    placeholder="Uraikan kendala yang dihadapi di lapangan atau tulis 'Tidak ada kendala berarti'..."
                    value={challengesInput}
                    onChange={(e) => setChallengesInput(e.target.value)}
                  />
                </div>

                <div className="form-group mb-3">
                  <label htmlFor="reportEvidence" className="form-label text-xs font-bold">
                    Bukti / Tautan Dokumentasi <span className="text-red">*</span>
                  </label>
                  <input
                    type="text"
                    id="reportEvidence"
                    name="evidence"
                    data-testid="input-report-evidence"
                    className="form-input text-sm"
                    placeholder="Contoh: https://drive.google.com/... atau Laporan_Foto_Jan2026.pdf"
                    value={evidenceInput}
                    onChange={(e) => setEvidenceInput(e.target.value)}
                  />
                </div>

                <div className="form-group mb-3">
                  <label htmlFor="reportActualNote" className="form-label text-xs font-bold">
                    Catatan Realisasi Aktual (Opsional)
                  </label>
                  <input
                    type="text"
                    id="reportActualNote"
                    name="actualNote"
                    data-testid="input-report-actual"
                    className="form-input text-sm"
                    placeholder="Kosongkan jika belum ada realisasi terukur (akan tampil sebagai 'Belum dilaporkan')"
                    value={actualNoteInput}
                    onChange={(e) => setActualNoteInput(e.target.value)}
                  />
                </div>

                {editingReport?.status === 'Perlu Revisi' && (
                  <div className="form-group mb-2">
                    <label htmlFor="reportRevisionNote" className="form-label text-xs font-bold">
                      Ringkasan Perbaikan (Untuk Riwayat Versi)
                    </label>
                    <input
                      type="text"
                      id="reportRevisionNote"
                      name="revisionNote"
                      data-testid="input-report-revision-note"
                      className="form-input text-sm"
                      placeholder="Contoh: Melengkapi tautan foto dokumentasi lapangan sesuai catatan review"
                      value={revisionNoteInput}
                      onChange={(e) => setRevisionNoteInput(e.target.value)}
                    />
                  </div>
                )}
              </div>
              <div className="modal-footer flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsFormOpen(false)}
                  disabled={isSubmitting}
                >
                  Batal
                </button>
                {(!editingReport || editingReport.status === 'Draft') && (
                  <button
                    type="button"
                    id="btnSaveReportDraft"
                    data-testid="btn-save-report-draft"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleSaveReport('Draft')}
                    disabled={isSubmitting}
                  >
                    <i className="fa-solid fa-floppy-disk"></i> Simpan sebagai Draft
                  </button>
                )}
                <button
                  type="button"
                  id="btnSubmitReport"
                  data-testid="btn-submit-report"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleSaveReport('Terkirim')}
                  disabled={isSubmitting}
                >
                  <i className="fa-solid fa-paper-plane"></i>{' '}
                  {editingReport?.status === 'Perlu Revisi' ? 'Kirim Revisi' : 'Kirim Laporan'}
                </button>
              </div>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 2: DETAIL & RIWAYAT VERSI (AUDIT TRAIL) */}
      {detailReport && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setDetailReport(null)}>
            <div
              className="modal-dialog modal-lg"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h3 className="font-bold text-base">
                    Detail Laporan: {detailReport.period} (v{detailReport.version || 1})
                  </h3>
                </div>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setDetailReport(null)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <div className="modal-body">
                <div className="flex items-center gap-2 mb-4">
                  <span
                    className="badge text-xs"
                    style={STATUS_BADGE_STYLES[detailReport.status] || STATUS_BADGE_STYLES.Draft}
                  >
                    {detailReport.status}
                  </span>
                  <span className="text-xs text-muted">
                    Dibuat oleh {detailReport.createdBy} • Diperbarui {formatDateTime(detailReport.updatedAt)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 mb-5 text-sm">
                  <div className="p-3" style={{ background: '#F8F5F0', borderRadius: '8px' }}>
                    <div className="text-xs font-bold text-muted mb-1">CAPAIAN PROGRAM</div>
                    <div>{detailReport.achievements || '-'}</div>
                  </div>
                  <div className="p-3" style={{ background: '#F8F5F0', borderRadius: '8px' }}>
                    <div className="text-xs font-bold text-muted mb-1">KENDALA LAPANGAN</div>
                    <div>{detailReport.challenges || '-'}</div>
                  </div>
                  <div className="p-3" style={{ background: '#F8F5F0', borderRadius: '8px' }}>
                    <div className="text-xs font-bold text-muted mb-1">BUKTI / DOKUMENTASI</div>
                    <div>{detailReport.evidence || '-'}</div>
                  </div>
                  <div className="p-3" style={{ background: '#F8F5F0', borderRadius: '8px' }}>
                    <div className="text-xs font-bold text-muted mb-1">CATATAN REALISASI</div>
                    <div>
                      {detailReport.actualNote ? (
                        detailReport.actualNote
                      ) : (
                        <span className="italic text-muted">Belum dilaporkan</span>
                      )}
                    </div>
                  </div>
                  {detailReport.reviewNote && (
                    <div
                      className="p-3"
                      style={{
                        background: '#FEF3C7',
                        borderRadius: '8px',
                        border: '1px solid #FDE68A',
                      }}
                    >
                      <div className="text-xs font-bold mb-1" style={{ color: '#92400E' }}>
                        CATATAN REVIEW PERUSAHAAN
                      </div>
                      <div style={{ color: '#78350F' }}>{detailReport.reviewNote}</div>
                    </div>
                  )}
                </div>

                <h4 className="font-bold text-sm mb-2">Riwayat Versi &amp; Status (Audit Trail)</h4>
                <div className="flex flex-col gap-2" data-testid="report-history-list">
                  {(detailReport.history || []).map((entry, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 text-xs flex justify-between items-start gap-3"
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        background: '#FFFFFF',
                      }}
                    >
                      <div>
                        <span className="font-bold">v{entry.version}</span> •{' '}
                        <span
                          className="badge"
                          style={{
                            ...(STATUS_BADGE_STYLES[entry.status] || STATUS_BADGE_STYLES.Draft),
                            fontSize: '0.7rem',
                            padding: '0.1rem 0.45rem',
                          }}
                        >
                          {entry.status}
                        </span>
                        <div className="mt-1 text-charcoal">{entry.note}</div>
                        <div className="text-muted mt-0.5">Oleh: {entry.updatedBy}</div>
                      </div>
                      <div className="text-muted whitespace-nowrap">{formatDateTime(entry.timestamp)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer flex justify-end">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDetailReport(null)}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 3: KONFIRMASI HAPUS DRAFT */}
      {deleteTarget && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setDeleteTarget(null)}>
            <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">Hapus Draft Laporan?</h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setDeleteTarget(null)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <div className="modal-body text-sm">
                Apakah Anda yakin ingin menghapus permanen draft laporan periode{' '}
                <strong>{deleteTarget.period}</strong>? Tindakan ini tidak dapat dibatalkan.
              </div>
              <div className="modal-footer flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDeleteTarget(null)}
                  disabled={isDeleting}
                >
                  Batal
                </button>
                <button
                  type="button"
                  data-testid="btn-confirm-delete-report"
                  className="btn btn-primary btn-sm"
                  style={{ backgroundColor: '#DC2626', borderColor: '#DC2626' }}
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Menghapus...' : 'Ya, Hapus Draft'}
                </button>
              </div>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 4: PENARIKAN LAPORAN TERCATAT */}
      {withdrawTarget && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setWithdrawTarget(null)}>
            <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">Tarik Laporan Terkirim</h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setWithdrawTarget(null)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <form onSubmit={handleConfirmWithdraw} noValidate>
                <div className="modal-body">
                  {withdrawError && (
                    <div
                      role="alert"
                      data-testid="error-message"
                      className="p-2.5 mb-3 text-xs font-semibold"
                      style={{
                        backgroundColor: '#FEE2E2',
                        color: '#DC2626',
                        border: '1px solid #FECACA',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      {withdrawError}
                    </div>
                  )}
                  <p className="text-xs text-muted mb-3">
                    Penarikan laporan periode <strong>{withdrawTarget.period}</strong> akan mengubah status menjadi{' '}
                    <strong>Ditarik</strong> dan mencatat alasan penarikan pada riwayat audit trail.
                  </p>
                  <div className="form-group">
                    <label htmlFor="withdrawReasonInput" className="form-label text-xs font-bold">
                      Alasan Penarikan Laporan <span className="text-red">*</span>
                    </label>
                    <textarea
                      id="withdrawReasonInput"
                      name="reason"
                      data-testid="input-withdraw-reason"
                      rows={3}
                      className="form-input text-sm"
                      placeholder="Contoh: Terdapat koreksi lampiran bukti lapangan sebelum ditinjau."
                      value={withdrawReason}
                      onChange={(e) => setWithdrawReason(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setWithdrawTarget(null)}
                    disabled={isWithdrawing}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-confirm-withdraw-report"
                    className="btn btn-primary btn-sm"
                    style={{ backgroundColor: '#DC2626', borderColor: '#DC2626' }}
                    disabled={isWithdrawing}
                  >
                    {isWithdrawing ? 'Memproses...' : 'Tarik Laporan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 5: REVIEW LAPORAN OLEH PERUSAHAAN */}
      {reviewTarget && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setReviewTarget(null)}>
            <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">Review Laporan: {reviewTarget.period}</h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setReviewTarget(null)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <form onSubmit={handleConfirmReview} noValidate>
                <div className="modal-body">
                  {reviewError && (
                    <div
                      role="alert"
                      data-testid="error-message"
                      className="p-2.5 mb-3 text-xs font-semibold"
                      style={{
                        backgroundColor: '#FEE2E2',
                        color: '#DC2626',
                        border: '1px solid #FECACA',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      {reviewError}
                    </div>
                  )}

                  <div className="form-group mb-3">
                    <label className="form-label text-xs font-bold">Keputusan Review</label>
                    <div className="flex gap-2 mt-1">
                      <button
                        type="button"
                        data-testid="btn-decision-approve"
                        className={`btn btn-sm ${reviewDecision === 'Disetujui' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setReviewDecision('Disetujui')}
                      >
                        <i className="fa-solid fa-check"></i> Setujui Laporan
                      </button>
                      <button
                        type="button"
                        data-testid="btn-decision-revision"
                        className={`btn btn-sm ${reviewDecision === 'Perlu Revisi' ? 'btn-primary' : 'btn-secondary'}`}
                        style={
                          reviewDecision === 'Perlu Revisi'
                            ? { backgroundColor: '#D97706', borderColor: '#D97706' }
                            : undefined
                        }
                        onClick={() => setReviewDecision('Perlu Revisi')}
                      >
                        <i className="fa-solid fa-rotate"></i> Minta Revisi
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="reviewNoteInput" className="form-label text-xs font-bold">
                      Catatan Verifikator{' '}
                      {reviewDecision === 'Perlu Revisi' && <span className="text-red">* (Wajib)</span>}
                    </label>
                    <textarea
                      id="reviewNoteInput"
                      name="reviewNote"
                      data-testid="input-review-note"
                      rows={3}
                      className="form-input text-sm"
                      placeholder={
                        reviewDecision === 'Perlu Revisi'
                          ? 'Jelaskan bagian laporan atau bukti yang perlu diperbaiki Mitra...'
                          : 'Catatan persetujuan (opsional)...'
                      }
                      value={reviewNoteInput}
                      onChange={(e) => setReviewNoteInput(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setReviewTarget(null)}
                    disabled={isReviewing}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-submit-review"
                    className="btn btn-primary btn-sm"
                    disabled={isReviewing}
                  >
                    {isReviewing ? 'Menyimpan...' : 'Simpan Keputusan Review'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </PortalModal>
      )}
    </div>
  );
}
