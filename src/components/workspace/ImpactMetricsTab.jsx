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

const SDG_OPTIONS = [
  'SDG 1 - Tanpa Kemiskinan',
  'SDG 2 - Tanpa Kelaparan',
  'SDG 3 - Kehidupan Sehat dan Sejahtera',
  'SDG 4 - Pendidikan Berkualitas',
  'SDG 5 - Kesetaraan Gender',
  'SDG 6 - Air Bersih dan Sanitasi Layak',
  'SDG 7 - Energi Bersih dan Terjangkau',
  'SDG 8 - Pekerjaan Layak dan Pertumbuhan Ekonomi',
  'SDG 9 - Industri, Inovasi dan Infrastruktur',
  'SDG 10 - Berkurangnya Kesenjangan',
  'SDG 11 - Kota dan Permukiman yang Berkelanjutan',
  'SDG 12 - Konsumsi dan Produksi yang Bertanggung Jawab',
  'SDG 13 - Penanganan Perubahan Iklim',
  'SDG 14 - Ekosistem Lautan',
  'SDG 15 - Ekosistem Daratan',
  'SDG 16 - Perdamaian, Keadilan dan Kelembagaan yang Tangguh',
  'SDG 17 - Kemitraan untuk Mencapai Tujuan',
];

const TYPE_BADGE_STYLES = {
  Output: { background: '#E0F2FE', color: '#0369A1', border: '1px solid #BAE6FD' },
  Outcome: { background: '#E2E9DE', color: '#354B36', border: '1px solid #C3CEC0' },
};

const STATUS_BADGE_STYLES = {
  Draft: { background: '#F3F4F6', color: '#4B5563', border: '1px solid #E5E7EB' },
  Dilaporkan: { background: '#DCFCE7', color: '#166534', border: '1px solid #BBF7D0' },
};

