'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { authFetch, downloadProtectedFile } from '../../utils/authApi';

const REPORT_STATUS_LABELS = {
  SUBMITTED: 'Terkirim',
  IN_REVIEW: 'Dalam Peninjauan',
  NEEDS_INFO: 'Perlu Informasi',
  RESOLVED: 'Terselesaikan',
  CLOSED: 'Ditutup',
  WITHDRAWN: 'Ditarik',
  DUPLICATE: 'Duplikat',
};

const CASE_STATUS_LABELS = {
  OPEN: 'Kasus Dibuka',
  IN_REVIEW: 'Dalam Penyelidikan',
  ACTION_REQUIRED: 'Tindakan Diperlukan',
  RESOLVED: 'Terselesaikan',
  CLOSED: 'Ditutup',
  MERGED: 'Digabung',
};

const CATEGORY_LABELS = {
  FRAUD: 'Penipuan / Fraud',
  MISLEADING_INFORMATION: 'Informasi Menyesatkan',
  DUPLICATE_CONTENT: 'Konten Duplikat',
  HARASSMENT: 'Pelecehan',
  ACCOUNT_MISUSE: 'Penyalahgunaan Akun',
  OTHER: 'Lainnya',
};

const PRIORITY_LABELS = {
  LOW: 'Rendah',
  MEDIUM: 'Sedang',
  HIGH: 'Tinggi',
  URGENT: 'Mendesak',
};

const ACTION_OPTIONS = [
  { value: 'INVESTIGATION', label: 'Penyelidikan lanjutan' },
  { value: 'WARNING', label: 'Peringatan resmi' },
  { value: 'CONTENT_RESTRICTION', label: 'Pembatasan konten/program' },
  { value: 'ACCOUNT_RESTRICTION', label: 'Pembatasan akun' },
  { value: 'NO_ACTION', label: 'Tidak ada pelanggaran/tindakan' },
  { value: 'OTHER', label: 'Tindakan lainnya' },
];

const CASE_STATUS_OPTIONS = [
  'OPEN',
  'IN_REVIEW',
  'ACTION_REQUIRED',
  'RESOLVED',
  'CLOSED',
];

