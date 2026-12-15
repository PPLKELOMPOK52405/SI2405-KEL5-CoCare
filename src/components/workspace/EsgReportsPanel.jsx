'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { buildStandardPdf } from '../../utils/proposalGenerator';

const PERIOD_OPTIONS = [
  'Q1 2026 (Jan - Mar)',
  'Q2 2026 (Apr - Jun)',
  'Q3 2026 (Jul - Sep)',
  'Q4 2026 (Okt - Des)',
  'Tahunan 2026',
];

function ModalPortal({ children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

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

function formatCurrency(val) {
  if (val === null || val === undefined) return 'Belum tersedia / Belum dilaporkan';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

export default function EsgReportsPanel() {
  const {
    currentRole,
    currentUser,
    programs,
    fetchEsgReports,
    createEsgReport,
    updateEsgReport,
    createEsgCorrection,
    deleteEsgReport,
    showToast,
  } = useApp();

  const canManage = currentRole === 'Perusahaan' || currentRole === 'Admin';

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [periodFilter, setPeriodFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [detailReportId, setDetailReportId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [formModal, setFormModal] = useState({
    open: false,
    mode: 'create',
    editId: null,
    title: '',
    period: PERIOD_OPTIONS[1],
    companyName: '',
    programIds: [],
    notes: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);

  const [correctionModal, setCorrectionModal] = useState({
    open: false,
    targetReport: null,
    notes: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadReports = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    const res = await fetchEsgReports({ period: periodFilter, status: statusFilter });
    if (res.success) {
      setReports(res.data || []);
    } else {
      setErrorMsg(res.error || 'Gagal memuat data laporan CSR/ESG.');
    }
    setLoading(false);
  }, [canManage, fetchEsgReports, periodFilter, statusFilter]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const detailReport = useMemo(
    () => reports.find((r) => String(r.id) === String(detailReportId)) || null,
    [reports, detailReportId]
  );

  const kpiStats = useMemo(() => {
    const total = reports.length;
    const draftCount = reports.filter((r) => r.status === 'DRAFT').length;
    const finalCount = reports.filter((r) => r.status === 'FINAL').length;
    const totalUnavailable = reports.reduce(
      (sum, r) => sum + (r.summaryMetrics?.unavailableCount || 0),
      0
    );
    return { total, draftCount, finalCount, totalUnavailable };
  }, [reports]);

  const availablePeriods = useMemo(() => {
    const set = new Set(PERIOD_OPTIONS);
    reports.forEach((r) => {
      if (r.period) set.add(r.period);
    });
    return ['Semua', ...Array.from(set)];
  }, [reports]);

  const openCreateModal = () => {
    const defaultIds = (programs || []).filter((p) => p.status !== 'Selesai').slice(0, 2).map((p) => p.id);
    setFormModal({
      open: true,
      mode: 'create',
      editId: null,
      title: `Laporan Ringkasan CSR/ESG ${PERIOD_OPTIONS[1]}`,
      period: PERIOD_OPTIONS[1],
      companyName: currentUser?.org || 'PT Pertiwi Nusantara',
      programIds: defaultIds,
      notes: '',
    });
  };

  const openEditModal = (report) => {
    setFormModal({
      open: true,
      mode: 'edit',
      editId: report.id,
      title: report.title || '',
      period: report.period || PERIOD_OPTIONS[1],
      companyName: report.companyName || currentUser?.org || 'PT Pertiwi Nusantara',
      programIds: Array.isArray(report.programIds) ? report.programIds : [],
      notes: report.notes || '',
    });
  };

  const toggleProgramSelection = (pid) => {
    setFormModal((prev) => {
      const exists = prev.programIds.map(String).includes(String(pid));
      return {
        ...prev,
        programIds: exists
          ? prev.programIds.filter((id) => String(id) !== String(pid))
          : [...prev.programIds, Number(pid)],
      };
    });
  };

  const handleFormSubmit = async (targetStatus = 'DRAFT') => {
    if (!formModal.title.trim() || formModal.title.trim().length < 3) {
      showToast('Judul laporan wajib diisi minimal 3 karakter.', 'fa-circle-exclamation');
      return;
    }
    if (!formModal.period.trim()) {
      showToast('Periode pelaporan wajib dipilih.', 'fa-circle-exclamation');
      return;
    }
    if (formModal.programIds.length === 0) {
      showToast('Pilih minimal 1 program dalam cakupan laporan.', 'fa-circle-exclamation');
      return;
    }

    setFormSubmitting(true);
    let res;
    if (formModal.mode === 'create') {
      res = await createEsgReport({
        title: formModal.title.trim(),
        period: formModal.period.trim(),
        companyName: formModal.companyName.trim(),
        programIds: formModal.programIds,
        status: targetStatus,
        notes: formModal.notes.trim(),
      });
    } else {
      res = await updateEsgReport(formModal.editId, {
        title: formModal.title.trim(),
        period: formModal.period.trim(),
        programIds: formModal.programIds,
        status: targetStatus,
        notes: formModal.notes.trim(),
        regenerate: true,
      });
    }
    setFormSubmitting(false);

    if (res.success) {
      setFormModal((prev) => ({ ...prev, open: false }));
      if (res.data?.id) setDetailReportId(res.data.id);
      await loadReports();
    }
  };

  const handleRegenerateDraft = async (report) => {
    setBusyId(report.id);
    const res = await updateEsgReport(report.id, { regenerate: true });
    setBusyId(null);
    if (res.success) {
      await loadReports();
    }
  };

  const handleFinalizeDraft = async (report) => {
    setBusyId(report.id);
    const res = await updateEsgReport(report.id, { status: 'FINAL', regenerate: true });
    setBusyId(null);
    if (res.success) {
      await loadReports();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    const res = await deleteEsgReport(deleteTarget.id);
    setBusyId(null);
    const deletedId = deleteTarget.id;
    setDeleteTarget(null);
    if (res.success) {
      if (String(detailReportId) === String(deletedId)) setDetailReportId(null);
      await loadReports();
    }
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    if (!correctionModal.targetReport) return;
    if (!correctionModal.notes.trim() || correctionModal.notes.trim().length < 5) {
      showToast('Alasan/catatan koreksi wajib diisi minimal 5 karakter.', 'fa-circle-exclamation');
      return;
    }
    setBusyId(correctionModal.targetReport.id);
    const res = await createEsgCorrection(correctionModal.targetReport.id, {
      notes: correctionModal.notes.trim(),
      regenerate: true,
    });
    setBusyId(null);
    if (res.success) {
      setCorrectionModal({ open: false, targetReport: null, notes: '' });
      if (res.data?.id) setDetailReportId(res.data.id);
      await loadReports();
    }
  };

  const handleDownloadPdf = (report) => {
    const lines = [
      `Perusahaan: ${report.companyName || '-'}`,
      `Periode: ${report.period || '-'}`,
      `Status: ${report.status} (${report.version || 'v1.0'})`,
      `Status Review Sumber: ${report.reviewStatusSummary || '-'}`,
      `Terakhir Diperbarui: ${formatDateTime(report.updatedAt)}`,
      '',
      'RINGKASAN METRIK CSR/ESG:',
      `- Total Program Cakupan: ${report.summaryMetrics?.totalPrograms ?? 0} program`,
      `- Realisasi Anggaran Aktual: ${formatCurrency(report.summaryMetrics?.actualRealizedBudget)}`,
      `- Penerima Manfaat Aktual: ${
        report.summaryMetrics?.actualBeneficiariesCount !== null &&
        report.summaryMetrics?.actualBeneficiariesCount !== undefined
          ? `${Number(report.summaryMetrics.actualBeneficiariesCount).toLocaleString('id-ID')} jiwa/unit`
          : 'Belum tersedia / Belum dilaporkan'
      }`,
      `- Indikator Dampak Terukur: ${report.summaryMetrics?.impactMetricCount ?? 0} indikator`,
      '',
      'SUMBER DATA & KETERSEDIAAN:',
      ...(report.dataSources || []).map(
        (ds) => `- ${ds.label}: ${ds.available ? ds.valueText : 'Belum tersedia / Belum dilaporkan'}`
      ),
      '',
      'CAKUPAN PROGRAM:',
      ...(report.programScope || []).map((p) => `- ${p.title} (${p.category} - ${p.location})`),
    ];

    if (report.notes) {
      lines.push('', `CATATAN: ${report.notes}`);
    }

    const pdfBytes = buildStandardPdf(report.title || 'Laporan Ringkasan CSR/ESG', lines.join('\n'));
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CSR-ESG-${report.version || 'v1.0'}-${(report.period || 'laporan').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('File PDF ringkasan CSR/ESG berhasil diunduh.');
  };

  if (!canManage) {
    return (
      <div className="dash-panel" style={{ textAlign: 'center', padding: '2rem', background: '#FFFBEB', border: '1px solid #FDE68A' }}>
        <i className="fa-solid fa-lock text-2xl" style={{ color: '#92400E', marginBottom: '0.5rem' }}></i>
        <h4 className="font-bold text-sm">Akses Terbatas — Pelaporan &amp; Ringkasan CSR/ESG</h4>
        <p className="text-xs text-muted" style={{ marginTop: '4px' }}>
          Hanya peran <strong>Perusahaan</strong> atau <strong>Admin</strong> yang dapat membuat, memperbarui, dan mengelola snapshot laporan CSR/ESG.
        </p>
      </div>
    );
  }

  return (
    <div className="dash-panel">
      {/* Header & CTA */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2" style={{ marginBottom: '4px' }}>
            <span className="badge badge-green text-xs">PBI-22</span>
            <h3 className="font-bold text-base">Snapshot Pelaporan &amp; Ringkasan CSR/ESG</h3>
          </div>
          <p className="text-xs text-muted">
            Ringkasan laporan per periode &amp; cakupan program. Klik <strong>Detail</strong> pada baris laporan untuk melihat sumber data lengkap dan riwayat versi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadReports}
            disabled={loading}
          >
            <i className={`fa-solid fa-rotate ${loading ? 'fa-spin' : ''}`}></i> Muat Ulang
          </button>
          <button
            type="button"
            className="btn btn-green btn-sm"
            onClick={openCreateModal}
          >
            <i className="fa-solid fa-plus"></i> Buat Snapshot CSR/ESG
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div
        className="mb-4"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.75rem',
        }}
      >
        {[
          { label: 'Total Snapshot', val: kpiStats.total, bg: '#FAF7F0', border: '#DDD5CB', color: '#191C1D' },
          { label: 'Draft Aktif', val: kpiStats.draftCount, bg: '#FFFBEB', border: '#FDE68A', color: '#92400E' },
          { label: 'Laporan Final', val: kpiStats.finalCount, bg: '#F0FDF4', border: '#BBF7D0', color: '#166534' },
          { label: 'Sumber Belum Dilaporkan', val: kpiStats.totalUnavailable, bg: '#F8FAFC', border: '#CBD5E1', color: '#334155' },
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
          <label className="filter-label text-xs font-semibold block mb-1">Periode Pelaporan</label>
          <select
            className="filter-select"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
          >
            {availablePeriods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div style={{ minWidth: '180px' }}>
          <label className="filter-label text-xs font-semibold block mb-1">Status Laporan</label>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="Semua">Semua Status</option>
            <option value="DRAFT">DRAFT</option>
            <option value="FINAL">FINAL</option>
          </select>
        </div>
      </div>

      {/* States: Loading / Error / Empty / Compact Table */}
      {loading ? (
        <div className="text-center py-8 text-muted">
          <i className="fa-solid fa-spinner fa-spin mr-2"></i> Memuat snapshot laporan CSR/ESG...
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
      ) : reports.length === 0 ? (
        <div
          className="text-center py-10 text-muted"
          style={{ border: '1px dashed #DDD5CB', borderRadius: '12px', background: '#FAF7F0' }}
        >
          <i className="fa-solid fa-file-circle-plus text-3xl mb-2" style={{ color: '#8C9A8E' }}></i>
          <h4 className="font-bold text-sm mb-1" style={{ color: '#191C1D' }}>
            Belum ada snapshot laporan CSR/ESG
          </h4>
          <p className="text-xs mb-3">
            Buat snapshot pertama Anda untuk merangkum anggaran, penerima manfaat, status review, dan metrik dampak ESG.
          </p>
          <button type="button" className="btn btn-green btn-sm" onClick={openCreateModal}>
            <i className="fa-solid fa-plus"></i> Buat Snapshot Sekarang
          </button>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="editorial-table">
            <thead>
              <tr>
                <th>Laporan &amp; Periode</th>
                <th>Ringkasan Aktual</th>
                <th>Status &amp; Pembaruan</th>
                <th style={{ width: '260px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => {
                const isDraft = report.status === 'DRAFT';
                const isBusy = busyId === report.id;
                const budgetVal = report.summaryMetrics?.actualRealizedBudget;
                const benefVal = report.summaryMetrics?.actualBeneficiariesCount;

                return (
                  <tr key={report.id}>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`badge ${isDraft ? 'badge-sand' : 'badge-green'}`}>
                          {report.status}
                        </span>
                        <span className="badge badge-outline">{report.version || 'v1.0'}</span>
                        {report.isCorrection && (
                          <span className="badge" style={{ background: '#E0E7FF', color: '#3730A3' }}>
                            Koreksi
                          </span>
                        )}
                      </div>
                      <div
                        className="font-bold text-sm"
                        style={{ color: '#191C1D', cursor: 'pointer' }}
                        onClick={() => setDetailReportId(report.id)}
                      >
                        {report.title}
                      </div>
                      <div className="text-xs text-muted" style={{ marginTop: '2px' }}>
                        {report.companyName} • {report.period}
                      </div>
                    </td>

                    <td>
                      <div className="text-xs">
                        <div>
                          <strong>{report.summaryMetrics?.totalPrograms ?? 0}</strong> Program
                        </div>
                        <div style={{ color: budgetVal === null ? '#92400E' : '#191C1D', marginTop: '2px' }}>
                          Dana: <strong>{formatCurrency(budgetVal)}</strong>
                        </div>
                        <div style={{ color: benefVal === null ? '#92400E' : '#475569', marginTop: '2px' }}>
                          Penerima:{' '}
                          {benefVal !== null && benefVal !== undefined
                            ? `${Number(benefVal).toLocaleString('id-ID')} jiwa/unit`
                            : 'Belum dilaporkan'}
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="text-xs">
                        <div className="font-semibold" style={{ color: '#1E3F2B' }}>
                          {report.reviewStatusSummary}
                        </div>
                        <div className="text-muted" style={{ marginTop: '3px' }}>
                          <i className="fa-regular fa-clock"></i> {formatDateTime(report.updatedAt)}
                        </div>
                        {(report.summaryMetrics?.unavailableCount || 0) > 0 && (
                          <div style={{ color: '#92400E', marginTop: '3px' }}>
                            {report.summaryMetrics.unavailableCount} sumber belum tersedia
                          </div>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setDetailReportId(report.id)}
                        >
                          <i className="fa-solid fa-eye"></i> Detail
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleDownloadPdf(report)}
                          title="Unduh ringkasan PDF"
                        >
                          <i className="fa-solid fa-file-pdf" style={{ color: '#DC2626' }}></i> PDF
                        </button>
                        {isDraft ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleRegenerateDraft(report)}
                              title="Perbarui / Buat ulang dari data sumber terbaru"
                            >
                              <i className={`fa-solid fa-arrows-rotate ${isBusy ? 'fa-spin' : ''}`}></i>
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={isBusy}
                              onClick={() => openEditModal(report)}
                              title="Edit draft"
                            >
                              <i className="fa-solid fa-pen"></i>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(report)}
                              title="Hapus draft"
                            >
                              <i className="fa-solid fa-trash"></i>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() => setCorrectionModal({ open: true, targetReport: report, notes: '' })}
                            title="Buat versi koreksi baru"
                          >
                            <i className="fa-solid fa-code-branch"></i> Koreksi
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

      {/* Modal Detail & Kelola Snapshot */}
      {detailReport && (
        <ModalPortal>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setDetailReportId(null);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
          >
            <div
              className="dash-panel"
              style={{
                width: '100%',
                maxWidth: '820px',
                maxHeight: '88vh',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                borderRadius: '16px',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  padding: '1.25rem 1.5rem 1rem',
                  borderBottom: '1px solid #E2DCD3',
                  background: '#FFFFFF',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem', marginBottom: '0.45rem' }}>
                    <span className={`badge ${detailReport.status === 'DRAFT' ? 'badge-sand' : 'badge-green'}`}>
                      {detailReport.status}
                    </span>
                    <span className="badge badge-outline">{detailReport.version || 'v1.0'}</span>
                    {detailReport.isCorrection && (
                      <span className="badge" style={{ background: '#E0E7FF', color: '#3730A3' }}>
                        Versi Koreksi
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-base" style={{ color: '#191C1D', lineHeight: 1.35 }}>
                    {detailReport.title}
                  </h4>
                  <p className="text-xs text-muted" style={{ marginTop: '4px' }}>
                    {detailReport.companyName} • {detailReport.period} • Diperbarui {formatDateTime(detailReport.updatedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flexShrink: 0 }}
                  onClick={() => setDetailReportId(null)}
                  aria-label="Tutup modal detail"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              {/* Modal Body (Scrollable) */}
              <div
                style={{
                  flex: '1 1 auto',
                  overflowY: 'auto',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                  background: '#FCFBF8',
                }}
              >
                {detailReport.status === 'FINAL' && (
                  <div
                    className="text-xs"
                    style={{
                      flexShrink: 0,
                      padding: '0.75rem 1rem',
                      borderRadius: '10px',
                      background: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      color: '#166534',
                      lineHeight: 1.5,
                    }}
                  >
                    <i className="fa-solid fa-shield-halved" style={{ marginRight: '0.45rem' }}></i>
                    Laporan berstatus <strong>FINAL</strong> dipertahankan sebagai arsip audit dan tidak dapat dihapus. Gunakan{' '}
                    <strong>Buat Versi Koreksi</strong> jika diperlukan revisi.
                  </div>
                )}

                {/* Summary Metrics */}
                <div
                  style={{
                    flexShrink: 0,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                    gap: '0.85rem',
                  }}
                >
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2DCD3', borderRadius: '10px', padding: '0.85rem 1rem' }}>
                    <div className="text-xs text-muted">Program Cakupan</div>
                    <div className="font-bold text-sm" style={{ marginTop: '6px', color: '#191C1D' }}>
                      {detailReport.summaryMetrics?.totalPrograms ?? 0} Program
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2DCD3', borderRadius: '10px', padding: '0.85rem 1rem' }}>
                    <div className="text-xs text-muted">Realisasi Anggaran</div>
                    <div
                      className="font-bold text-sm"
                      style={{
                        marginTop: '6px',
                        color: detailReport.summaryMetrics?.actualRealizedBudget === null ? '#92400E' : '#191C1D',
                      }}
                    >
                      {formatCurrency(detailReport.summaryMetrics?.actualRealizedBudget)}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2DCD3', borderRadius: '10px', padding: '0.85rem 1rem' }}>
                    <div className="text-xs text-muted">Penerima Manfaat</div>
                    <div
                      className="font-bold text-sm"
                      style={{
                        marginTop: '6px',
                        color: detailReport.summaryMetrics?.actualBeneficiariesCount === null ? '#92400E' : '#191C1D',
                      }}
                    >
                      {detailReport.summaryMetrics?.actualBeneficiariesCount !== null &&
                      detailReport.summaryMetrics?.actualBeneficiariesCount !== undefined
                        ? `${Number(detailReport.summaryMetrics.actualBeneficiariesCount).toLocaleString('id-ID')} jiwa/unit`
                        : 'Belum tersedia / Belum dilaporkan'}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2DCD3', borderRadius: '10px', padding: '0.85rem 1rem' }}>
                    <div className="text-xs text-muted">Status Review</div>
                    <div className="font-bold text-xs" style={{ marginTop: '6px', color: '#1E3F2B', lineHeight: 1.4 }}>
                      {detailReport.reviewStatusSummary}
                    </div>
                  </div>
                </div>

                {/* Data Sources */}
                <div
                  style={{
                    flexShrink: 0,
                    background: '#FFFFFF',
                    border: '1px solid #E2DCD3',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem 1rem',
                      background: '#FAF7F0',
                      borderBottom: '1px solid #E2DCD3',
                    }}
                  >
                    <h5 className="font-bold text-xs" style={{ color: '#191C1D' }}>
                      Sumber Data &amp; Ketersediaan Aktual
                    </h5>
                    <span className="text-xs text-muted">
                      Data belum tersedia tidak dihitung sebagai nilai aktual
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {(detailReport.dataSources || []).map((ds, idx) => (
                      <div
                        key={ds.key}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.7rem 1rem',
                          borderBottom: idx === (detailReport.dataSources || []).length - 1 ? 'none' : '1px solid #EFECE6',
                          fontSize: '0.82rem',
                        }}
                      >
                        <span className="font-semibold" style={{ color: '#191C1D' }}>{ds.label}</span>
                        {ds.available ? (
                          <span className="badge badge-green" style={{ whiteSpace: 'nowrap' }}>{ds.valueText}</span>
                        ) : (
                          <span className="badge badge-sand" style={{ whiteSpace: 'nowrap' }}>Belum tersedia / Belum dilaporkan</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Scope & Version History */}
                <div
                  style={{
                    flexShrink: 0,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  <div style={{ background: '#FFFFFF', border: '1px solid #E2DCD3', borderRadius: '10px', padding: '1rem' }}>
                    <h5 className="font-bold text-xs" style={{ marginBottom: '0.75rem', color: '#191C1D' }}>
                      Cakupan Program
                    </h5>
                    {(detailReport.programScope || []).length === 0 ? (
                      <p className="text-xs" style={{ color: '#92400E' }}>Belum ada program dipilih.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                        {detailReport.programScope.map((p) => (
                          <div
                            key={p.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '0.75rem',
                              padding: '0.65rem 0.85rem',
                              borderRadius: '8px',
                              background: '#FAF7F0',
                              border: '1px solid #E8E2D7',
                              fontSize: '0.78rem',
                            }}
                          >
                            <span className="font-semibold" style={{ color: '#191C1D', lineHeight: 1.4 }}>{p.title}</span>
                            <span className="badge badge-outline" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>{p.category}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {detailReport.notes && (
                      <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid #EFECE6' }}>
                        <div className="text-xs text-muted font-semibold">Catatan Snapshot:</div>
                        <p className="text-xs" style={{ marginTop: '4px', lineHeight: 1.5, color: '#334155' }}>
                          {detailReport.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  <div style={{ background: '#FFFFFF', border: '1px solid #E2DCD3', borderRadius: '10px', padding: '1rem' }}>
                    <h5 className="font-bold text-xs" style={{ marginBottom: '0.75rem', color: '#191C1D' }}>
                      Riwayat Versi
                    </h5>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxHeight: '220px', overflowY: 'auto' }}>
                      {(detailReport.versionHistory || []).map((vh, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '0.75rem',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '8px',
                            background: '#FAF7F0',
                            border: '1px solid #E8E2D7',
                            fontSize: '0.78rem',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                              <span className="badge badge-outline" style={{ fontSize: '0.7rem' }}>{vh.version}</span>
                              <span className="font-semibold" style={{ color: '#191C1D' }}>{vh.action}</span>
                            </div>
                            <div className="text-xs text-muted" style={{ marginTop: '4px' }}>
                              Oleh: {vh.updatedBy}
                            </div>
                          </div>
                          <span className="text-xs text-muted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                            {formatDateTime(vh.updatedAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.9rem 1.5rem',
                  borderTop: '1px solid #E2DCD3',
                  background: '#FAF7F0',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDownloadPdf(detailReport)}
                >
                  <i className="fa-solid fa-file-pdf" style={{ color: '#DC2626' }}></i> Unduh PDF
                </button>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                  {detailReport.status === 'DRAFT' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === detailReport.id}
                        onClick={() => handleRegenerateDraft(detailReport)}
                      >
                        <i className={`fa-solid fa-arrows-rotate ${busyId === detailReport.id ? 'fa-spin' : ''}`}></i>{' '}
                        Perbarui / Buat Ulang
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === detailReport.id}
                        onClick={() => openEditModal(detailReport)}
                      >
                        <i className="fa-solid fa-pen"></i> Edit Draft
                      </button>
                      <button
                        type="button"
                        className="btn btn-green btn-sm"
                        disabled={busyId === detailReport.id}
                        onClick={() => handleFinalizeDraft(detailReport)}
                      >
                        <i className="fa-solid fa-check-double"></i> Finalkan
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === detailReport.id}
                        onClick={() => setDeleteTarget(detailReport)}
                      >
                        <i className="fa-solid fa-trash"></i> Hapus Draft
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyId === detailReport.id}
                      onClick={() => setCorrectionModal({ open: true, targetReport: detailReport, notes: '' })}
                    >
                      <i className="fa-solid fa-code-branch"></i> Buat Versi Koreksi
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Modal Create / Edit Snapshot */}
      {formModal.open && (
        <ModalPortal>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setFormModal((prev) => ({ ...prev, open: false }));
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
          >
            <div
              className="dash-panel"
              style={{
                width: '100%',
                maxWidth: '620px',
                maxHeight: '88vh',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                borderRadius: '16px',
              }}
            >
              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1.15rem 1.5rem',
                  borderBottom: '1px solid #E2DCD3',
                  background: '#FFFFFF',
                }}
              >
                <h4 className="font-bold text-base" style={{ color: '#191C1D' }}>
                  {formModal.mode === 'create' ? 'Buat Snapshot Laporan CSR/ESG' : 'Edit Draft Laporan CSR/ESG'}
                </h4>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFormModal((prev) => ({ ...prev, open: false }))}
                  aria-label="Tutup modal form"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              <div
                style={{
                  flex: '1 1 auto',
                  overflowY: 'auto',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  background: '#FCFBF8',
                }}
              >
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                    Judul Snapshot / Laporan *
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formModal.title}
                    onChange={(e) => setFormModal((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Contoh: Laporan Ringkasan CSR/ESG Q2 2026"
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '0.85rem',
                  }}
                >
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                      Periode Pelaporan *
                    </label>
                    <select
                      className="form-select"
                      value={formModal.period}
                      onChange={(e) => setFormModal((prev) => ({ ...prev, period: e.target.value }))}
                    >
                      {PERIOD_OPTIONS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                      Perusahaan
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={formModal.companyName}
                      onChange={(e) => setFormModal((prev) => ({ ...prev, companyName: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                    Cakupan Program CSR * ({formModal.programIds.length} dipilih)
                  </label>
                  <div
                    style={{
                      border: '1px solid #DDD5CB',
                      borderRadius: '10px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      background: '#FFFFFF',
                    }}
                  >
                    {(programs || []).map((prog, idx) => {
                      const checked = formModal.programIds.map(String).includes(String(prog.id));
                      return (
                        <label
                          key={prog.id}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.75rem',
                            padding: '0.65rem 0.9rem',
                            borderBottom: idx === (programs || []).length - 1 ? 'none' : '1px solid #EFECE6',
                            background: checked ? '#F0FDF4' : '#FFFFFF',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProgramSelection(prog.id)}
                            style={{ marginTop: '3px', flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="font-semibold" style={{ color: '#191C1D', lineHeight: 1.35 }}>
                              {prog.title}
                            </div>
                            <div className="text-xs text-muted" style={{ marginTop: '2px' }}>
                              {prog.category} • {prog.location}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label text-xs font-bold" style={{ marginBottom: '6px', display: 'block' }}>
                    Catatan (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    value={formModal.notes}
                    onChange={(e) => setFormModal((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Catatan tambahan terkait cakupan atau asumsi snapshot..."
                  />
                </div>
              </div>

              <div
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.9rem 1.5rem',
                  borderTop: '1px solid #E2DCD3',
                  background: '#FAF7F0',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFormModal((prev) => ({ ...prev, open: false }))}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={formSubmitting}
                  onClick={() => handleFormSubmit('DRAFT')}
                >
                  Simpan sebagai Draft
                </button>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  disabled={formSubmitting}
                  onClick={() => handleFormSubmit('FINAL')}
                >
                  Finalkan Langsung
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Modal Buat Versi Koreksi */}
      {correctionModal.open && correctionModal.targetReport && (
        <ModalPortal>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <form
              onSubmit={handleCorrectionSubmit}
              className="dash-panel"
              style={{ width: '100%', maxWidth: '460px', margin: 0 }}
            >
              <div className="flex justify-between items-center mb-3" style={{ borderBottom: '1px solid #E2DCD3', paddingBottom: '0.75rem' }}>
                <h4 className="font-bold text-base">Buat Versi Koreksi</h4>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCorrectionModal({ open: false, targetReport: null, notes: '' })}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
              <p className="text-xs text-muted mb-3">
                Laporan final <strong>{correctionModal.targetReport.title}</strong> ({correctionModal.targetReport.version}) tetap dipertahankan. Sistem akan membuat versi koreksi baru berstatus <strong>DRAFT</strong> dengan data sumber terbaru.
              </p>
              <div className="form-group mb-4">
                <label className="form-label text-xs font-bold">Alasan / Catatan Koreksi *</label>
                <textarea
                  rows={3}
                  required
                  className="form-textarea"
                  value={correctionModal.notes}
                  onChange={(e) => setCorrectionModal((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Jelaskan pembaruan data atau koreksi yang dilakukan..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCorrectionModal({ open: false, targetReport: null, notes: '' })}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-green btn-sm"
                  disabled={busyId === correctionModal.targetReport.id}
                >
                  Buat Versi Koreksi
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {/* Modal Konfirmasi Hapus Draft */}
      {deleteTarget && (
        <ModalPortal>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <div className="dash-panel" style={{ width: '100%', maxWidth: '400px', margin: 0 }}>
              <h4 className="font-bold text-base mb-2">Hapus Draft Laporan?</h4>
              <p className="text-xs text-muted mb-4">
                Draft <strong>{deleteTarget.title}</strong> ({deleteTarget.version}) akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDeleteTarget(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busyId === deleteTarget.id}
                  onClick={handleConfirmDelete}
                >
                  Ya, Hapus Draft
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
