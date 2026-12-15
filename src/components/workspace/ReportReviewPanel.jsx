'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { buildStandardPdf } from '../../utils/proposalGenerator';

function ModalPortal({ children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

function formatDateTime(isoStr) {
  if (!isoStr) return '-';
  try {
    return new Date(isoStr).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoStr;
  }
}

function getStatusBadgeStyle(status) {
  if (status === 'Disetujui' || status === 'Disetujui Perusahaan') {
    return { backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC' };
  }
  if (status === 'Perlu Revisi') {
    return { backgroundColor: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5' };
  }
  return { backgroundColor: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' };
}

export default function ReportReviewPanel() {
  const {
    currentRole,
    currentUser,
    fetchReportReviews,
    submitReportReview,
    updateDraftReportReview,
    deleteDraftReportReview,
    showToast,
  } = useApp();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [periodFilter, setPeriodFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');

  // Detail & Review Modal State
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [previewDocReport, setPreviewDocReport] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [actionMode, setActionMode] = useState('DRAFT'); // 'DRAFT' | 'Disetujui' | 'Perlu Revisi' | 'Catatan'
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const isCompany = currentRole === 'Perusahaan';
  const isAdmin = currentRole === 'Admin';
  const canReview = isCompany || isAdmin;

  const loadReports = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await fetchReportReviews();
    if (res.success) {
      setReports(res.reports);
    } else {
      setErrorMsg(res.error || 'Gagal memuat daftar laporan & review.');
    }
    setLoading(false);
  }, [fetchReportReviews]);

  useEffect(() => {
    loadReports();
  }, [loadReports, currentRole, currentUser]);

  const periodOptions = useMemo(() => {
    const set = new Set(reports.map((r) => r.period || r.title).filter(Boolean));
    return ['Semua', ...Array.from(set)];
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (periodFilter !== 'Semua' && (r.period || r.title) !== periodFilter) return false;
      if (statusFilter !== 'Semua' && r.status !== statusFilter) return false;
      return true;
    });
  }, [reports, periodFilter, statusFilter]);

  const selectedReport = useMemo(
    () => reports.find((r) => String(r.id) === String(selectedReportId)) || null,
    [reports, selectedReportId],
  );

  const openReportDetail = (report) => {
    setSelectedReportId(report.id);
    setNoteInput('');
    setActionMode(isAdmin ? 'Catatan' : 'DRAFT');
    setEditingDraftId(null);
    setFormError('');
    setConfirmDeleteId(null);
  };

  const closeReportDetail = () => {
    setSelectedReportId(null);
    setEditingDraftId(null);
    setFormError('');
    setConfirmDeleteId(null);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;

    const trimmed = noteInput.trim();
    if (trimmed.length < 3) {
      setFormError('Catatan review wajib diisi minimal 3 karakter.');
      return;
    }

    const isDraft = actionMode === 'DRAFT';
    const decision = isDraft ? 'Catatan' : actionMode;

    if (!isDraft && decision === 'Disetujui' && !selectedReport.isEligibleForApproval) {
      setFormError(
        `Laporan belum memenuhi syarat persetujuan. Data/bukti yang belum lengkap: ${(selectedReport.missingRequirements || []).join(', ')}.`,
      );
      return;
    }

    setFormError('');
    setSubmitting(true);

    let res;
    if (editingDraftId) {
      res = await updateDraftReportReview(editingDraftId, {
        note: trimmed,
        decision,
        isDraft,
      });
    } else {
      res = await submitReportReview({
        reportId: selectedReport.id,
        note: trimmed,
        decision,
        isDraft,
      });
    }

    setSubmitting(false);
    if (res.success) {
      setNoteInput('');
      setEditingDraftId(null);
      setActionMode(isAdmin ? 'Catatan' : 'DRAFT');
      await loadReports();
    } else {
      setFormError(res.error || 'Gagal menyimpan review.');
    }
  };

  const handleStartEditDraft = (review) => {
    setEditingDraftId(review.id);
    setNoteInput(review.note || '');
    setActionMode('DRAFT');
    setFormError('');
  };

  const handleDeleteDraft = async (reviewId) => {
    setSubmitting(true);
    const res = await deleteDraftReportReview(reviewId);
    setSubmitting(false);
    setConfirmDeleteId(null);
    if (res.success) {
      if (editingDraftId === reviewId) {
        setEditingDraftId(null);
        setNoteInput('');
      }
      await loadReports();
    }
  };

  const handleDownloadPdf = (report) => {
    try {
      const evidenceText =
        report.evidence && report.evidence.length > 0
          ? report.evidence.map((ev, i) => `  ${i + 1}. ${ev}`).join('\n')
          : '  - Belum ada bukti pendukung yang dilampirkan.';

      const historyText =
        report.decisionHistory && report.decisionHistory.length > 0
          ? report.decisionHistory
              .map(
                (h, i) =>
                  `  ${i + 1}. [${formatDateTime(h.changedAt)}] ${h.from} -> ${h.to} oleh ${h.changedBy}: "${h.note}"`,
              )
              .join('\n')
          : '  - Belum ada perubahan keputusan tercatat.';

      const textBody = [
        `LAPORAN KEMAJUAN PROGRAM CSR (PBI-19 & PBI-21)`,
        `============================================================`,
        `Judul Laporan   : ${report.title || '-'}`,
        `Periode Laporan : ${report.period || '-'}`,
        `Tanggal Unggah  : ${report.submitDate || '-'}`,
        `Pengirim (Mitra): ${report.submittedBy || 'Mitra Pelaksana'}`,
        `Status Review   : ${report.status || 'Menunggu Review'}`,
        `Berkas Dokumen  : ${report.doc || '-'}`,
        ``,
        `1. RINGKASAN CAPAIAN PROGRAM`,
        `------------------------------------------------------------`,
        `${report.summary || 'Tidak ada ringkasan capaian.'}`,
        ``,
        `2. BUKTI PENDUKUNG LAPANGAN`,
        `------------------------------------------------------------`,
        evidenceText,
        ``,
        `3. CATATAN VERIFIKATOR TERBARU`,
        `------------------------------------------------------------`,
        `${report.notes || 'Belum ada catatan review.'}`,
        ``,
        `4. RIWAYAT PERUBAHAN KEPUTUSAN`,
        `------------------------------------------------------------`,
        historyText,
      ].join('\n');

      const pdfBytes = buildStandardPdf(`LAPORAN CSR: ${report.title || 'PROGRAM'}`, textBody);
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const baseName = (report.doc || `Laporan_Program_${report.id}`).replace(/\.[^/.]+$/, '');
      a.download = `${baseName}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`File PDF "${baseName}.pdf" berhasil diunduh!`);
    } catch (err) {
      showToast(`Gagal mengunduh PDF: ${err.message}`, 'fa-circle-exclamation');
    }
  };

  const isFinalized =
    selectedReport && (selectedReport.status === 'Disetujui' || selectedReport.status === 'Perlu Revisi');

  return (
    <div className="ws-tab-content active" id="ws-laporan">
      <div className="dash-panel">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base" style={{ marginBottom: '2px' }}>
              Laporan Kemajuan &amp; Review Program (PBI-19 &amp; PBI-21)
            </h3>
            <p className="text-xs text-muted">
              {isAdmin
                ? 'Super Admin dapat melakukan audit dokumen laporan, memantau riwayat keputusan, menambahkan catatan audit governance, serta memoderasi catatan draft.'
                : isCompany
                ? 'Perusahaan dapat meninjau dokumen, menambahkan catatan review (draft/final), menyetujui laporan lengkap, atau meminta revisi.'
                : 'Mitra dapat memantau status review, periode laporan, meninjau dokumen, serta melihat catatan review resmi dari perusahaan.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadReports}
            disabled={loading}
          >
            <i className={`fa-solid fa-rotate ${loading ? 'fa-spin' : ''}`}></i> Muat Ulang
          </button>
        </div>

        {/* Ringkasan Status Laporan */}
        <div
          className="mb-4"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '0.75rem',
          }}
        >
          {[
            { label: 'Total Laporan', val: reports.length, bg: '#FAF7F0', border: '#DDD5CB', color: '#191C1D' },
            {
              label: 'Disetujui',
              val: reports.filter((r) => r.status === 'Disetujui' || r.status === 'Disetujui Perusahaan').length,
              bg: '#F0FDF4',
              border: '#BBF7D0',
              color: '#166534',
            },
            {
              label: 'Menunggu Review',
              val: reports.filter((r) => r.status === 'Menunggu Review').length,
              bg: '#FFFBEB',
              border: '#FDE68A',
              color: '#92400E',
            },
            {
              label: 'Perlu Revisi',
              val: reports.filter((r) => r.status === 'Perlu Revisi').length,
              bg: '#FEF2F2',
              border: '#FECACA',
              color: '#991B1B',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: stat.bg,
                border: `1px solid ${stat.border}`,
                borderRadius: '10px',
                padding: '0.75rem 1rem',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: '#64748B' }}>
                {stat.label}
              </div>
              <div className="font-bold" style={{ fontSize: '1.35rem', color: stat.color, marginTop: '2px' }}>
                {stat.val}
              </div>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div
          className="flex flex-wrap items-end gap-3 mb-4 p-3 rounded-lg"
          style={{ background: '#FAF7F0', border: '1px solid #E5DFD3' }}
        >
          <div style={{ minWidth: '220px' }}>
            <label className="filter-label text-xs font-semibold block mb-1">Periode Laporan</label>
            <select
              id="reportReviewPeriodFilter"
              className="filter-select"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
            >
              {periodOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div style={{ minWidth: '200px' }}>
            <label className="filter-label text-xs font-semibold block mb-1">Status Review</label>
            <select
              id="reportReviewStatusFilter"
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="Semua">Semua Status</option>
              <option value="Menunggu Review">Menunggu Review</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Perlu Revisi">Perlu Revisi</option>
            </select>
          </div>
        </div>

        {/* States: Loading / Error / Empty / Table */}
        {loading ? (
          <div className="text-center py-8 text-muted">
            <i className="fa-solid fa-spinner fa-spin mr-2"></i> Memuat data laporan &amp; review...
          </div>
        ) : errorMsg ? (
          <div
            className="p-4 rounded-lg mb-4"
            style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B' }}
          >
            <p className="text-sm font-semibold mb-2">{errorMsg}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadReports}>
              Coba Lagi
            </button>
          </div>
        ) : filteredReports.length === 0 ? (
          <div
            className="text-center py-8 text-muted"
            style={{ border: '1px dashed #DDD5CB', borderRadius: '12px' }}
          >
            Tidak ada laporan program yang sesuai dengan filter periode/status saat ini.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="editorial-table" id="reportReviewTable">
              <thead>
                <tr>
                  <th>Laporan &amp; Periode</th>
                  <th>Kelengkapan Bukti</th>
                  <th>Status Review</th>
                  <th>Catatan Review Terbaru</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((rep) => (
                  <tr key={rep.id} data-report-id={rep.id}>
                    <td>
                      <div className="font-bold text-sm">{rep.title}</div>
                      <div className="text-xs text-muted mt-1">
                        Periode: <strong>{rep.period || '-'}</strong> • Unggah: {rep.submitDate || '-'}
                      </div>
                    </td>
                    <td>
                      {rep.isEligibleForApproval ? (
                        <span className="badge badge-green">
                          <i className="fa-solid fa-circle-check"></i> Lengkap ({rep.evidence?.length || 0} bukti)
                        </span>
                      ) : (
                        <span
                          className="badge"
                          style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5' }}
                          title={(rep.missingRequirements || []).join(', ')}
                        >
                          <i className="fa-solid fa-triangle-exclamation"></i> Belum Lengkap
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="badge" style={getStatusBadgeStyle(rep.status)}>
                        {rep.status}
                      </span>
                      {rep.lastReviewedAt && (
                        <div className="text-xs text-muted mt-1">{formatDateTime(rep.lastReviewedAt)}</div>
                      )}
                    </td>
                    <td className="text-xs" style={{ maxWidth: '280px' }}>
                      <div>{rep.notes || 'Belum ada catatan review.'}</div>
                      <div className="text-muted mt-1">
                        Total catatan: <strong>{rep.reviews?.length || 0}</strong>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ whiteSpace: 'nowrap' }}
                          onClick={() => openReportDetail(rep)}
                        >
                          <i className="fa-solid fa-clipboard-check"></i>{' '}
                          {isAdmin ? 'Audit & Catatan' : isCompany ? 'Review & Detail' : 'Lihat Review'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ whiteSpace: 'nowrap' }}
                          onClick={() => setPreviewDocReport(rep)}
                          title="Pratinjau dokumen laporan"
                        >
                          <i className="fa-solid fa-eye"></i> Dokumen
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ whiteSpace: 'nowrap' }}
                          onClick={() => handleDownloadPdf(rep)}
                          title="Unduh file PDF"
                        >
                          <i className="fa-solid fa-file-pdf" style={{ color: '#DC2626' }}></i> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail & Review Laporan (PBI-21) */}
      {selectedReport && (
        <ModalPortal>
          <div
            className="modal-backdrop open"
            id="reportReviewModal"
            onClick={(e) => {
              if (e.target.id === 'reportReviewModal') closeReportDetail();
            }}
          >
            <div
              className="modal-dialog"
              style={{
                width: '100%',
                maxWidth: canReview ? '940px' : '760px',
                maxHeight: '90vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <div
                className="modal-header"
                style={{
                  flexShrink: 0,
                  padding: '1rem 1.5rem',
                  borderBottom: '1px solid #E2DCD3',
                  background: '#FFFFFF',
                }}
              >
                <div>
                  <span className="badge badge-green" style={{ marginBottom: '0.35rem', display: 'inline-flex' }}>
                    <span className="badge-pbi">PBI-21</span>{' '}
                    {isAdmin ? 'Audit & Review Laporan Program' : 'Review Laporan Program'}
                  </span>
                  <h3 className="modal-title" style={{ margin: 0 }}>{selectedReport.title}</h3>
                  <p className="text-xs text-muted" style={{ marginTop: '4px', marginBottom: 0 }}>
                    Periode: <strong>{selectedReport.period}</strong> • Pengirim:{' '}
                    {selectedReport.submittedBy || 'Mitra Pelaksana'}
                  </p>
                </div>
                <button type="button" className="modal-close-btn" onClick={closeReportDetail}>
                  &times;
                </button>
              </div>

              <div
                className="modal-body"
                style={{
                  overflowY: 'auto',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                  background: '#FCFBF8',
                }}
              >
                {/* Ringkasan & Kelengkapan Data */}
                <div
                  style={{
                    flexShrink: 0,
                    padding: '1rem 1.15rem',
                    borderRadius: '12px',
                    background: '#FAF7F0',
                    border: '1px solid #E5DFD3',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="text-xs font-bold uppercase text-muted">Status Laporan Saat Ini</span>
                    <span className="badge" style={getStatusBadgeStyle(selectedReport.status)}>
                      {selectedReport.status}
                    </span>
                  </div>
                  <p className="text-sm" style={{ margin: 0, lineHeight: 1.55, color: '#191C1D' }}>
                    {selectedReport.summary || 'Tidak ada ringkasan.'}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingTop: '0.35rem', borderTop: '1px solid #E8E2D7' }}>
                    <div className="text-xs text-muted" style={{ lineHeight: 1.5 }}>
                      <strong style={{ color: '#334155' }}>Dokumen Laporan:</strong>{' '}
                      {selectedReport.doc ? selectedReport.doc : <span style={{ color: '#B91C1C' }}>Belum diunggah</span>}
                    </div>
                    <div className="text-xs text-muted" style={{ lineHeight: 1.5 }}>
                      <strong style={{ color: '#334155' }}>Bukti Pendukung ({selectedReport.evidence?.length || 0}):</strong>{' '}
                      {selectedReport.evidence?.length > 0 ? (
                        selectedReport.evidence.join(', ')
                      ) : (
                        <span style={{ color: '#B91C1C' }}>Belum ada bukti pendukung</span>
                      )}
                    </div>
                  </div>
                </div>

                {!selectedReport.isEligibleForApproval && (
                  <div
                    className="text-xs"
                    style={{
                      flexShrink: 0,
                      padding: '0.85rem 1rem',
                      borderRadius: '10px',
                      background: '#FEF2F2',
                      border: '1px solid #FCA5A5',
                      color: '#991B1B',
                      lineHeight: 1.5,
                    }}
                  >
                    <strong>
                      <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '0.4rem' }}></i>
                      Syarat Persetujuan Belum Terpenuhi:
                    </strong>{' '}
                    Laporan belum dapat ditetapkan <em>Disetujui</em> karena data wajib/bukti berikut belum tersedia:{' '}
                    {(selectedReport.missingRequirements || []).join(', ')}.
                  </div>
                )}

                {/* Grid 2 Kolom: Kiri (Riwayat & Catatan), Kanan (Form Review / Audit) */}
                <div
                  style={{
                    flexShrink: 0,
                    display: 'grid',
                    gridTemplateColumns: canReview ? 'repeat(auto-fit, minmax(340px, 1fr))' : '1fr',
                    gap: '1.25rem',
                    alignItems: 'start',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                    {/* Riwayat Perubahan Keputusan */}
                    {selectedReport.decisionHistory && selectedReport.decisionHistory.length > 0 && (
                      <div>
                        <h4 className="font-bold text-sm" style={{ marginBottom: '0.65rem', color: '#191C1D' }}>
                          <i className="fa-solid fa-clock-rotate-left" style={{ marginRight: '0.45rem', color: '#1E3F2B' }}></i>
                          Riwayat Perubahan Keputusan
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                          {selectedReport.decisionHistory.map((h, idx) => (
                            <div
                              key={idx}
                              className="text-xs"
                              style={{
                                padding: '0.75rem 1rem',
                                borderRadius: '10px',
                                background: '#FFFFFF',
                                border: '1px solid #E2DCD3',
                                lineHeight: 1.5,
                              }}
                            >
                              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: '#191C1D' }}>
                                <span>
                                  {h.from} &rarr; {h.to} {h.isCorrection ? '(Koreksi Lanjutan)' : ''}
                                </span>
                                <span className="text-muted" style={{ fontWeight: 400 }}>{formatDateTime(h.changedAt)}</span>
                              </div>
                              <div className="text-muted" style={{ marginTop: '4px' }}>
                                Oleh: {h.changedBy} • &ldquo;{h.note}&rdquo;
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Daftar Catatan Review */}
                    <div>
                      <h4 className="font-bold text-sm" style={{ marginBottom: '0.65rem', color: '#191C1D' }}>
                        <i className="fa-regular fa-comments" style={{ marginRight: '0.45rem', color: '#1E3F2B' }}></i>
                        Catatan Review ({selectedReport.reviews?.length || 0})
                      </h4>
                      {(!selectedReport.reviews || selectedReport.reviews.length === 0) ? (
                        <div
                          className="text-xs text-muted"
                          style={{
                            padding: '0.9rem 1rem',
                            borderRadius: '10px',
                            border: '1px dashed #DDD5CB',
                            background: '#FFFFFF',
                          }}
                        >
                          Belum ada catatan review pada laporan ini.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '300px', overflowY: 'auto' }}>
                          {selectedReport.reviews.map((rev) => {
                            const isDraft = rev.status === 'DRAFT';
                            const isOwner =
                              !rev.authorEmail ||
                              rev.authorEmail.toLowerCase() === (currentUser?.email || '').toLowerCase() ||
                              currentRole === 'Admin';
                            return (
                              <div
                                key={rev.id}
                                style={{
                                  padding: '0.85rem 1rem',
                                  borderRadius: '10px',
                                  background: isDraft ? '#FFFBEB' : '#FFFFFF',
                                  border: isDraft ? '1px solid #FDE68A' : '1px solid #E2DCD3',
                                }}
                              >
                                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                                    <span
                                      className="badge"
                                      style={
                                        isDraft
                                          ? { background: '#FEF3C7', color: '#92400E' }
                                          : getStatusBadgeStyle(rev.decision)
                                      }
                                    >
                                      {isDraft ? 'DRAFT' : rev.decision}
                                    </span>
                                    {rev.isCorrection && (
                                      <span
                                        className="badge"
                                        style={{ background: '#E0E7FF', color: '#3730A3' }}
                                      >
                                        Catatan Koreksi
                                      </span>
                                    )}
                                    <strong className="text-xs" style={{ color: '#191C1D' }}>{rev.authorName}</strong>
                                  </div>
                                  <span className="text-xs text-muted">{formatDateTime(rev.createdAt)}</span>
                                </div>
                                <p className="text-sm" style={{ margin: 0, lineHeight: 1.5, color: '#1E293B' }}>
                                  {rev.note}
                                </p>

                                {canReview && isDraft && isOwner && (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid #FDE68A' }}>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => handleStartEditDraft(rev)}
                                      disabled={submitting}
                                    >
                                      <i className="fa-solid fa-pen"></i> Edit Draft
                                    </button>
                                    {confirmDeleteId === rev.id ? (
                                      <>
                                        <button
                                          type="button"
                                          className="btn btn-sm"
                                          style={{ background: '#DC2626', color: '#FFFFFF' }}
                                          onClick={() => handleDeleteDraft(rev.id)}
                                          disabled={submitting}
                                        >
                                          Konfirmasi Hapus Draft
                                        </button>
                                        <button
                                          type="button"
                                          className="btn btn-secondary btn-sm"
                                          onClick={() => setConfirmDeleteId(null)}
                                        >
                                          Batal
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{ color: '#DC2626', borderColor: '#FCA5A5' }}
                                        onClick={() => setConfirmDeleteId(rev.id)}
                                        disabled={submitting}
                                      >
                                        <i className="fa-solid fa-trash"></i> Hapus Draft
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Form Tambah / Koreksi Review (Khusus Perusahaan & Admin) */}
                  {canReview && (
                    <form
                      onSubmit={handleSubmitReview}
                      style={{
                        padding: '1.15rem 1.25rem',
                        borderRadius: '12px',
                        background: '#FFFFFF',
                        border: '1px solid #DDD5CB',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.9rem',
                      }}
                    >
                      <h4 className="font-bold text-sm" style={{ margin: 0, color: '#191C1D' }}>
                        {editingDraftId
                          ? 'Edit / Publikasikan Catatan Draft'
                          : isAdmin
                          ? 'Tambah Catatan Audit Platform (Super Admin)'
                          : isFinalized
                          ? 'Tambah Catatan Lanjutan / Koreksi Keputusan Final'
                          : 'Tambah Catatan Review & Tetapkan Keputusan'}
                      </h4>
                      {isAdmin ? (
                        <div
                          className="text-xs"
                          style={{
                            padding: '0.7rem 0.9rem',
                            borderRadius: '8px',
                            background: '#EFF6FF',
                            border: '1px solid #BFDBFE',
                            color: '#1E40AF',
                            lineHeight: 1.5,
                          }}
                        >
                          <i className="fa-solid fa-shield-halved" style={{ marginRight: '0.4rem' }}></i>
                          Mode Audit Super Admin: Keputusan <strong>Disetujui / Perlu Revisi</strong> hanya ditetapkan oleh Perusahaan sponsor.
                        </div>
                      ) : (
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                            Keputusan / Status Catatan
                          </label>
                          <select
                            id="reviewDecisionSelect"
                            className="form-select"
                            value={actionMode}
                            onChange={(e) => setActionMode(e.target.value)}
                          >
                            <option value="DRAFT">Simpan sebagai Draft (Internal Perusahaan)</option>
                            <option value="Disetujui">Tetapkan Final: Disetujui</option>
                            <option value="Perlu Revisi">Tetapkan Final: Perlu Revisi</option>
                          </select>
                        </div>
                      )}
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                          Catatan Review
                        </label>
                        <textarea
                          id="reviewNoteInput"
                          className="form-textarea"
                          rows={4}
                          placeholder="Tuliskan catatan verifikasi, kelengkapan bukti, atau arahan revisi..."
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                        />
                      </div>
                      {formError && (
                        <div
                          className="text-xs font-semibold"
                          style={{
                            padding: '0.6rem 0.85rem',
                            borderRadius: '8px',
                            background: '#FEF2F2',
                            border: '1px solid #FCA5A5',
                            color: '#DC2626',
                          }}
                        >
                          {formError}
                        </div>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.25rem' }}>
                        {editingDraftId && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setEditingDraftId(null);
                              setNoteInput('');
                              setFormError('');
                            }}
                          >
                            Batal Edit
                          </button>
                        )}
                        <button
                          type="submit"
                          id="btnSubmitReportReview"
                          className="btn btn-primary btn-sm"
                          disabled={submitting}
                        >
                          {submitting ? 'Menyimpan...' : editingDraftId ? 'Simpan Perubahan Draft' : 'Kirim Review'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Modal Pratinjau / Review Dokumen Laporan & Unduh PDF */}
      {previewDocReport && (
        <ModalPortal>
          <div
            className="modal-backdrop open"
            id="reportDocPreviewModal"
            onClick={(e) => {
              if (e.target.id === 'reportDocPreviewModal') setPreviewDocReport(null);
            }}
          >
            <div
              className="modal-dialog"
              style={{ maxWidth: '760px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
            >
              <div className="modal-header">
                <div>
                  <span className="badge badge-sand mb-1">
                    <i className="fa-regular fa-file-pdf text-red"></i> Pratinjau Dokumen Laporan
                  </span>
                  <h3 className="modal-title">{previewDocReport.doc || `Laporan_${previewDocReport.id}.pdf`}</h3>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setPreviewDocReport(null)}
                >
                  &times;
                </button>
              </div>

              <div className="modal-body" style={{ overflowY: 'auto', padding: '1.75rem', background: '#EAE5DC' }}>
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #D5CEC2',
                    borderRadius: '6px',
                    padding: '2rem 2.25rem',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
                    maxWidth: '680px',
                    margin: '0 auto',
                  }}
                >
                  {/* Kop Dokumen Resmi */}
                  <div
                    className="flex flex-wrap justify-between items-start gap-3 pb-4 mb-4"
                    style={{ borderBottom: '2px solid #1E3A2B' }}
                  >
                    <div>
                      <div
                        className="text-xs font-bold uppercase"
                        style={{ color: '#1E3A2B', letterSpacing: '0.08em' }}
                      >
                        Co-Care CSR Collaboration Platform
                      </div>
                      <h4 className="font-bold mt-1" style={{ fontSize: '1.15rem', color: '#191C1D' }}>
                        LAPORAN PERTANGGUNGJAWABAN PROGRAM CSR
                      </h4>
                      <div className="text-xs text-muted mt-1">
                        Nomor Dokumen: <strong>DOC-PBI19-{String(previewDocReport.id).padStart(3, '0')}</strong>
                      </div>
                    </div>
                    <span className="badge" style={getStatusBadgeStyle(previewDocReport.status)}>
                      {previewDocReport.status}
                    </span>
                  </div>

                  {/* Grid Metadata Laporan */}
                  <div
                    className="mb-5 p-3 rounded"
                    style={{
                      background: '#FAF7F0',
                      border: '1px solid #E5DFD3',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '0.65rem 1.25rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div>
                      <span className="text-muted block text-xs">Judul Laporan</span>
                      <strong>{previewDocReport.title}</strong>
                    </div>
                    <div>
                      <span className="text-muted block text-xs">Periode Pelaporan</span>
                      <strong>{previewDocReport.period || '-'}</strong>
                    </div>
                    <div>
                      <span className="text-muted block text-xs">Mitra Pelaksana</span>
                      <strong>{previewDocReport.submittedBy || 'Mitra Pelaksana'}</strong>
                    </div>
                    <div>
                      <span className="text-muted block text-xs">Tanggal Unggah</span>
                      <strong>{previewDocReport.submitDate || '-'}</strong>
                    </div>
                  </div>

                  {/* Bagian 1 */}
                  <div className="mb-5">
                    <h5
                      className="font-bold text-sm mb-2 pb-1"
                      style={{ color: '#1E3A2B', borderBottom: '1px solid #E2E8F0' }}
                    >
                      1. Ringkasan Capaian Program
                    </h5>
                    <p className="text-sm" style={{ lineHeight: 1.65, color: '#334155' }}>
                      {previewDocReport.summary || 'Belum ada ringkasan capaian.'}
                    </p>
                  </div>

                  {/* Bagian 2 */}
                  <div className="mb-5">
                    <h5
                      className="font-bold text-sm mb-2 pb-1"
                      style={{ color: '#1E3A2B', borderBottom: '1px solid #E2E8F0' }}
                    >
                      2. Daftar Bukti Pendukung Lapangan ({previewDocReport.evidence?.length || 0})
                    </h5>
                    {previewDocReport.evidence && previewDocReport.evidence.length > 0 ? (
                      <table className="editorial-table" style={{ fontSize: '0.8rem' }}>
                        <thead>
                          <tr>
                            <th style={{ width: '40px' }}>No</th>
                            <th>Nama Berkas / Bukti</th>
                            <th style={{ width: '110px' }}>Kelengkapan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewDocReport.evidence.map((ev, i) => (
                            <tr key={i}>
                              <td>{i + 1}</td>
                              <td>{ev}</td>
                              <td>
                                <span className="badge badge-green">Tersedia</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div
                        className="p-3 rounded text-xs"
                        style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B' }}
                      >
                        <i className="fa-solid fa-triangle-exclamation mr-1"></i> Belum ada bukti pendukung yang
                        dilampirkan.
                      </div>
                    )}
                  </div>

                  {/* Bagian 3 */}
                  <div className="mb-5">
                    <h5
                      className="font-bold text-sm mb-2 pb-1"
                      style={{ color: '#1E3A2B', borderBottom: '1px solid #E2E8F0' }}
                    >
                      3. Catatan Verifikator &amp; Keputusan
                    </h5>
                    <p className="text-sm" style={{ lineHeight: 1.6, color: '#334155' }}>
                      {previewDocReport.notes || 'Belum ada catatan review.'}
                    </p>
                    {previewDocReport.lastReviewedBy && (
                      <div className="text-xs text-muted mt-1">
                        Terakhir ditinjau oleh <strong>{previewDocReport.lastReviewedBy}</strong> pada{' '}
                        {formatDateTime(previewDocReport.lastReviewedAt)}
                      </div>
                    )}
                  </div>

                  {/* Footer Tanda Tangan / Validasi */}
                  <div
                    className="pt-4 mt-4 flex flex-wrap justify-between gap-4 text-xs text-muted"
                    style={{ borderTop: '1px dashed #CBD5E1' }}
                  >
                    <div>
                      <div>Disusun oleh:</div>
                      <strong style={{ color: '#191C1D' }}>
                        {previewDocReport.submittedBy || 'Mitra Pelaksana'}
                      </strong>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div>Diverifikasi oleh:</div>
                      <strong style={{ color: '#191C1D' }}>
                        {previewDocReport.lastReviewedBy || 'Menunggu Verifikasi Perusahaan'}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPreviewDocReport(null)}
                >
                  Tutup
                </button>
                <button
                  type="button"
                  id="btnDownloadPreviewPdf"
                  className="btn btn-green btn-sm"
                  onClick={() => handleDownloadPdf(previewDocReport)}
                >
                  <i className="fa-solid fa-file-pdf"></i> Unduh File PDF
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
