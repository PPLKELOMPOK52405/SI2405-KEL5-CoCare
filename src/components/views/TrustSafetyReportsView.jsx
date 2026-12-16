'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import { authFetch, downloadProtectedFile } from '../../utils/authApi';

const REPORT_STATUS = {
  SUBMITTED: { label: 'Terkirim', cls: 'badge-sand', icon: 'fa-paper-plane' },
  IN_REVIEW: { label: 'Dalam Peninjauan', cls: 'badge-blue', icon: 'fa-magnifying-glass' },
  NEEDS_INFO: { label: 'Perlu Informasi', cls: 'badge-warning', icon: 'fa-circle-question' },
  RESOLVED: { label: 'Selesai Ditangani', cls: 'badge-green', icon: 'fa-circle-check' },
  CLOSED: { label: 'Ditutup', cls: 'badge-outline', icon: 'fa-lock' },
  WITHDRAWN: { label: 'Ditarik Pelapor', cls: 'badge-outline', icon: 'fa-rotate-left' },
  DUPLICATE: { label: 'Duplikat/Digabung', cls: 'badge-sand', icon: 'fa-code-merge' },
};

const CASE_STATUS = {
  OPEN: 'Kasus Dibuka',
  IN_REVIEW: 'Sedang Diselidiki',
  ACTION_REQUIRED: 'Tindakan Diperlukan',
  RESOLVED: 'Terselesaikan',
  CLOSED: 'Ditutup',
  MERGED: 'Digabung',
};

const CATEGORY_OPTIONS = [
  { value: 'FRAUD', label: 'Penipuan atau indikasi fraud' },
  { value: 'MISLEADING_INFORMATION', label: 'Informasi menyesatkan' },
  { value: 'DUPLICATE_CONTENT', label: 'Konten atau proposal duplikat' },
  { value: 'HARASSMENT', label: 'Pelecehan atau perilaku tidak pantas' },
  { value: 'ACCOUNT_MISUSE', label: 'Penyalahgunaan akun atau akses' },
  { value: 'OTHER', label: 'Lainnya' },
];

const CATEGORY_LABELS = Object.fromEntries(CATEGORY_OPTIONS.map((item) => [item.value, item.label]));
const TERMINAL_REPORT_STATUSES = ['CLOSED', 'WITHDRAWN', 'DUPLICATE'];
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 25 * 1024 * 1024;