const CASE_TRANSITIONS = {
  OPEN: ['OPEN', 'IN_REVIEW', 'CLOSED'],
  IN_REVIEW: ['IN_REVIEW', 'ACTION_REQUIRED', 'RESOLVED', 'CLOSED'],
  ACTION_REQUIRED: ['ACTION_REQUIRED', 'IN_REVIEW', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['RESOLVED', 'CLOSED', 'IN_REVIEW'],
  CLOSED: ['CLOSED', 'IN_REVIEW'],
  MERGED: ['MERGED'],
};

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

function formatBytes(value) {
  if (!value) return '0 KB';
  return value >= 1024 * 1024
    ? `${(value / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(value / 1024))} KB`;
}

function reportStatusBadge(status) {
  const cls = ['RESOLVED', 'CLOSED'].includes(status)
    ? 'badge-green'
    : ['WITHDRAWN', 'DUPLICATE'].includes(status)
      ? 'badge-outline'
      : status === 'NEEDS_INFO'
        ? 'badge-warning'
        : 'badge-sand';
  return <span className={`badge ${cls}`}>{REPORT_STATUS_LABELS[status] || status}</span>;
}

function caseStatusBadge(status) {
  const cls = status === 'CLOSED'
    ? 'badge-green'
    : status === 'MERGED'
      ? 'badge-outline'
      : status === 'ACTION_REQUIRED'
        ? 'badge-warning'
        : 'badge-sand';
  return <span className={`badge ${cls}`}>{CASE_STATUS_LABELS[status] || status}</span>;
}

function priorityBadge(priority) {
  const cls = priority === 'URGENT'
    ? 'badge-danger'
    : priority === 'HIGH'
      ? 'badge-warning'
      : priority === 'LOW'
        ? 'badge-outline'
        : 'badge-sand';
  return <span className={`badge ${cls}`}>{PRIORITY_LABELS[priority] || priority}</span>;
}

function AdminModal({ children, onClose, wide = false, labelledBy, dialogId }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, []);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!mounted) return null;
  return createPortal(
    <div className="modal-backdrop open trust-modal-backdrop" onMouseDown={onClose}>
      <section
        id={dialogId}
        className={`modal-dialog trust-modal-dialog ${wide ? 'trust-modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </section>
    </div>,
    document.body,
  );
}

function StateBox({ error, loading, onRetry }) {
  if (loading) {
    return (
      <div className="trust-state-box">
        <i className="fa-solid fa-circle-notch fa-spin"></i> Memuat data moderasi...
      </div>
    );
  }
  if (error) {
    return (
      <div className="trust-state-box trust-state-error" role="alert">
        <i className="fa-solid fa-triangle-exclamation"></i>
        <div><strong>Data gagal dimuat</strong><p>{error}</p></div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Coba Lagi</button>
      </div>
    );
  }
  return null;
}

export default function ModerationPanel({ onStatsChange }) {
  const { showToast } = useApp();
  const [reports, setReports] = useState([]);
  const [cases, setCases] = useState([]);
  const [activeView, setActiveView] = useState('reports');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [createCaseOpen, setCreateCaseOpen] = useState(false);
  const [casePriority, setCasePriority] = useState('MEDIUM');
  const [caseInitialNote, setCaseInitialNote] = useState('');
  const [creatingCase, setCreatingCase] = useState(false);
  const [createCaseError, setCreateCaseError] = useState('');

  const [actionOpen, setActionOpen] = useState(false);
  const [actionForm, setActionForm] = useState({
    actionType: 'INVESTIGATION',
    nextStatus: 'IN_REVIEW',
    note: '',
    visibility: 'REPORTER',
    decision: '',
  });
  const [actionError, setActionError] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeReason, setMergeReason] = useState('');
  const [mergeError, setMergeError] = useState('');
  const [merging, setMerging] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [reportPayload, casePayload] = await Promise.all([
        authFetch('/api/trust-safety/reports?limit=100'),
        authFetch('/api/admin/moderation-cases?limit=100'),
      ]);
      const nextReports = reportPayload.data || [];
      const nextCases = casePayload.data || [];
      setReports(nextReports);
      setCases(nextCases);
      onStatsChange?.({
        reports: nextReports.length,
        unassigned: nextReports.filter(
          (report) =>
            !report.moderationCaseId &&
            !['CLOSED', 'WITHDRAWN', 'DUPLICATE'].includes(report.status),
        ).length,
        activeCases: nextCases.filter((item) => !['CLOSED', 'MERGED'].includes(item.status)).length,
      });
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [onStatsChange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredReports = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return reports.filter((report) => {
      if (statusFilter && report.status !== statusFilter) return false;
      return (
        !needle ||
        [
          report.reportNumber,
          report.targetLabelSnapshot,
          report.reporterSnapshot?.name,
          report.reporterSnapshot?.organization,
        ].some((value) => String(value || '').toLowerCase().includes(needle))
      );
    });
  }, [reports, search, statusFilter]);

  const visibleCases = useMemo(() => {
    const archive = activeView === 'archive';
    const needle = search.trim().toLowerCase();
    return cases.filter((item) => {
      const isArchive = ['CLOSED', 'MERGED'].includes(item.status);
      if (archive !== isArchive) return false;
      if (statusFilter && item.status !== statusFilter) return false;
      return (
        !needle ||
        [
          item.caseNumber,
          item.primaryReport?.reportNumber,
          item.primaryReport?.targetLabelSnapshot,
          item.primaryReport?.reporterSnapshot?.name,
        ].some((value) => String(value || '').toLowerCase().includes(needle))
      );
    });
  }, [activeView, cases, search, statusFilter]);

  const openReportDetail = async (id) => {
    setSelectedCase(null);
    setSelectedReport({ id });
    setDetailLoading(true);
    setDetailError('');
    try {
      const payload = await authFetch(`/api/trust-safety/reports/${id}`);
      setSelectedReport(payload.data);
    } catch (error) {
      setDetailError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const openCaseDetail = async (id) => {
    setSelectedReport(null);
    setSelectedCase({ id });
    setDetailLoading(true);
    setDetailError('');
    try {
      const payload = await authFetch(`/api/admin/moderation-cases/${id}`);
      setSelectedCase(payload.data);
    } catch (error) {
      setDetailError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const submitCreateCase = async (event) => {
    event.preventDefault();
    setCreatingCase(true);
    setCreateCaseError('');
    try {
      const payload = await authFetch('/api/admin/moderation-cases', {
        method: 'POST',
        body: JSON.stringify({
          reportId: selectedReport.id,
          priority: casePriority,
          initialNote: caseInitialNote,
        }),
      });
      setCreateCaseOpen(false);
      setSelectedReport(null);
      setCaseInitialNote('');
      showToast(payload.message || 'Kasus moderasi berhasil dibuat.');
      await loadData();
      setActiveView('cases');
      await openCaseDetail(payload.data.id);
    } catch (error) {
      setCreateCaseError(error.message);
    } finally {
      setCreatingCase(false);
    }
  };

  const openActionDialog = () => {
    setActionForm({
      actionType: 'INVESTIGATION',
      nextStatus: selectedCase.status === 'OPEN' ? 'IN_REVIEW' : selectedCase.status,
      note: '',
      visibility: 'REPORTER',
      decision: '',
    });
    setActionError('');
    setActionOpen(true);
  };

  const submitAction = async (event) => {
    event.preventDefault();
    if (actionForm.note.trim().length < 10) {
      setActionError('Catatan tindak lanjut minimal 10 karakter.');
      return;
    }
    setSavingAction(true);
    setActionError('');
    try {
      const payload = await authFetch(
        `/api/admin/moderation-cases/${selectedCase.id}/follow-ups`,
        { method: 'POST', body: JSON.stringify(actionForm) },
      );
      setSelectedCase(payload.data);
      setActionOpen(false);
      showToast(payload.message || 'Tindak lanjut berhasil disimpan.');
      await loadData();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setSavingAction(false);
    }
  };

  const submitMerge = async (event) => {
    event.preventDefault();
    if (!mergeTargetId) {
      setMergeError('Pilih kasus tujuan.');
      return;
    }
    if (mergeReason.trim().length < 10) {
      setMergeError('Alasan penggabungan minimal 10 karakter.');
      return;
    }
    setMerging(true);
    setMergeError('');
    try {
      const payload = await authFetch(
        `/api/admin/moderation-cases/${selectedCase.id}/merge`,
        {
          method: 'POST',
          body: JSON.stringify({ targetCaseId: mergeTargetId, reason: mergeReason }),
        },
      );
      setSelectedCase(payload.data.source);
      setMergeOpen(false);
      setMergeTargetId('');
      setMergeReason('');
      showToast(payload.message || 'Kasus berhasil digabung.');
      await loadData();
    } catch (error) {
      setMergeError(error.message);
    } finally {
      setMerging(false);
    }
  };

  const downloadEvidence = async (evidence) => {
    try {
      await downloadProtectedFile(evidence.downloadUrl, evidence.originalName);
    } catch (error) {
      showToast(error.message, 'fa-circle-exclamation', 'error');
    }
  };

  const canCreateCase =
    selectedReport &&
    !selectedReport.moderationCaseId &&
    !['CLOSED', 'WITHDRAWN', 'DUPLICATE'].includes(selectedReport.status);

  const mergeTargets = cases.filter(
    (item) =>
      String(item.id) !== String(selectedCase?.id) &&
      !['CLOSED', 'MERGED'].includes(item.status),
  );

  return (
    <div className="moderation-panel" id="moderationPanel">
      <div className="moderation-heading">
        <div>
          <span className="badge badge-sand">
            <i className="fa-solid fa-scale-balanced"></i> PBI-23 & PBI-24
          </span>
          <h2>Laporan Penyalahgunaan & Kasus Moderasi</h2>
          <p>Kelola laporan, bukti, tindak lanjut, keputusan, dan jejak audit dalam satu alur.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
          <i className="fa-solid fa-rotate"></i> Sinkronkan
        </button>
      </div>

      <div className="moderation-summary-grid">
        <article>
          <span><i className="fa-solid fa-inbox"></i></span>
          <div><strong>{loading ? '—' : reports.length}</strong><small>Total laporan</small></div>
        </article>
        <article>
          <span><i className="fa-solid fa-bell"></i></span>
          <div>
            <strong>
              {loading
                ? '—'
                : reports.filter(
                    (report) =>
                      !report.moderationCaseId &&
                      !['CLOSED', 'WITHDRAWN', 'DUPLICATE'].includes(report.status),
                  ).length}
            </strong>
            <small>Belum dibuat kasus</small>
          </div>
        </article>
        <article>
          <span><i className="fa-solid fa-gavel"></i></span>
          <div>
            <strong>{loading ? '—' : cases.filter((item) => !['CLOSED', 'MERGED'].includes(item.status)).length}</strong>
            <small>Kasus aktif</small>
          </div>
        </article>
        <article>
          <span><i className="fa-solid fa-box-archive"></i></span>
          <div>
            <strong>{loading ? '—' : cases.filter((item) => ['CLOSED', 'MERGED'].includes(item.status)).length}</strong>
            <small>Ditutup/digabung</small>
          </div>
        </article>
      </div>

      <div className="moderation-subnav" role="tablist" aria-label="Navigasi moderasi">
        <button
          type="button"
          id="moderationReportsTab"
          className={activeView === 'reports' ? 'active' : ''}
          onClick={() => { setActiveView('reports'); setStatusFilter(''); }}
        >
          <i className="fa-solid fa-inbox"></i> Laporan Masuk
          <span>{reports.length}</span>
        </button>
        <button
          type="button"
          id="moderationCasesTab"
          className={activeView === 'cases' ? 'active' : ''}
          onClick={() => { setActiveView('cases'); setStatusFilter(''); }}
        >
          <i className="fa-solid fa-scale-balanced"></i> Kasus Aktif
          <span>{cases.filter((item) => !['CLOSED', 'MERGED'].includes(item.status)).length}</span>
        </button>
        <button
          type="button"
          id="moderationArchiveTab"
          className={activeView === 'archive' ? 'active' : ''}
          onClick={() => { setActiveView('archive'); setStatusFilter(''); }}
        >
          <i className="fa-solid fa-box-archive"></i> Arsip
          <span>{cases.filter((item) => ['CLOSED', 'MERGED'].includes(item.status)).length}</span>
        </button>
      </div>

      <div className="moderation-toolbar">
        <label className="trust-search-field">
          <i className="fa-solid fa-magnifying-glass"></i>
          <input
            id="moderationSearchInput"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nomor, pelapor, atau objek..."
          />
        </label>
        <select
          id="moderationStatusFilter"
          className="form-input trust-filter-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">Semua status</option>
          {activeView === 'reports'
            ? Object.entries(REPORT_STATUS_LABELS).map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))
            : Object.entries(CASE_STATUS_LABELS).map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
        </select>
      </div>

      <StateBox loading={loading} error={loadError} onRetry={loadData} />

      {!loading && !loadError && activeView === 'reports' && (
        filteredReports.length === 0 ? (
          <div className="trust-state-box">
            <i className="fa-solid fa-inbox"></i> Tidak ada laporan pada filter ini.
          </div>
        ) : (
          <div className="trust-table-wrap">
            <table className="editorial-table moderation-table">
              <thead>
                <tr>
                  <th>Laporan</th>
                  <th>Pelapor</th>
                  <th>Objek & Kategori</th>
                  <th>Status</th>
                  <th>Kasus</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="moderationReportsTableBody">
                {filteredReports.map((report) => (
                  <tr key={report.id} id={`moderationReportRow_${report.id}`}>
                    <td>
                      <strong>{report.reportNumber}</strong>
                      <span className="trust-cell-meta">{formatDate(report.createdAt)}</span>
                    </td>
                    <td>
                      <strong>{report.reporterSnapshot?.name}</strong>
                      <span className="trust-cell-meta">{report.reporterSnapshot?.organization}</span>
                    </td>
                    <td>
                      <strong>{report.targetLabelSnapshot}</strong>
                      <span className="trust-cell-meta">{CATEGORY_LABELS[report.category] || report.category}</span>
                    </td>
                    <td>{reportStatusBadge(report.status)}</td>
                    <td>
                      {report.moderationCaseId ? (
                        <span className="badge badge-green">#{report.moderationCaseId} Terhubung</span>
                      ) : (
                        <span className="badge badge-warning">Belum ada kasus</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        id={`btnReviewModerationReport_${report.id}`}
                        className="btn btn-secondary btn-sm"
                        onClick={() => openReportDetail(report.id)}
                      >
                        Tinjau
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {!loading && !loadError && activeView !== 'reports' && (
        visibleCases.length === 0 ? (
          <div className="trust-state-box">
            <i className="fa-solid fa-scale-balanced"></i>
            {activeView === 'archive' ? 'Belum ada kasus yang diarsipkan.' : 'Belum ada kasus aktif.'}
          </div>
        ) : (
          <div className="trust-table-wrap">
            <table className="editorial-table moderation-table">
              <thead>
                <tr>
                  <th>Nomor Kasus</th>
                  <th>Laporan Utama</th>
                  <th>Objek</th>
                  <th>Prioritas</th>
                  <th>Status</th>
                  <th>Diperbarui</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="moderationCasesTableBody">
                {visibleCases.map((item) => (
                  <tr key={item.id} id={`moderationCaseRow_${item.id}`}>
                    <td>
                      <strong>{item.caseNumber}</strong>
                      <span className="trust-cell-meta">{item.reportCount} laporan terkait</span>
                    </td>
                    <td>{item.primaryReport?.reportNumber || '-'}</td>
                    <td><strong>{item.primaryReport?.targetLabelSnapshot || '-'}</strong></td>
                    <td>{priorityBadge(item.priority)}</td>
                    <td>{caseStatusBadge(item.status)}</td>
                    <td>{formatDate(item.updatedAt)}</td>
                    <td>
                      <button
                        type="button"
                        id={`btnOpenModerationCase_${item.id}`}
                        className="btn btn-primary btn-sm"
                        onClick={() => openCaseDetail(item.id)}
                      >
                        Buka Kasus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {selectedReport && (
        <AdminModal
          onClose={() => setSelectedReport(null)}
          wide
          labelledBy="admin-report-title"
          dialogId="adminReportDetailDialog"
        >
          <header className="modal-header trust-modal-header">
            <div>
              <span className="badge badge-sand">Laporan Masuk</span>
              <h2 className="modal-title" id="admin-report-title">{selectedReport.reportNumber || 'Memuat...'}</h2>
              {selectedReport.status && reportStatusBadge(selectedReport.status)}
            </div>
            <button type="button" className="modal-close-btn" onClick={() => setSelectedReport(null)}>&times;</button>
          </header>
          <div className="modal-body trust-form-body">
            {detailLoading ? (
              <StateBox loading />
            ) : detailError ? (
              <StateBox error={detailError} onRetry={() => openReportDetail(selectedReport.id)} />
            ) : (
              <div className="moderation-report-detail">
                <div className="trust-detail-card">
                  <div className="trust-detail-card-title">
                    <i className="fa-solid fa-user"></i><h3>Pelapor</h3>
                  </div>
                  <dl className="trust-definition-grid">
                    <div><dt>Nama</dt><dd>{selectedReport.reporterSnapshot?.name}</dd></div>
                    <div><dt>Role</dt><dd>{selectedReport.reporterSnapshot?.role}</dd></div>
                    <div><dt>Organisasi</dt><dd>{selectedReport.reporterSnapshot?.organization}</dd></div>
                    <div><dt>Dikirim</dt><dd>{formatDate(selectedReport.createdAt)}</dd></div>
                  </dl>
                </div>
                <div className="trust-detail-card">
                  <div className="trust-detail-card-title">
                    <i className="fa-solid fa-bullseye"></i><h3>Objek dan Uraian</h3>
                  </div>
                  <strong>{selectedReport.targetLabelSnapshot}</strong>
                  <span className="trust-cell-meta">{CATEGORY_LABELS[selectedReport.category] || selectedReport.category}</span>
                  <div className="trust-description-box">{selectedReport.description}</div>
                </div>
                <div className="trust-detail-card">
                  <div className="trust-detail-card-title">
                    <i className="fa-solid fa-file-shield"></i>
                    <h3>Bukti ({selectedReport.evidence?.length || 0})</h3>
                  </div>
                  {!selectedReport.evidence?.length ? (
                    <p className="trust-muted-empty">Pelapor tidak melampirkan bukti awal.</p>
                  ) : (
                    <div className="trust-evidence-list">
                      {selectedReport.evidence.map((evidence) => (
                        <div key={evidence.id}>
                          <span className="trust-file-icon"><i className="fa-solid fa-file-shield"></i></span>
                          <span>
                            <strong>{evidence.originalName}</strong>
                            <small>{formatBytes(evidence.size)} • {formatDate(evidence.uploadedAt)}</small>
                          </span>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadEvidence(evidence)}>
                            Unduh
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="trust-detail-card">
                  <div className="trust-detail-card-title">
                    <i className="fa-solid fa-clock-rotate-left"></i>
                    <h3>Riwayat ({selectedReport.history?.length || 0})</h3>
                  </div>
                  <div className="moderation-history-list">
                    {[...(selectedReport.history || [])].reverse().map((entry) => (
                      <article key={entry.id}>
                        <span><i className="fa-solid fa-circle"></i></span>
                        <div>
                          <strong>{String(entry.action).replaceAll('_', ' ')}</strong>
                          <p>{entry.actor?.name || 'Sistem'} • {formatDate(entry.createdAt)}</p>
                          {entry.details?.reason && <small>{entry.details.reason}</small>}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          {!detailLoading && !detailError && (
            <footer className="modal-footer trust-modal-footer">
              <span className="trust-retention-note">
                <i className="fa-solid fa-shield-halved"></i> Laporan tidak dapat dihapus permanen.
              </span>
              <div className="flex gap-2">
                {selectedReport.moderationCaseId && (
                  <button
                    type="button"
                    id="btnOpenLinkedModerationCase"
                    className="btn btn-secondary"
                    onClick={() => openCaseDetail(selectedReport.moderationCaseId)}
                  >
                    <i className="fa-solid fa-gavel"></i> Buka Kasus
                  </button>
                )}
                {canCreateCase && (
                  <button
                    type="button"
                    id="btnOpenCreateModerationCase"
                    className="btn btn-primary"
                    onClick={() => setCreateCaseOpen(true)}
                  >
                    <i className="fa-solid fa-plus"></i> Buat Kasus Moderasi
                  </button>
                )}
              </div>
            </footer>
          )}
        </AdminModal>
      )}

      {selectedCase && (
        <AdminModal
          onClose={() => setSelectedCase(null)}
          wide
          labelledBy="admin-case-title"
          dialogId="adminCaseDetailDialog"
        >
          <header className="modal-header trust-modal-header moderation-case-header">
            <div>
              <span className="badge badge-sand">Kasus Moderasi</span>
              <h2 className="modal-title" id="admin-case-title">{selectedCase.caseNumber || 'Memuat...'}</h2>
              <div className="flex gap-2 flex-wrap">
                {selectedCase.status && caseStatusBadge(selectedCase.status)}
                {selectedCase.priority && priorityBadge(selectedCase.priority)}
              </div>
            </div>
            <button type="button" className="modal-close-btn" onClick={() => setSelectedCase(null)}>&times;</button>
          </header>
          <div className="modal-body trust-detail-body">
            {detailLoading ? (
              <StateBox loading />
            ) : detailError ? (
              <StateBox error={detailError} onRetry={() => openCaseDetail(selectedCase.id)} />
            ) : (
              <div className="moderation-case-detail-grid">
                <main>
                  <section className="trust-detail-card">
                    <div className="trust-detail-card-title">
                      <i className="fa-solid fa-file-circle-exclamation"></i>
                      <h3>Laporan Terkait ({selectedCase.reports?.length || 0})</h3>
                    </div>
                    <div className="moderation-linked-reports">
                      {(selectedCase.reports || []).map((report) => (
                        <article key={report.id}>
                          <div>
                            <strong>{report.reportNumber}</strong>
                            {reportStatusBadge(report.status)}
                          </div>
                          <h4>{report.targetLabelSnapshot}</h4>
                          <p>{report.description}</p>
                          <span>{report.reporterSnapshot?.name} • {formatDate(report.createdAt)}</span>
                          {report.evidence?.length > 0 && (
                            <div className="moderation-inline-evidence">
                              {report.evidence.map((evidence) => (
                                <button type="button" key={evidence.id} onClick={() => downloadEvidence(evidence)}>
                                  <i className="fa-solid fa-paperclip"></i>
                                  {evidence.originalName}
                                </button>
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="trust-detail-card">
                    <div className="trust-detail-card-title">
                      <i className="fa-solid fa-list-check"></i>
                      <h3>Tindak Lanjut ({selectedCase.followUps?.length || 0})</h3>
                    </div>
                    {!selectedCase.followUps?.length ? (
                      <p className="trust-muted-empty">Belum ada tindak lanjut yang dicatat.</p>
                    ) : (
                      <div className="moderation-followups" id="moderationFollowUpList">
                        {[...selectedCase.followUps].reverse().map((followUp) => (
                          <article key={followUp.id}>
                            <div>
                              <span className="badge badge-green">{followUp.actionType.replaceAll('_', ' ')}</span>
                              <span className="badge badge-outline">
                                {followUp.visibility === 'INTERNAL' ? 'Internal Admin' : 'Terlihat Pelapor'}
                              </span>
                            </div>
                            <p>{followUp.note}</p>
                            {followUp.decision && <strong>Keputusan: {followUp.decision}</strong>}
                            <small>{followUp.actor?.name} • {formatDate(followUp.createdAt)}</small>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>

                  {(selectedCase.decision || selectedCase.decisionReason) && (
                    <section className="trust-detail-card moderation-decision-card">
                      <div className="trust-detail-card-title">
                        <i className="fa-solid fa-stamp"></i><h3>Keputusan Kasus</h3>
                      </div>
                      {selectedCase.decision && <p><strong>{selectedCase.decision}</strong></p>}
                      {selectedCase.decisionReason && <p>{selectedCase.decisionReason}</p>}
                    </section>
                  )}
                </main>

                <aside>
                  <section className="trust-timeline-card">
                    <h3><i className="fa-solid fa-clock-rotate-left"></i> Riwayat Kasus</h3>
                    <div className="trust-timeline" id="moderationCaseHistory">
                      {[...(selectedCase.history || [])].reverse().map((entry) => (
                        <article key={entry.id}>
                          <span className="trust-timeline-dot"></span>
                          <div>
                            <strong>{String(entry.action).replaceAll('_', ' ')}</strong>
                            <p>{entry.actor?.name || 'Sistem Co-Care'}</p>
                            <time>{formatDate(entry.createdAt)}</time>
                            {entry.details?.reason && <small>{entry.details.reason}</small>}
                            {entry.details?.note && <small>{entry.details.note}</small>}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                  {selectedCase.mergedIntoCaseId && (
                    <section className="trust-alert">
                      <strong>Kasus digabung</strong>
                      <p>Kasus canonical: #{selectedCase.mergedIntoCaseId}</p>
                    </section>
                  )}
                </aside>
              </div>
            )}
          </div>
          {!detailLoading && !detailError && (
            <footer className="modal-footer trust-modal-footer">
              <span className="trust-retention-note">
                <i className="fa-solid fa-user-clock"></i>
                Pelaku dan waktu setiap perubahan dicatat otomatis.
              </span>
              <div className="flex gap-2 flex-wrap">
                {!['CLOSED', 'MERGED'].includes(selectedCase.status) && mergeTargets.length > 0 && (
                  <button
                    type="button"
                    id="btnOpenMergeModerationCase"
                    className="btn btn-secondary"
                    onClick={() => setMergeOpen(true)}
                  >
                    <i className="fa-solid fa-code-merge"></i> Gabungkan
                  </button>
                )}
                {selectedCase.status !== 'MERGED' && (
                  <button
                    type="button"
                    id="btnOpenModerationFollowUp"
                    className="btn btn-primary"
                    onClick={openActionDialog}
                  >
                    <i className="fa-solid fa-plus"></i> Tambah Tindak Lanjut
                  </button>
                )}
              </div>
            </footer>
          )}
        </AdminModal>
      )}

      {createCaseOpen && selectedReport && (
        <AdminModal
          onClose={() => !creatingCase && setCreateCaseOpen(false)}
          labelledBy="create-case-title"
          dialogId="createModerationCaseDialog"
        >
          <form id="createModerationCaseForm" onSubmit={submitCreateCase}>
            <header className="modal-header trust-modal-header">
              <div>
                <span className="badge badge-green">{selectedReport.reportNumber}</span>
                <h2 className="modal-title" id="create-case-title">Buat Kasus Moderasi</h2>
                <p>Kasus dibuat langsung dari laporan dan seluruh bukti tetap terhubung.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setCreateCaseOpen(false)} disabled={creatingCase}>&times;</button>
            </header>
            <div className="modal-body trust-form-body">
              <div className="trust-alert">
                <strong>{selectedReport.targetLabelSnapshot}</strong>
                <span>{CATEGORY_LABELS[selectedReport.category] || selectedReport.category}</span>
              </div>
              <label className="form-label" htmlFor="case-priority">Prioritas kasus</label>
              <select id="case-priority" className="form-input" value={casePriority} onChange={(event) => setCasePriority(event.target.value)}>
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <label className="form-label" htmlFor="case-note">Catatan awal internal (opsional)</label>
              <textarea
                id="case-note"
                className="form-input trust-textarea"
                rows={4}
                maxLength={2000}
                value={caseInitialNote}
                onChange={(event) => setCaseInitialNote(event.target.value)}
                placeholder="Contoh: Periksa metadata bukti dan hubungi pihak terlapor..."
              />
              <p className="text-xs text-muted">
                Catatan ini hanya terlihat oleh admin dan tidak dikirim kepada pelapor.
              </p>
              {createCaseError && <p className="trust-field-error">{createCaseError}</p>}
            </div>
            <footer className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setCreateCaseOpen(false)} disabled={creatingCase}>Batal</button>
              <button
                type="submit"
                id="btnSubmitCreateModerationCase"
                className="btn btn-primary"
                disabled={creatingCase}
              >
                {creatingCase ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Membuat...</> : 'Buat Kasus'}
              </button>
            </footer>
          </form>
        </AdminModal>
      )}

      {actionOpen && selectedCase && (
        <AdminModal
          onClose={() => !savingAction && setActionOpen(false)}
          labelledBy="case-action-title"
          dialogId="moderationFollowUpDialog"
        >
          <form id="moderationFollowUpForm" onSubmit={submitAction}>
            <header className="modal-header trust-modal-header">
              <div>
                <span className="badge badge-green">{selectedCase.caseNumber}</span>
                <h2 className="modal-title" id="case-action-title">Catat Tindak Lanjut</h2>
                <p>Status, tindakan, alasan, pelaku, dan waktu akan disimpan bersama.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setActionOpen(false)} disabled={savingAction}>&times;</button>
            </header>
            <div className="modal-body trust-form-body">
              <div className="trust-form-grid">
                <div>
                  <label className="form-label" htmlFor="action-type">Jenis tindakan</label>
                  <select
                    id="action-type"
                    className="form-input"
                    value={actionForm.actionType}
                    onChange={(event) => setActionForm((previous) => ({ ...previous, actionType: event.target.value }))}
                  >
                    {ACTION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label" htmlFor="next-status">Status berikutnya</label>
                  <select
                    id="next-status"
                    className="form-input"
                    value={actionForm.nextStatus}
                    onChange={(event) => setActionForm((previous) => ({ ...previous, nextStatus: event.target.value }))}
                  >
                    {CASE_STATUS_OPTIONS.filter((status) =>
                      (CASE_TRANSITIONS[selectedCase.status] || []).includes(status),
                    ).map((status) => (
                      <option key={status} value={status}>{CASE_STATUS_LABELS[status]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label" htmlFor="action-visibility">Visibilitas catatan</label>
                  <select
                    id="action-visibility"
                    className="form-input"
                    value={actionForm.visibility}
                    onChange={(event) => setActionForm((previous) => ({ ...previous, visibility: event.target.value }))}
                  >
                    <option value="REPORTER">Terlihat oleh pelapor</option>
                    <option value="INTERNAL">Internal admin</option>
                  </select>
                </div>
                <div className="trust-full-field">
                  <label className="form-label" htmlFor="action-note">Catatan/alasan tindak lanjut</label>
                  <textarea
                    id="action-note"
                    className="form-input trust-textarea"
                    rows={5}
                    maxLength={2000}
                    value={actionForm.note}
                    onChange={(event) => setActionForm((previous) => ({ ...previous, note: event.target.value }))}
                    placeholder="Jelaskan pemeriksaan, temuan, alasan perubahan status, atau dasar keputusan..."
                  />
                </div>
                <div className="trust-full-field">
                  <label className="form-label" htmlFor="action-decision">Keputusan (opsional)</label>
                  <input
                    id="action-decision"
                    className="form-input"
                    value={actionForm.decision}
                    onChange={(event) => setActionForm((previous) => ({ ...previous, decision: event.target.value }))}
                    placeholder="Contoh: Peringatan resmi diterbitkan"
                  />
                </div>
              </div>
              {actionError && <p className="trust-field-error">{actionError}</p>}
            </div>
            <footer className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setActionOpen(false)} disabled={savingAction}>Batal</button>
              <button
                type="submit"
                id="btnSubmitModerationFollowUp"
                className="btn btn-primary"
                disabled={savingAction}
              >
                {savingAction ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Menyimpan...</> : 'Simpan Tindak Lanjut'}
              </button>
            </footer>
          </form>
        </AdminModal>
      )}

      {mergeOpen && selectedCase && (
        <AdminModal
          onClose={() => !merging && setMergeOpen(false)}
          labelledBy="merge-case-title"
          dialogId="mergeModerationCaseDialog"
        >
          <form id="mergeModerationCaseForm" onSubmit={submitMerge}>
            <header className="modal-header trust-modal-header trust-danger-header">
              <div>
                <span className="badge badge-sand">{selectedCase.caseNumber}</span>
                <h2 className="modal-title" id="merge-case-title">Gabungkan Kasus Duplikat</h2>
                <p>Kasus sumber tidak dihapus dan tetap dapat ditelusuri setelah digabung.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setMergeOpen(false)} disabled={merging}>&times;</button>
            </header>
            <div className="modal-body trust-form-body">
              <div className="trust-alert trust-alert-warning">
                <i className="fa-solid fa-code-merge"></i>
                <span>Semua laporan kasus ini akan dikaitkan ke kasus canonical yang dipilih.</span>
              </div>
              <label className="form-label" htmlFor="merge-target">Kasus tujuan/canonical</label>
              <select id="merge-target" className="form-input" value={mergeTargetId} onChange={(event) => setMergeTargetId(event.target.value)}>
                <option value="">Pilih kasus tujuan</option>
                {mergeTargets.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.caseNumber} — {item.primaryReport?.targetLabelSnapshot || 'Tanpa objek'}
                  </option>
                ))}
              </select>
              <label className="form-label" htmlFor="merge-reason">Alasan penggabungan</label>
              <textarea
                id="merge-reason"
                className="form-input trust-textarea"
                rows={4}
                maxLength={1000}
                value={mergeReason}
                onChange={(event) => setMergeReason(event.target.value)}
                placeholder="Jelaskan kesamaan objek, bukti, atau kejadian yang membuat kasus dinilai duplikat..."
              />
              {mergeError && <p className="trust-field-error">{mergeError}</p>}
            </div>
            <footer className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setMergeOpen(false)} disabled={merging}>Kembali</button>
              <button
                type="submit"
                id="btnSubmitMergeModerationCase"
                className="btn btn-danger"
                disabled={merging}
              >
                {merging ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Menggabungkan...</> : 'Gabungkan Kasus'}
              </button>
            </footer>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
