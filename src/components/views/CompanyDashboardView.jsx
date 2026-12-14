'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import CSRProfileCard from '../csr/CSRProfileCard';
import EsgReportsPanel from '../workspace/EsgReportsPanel';

// Status badge styling helper
function statusBadge(status) {
  const map = {
    PENDING: { cls: 'badge-sand', icon: 'fa-clock', label: 'Menunggu Respon Mitra' },
    'Menunggu Respon Mitra': { cls: 'badge-sand', icon: 'fa-clock', label: 'Menunggu Respon Mitra' },
    ACCEPTED: { cls: 'badge-green', icon: 'fa-handshake', label: 'Mutual Match' },
    'Mutual Match': { cls: 'badge-green', icon: 'fa-handshake', label: 'Mutual Match' },
    REJECTED: { cls: 'badge-danger', icon: 'fa-times-circle', label: 'Ditolak' },
    CANCELLED: { cls: 'badge-outline', icon: 'fa-ban', label: 'Dibatalkan Perusahaan' },
  };
  const s = map[status] || { cls: 'badge-sand', icon: 'fa-question', label: status };
  return (
    <span className={`badge ${s.cls}`}>
      <i className={`fa-solid ${s.icon}`} style={{ marginRight: 4 }}></i>
      {s.label}
    </span>
  );
}

const ACTIVE_STATUSES = ['Sedang Berjalan', 'Berjalan', 'Active'];
const OPEN_STATUSES = ['Membuka Mitra', 'Mencari Mitra', 'Open'];