function formatDate(value) {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(parsed);
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function statusBadge(status) {
  const config = REPORT_STATUS[status] || {
    label: status || '-',
    cls: 'badge-sand',
    icon: 'fa-circle',
  };
  return (
    <span className={`badge ${config.cls} trust-status-badge`}>
      <i className={`fa-solid ${config.icon}`}></i> {config.label}
    </span>
  );
}

function Modal({ children, onClose, wide = false, labelledBy, dialogId }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, []);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  if (!mounted) return null;
  return createPortal(
    <div className="modal-backdrop open trust-modal-backdrop" role="presentation" onMouseDown={onClose}>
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

function FormError({ children }) {
  if (!children) return null;
  return (
    <p className="trust-field-error" role="alert">
      <i className="fa-solid fa-circle-exclamation"></i> {children}
    </p>
  );
}

function EmptyState({ onCreate }) {
  return (
    <div className="empty-state-editorial trust-empty-state">
      <div className="empty-state-icon">
        <i className="fa-solid fa-shield-heart"></i>
      </div>
      <h3>Belum ada laporan penyalahgunaan</h3>
      <p>
        Gunakan kanal ini apabila Anda menemukan akun atau program yang berpotensi melanggar
        kepercayaan dan keamanan platform.
      </p>
      <button type="button" className="btn btn-primary" onClick={onCreate}>
        <i className="fa-solid fa-plus"></i> Buat Laporan Pertama
      </button>
    </div>
  );
}

export default function TrustSafetyReportsView() {
  const { showToast } = useApp();
  const router = useRouter();
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [targets, setTargets] = useState([]);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [createForm, setCreateForm] = useState({
    targetType: 'PROGRAM',
    targetId: '',
    category: '',
    description: '',
  });
  const [createFiles, setCreateFiles] = useState([]);
  const [createErrors, setCreateErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedReport, setSelectedReport] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [additionOpen, setAdditionOpen] = useState(false);
  const [additionMessage, setAdditionMessage] = useState('');
  const [additionFiles, setAdditionFiles] = useState([]);
  const [additionError, setAdditionError] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());
      const payload = await authFetch(`/api/trust-safety/reports?${params.toString()}`);
      setReports(payload.data || []);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(loadReports, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [loadReports, search]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const targetType = params.get('targetType');
    const targetId = params.get('targetId');
    if (['ACCOUNT', 'PROGRAM'].includes(targetType) && targetId) {
      setCreateForm((previous) => ({ ...previous, targetType, targetId }));
      setCreateOpen(true);
      router.replace('/reports', { scroll: false });
    }
  }, [router]);

  const loadTargets = useCallback(async (type) => {
    setTargetsLoading(true);
    try {
      const payload = await authFetch(
        `/api/trust-safety/targets?type=${encodeURIComponent(type)}`,
      );
      setTargets(payload.data || []);
    } catch (error) {
      setTargets([]);
      showToast(error.message, 'fa-circle-exclamation', 'error');
    } finally {
      setTargetsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (createOpen) loadTargets(createForm.targetType);
  }, [createOpen, createForm.targetType, loadTargets]);

  const stats = useMemo(() => {
    const active = reports.filter((report) =>
      ['SUBMITTED', 'IN_REVIEW', 'NEEDS_INFO'].includes(report.status),
    ).length;
    const resolved = reports.filter((report) =>
      ['RESOLVED', 'CLOSED'].includes(report.status),
    ).length;
    return {
      total: reports.length,
      active,
      needInfo: reports.filter((report) => report.status === 'NEEDS_INFO').length,
      resolved,
    };
  }, [reports]);

  const resetCreate = () => {
    setCreateOpen(false);
    setCreateForm({ targetType: 'PROGRAM', targetId: '', category: '', description: '' });
    setCreateFiles([]);
    setCreateErrors({});
  };

  const handleTargetTypeChange = (targetType) => {
    setCreateForm((previous) => ({ ...previous, targetType, targetId: '' }));
    setCreateErrors((previous) => ({ ...previous, targetType: '', targetId: '' }));
  };

  const validateFiles = (files) => {
    if (files.length > 5) return 'Maksimal 5 berkas bukti.';
    const unsupported = files.find((file) => !ALLOWED_FILE_TYPES.includes(file.type));
    if (unsupported) return `${unsupported.name}: format berkas tidak didukung.`;
    const oversized = files.find((file) => file.size > MAX_FILE_BYTES);
    if (oversized) return `${oversized.name}: ukuran berkas melebihi 25 MB.`;
    return '';
  };

  const handleCreateFiles = (event) => {
    const files = Array.from(event.target.files || []);
    const error = validateFiles(files);
    setCreateErrors((previous) => ({ ...previous, evidence: error }));
    setCreateFiles(error ? [] : files);
  };

  const submitReport = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!createForm.targetId) errors.targetId = 'Pilih objek yang ingin dilaporkan.';
    if (!createForm.category) errors.category = 'Pilih kategori laporan.';
    if (createForm.description.trim().length < 20) {
      errors.description = 'Uraian minimal 20 karakter.';
    }
    const fileError = validateFiles(createFiles);
    if (fileError) errors.evidence = fileError;
    setCreateErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSubmitting(true);
    try {
      const body = new FormData();
      Object.entries(createForm).forEach(([key, value]) => body.append(key, value));
      createFiles.forEach((file) => body.append('evidence', file));
      const payload = await authFetch('/api/trust-safety/reports', {
        method: 'POST',
        body,
      });
      resetCreate();
      showToast(payload.message || 'Laporan berhasil dikirim.');
      await loadReports();
      await openDetail(payload.data.id);
    } catch (error) {
      setCreateErrors(error.fields || { form: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDetail = async (reportId) => {
    setSelectedReport({ id: reportId });
    setDetailLoading(true);
    setDetailError('');
    try {
      const payload = await authFetch(`/api/trust-safety/reports/${reportId}`);
      setSelectedReport(payload.data);
    } catch (error) {
      setDetailError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const submitAddition = async (event) => {
    event.preventDefault();
    const fileError = validateFiles(additionFiles);
    if (additionMessage.trim().length < 5) {
      setAdditionError('Informasi tambahan minimal 5 karakter.');
      return;
    }
    if (fileError) {
      setAdditionError(fileError);
      return;
    }
    setIsAdding(true);
    setAdditionError('');
    try {
      const body = new FormData();
      body.append('message', additionMessage);
      additionFiles.forEach((file) => body.append('evidence', file));
      const payload = await authFetch(
        `/api/trust-safety/reports/${selectedReport.id}/additions`,
        { method: 'POST', body },
      );
      setSelectedReport(payload.data);
      setAdditionOpen(false);
      setAdditionMessage('');
      setAdditionFiles([]);
      showToast(payload.message || 'Informasi tambahan berhasil disimpan.');
      await loadReports();
    } catch (error) {
      setAdditionError(error.message);
    } finally {
      setIsAdding(false);
    }
  };

  const submitWithdrawal = async (event) => {
    event.preventDefault();
    if (withdrawReason.trim().length < 10) {
      setWithdrawError('Alasan penarikan minimal 10 karakter.');
      return;
    }
    setIsWithdrawing(true);
    setWithdrawError('');
    try {
      const payload = await authFetch(
        `/api/trust-safety/reports/${selectedReport.id}/withdraw`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: withdrawReason }),
        },
      );
      setSelectedReport(payload.data);
      setWithdrawOpen(false);
      setWithdrawReason('');
      showToast(payload.message || 'Laporan berhasil ditarik.');
      await loadReports();
    } catch (error) {
      setWithdrawError(error.message);
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleDownload = async (evidence) => {
    try {
      await downloadProtectedFile(evidence.downloadUrl, evidence.originalName);
    } catch (error) {
      showToast(error.message, 'fa-circle-exclamation', 'error');
    }
  };

  const canModifySelected =
    selectedReport && !TERMINAL_REPORT_STATUSES.includes(selectedReport.status);

  return (
    <main className="view-section active trust-reports-page" id="view-reports">
      <div className="container-editorial">
        <section className="trust-hero-card app-hero">
          <div>
            <span className="badge badge-green mb-2">
              <i className="fa-solid fa-shield-heart"></i> Trust &amp; Safety
            </span>
            <h1>Pelaporan Penyalahgunaan</h1>
            <p>
              Laporkan akun atau program bermasalah. Setiap perkembangan disimpan sebagai
              riwayat transparan dan tidak dapat dihapus permanen.
            </p>
            <div className="trust-user-proof">
              <i className="fa-solid fa-lock"></i>
              Laporan hanya dapat dilihat oleh Anda dan admin platform yang berwenang.
            </div>
          </div>
          <button
            type="button"
            id="btnOpenCreateTrustReport"
            className="btn btn-primary"
            onClick={() => setCreateOpen(true)}
          >
            <i className="fa-solid fa-plus"></i> Buat Laporan
          </button>
        </section>

        <section className="trust-stats-grid" aria-label="Ringkasan laporan">
          <article className="dash-stat-card">
            <span className="dash-stat-title">Total Laporan Saya</span>
            <div className="dash-stat-value">{isLoading ? '—' : stats.total}</div>
            <span className="text-xs text-muted">Seluruh riwayat laporan</span>
          </article>
          <article className="dash-stat-card">
            <span className="dash-stat-title">Sedang Ditangani</span>
            <div className="dash-stat-value text-green">{isLoading ? '—' : stats.active}</div>
            <span className="text-xs text-muted">Terkirim dan dalam peninjauan</span>
          </article>
          <article className="dash-stat-card">
            <span className="dash-stat-title">Perlu Informasi</span>
            <div className="dash-stat-value trust-stat-warning">
              {isLoading ? '—' : stats.needInfo}
            </div>
            <span className="text-xs text-muted">Memerlukan tambahan dari Anda</span>
          </article>
          <article className="dash-stat-card">
            <span className="dash-stat-title">Selesai</span>
            <div className="dash-stat-value">{isLoading ? '—' : stats.resolved}</div>
            <span className="text-xs text-muted">Terselesaikan atau ditutup</span>
          </article>
        </section>

        <section className="dash-panel trust-list-panel">
          <div className="trust-list-header">
            <div>
              <h2>Laporan Saya</h2>
              <p>Pantau status, bukti, dan catatan penanganan terbaru.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadReports}>
              <i className="fa-solid fa-rotate"></i> Muat Ulang
            </button>
          </div>

          <div className="trust-toolbar">
            <label className="trust-search-field">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nomor atau objek laporan..."
                aria-label="Cari laporan"
              />
            </label>
            <select
              className="form-input trust-filter-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter status laporan"
            >
              <option value="">Semua status</option>
              {Object.entries(REPORT_STATUS).map(([value, config]) => (
                <option key={value} value={value}>{config.label}</option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="trust-state-box" role="status">
              <i className="fa-solid fa-circle-notch fa-spin"></i>
              <span>Memuat laporan dari server...</span>
            </div>
          ) : loadError ? (
            <div className="trust-state-box trust-state-error" role="alert">
              <i className="fa-solid fa-triangle-exclamation"></i>
              <div>
                <strong>Laporan gagal dimuat</strong>
                <p>{loadError}</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadReports}>
                Coba Lagi
              </button>
            </div>
          ) : reports.length === 0 && !search && !statusFilter ? (
            <EmptyState onCreate={() => setCreateOpen(true)} />
          ) : reports.length === 0 ? (
            <div className="trust-state-box">
              <i className="fa-solid fa-filter-circle-xmark"></i>
              <span>Tidak ada laporan yang sesuai dengan filter.</span>
            </div>
          ) : (
            <>
              <div className="trust-table-wrap">
                <table className="editorial-table trust-table">
                  <thead>
                    <tr>
                      <th>Nomor Laporan</th>
                      <th>Objek Dilaporkan</th>
                      <th>Kategori</th>
                      <th>Dibuat</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody id="trustReportsTableBody">
                    {reports.map((report) => (
                      <tr key={report.id} id={`trustReportRow_${report.id}`}>
                        <td>
                          <strong>{report.reportNumber}</strong>
                          <span className="trust-cell-meta">
                            {report.evidenceCount} bukti • {report.additionCount} tambahan
                          </span>
                        </td>
                        <td>
                          <span className="trust-target-type">
                            <i className={`fa-solid ${report.targetType === 'PROGRAM' ? 'fa-diagram-project' : 'fa-user'}`}></i>
                            {report.targetType === 'PROGRAM' ? 'Program' : 'Akun'}
                          </span>
                          <strong className="trust-target-name">{report.targetLabelSnapshot}</strong>
                        </td>
                        <td>{CATEGORY_LABELS[report.category] || report.category}</td>
                        <td>{formatDate(report.createdAt)}</td>
                        <td>{statusBadge(report.status)}</td>
                        <td>
                          <button
                            type="button"
                            id={`btnOpenTrustReport_${report.id}`}
                            className="btn btn-secondary btn-sm"
                            onClick={() => openDetail(report.id)}
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="trust-mobile-list">
                {reports.map((report) => (
                  <button
                    type="button"
                    className="trust-report-card"
                    key={report.id}
                    onClick={() => openDetail(report.id)}
                  >
                    <div className="trust-report-card-top">
                      <strong>{report.reportNumber}</strong>
                      {statusBadge(report.status)}
                    </div>
                    <h3>{report.targetLabelSnapshot}</h3>
                    <p>{CATEGORY_LABELS[report.category] || report.category}</p>
                    <span>{formatDate(report.createdAt)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {createOpen && (
        <Modal
          onClose={() => !isSubmitting && resetCreate()}
          wide
          labelledBy="create-report-title"
          dialogId="createTrustReportDialog"
        >
          <form id="createTrustReportForm" onSubmit={submitReport}>
            <header className="modal-header trust-modal-header">
              <div>
                <span className="badge badge-green">PBI-23 • Laporan Baru</span>
                <h2 id="create-report-title" className="modal-title">Laporkan Akun atau Program</h2>
                <p>Informasi awal tidak dapat dihapus setelah dikirim.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={resetCreate} disabled={isSubmitting} aria-label="Tutup">
                &times;
              </button>
            </header>
            <div className="modal-body trust-form-body">
              {createErrors.form && (
                <div className="trust-alert trust-alert-danger" role="alert">
                  <i className="fa-solid fa-circle-exclamation"></i> {createErrors.form}
                </div>
              )}

              <div className="trust-form-section">
                <div className="trust-section-heading">
                  <span>1</span>
                  <div>
                    <h3>Pilih objek laporan</h3>
                    <p>Tentukan apakah laporan berkaitan dengan akun atau program.</p>
                  </div>
                </div>
                <div className="trust-segmented">
                  {[
                    { value: 'PROGRAM', label: 'Program CSR', icon: 'fa-diagram-project' },
                    { value: 'ACCOUNT', label: 'Akun Pengguna', icon: 'fa-user-shield' },
                  ].map((option) => (
                    <button
                      type="button"
                      id={`reportTargetType${option.value}`}
                      key={option.value}
                      className={createForm.targetType === option.value ? 'active' : ''}
                      onClick={() => handleTargetTypeChange(option.value)}
                    >
                      <i className={`fa-solid ${option.icon}`}></i> {option.label}
                    </button>
                  ))}
                </div>
                <label className="form-label" htmlFor="report-target">Objek yang dilaporkan</label>
                <select
                  id="report-target"
                  className="form-input"
                  value={createForm.targetId}
                  disabled={targetsLoading}
                  onChange={(event) => {
                    setCreateForm((previous) => ({ ...previous, targetId: event.target.value }));
                    setCreateErrors((previous) => ({ ...previous, targetId: '' }));
                  }}
                >
                  <option value="">
                    {targetsLoading ? 'Memuat daftar...' : 'Pilih objek laporan'}
                  </option>
                  {targets.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.label} — {target.subtitle}
                    </option>
                  ))}
                </select>
                <FormError>{createErrors.targetId}</FormError>
              </div>

              <div className="trust-form-section">
                <div className="trust-section-heading">
                  <span>2</span>
                  <div>
                    <h3>Jelaskan masalah</h3>
                    <p>Pilih kategori dan tulis fakta yang membantu proses peninjauan.</p>
                  </div>
                </div>
                <div className="trust-form-grid">
                  <div>
                    <label className="form-label" htmlFor="report-category">Kategori</label>
                    <select
                      id="report-category"
                      className="form-input"
                      value={createForm.category}
                      onChange={(event) => {
                        setCreateForm((previous) => ({ ...previous, category: event.target.value }));
                        setCreateErrors((previous) => ({ ...previous, category: '' }));
                      }}
                    >
                      <option value="">Pilih kategori</option>
                      {CATEGORY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <FormError>{createErrors.category}</FormError>
                  </div>
                  <div className="trust-full-field">
                    <div className="trust-label-row">
                      <label className="form-label" htmlFor="report-description">Uraian kejadian</label>
                      <span>{createForm.description.length}/2000</span>
                    </div>
                    <textarea
                      id="report-description"
                      className="form-input trust-textarea"
                      rows={6}
                      maxLength={2000}
                      value={createForm.description}
                      placeholder="Jelaskan apa yang terjadi, kapan diketahui, dan alasan objek tersebut perlu ditinjau..."
                      onChange={(event) => {
                        setCreateForm((previous) => ({ ...previous, description: event.target.value }));
                        setCreateErrors((previous) => ({ ...previous, description: '' }));
                      }}
                    />
                    <FormError>{createErrors.description}</FormError>
                  </div>
                </div>
              </div>

              <div className="trust-form-section">
                <div className="trust-section-heading">
                  <span>3</span>
                  <div>
                    <h3>Lampirkan bukti opsional</h3>
                    <p>PDF/JPG/PNG/WEBP, maksimal 5 berkas dan 25 MB per berkas.</p>
                  </div>
                </div>
                <label className="trust-upload-zone">
                  <input
                    id="report-evidence"
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={handleCreateFiles}
                  />
                  <i className="fa-solid fa-cloud-arrow-up"></i>
                  <strong>Pilih berkas bukti</strong>
                  <span>Dokumen disimpan privat dan hanya dapat diakses pihak berwenang.</span>
                </label>
                {createFiles.length > 0 && (
                  <div className="trust-file-list">
                    {createFiles.map((file) => (
                      <div key={`${file.name}-${file.size}`}>
                        <i className="fa-solid fa-file-shield"></i>
                        <span><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></span>
                      </div>
                    ))}
                  </div>
                )}
                <FormError>{createErrors.evidence}</FormError>
              </div>
            </div>
            <footer className="modal-footer trust-modal-footer">
              <div className="trust-retention-note">
                <i className="fa-solid fa-circle-info"></i>
                Laporan dapat ditarik, tetapi riwayatnya tetap tersimpan untuk audit.
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-secondary" onClick={resetCreate} disabled={isSubmitting}>
                  Batal
                </button>
                <button
                  type="submit"
                  id="btnSubmitTrustReport"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <><i className="fa-solid fa-circle-notch fa-spin"></i> Mengirim...</>
                  ) : (
                    <><i className="fa-solid fa-paper-plane"></i> Kirim Laporan</>
                  )}
                </button>
              </div>
            </footer>
          </form>
        </Modal>
      )}

      {selectedReport && (
        <Modal
          onClose={() => setSelectedReport(null)}
          wide
          labelledBy="report-detail-title"
          dialogId="trustReportDetailDialog"
        >
          <header className="modal-header trust-modal-header trust-detail-header">
            <div>
              <span className="badge badge-sand">Detail Laporan</span>
              <h2 id="report-detail-title" className="modal-title">
                {selectedReport.reportNumber || 'Memuat laporan...'}
              </h2>
              {selectedReport.status && statusBadge(selectedReport.status)}
            </div>
            <button type="button" className="modal-close-btn" onClick={() => setSelectedReport(null)} aria-label="Tutup">
              &times;
            </button>
          </header>

          <div className="modal-body trust-detail-body">
            {detailLoading ? (
              <div className="trust-state-box"><i className="fa-solid fa-circle-notch fa-spin"></i> Memuat detail...</div>
            ) : detailError ? (
              <div className="trust-state-box trust-state-error" role="alert">
                <i className="fa-solid fa-triangle-exclamation"></i> {detailError}
              </div>
            ) : (
              <>
                <div className="trust-detail-grid">
                  <div className="trust-detail-main">
                    <section className="trust-detail-card">
                      <div className="trust-detail-card-title">
                        <i className="fa-solid fa-bullseye"></i>
                        <h3>Objek dan Uraian Laporan</h3>
                      </div>
                      <dl className="trust-definition-grid">
                        <div><dt>Objek</dt><dd>{selectedReport.targetLabelSnapshot}</dd></div>
                        <div><dt>Jenis</dt><dd>{selectedReport.targetType === 'PROGRAM' ? 'Program CSR' : 'Akun Pengguna'}</dd></div>
                        <div><dt>Kategori</dt><dd>{CATEGORY_LABELS[selectedReport.category] || selectedReport.category}</dd></div>
                        <div><dt>Dikirim</dt><dd>{formatDate(selectedReport.createdAt)}</dd></div>
                      </dl>
                      <div className="trust-description-box">{selectedReport.description}</div>
                      {selectedReport.withdrawalReason && (
                        <div className="trust-alert">
                          <strong>Alasan penarikan:</strong> {selectedReport.withdrawalReason}
                        </div>
                      )}
                    </section>

                    <section className="trust-detail-card">
                      <div className="trust-detail-card-title">
                        <i className="fa-solid fa-paperclip"></i>
                        <h3>Bukti Terlampir ({selectedReport.evidence?.length || 0})</h3>
                      </div>
                      {!selectedReport.evidence?.length ? (
                        <p className="trust-muted-empty">Belum ada bukti yang dilampirkan.</p>
                      ) : (
                        <div className="trust-evidence-list" id="reportEvidenceList">
                          {selectedReport.evidence.map((evidence) => (
                            <div key={evidence.id}>
                              <span className="trust-file-icon"><i className="fa-solid fa-file-shield"></i></span>
                              <span>
                                <strong>{evidence.originalName}</strong>
                                <small>{formatBytes(evidence.size)} • {formatDate(evidence.uploadedAt)}</small>
                              </span>
                              <button
                                type="button"
                                id={`btnDownloadReportEvidence_${evidence.id}`}
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleDownload(evidence)}
                              >
                                <i className="fa-solid fa-download"></i> Unduh
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="trust-detail-card">
                      <div className="trust-detail-card-title">
                        <i className="fa-solid fa-message"></i>
                        <h3>Informasi Tambahan ({selectedReport.additions?.length || 0})</h3>
                      </div>
                      {!selectedReport.additions?.length ? (
                        <p className="trust-muted-empty">Belum ada informasi tambahan.</p>
                      ) : (
                        <div className="trust-addition-list" id="reportAdditionList">
                          {selectedReport.additions.map((addition) => (
                            <article key={addition.id}>
                              <p>{addition.message}</p>
                              <span>{addition.createdBy?.name} • {formatDate(addition.createdAt)}</span>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>

                  <aside className="trust-detail-aside">
                    {selectedReport.linkedCase && (
                      <section className="trust-case-summary">
                        <span className="trust-case-icon"><i className="fa-solid fa-gavel"></i></span>
                        <small>Kasus Moderasi Terhubung</small>
                        <h3>{selectedReport.linkedCase.caseNumber}</h3>
                        <strong>{CASE_STATUS[selectedReport.linkedCase.status] || selectedReport.linkedCase.status}</strong>
                        {selectedReport.linkedCase.decision && (
                          <div>
                            <span>Keputusan</span>
                            <p>{selectedReport.linkedCase.decision}</p>
                          </div>
                        )}
                        {selectedReport.linkedCase.decisionReason && (
                          <div>
                            <span>Alasan</span>
                            <p>{selectedReport.linkedCase.decisionReason}</p>
                          </div>
                        )}
                      </section>
                    )}

                    <section className="trust-timeline-card">
                      <h3><i className="fa-solid fa-clock-rotate-left"></i> Riwayat Laporan</h3>
                      <div className="trust-timeline" id="reportHistoryTimeline">
                        {[...(selectedReport.history || [])].reverse().map((entry) => (
                          <article key={entry.id}>
                            <span className="trust-timeline-dot"></span>
                            <div>
                              <strong>{String(entry.action || '').replaceAll('_', ' ')}</strong>
                              <p>{entry.actor?.name || 'Sistem Co-Care'}</p>
                              <time>{formatDate(entry.createdAt)}</time>
                              {entry.details?.reason && <small>{entry.details.reason}</small>}
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  </aside>
                </div>
              </>
            )}
          </div>

          {!detailLoading && !detailError && (
            <footer className="modal-footer trust-modal-footer">
              <span className="trust-retention-note">
                <i className="fa-solid fa-shield-halved"></i>
                Data dan riwayat dipertahankan untuk transparansi.
              </span>
              <div className="flex gap-2 flex-wrap">
                {canModifySelected && (
                  <>
                    <button
                      type="button"
                      id="btnOpenReportAddition"
                      className="btn btn-secondary"
                      onClick={() => setAdditionOpen(true)}
                    >
                      <i className="fa-solid fa-plus"></i> Tambah Informasi
                    </button>
                    <button
                      type="button"
                      id="btnOpenWithdrawReport"
                      className="btn btn-danger"
                      onClick={() => setWithdrawOpen(true)}
                    >
                      <i className="fa-solid fa-rotate-left"></i> Tarik Laporan
                    </button>
                  </>
                )}
                <button
                  type="button"
                  id="btnCloseTrustReportDetail"
                  className="btn btn-primary"
                  onClick={() => setSelectedReport(null)}
                >
                  Tutup
                </button>
              </div>
            </footer>
          )}
        </Modal>
      )}

      {additionOpen && selectedReport && (
        <Modal
          onClose={() => !isAdding && setAdditionOpen(false)}
          labelledBy="addition-title"
          dialogId="reportAdditionDialog"
        >
          <form id="reportAdditionForm" onSubmit={submitAddition}>
            <header className="modal-header trust-modal-header">
              <div>
                <span className="badge badge-green">{selectedReport.reportNumber}</span>
                <h2 id="addition-title" className="modal-title">Tambah Informasi</h2>
                <p>Informasi baru akan ditambahkan tanpa mengubah laporan awal.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setAdditionOpen(false)} disabled={isAdding}>&times;</button>
            </header>
            <div className="modal-body trust-form-body">
              <label className="form-label" htmlFor="addition-message">Informasi tambahan</label>
              <textarea
                id="addition-message"
                className="form-input trust-textarea"
                rows={6}
                maxLength={2000}
                value={additionMessage}
                onChange={(event) => setAdditionMessage(event.target.value)}
                placeholder="Tambahkan kronologi, klarifikasi, atau informasi relevan lainnya..."
              />
              <label className="trust-upload-inline">
                <input
                  id="addition-evidence"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(event) => setAdditionFiles(Array.from(event.target.files || []))}
                />
                <i className="fa-solid fa-paperclip"></i>
                {additionFiles.length ? `${additionFiles.length} berkas dipilih` : 'Tambahkan bukti opsional'}
              </label>
              <FormError>{additionError}</FormError>
            </div>
            <footer className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setAdditionOpen(false)} disabled={isAdding}>Batal</button>
              <button
                type="submit"
                id="btnSubmitReportAddition"
                className="btn btn-primary"
                disabled={isAdding}
              >
                {isAdding ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Menyimpan...</> : 'Simpan Informasi'}
              </button>
            </footer>
          </form>
        </Modal>
      )}

      {withdrawOpen && selectedReport && (
        <Modal
          onClose={() => !isWithdrawing && setWithdrawOpen(false)}
          labelledBy="withdraw-title"
          dialogId="withdrawReportDialog"
        >
          <form id="withdrawReportForm" onSubmit={submitWithdrawal}>
            <header className="modal-header trust-modal-header trust-danger-header">
              <div>
                <span className="badge badge-sand">{selectedReport.reportNumber}</span>
                <h2 id="withdraw-title" className="modal-title">Tarik Laporan</h2>
                <p>Laporan tidak dihapus dan tetap tersedia pada riwayat audit.</p>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setWithdrawOpen(false)} disabled={isWithdrawing}>&times;</button>
            </header>
            <div className="modal-body trust-form-body">
              <div className="trust-alert trust-alert-warning">
                <i className="fa-solid fa-triangle-exclamation"></i>
                <span>Gunakan penarikan untuk laporan yang salah sasaran, tidak lagi relevan, atau terindikasi duplikat.</span>
              </div>
              <label className="form-label" htmlFor="withdraw-reason">Alasan penarikan</label>
              <textarea
                id="withdraw-reason"
                className="form-input trust-textarea"
                rows={4}
                maxLength={1000}
                value={withdrawReason}
                onChange={(event) => setWithdrawReason(event.target.value)}
                placeholder="Jelaskan alasan penarikan laporan..."
              />
              <FormError>{withdrawError}</FormError>
            </div>
            <footer className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setWithdrawOpen(false)} disabled={isWithdrawing}>Kembali</button>
              <button
                type="submit"
                id="btnConfirmWithdrawReport"
                className="btn btn-danger"
                disabled={isWithdrawing}
              >
                {isWithdrawing ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Memproses...</> : 'Konfirmasi Penarikan'}
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </main>
  );
}