function formatNumber(val) {
  if (val === null || val === undefined) return '';
  return Number(val).toLocaleString('id-ID');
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

export default function ImpactMetricsTab({ workspaceId, programId }) {
  const { currentRole, currentUser, showToast } = useApp();

  const [metrics, setMetrics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [typeFilter, setTypeFilter] = useState('Semua');
  const [periodFilter, setPeriodFilter] = useState('');

  // Modal Tambah Indikator
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [typeInput, setTypeInput] = useState('Output');
  const [nameInput, setNameInput] = useState('');
  const [definitionInput, setDefinitionInput] = useState('');
  const [unitInput, setUnitInput] = useState('Orang');
  const [targetInput, setTargetInput] = useState('');
  const [periodInput, setPeriodInput] = useState('');
  const [sdgInput, setSdgInput] = useState(SDG_OPTIONS[12]); // SDG 13 default
  const [createError, setCreateError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Modal Input / Koreksi Nilai Target & Aktual
  const [editTarget, setEditTarget] = useState(null);
  const [editTargetVal, setEditTargetVal] = useState('');
  const [editActualVal, setEditActualVal] = useState('');
  const [editDataSource, setEditDataSource] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editError, setEditError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Modal Riwayat Perubahan
  const [historyMetric, setHistoryMetric] = useState(null);

  // Modal Konfirmasi Hapus (Draft only)
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const canManage = ['Mitra', 'Perusahaan', 'Admin'].includes(currentRole);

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

  const fetchMetrics = useCallback(async () => {
    if (!workspaceId) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams({ workspaceId: String(workspaceId) });
      const res = await fetch(`/api/workspace/impactMetrics?${params.toString()}`, {
        headers: buildHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat daftar indikator dampak.');
      }
      setMetrics(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(err.message || 'Terjadi kesalahan saat memuat indikator dampak.');
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId, buildHeaders]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  const filteredMetrics = useMemo(() => {
    return metrics.filter((m) => {
      if (typeFilter !== 'Semua' && m.type !== typeFilter) return false;
      if (periodFilter.trim()) {
        const needle = periodFilter.trim().toLowerCase();
        if (!String(m.period || '').toLowerCase().includes(needle)) return false;
      }
      return true;
    });
  }, [metrics, typeFilter, periodFilter]);

  const summaryStats = useMemo(() => {
    const total = metrics.length;
    const outputCount = metrics.filter((m) => m.type === 'Output').length;
    const outcomeCount = metrics.filter((m) => m.type === 'Outcome').length;
    const reportedCount = metrics.filter((m) => m.status === 'Dilaporkan').length;
    return { total, outputCount, outcomeCount, reportedCount };
  }, [metrics]);

  const openCreateModal = () => {
    setTypeInput('Output');
    setNameInput('');
    setDefinitionInput('');
    setUnitInput('Orang');
    setTargetInput('');
    setPeriodInput('');
    setSdgInput(SDG_OPTIONS[12]);
    setCreateError('');
    setIsCreateOpen(true);
  };

  const handleCreateMetric = async (e) => {
    e.preventDefault();
    setCreateError('');

    const name = nameInput.trim();
    const definition = definitionInput.trim();
    const unit = unitInput.trim();
    const period = periodInput.trim();
    const sdgGoal = sdgInput.trim();
    const targetNum = Number(targetInput);

    if (!name) return setCreateError('Nama indikator dampak wajib diisi.');
    if (!definition) return setCreateError('Definisi operasional indikator wajib diisi.');
    if (!unit) return setCreateError('Satuan ukur wajib diisi (misal: Orang, Pohon, Ton, %).');
    if (!targetInput || !Number.isFinite(targetNum) || targetNum <= 0) {
      return setCreateError('Nilai target harus berupa angka lebih dari 0.');
    }
    if (!period) return setCreateError('Periode pengukuran wajib diisi.');
    if (!sdgGoal) return setCreateError('Kaitan tujuan SDGs wajib dipilih.');

    setIsCreating(true);
    try {
      const res = await fetch('/api/workspace/impactMetrics', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({
          workspaceId,
          programId: programId ?? null,
          type: typeInput,
          name,
          definition,
          unit,
          targetValue: targetNum,
          actualValue: null,
          period,
          sdgGoal,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan indikator dampak.');
      }

      setIsCreateOpen(false);
      await fetchMetrics();
      showToast('Indikator dampak baru berhasil ditambahkan sebagai Draft.');
    } catch (err) {
      setCreateError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsCreating(false);
    }
  };

  const openEditModal = (metric) => {
    setEditTarget(metric);
    setEditTargetVal(String(metric.targetValue ?? ''));
    setEditActualVal(metric.actualValue !== null && metric.actualValue !== undefined ? String(metric.actualValue) : '');
    setEditDataSource(metric.dataSource || '');
    setEditReason('');
    setEditError('');
  };

  const handleUpdateMetric = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditError('');

    const targetNum = Number(editTargetVal);
    if (!editTargetVal || !Number.isFinite(targetNum) || targetNum <= 0) {
      return setEditError('Nilai target harus berupa angka lebih dari 0.');
    }

    const actualTrim = editActualVal.trim();
    let parsedActual = null;
    if (actualTrim !== '') {
      const actualNum = Number(actualTrim);
      if (!Number.isFinite(actualNum) || actualNum < 0) {
        return setEditError('Nilai aktual harus berupa angka valid (>= 0).');
      }
      parsedActual = actualNum;
    }

    if (editTarget.status === 'Dilaporkan' && parsedActual === null) {
      return setEditError('Indikator yang sudah berstatus Dilaporkan tidak boleh dikosongkan nilai aktualnya.');
    }

    const dataSource = editDataSource.trim();
    if (parsedActual !== null && !dataSource) {
      return setEditError('Sumber data / bukti capaian wajib diisi apabila nilai aktual dilaporkan.');
    }

    const reason = editReason.trim();
    if (editTarget.status === 'Dilaporkan' && !reason) {
      return setEditError('Alasan koreksi wajib diisi untuk mengubah indikator yang sudah Dilaporkan.');
    }

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/workspace/impactMetrics/${editTarget.id}`, {
        method: 'PUT',
        headers: buildHeaders(),
        body: JSON.stringify({
          targetValue: targetNum,
          actualValue: parsedActual,
          dataSource,
          reason: reason || 'Pelaporan nilai capaian indikator dampak.',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui nilai indikator dampak.');
      }

      setEditTarget(null);
      await fetchMetrics();
      showToast(
        editTarget.status === 'Dilaporkan'
          ? 'Koreksi nilai indikator berhasil disimpan ke riwayat!'
          : 'Capaian indikator dampak berhasil dilaporkan!'
      );
    } catch (err) {
      setEditError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/workspace/impactMetrics/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal menghapus indikator draft.');
      }
      setDeleteTarget(null);
      await fetchMetrics();
      showToast('Indikator draft berhasil dihapus.');
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="ws-tab-content active" id="ws-dampak" data-testid="pbi20-impact-metrics-tab">
      <div className="dash-panel">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base">Indikator Dampak Program &amp; ESG (PBI-20)</h3>
            <p className="text-xs text-muted">
              Pengukuran Output &amp; Outcome terverifikasi, kaitan SDGs, serta koreksi terriwayat.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              id="btnOpenCreateMetric"
              data-testid="btn-add-impact-metric"
              className="btn btn-primary btn-sm"
              onClick={openCreateModal}
            >
              <i className="fa-solid fa-plus"></i> Tambah Indikator Dampak
            </button>
          )}
        </div>

        {/* Summary Strip */}
        <div
          className="mb-4"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '0.75rem',
          }}
        >
          <div className="p-3" style={{ background: '#F8F5F0', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            <div className="text-xs text-muted font-bold">TOTAL INDIKATOR</div>
            <div className="text-lg font-bold text-charcoal">{summaryStats.total}</div>
          </div>
          <div className="p-3" style={{ background: '#F8F5F0', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            <div className="text-xs text-muted font-bold">OUTPUT / OUTCOME</div>
            <div className="text-lg font-bold text-charcoal">
              {summaryStats.outputCount} / {summaryStats.outcomeCount}
            </div>
          </div>
          <div className="p-3" style={{ background: '#F0F3EC', borderRadius: '10px', border: '1px solid #C3CEC0' }}>
            <div className="text-xs font-bold" style={{ color: '#354B36' }}>SUDAH DILAPORKAN</div>
            <div className="text-lg font-bold" style={{ color: '#354B36' }}>
              {summaryStats.reportedCount} / {summaryStats.total}
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            {['Semua', 'Output', 'Outcome'].map((t) => (
              <button
                key={t}
                type="button"
                data-testid={`filter-type-${t.toLowerCase()}`}
                className={`btn btn-sm ${typeFilter === t ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTypeFilter(t)}
                style={{ fontSize: '0.76rem', padding: '0.3rem 0.75rem' }}
              >
                {t}
              </button>
            ))}
          </div>
          <div style={{ minWidth: '220px' }}>
            <input
              type="text"
              data-testid="filter-metric-period"
              className="form-input text-xs"
              placeholder="Filter periode (misal: Triwulan II)..."
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
            />
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-8 text-muted" data-testid="impact-metrics-loading">
            <i className="fa-solid fa-spinner fa-spin mr-2"></i> Memuat indikator dampak program...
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
            <button type="button" className="btn btn-secondary btn-sm" onClick={fetchMetrics}>
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !loadError && filteredMetrics.length === 0 && (
          <div
            className="text-center py-12"
            data-testid="impact-metrics-empty"
            style={{ background: '#FAF7F0', borderRadius: '12px', border: '1px dashed #DDD5CB' }}
          >
            <i className="fa-solid fa-chart-line text-4xl mb-3" style={{ color: '#8C9A8E' }}></i>
            <h4 className="font-bold text-base mb-1">Belum ada indikator dampak yang sesuai.</h4>
            <p className="text-xs text-muted max-w-md mx-auto">
              Tambahkan indikator Output dan Outcome beserta target, satuan ukur, dan kaitan SDGs untuk memantau dampak program secara transparan.
            </p>
          </div>
        )}

        {/* Metrics Grid */}
        {!isLoading && !loadError && filteredMetrics.length > 0 && (
          <div
            data-testid="impact-metrics-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.1rem',
            }}
          >
            {filteredMetrics.map((metric) => {
              const hasActual = metric.actualValue !== null && metric.actualValue !== undefined;
              const pct =
                hasActual && metric.targetValue > 0
                  ? Math.round((Number(metric.actualValue) / Number(metric.targetValue)) * 1000) / 10
                  : null;
              const barPct = pct !== null ? Math.min(100, Math.max(0, pct)) : 0;

              return (
                <div
                  key={metric.id}
                  data-testid={`impact-metric-card-${metric.id}`}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className="badge text-xs"
                          style={TYPE_BADGE_STYLES[metric.type] || TYPE_BADGE_STYLES.Output}
                        >
                          {metric.type}
                        </span>
                        <span
                          className="badge text-xs"
                          data-testid={`metric-status-${metric.id}`}
                          style={STATUS_BADGE_STYLES[metric.status] || STATUS_BADGE_STYLES.Draft}
                        >
                          {metric.status}
                        </span>
                      </div>
                      <span className="text-xs text-muted font-semibold">{metric.period}</span>
                    </div>

                    {/* Title & Definition */}
                    <h4 className="font-bold text-sm text-charcoal mb-1">{metric.name}</h4>
                    <p className="text-xs text-muted mb-2" style={{ lineHeight: 1.45 }}>
                      {metric.definition}
                    </p>

                    {/* SDG Goal */}
                    <div className="mb-3">
                      <span
                        className="badge text-xs"
                        style={{
                          background: '#FEF3C7',
                          color: '#92400E',
                          border: '1px solid #FDE68A',
                        }}
                      >
                        <i className="fa-solid fa-earth-asia mr-1"></i> {metric.sdgGoal}
                      </span>
                    </div>

                    {/* Target vs Actual */}
                    <div
                      className="p-3 mb-2"
                      style={{
                        background: '#FFFFFF',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex justify-between items-baseline gap-2 mb-1">
                        <span className="text-xs text-muted font-bold">AKTUAL / TARGET</span>
                        {hasActual && (
                          <span
                            className="text-xs font-bold"
                            data-testid={`metric-pct-${metric.id}`}
                            style={{ color: 'var(--color-primary-green)' }}
                          >
                            {pct}% Tercapai
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        {hasActual ? (
                          <span
                            className="text-lg font-bold"
                            data-testid={`metric-actual-${metric.id}`}
                            style={{ color: 'var(--color-deep-green)' }}
                          >
                            {formatNumber(metric.actualValue)}
                          </span>
                        ) : (
                          <span
                            className="text-sm font-semibold italic text-muted"
                            data-testid={`metric-actual-unreported-${metric.id}`}
                          >
                            Belum dilaporkan
                          </span>
                        )}
                        <span className="text-xs text-muted">
                          / {formatNumber(metric.targetValue)} {metric.unit}
                        </span>
                      </div>

                      {hasActual && (
                        <div
                          className="mt-2"
                          style={{
                            width: '100%',
                            height: '6px',
                            background: '#E5E7EB',
                            borderRadius: '999px',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${barPct}%`,
                              height: '100%',
                              background: 'var(--color-primary-green)',
                              borderRadius: '999px',
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Data Source */}
                    <div className="text-xs text-muted">
                      <strong>Sumber Data:</strong>{' '}
                      {metric.dataSource ? (
                        <span className="text-charcoal">{metric.dataSource}</span>
                      ) : (
                        <span className="italic">Belum ada sumber data</span>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap gap-1.5 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      data-testid={`btn-history-metric-${metric.id}`}
                      onClick={() => setHistoryMetric(metric)}
                    >
                      <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                    </button>

                    {canManage && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        data-testid={`btn-edit-metric-${metric.id}`}
                        onClick={() => openEditModal(metric)}
                      >
                        <i className="fa-solid fa-pen-to-square"></i>{' '}
                        {metric.status === 'Dilaporkan' ? 'Koreksi Nilai' : 'Input Capaian'}
                      </button>
                    )}

                    {canManage && metric.status === 'Draft' && !hasActual && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm text-red"
                        data-testid={`btn-delete-metric-${metric.id}`}
                        onClick={() => setDeleteTarget(metric)}
                      >
                        <i className="fa-solid fa-trash"></i> Hapus
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL 1: TAMBAH INDIKATOR DAMPAK */}
      {isCreateOpen && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setIsCreateOpen(false)}>
            <div className="modal-dialog modal-lg" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">Tambah Indikator Dampak Program (PBI-20)</h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setIsCreateOpen(false)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <form onSubmit={handleCreateMetric} noValidate>
                <div className="modal-body">
                  {createError && (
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
                      <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                      {createError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="form-group">
                      <label htmlFor="metricType" className="form-label text-xs font-bold">
                        Tipe Indikator <span className="text-red">*</span>
                      </label>
                      <select
                        id="metricType"
                        name="type"
                        data-testid="select-metric-type"
                        className="form-select text-sm"
                        value={typeInput}
                        onChange={(e) => setTypeInput(e.target.value)}
                      >
                        <option value="Output">Output (Keluaran Langsung)</option>
                        <option value="Outcome">Outcome (Dampak / Perubahan)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="metricPeriod" className="form-label text-xs font-bold">
                        Periode Pengukuran <span className="text-red">*</span>
                      </label>
                      <input
                        type="text"
                        id="metricPeriod"
                        name="period"
                        data-testid="input-metric-period"
                        className="form-input text-sm"
                        placeholder="Contoh: Triwulan III 2026"
                        value={periodInput}
                        onChange={(e) => setPeriodInput(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group mb-3">
                    <label htmlFor="metricName" className="form-label text-xs font-bold">
                      Nama Indikator <span className="text-red">*</span>
                    </label>
                    <input
                      type="text"
                      id="metricName"
                      name="name"
                      data-testid="input-metric-name"
                      className="form-input text-sm"
                      placeholder="Contoh: Jumlah Siswa Penerima Beasiswa Pesisir"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                    />
                  </div>

                  <div className="form-group mb-3">
                    <label htmlFor="metricDefinition" className="form-label text-xs font-bold">
                      Definisi Operasional <span className="text-red">*</span>
                    </label>
                    <textarea
                      id="metricDefinition"
                      name="definition"
                      data-testid="input-metric-definition"
                      rows={2}
                      className="form-input text-sm"
                      placeholder="Jelaskan cara pengukuran dan kriteria ketercapaian indikator..."
                      value={definitionInput}
                      onChange={(e) => setDefinitionInput(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="form-group">
                      <label htmlFor="metricTarget" className="form-label text-xs font-bold">
                        Nilai Target <span className="text-red">*</span>
                      </label>
                      <input
                        type="number"
                        id="metricTarget"
                        name="targetValue"
                        data-testid="input-metric-target"
                        min="0.01"
                        step="any"
                        className="form-input text-sm"
                        placeholder="Contoh: 500"
                        value={targetInput}
                        onChange={(e) => setTargetInput(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="metricUnit" className="form-label text-xs font-bold">
                        Satuan Ukur <span className="text-red">*</span>
                      </label>
                      <input
                        type="text"
                        id="metricUnit"
                        name="unit"
                        data-testid="input-metric-unit"
                        className="form-input text-sm"
                        placeholder="Contoh: Orang, Pohon, Ton, %"
                        value={unitInput}
                        onChange={(e) => setUnitInput(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="metricSdg" className="form-label text-xs font-bold">
                      Kaitan Tujuan SDGs <span className="text-red">*</span>
                    </label>
                    <select
                      id="metricSdg"
                      name="sdgGoal"
                      data-testid="select-metric-sdg"
                      className="form-select text-sm"
                      value={sdgInput}
                      onChange={(e) => setSdgInput(e.target.value)}
                    >
                      {SDG_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsCreateOpen(false)}
                    disabled={isCreating}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-submit-create-metric"
                    className="btn btn-primary btn-sm"
                    disabled={isCreating}
                  >
                    {isCreating ? 'Menyimpan...' : 'Simpan Indikator (Draft)'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 2: INPUT CAPAIAN / KOREKSI TERRIWAYAT */}
      {editTarget && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setEditTarget(null)}>
            <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">
                  {editTarget.status === 'Dilaporkan' ? 'Koreksi Terriwayat Indikator' : 'Input Capaian Indikator'}
                </h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setEditTarget(null)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <form onSubmit={handleUpdateMetric} noValidate>
                <div className="modal-body">
                  {editError && (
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
                      <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                      {editError}
                    </div>
                  )}

                  <div className="p-2.5 mb-3 text-xs" style={{ background: '#F8F5F0', borderRadius: '8px' }}>
                    <strong>{editTarget.name}</strong> ({editTarget.type} • {editTarget.unit})
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="form-group">
                      <label htmlFor="editTargetVal" className="form-label text-xs font-bold">
                        Nilai Target <span className="text-red">*</span>
                      </label>
                      <input
                        type="number"
                        id="editTargetVal"
                        name="targetValue"
                        data-testid="input-edit-metric-target"
                        min="0.01"
                        step="any"
                        className="form-input text-sm"
                        value={editTargetVal}
                        onChange={(e) => setEditTargetVal(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="editActualVal" className="form-label text-xs font-bold">
                        Nilai Aktual ({editTarget.unit})
                      </label>
                      <input
                        type="number"
                        id="editActualVal"
                        name="actualValue"
                        data-testid="input-edit-metric-actual"
                        min="0"
                        step="any"
                        className="form-input text-sm"
                        placeholder="Kosongkan jika belum ada"
                        value={editActualVal}
                        onChange={(e) => setEditActualVal(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group mb-3">
                    <label htmlFor="editDataSource" className="form-label text-xs font-bold">
                      Sumber Data / Bukti Capaian{' '}
                      {editActualVal.trim() !== '' && <span className="text-red">*</span>}
                    </label>
                    <input
                      type="text"
                      id="editDataSource"
                      name="dataSource"
                      data-testid="input-edit-metric-source"
                      className="form-input text-sm"
                      placeholder="Contoh: Berita Acara Penyerahan & Daftar Hadir Lapangan"
                      value={editDataSource}
                      onChange={(e) => setEditDataSource(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="editReason" className="form-label text-xs font-bold">
                      Alasan / Catatan Perubahan{' '}
                      {editTarget.status === 'Dilaporkan' && <span className="text-red">* (Wajib)</span>}
                    </label>
                    <textarea
                      id="editReason"
                      name="reason"
                      data-testid="input-edit-metric-reason"
                      rows={2}
                      className="form-input text-sm"
                      placeholder={
                        editTarget.status === 'Dilaporkan'
                          ? 'Jelaskan alasan koreksi nilai target/aktual untuk audit trail...'
                          : 'Catatan pelaporan capaian (opsional)...'
                      }
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditTarget(null)}
                    disabled={isUpdating}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-submit-edit-metric"
                    className="btn btn-primary btn-sm"
                    disabled={isUpdating}
                  >
                    {isUpdating ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 3: RIWAYAT PERUBAHAN INDIKATOR */}
      {historyMetric && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setHistoryMetric(null)}>
            <div className="modal-dialog modal-lg" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">Riwayat Perubahan: {historyMetric.name}</h3>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setHistoryMetric(null)}
                  aria-label="Tutup modal"
                >
                  &times;
                </button>
              </div>
              <div className="modal-body">
                <div className="flex flex-col gap-2" data-testid="metric-history-list">
                  {(historyMetric.history || []).map((entry, idx) => (
                    <div
                      key={idx}
                      className="p-3 text-xs"
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        background: '#FFFFFF',
                      }}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-charcoal">{entry.action}</span>
                        <span className="text-muted">{formatDateTime(entry.timestamp)}</span>
                      </div>
                      <div className="text-charcoal mb-1">
                        Target: <strong>{entry.previousTarget ?? '-'}</strong> &rarr;{' '}
                        <strong>{entry.newTarget}</strong> | Aktual:{' '}
                        <strong>{entry.previousActual ?? 'Belum dilaporkan'}</strong> &rarr;{' '}
                        <strong>{entry.newActual ?? 'Belum dilaporkan'}</strong>
                      </div>
                      {entry.dataSource && (
                        <div className="text-muted mb-0.5">Sumber Data: {entry.dataSource}</div>
                      )}
                      <div className="text-charcoal">Alasan: {entry.reason}</div>
                      <div className="text-muted mt-1">Oleh: {entry.updatedBy}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer flex justify-end">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setHistoryMetric(null)}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </PortalModal>
      )}

      {/* MODAL 4: KONFIRMASI HAPUS INDIKATOR DRAFT */}
      {deleteTarget && (
        <PortalModal>
          <div className="modal-overlay active" style={{ zIndex: 9999 }} onClick={() => setDeleteTarget(null)}>
            <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="font-bold text-base">Hapus Indikator Draft?</h3>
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
                Apakah Anda yakin ingin menghapus permanen indikator draft{' '}
                <strong>{deleteTarget.name}</strong>?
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
                  data-testid="btn-confirm-delete-metric"
                  className="btn btn-primary btn-sm"
                  style={{ backgroundColor: '#DC2626', borderColor: '#DC2626' }}
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          </div>
        </PortalModal>
      )}
    </div>
  );
}