function formatRupiahCompact(value) {
  if (!value || value <= 0) return 'Rp 0';
  const nf = (max) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: max }).format(value / (max === 1 ? 1e9 : 1e6));
  if (value >= 1_000_000_000) return `Rp ${nf(1)} Miliar`;
  if (value >= 1_000_000) return `Rp ${nf(0)} Juta`;
  return `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;
}

function categoryIcon(category = '') {
  const key = category.toLowerCase();
  if (key.includes('air')) return 'fa-droplet';
  if (key.includes('pendidikan') || key.includes('digital')) return 'fa-graduation-cap';
  if (key.includes('kesehatan') || key.includes('stunting')) return 'fa-heart-pulse';
  if (key.includes('energi')) return 'fa-bolt';
  if (key.includes('umkm') || key.includes('ekonomi')) return 'fa-store';
  return 'fa-seedling';
}

export default function CompanyDashboardView() {
  const {
    programs,
    interests,
    switchView,
    openModal,
    currentUser,
    fetchInterests,
    updateInterestStatus,
    deleteInterestData,
  } = useApp();

  const [cancellingId, setCancellingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch interests for this company on mount
  useEffect(() => {
    if (currentUser?.id) {
      fetchInterests({ companyId: currentUser.id });
    }
  }, [currentUser?.id, fetchInterests]);

  // Derived data — seluruh angka dihitung dari data nyata
  const totalPrograms = programs.length;
  const activePrograms = programs.filter((p) => ACTIVE_STATUSES.includes(p.status));
  const openPrograms = programs.filter((p) => OPEN_STATUSES.includes(p.status));
  const totalBudget = programs.reduce((acc, curr) => acc + (curr.budget || 0), 0);
  const activeBudget = activePrograms.reduce((acc, curr) => acc + (curr.budget || 0), 0);
  const totalBeneficiaries = programs.reduce((acc, curr) => acc + (curr.beneficiariesCount || 0), 0);
  const activeBudgetShare = totalBudget > 0 ? Math.round((activeBudget / totalBudget) * 100) : 0;

  const pendingCount = interests.filter(
    (i) => i.status === 'PENDING' || i.status === 'Menunggu Respon Mitra',
  ).length;
  const matchCount = interests.filter(
    (i) => i.status === 'ACCEPTED' || i.status === 'Mutual Match',
  ).length;

  const scrollToId = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCancel = async (interestId) => {
    setCancellingId(interestId);
    await updateInterestStatus(interestId, 'CANCELLED');
    setCancellingId(null);
  };

  const handleDelete = async (interestId) => {
    setDeletingId(interestId);
    await deleteInterestData(interestId);
    setDeletingId(null);
  };

  const actionItems = [];
  if (matchCount > 0) {
    actionItems.push({
      id: 'match',
      tone: 'is-green',
      icon: 'fa-handshake',
      title: `${matchCount} mutual match siap dikolaborasikan`,
      description: 'Mitra sudah menerima pengajuan Anda. Lanjutkan ke ruang kolaborasi.',
      label: 'Buka Workspace',
      onClick: () => switchView('workspace'),
    });
  }
  if (pendingCount > 0) {
    actionItems.push({
      id: 'pending',
      tone: 'is-sand',
      icon: 'fa-hourglass-half',
      title: `${pendingCount} pengajuan menunggu respon mitra`,
      description: 'Tinjau status pengajuan, atau batalkan bila sudah tidak relevan.',
      label: 'Lihat Riwayat',
      onClick: () => scrollToId('riwayat-ketertarikan'),
    });
  }
  actionItems.push({
    id: 'esg',
    tone: 'is-blue',
    icon: 'fa-file-invoice',
    title: 'Laporan CSR/ESG perlu dilengkapi',
    description: 'Pastikan bukti pelaksanaan program tercatat rapi untuk audit.',
    label: 'Buka Laporan',
    onClick: () => scrollToId('company-esg-reports-section'),
  });

  return (
    <main className="view-section active" id="view-dash-company">
      <div className="container-editorial">
        {/* Header halaman tunggal */}
        <header className="company-dash-header">
          <div className="company-dash-heading">
            <span className="company-dash-eyebrow">
              <i className="fa-solid fa-building" /> Dashboard Perusahaan
            </span>
            <h1>{currentUser?.org || 'Perusahaan'}</h1>
            <p className="text-muted text-sm">
              Ringkasan program yang berjalan, pengajuan mitra, dan pelaporan CSR/ESG Anda.
            </p>
          </div>
          <div className="company-dash-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openModal('createMatchingCriteria')}
              title="Atur Kriteria Matching CSR"
            >
              <i className="fa-solid fa-sliders" /> Atur Kriteria
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => switchView('explore')}
            >
              <i className="fa-solid fa-magnifying-glass" /> Cari Program
            </button>
          </div>
        </header>

        {/* Status profil CSR — banner ringkas */}
        <CSRProfileCard variant="banner" />

        {/* 4 KPI dari data nyata */}
        <div className="dash-metrics-grid company-dash-kpis">
          <div className="dash-stat-card">
            <span className="dash-stat-title">Program Berjalan</span>
            <div className="dash-stat-value">{activePrograms.length} Program</div>
            <span className="text-xs text-muted">
              {openPrograms.length} membuka mitra · {totalPrograms} program terdaftar
            </span>
          </div>

          <div className="dash-stat-card is-highlight">
            <span className="dash-stat-title">Total Anggaran Program</span>
            <div className="dash-stat-value">{formatRupiahCompact(totalBudget)}</div>
            <div className="dash-stat-progress">
              <div className="dash-stat-bar" style={{ width: `${activeBudgetShare}%` }} />
            </div>
            <span className="text-xs text-muted" style={{ marginTop: '0.4rem' }}>
              {activeBudgetShare}% dialokasikan ke program berjalan
            </span>
          </div>

          <div className="dash-stat-card">
            <span className="dash-stat-title">Ketertarikan Terkirim</span>
            <div className="dash-stat-value">{interests.length} Pengajuan</div>
            <span className="text-xs text-muted">
              {pendingCount} menunggu · {matchCount} mutual match
            </span>
          </div>

          <div className="dash-stat-card">
            <span className="dash-stat-title">Penerima Manfaat</span>
            <div className="dash-stat-value">
              {totalBeneficiaries.toLocaleString('id-ID')} Jiwa
            </div>
            <span className="text-xs text-muted">
              Estimasi dari {totalPrograms} program terdaftar
            </span>
          </div>
        </div>

        {/* Tindakan & program berjalan */}
        <div className="company-dash-columns">
          <div className="dash-panel">
            <div className="dash-panel-header">
              <h3 className="font-bold text-base">Perlu Tindakan Anda</h3>
              <span className="badge badge-green">{actionItems.length} item</span>
            </div>

            {actionItems.length === 0 ? (
              <div className="company-dash-empty">
                <i className="fa-regular fa-circle-check" />
                <p className="text-sm text-muted">
                  Semua pengajuan sudah ditangani. Saatnya menjajaki program baru.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => switchView('explore')}
                >
                  Jelajahi Program
                </button>
              </div>
            ) : (
              <ul className="company-dash-action-list">
                {actionItems.map((item) => (
                  <li key={item.id} className={`company-dash-action ${item.tone}`}>
                    <span className="company-dash-action-icon">
                      <i className={`fa-solid ${item.icon}`} />
                    </span>
                    <div className="company-dash-action-body">
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm company-dash-action-btn"
                      onClick={item.onClick}
                    >
                      {item.label} <i className="fa-solid fa-arrow-right text-xs" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="dash-panel">
            <div className="dash-panel-header">
              <h3 className="font-bold text-base">Program CSR Berjalan</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => switchView('explore')}
              >
                Lihat Semua
              </button>
            </div>

            {activePrograms.length === 0 ? (
              <div className="company-dash-empty">
                <i className="fa-regular fa-folder-open" />
                <p className="text-sm text-muted">Belum ada program yang sedang berjalan.</p>
              </div>
            ) : (
              <ul className="company-dash-program-list">
                {activePrograms.slice(0, 3).map((program) => (
                  <li key={program.id}>
                    <button
                      type="button"
                      className="company-dash-program"
                      onClick={() => openModal('programDetail', { programId: program.id })}
                    >
                      <span className="company-dash-program-icon">
                        <i className={`fa-solid ${categoryIcon(program.category)}`} />
                      </span>
                      <span className="company-dash-program-body">
                        <strong>{program.title}</strong>
                        <span className="text-xs text-muted">
                          {program.partner}
                          {program.location ? ` · ${program.location}` : ''}
                        </span>
                      </span>
                      <span className="company-dash-program-meta">
                        <span className="badge badge-green">{formatRupiahCompact(program.budget)}</span>
                        <span className="text-xs text-muted">
                          {(program.beneficiariesCount || 0).toLocaleString('id-ID')} jiwa
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Riwayat ketertarikan — ringkas, id dipertahankan untuk pengujian */}
        <div className="dash-panel company-dash-history" id="riwayat-ketertarikan">
          <div className="dash-panel-header">
            <h3 className="font-bold text-base">Riwayat Ketertarikan Terkirim</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => switchView('saved')}
            >
              Buka Halaman Tersimpan
            </button>
          </div>

          {interests.length === 0 ? (
            <div className="company-dash-empty">
              <i className="fa-regular fa-paper-plane" />
              <p className="text-sm text-muted">
                Belum ada ketertarikan yang diajukan. Jelajahi program dan kirim minat Anda!
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => switchView('explore')}
              >
                <i className="fa-solid fa-magnifying-glass" /> Jelajahi Program
              </button>
            </div>
          ) : (
            <div className="company-dash-table-wrap">
              <table
                className="editorial-table"
                id="tableRiwayatKetertarikan"
                data-testid="table-riwayat-ketertarikan"
              >
                <thead>
                  <tr>
                    <th>Program CSR</th>
                    <th>Tanggal</th>
                    <th>Status</th>
                    <th>Catatan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {interests.map((item) => {
                    const prog = programs.find((p) => p.id === item.programId) || {};
                    const isPending = item.status === 'PENDING' || item.status === 'Menunggu Respon Mitra';
                    const isAccepted = item.status === 'ACCEPTED' || item.status === 'Mutual Match';
                    const isTerminal = ['REJECTED', 'CANCELLED'].includes(item.status);
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{prog.title || `Program #${item.programId}`}</strong>
                          <br />
                          <span className="text-xs text-muted">{prog.partner || '-'}</span>
                        </td>
                        <td className="text-sm" style={{ whiteSpace: 'nowrap' }}>{item.date || '-'}</td>
                        <td>{statusBadge(item.status)}</td>
                        <td className="text-xs text-muted" style={{ maxWidth: 220 }}>
                          <div>{item.note || '-'}</div>
                          {item.reason ? (
                            <div style={{ marginTop: 2 }}>
                              <em>Alasan mitra:</em> {item.reason}
                            </div>
                          ) : null}
                        </td>
                        <td>
                          <div className="flex gap-1 flex-wrap">
                            {isPending && (
                              <button
                                type="button"
                                id={`btn-cancel-interest-${item.id}`}
                                className="btn btn-danger btn-sm btn-cancel-interest"
                                disabled={cancellingId === item.id}
                                onClick={() => handleCancel(item.id)}
                              >
                                <i className="fa-solid fa-ban text-xs"></i>{' '}
                                {cancellingId === item.id ? '...' : 'Batalkan'}
                              </button>
                            )}
                            {isTerminal && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={deletingId === item.id}
                                onClick={() => handleDelete(item.id)}
                              >
                                <i className="fa-solid fa-trash-can text-xs"></i>{' '}
                                {deletingId === item.id ? '...' : 'Hapus'}
                              </button>
                            )}
                            {isAccepted && (
                              <button
                                type="button"
                                className="btn btn-green btn-sm"
                                onClick={() => switchView('workspace')}
                              >
                                <i className="fa-solid fa-arrow-right-to-bracket text-xs"></i> Workspace
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openModal('programDetail', { programId: item.programId })}
                            >
                              Detail
                            </button>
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

        {/* PBI-22: Data Pelaporan dan Ringkasan CSR/ESG */}
        <div id="company-esg-reports-section" style={{ marginTop: '1.5rem' }}>
          <EsgReportsPanel />
        </div>
      </div>
    </main>
  );
}
