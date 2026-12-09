'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function WorkspaceView() {
  const {
    workspaceData,
    currentRole,
    toggleTaskStatus,
    updateWorkspaceTask,
    cancelWorkspaceTask,
    deleteOrArchiveWorkspaceTask,
    approveWorkspaceBudgetItem,
    deleteOrReviseWorkspaceBudgetItem,
    updateWorkspaceDisbursement,
    sendWorkspaceMessage,
    openModal,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState(workspaceData.currentTab || 'ws-ringkasan');
  const [chatInput, setChatInput] = useState('');
  const [taskFilter, setTaskFilter] = useState('aktif'); // 'aktif' | 'milestone' | 'task' | 'Dibatalkan' | 'archived'
  const [picFilter, setPicFilter] = useState('all');
  const [budgetCategoryFilter, setBudgetCategoryFilter] = useState('all');
  const [budgetStatusFilter, setBudgetStatusFilter] = useState('all');

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    sendWorkspaceMessage(chatInput.trim());
    setChatInput('');
  };

  const members = workspaceData.members || [];
  const tasks = workspaceData.tasks || [];
  const progressReports = workspaceData.progressReports || [];
  const disbursements = workspaceData.disbursements || [];
  const proofs = workspaceData.proofs || [];
  const budgetItems = workspaceData.budgetItems || [];
  const messages = workspaceData.messages || [];

  const parseRupiah = (val) => {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (typeof val === 'string') {
      const digits = val.replace(/[^\d-]/g, '');
      return digits ? Number(digits) || 0 : 0;
    }
    return 0;
  };
  const formatRp = (val) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  const referencedBudgetIds = new Set([
    ...proofs
      .flatMap((p) => [p.budgetItemId, ...(Array.isArray(p.referencedBudgetIds) ? p.referencedBudgetIds : [])])
      .filter((id) => id !== undefined && id !== null)
      .map(String),
    ...disbursements
      .flatMap((d) => [d.budgetItemId, ...(Array.isArray(d.referencedBudgetIds) ? d.referencedBudgetIds : [])])
      .filter((id) => id !== undefined && id !== null)
      .map(String),
  ]);

  const enrichedBudgetItems = budgetItems.map((b) => {
    const plan = Number(b.plan) || 0;
    const realized = Number(b.realized) || 0;
    const remaining = plan - realized;
    const approvalStatus = b.approvalStatus || 'Disetujui';
    const isReferenced =
      Boolean(b.isReferencedInTransaction) || referencedBudgetIds.has(String(b.id));
    const canDeletePermanently = approvalStatus === 'Draft' && !isReferenced;
    const absorptionPercent = plan > 0 ? Math.round((realized / plan) * 100) : 0;
    return {
      ...b,
      category: b.category || 'Umum',
      period: b.period || 'Jan - Des 2026',
      plan,
      realized,
      remaining,
      approvalStatus,
      isReferencedInTransaction: isReferenced,
      canDeletePermanently,
      absorptionPercent,
    };
  });

  const totalBudgetPlan = enrichedBudgetItems.reduce((s, b) => s + b.plan, 0);
  const totalBudgetRealized = enrichedBudgetItems.reduce((s, b) => s + b.realized, 0);
  const totalBudgetRemaining = totalBudgetPlan - totalBudgetRealized;
  const totalDisbursementPlan = disbursements
    .filter((d) => d.status !== 'Dibatalkan')
    .reduce((s, d) => s + parseRupiah(d.amountValue ?? d.amount), 0);
  const budgetPeriods = [...new Set(enrichedBudgetItems.map((b) => b.period).filter(Boolean))];
  const budgetCategories = [...new Set(enrichedBudgetItems.map((b) => b.category).filter(Boolean))];

  const filteredBudgetItems = enrichedBudgetItems.filter((b) => {
    if (budgetCategoryFilter !== 'all' && b.category !== budgetCategoryFilter) return false;
    if (budgetStatusFilter !== 'all' && b.approvalStatus !== budgetStatusFilter) return false;
    return true;
  });

  const referencedTaskIds = new Set(
    progressReports.flatMap((r) =>
      Array.isArray(r.referencedTaskIds) ? r.referencedTaskIds.map(String) : []
    )
  );
  const canManageTasks = ['Perusahaan', 'Mitra', 'Admin'].includes(currentRole);

  const activeTasks = tasks.filter(
    (t) => !t.archived && t.status !== 'Diarsipkan' && t.status !== 'Dibatalkan'
  );
  const completedTasks = activeTasks.filter(
    (t) => t.completed || t.status === 'Selesai'
  ).length;
  const archivedTasks = tasks.filter((t) => t.archived || t.status === 'Diarsipkan');

  const filteredTasks = tasks.filter((t) => {
    const isArchived = Boolean(t.archived || t.status === 'Diarsipkan');
    if (taskFilter === 'archived') {
      if (!isArchived) return false;
    } else if (taskFilter === 'Dibatalkan') {
      if (isArchived || t.status !== 'Dibatalkan') return false;
    } else if (taskFilter === 'milestone') {
      if (isArchived || t.type !== 'milestone') return false;
    } else if (taskFilter === 'task') {
      if (isArchived || (t.type || 'task') !== 'task') return false;
    } else {
      if (isArchived) return false;
    }

    if (picFilter !== 'all' && String(t.picId) !== String(picFilter)) {
      return false;
    }
    return true;
  });

  const getStatusBadgeClass = (status, completed) => {
    if (status === 'Selesai' || completed) return 'badge-green';
    if (status === 'Sedang Berjalan') return 'badge-green';
    if (status === 'Dibatalkan' || status === 'Diarsipkan') return 'badge-sand';
    return 'badge-sand';
  };

  return (
    <main className="view-section active" id="view-workspace">
      <div className="container-editorial">
        {/* Project Workspace Header Card */}
        <div className="workspace-header-card">
          <div className="workspace-title-row">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="badge badge-green">
                  <i className="fa-solid fa-handshake"></i> Ruang Proyek Kolaborasi Aktif
                </span>
                <span className="badge-pbi" title="Product Backlog Item">
                  PBI-10
                </span>
              </div>
              <h1
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-charcoal)',
                }}
              >
                {workspaceData.projectName}
              </h1>
              <p className="text-muted text-sm mt-1">
                Kemitraan antara:{' '}
                <strong style={{ color: 'var(--color-deep-green)' }}>
                  {workspaceData.company}
                </strong>{' '}
                (Sponsor) &{' '}
                <strong style={{ color: 'var(--color-deep-green)' }}>
                  {workspaceData.partner}
                </strong>{' '}
                (Pelaksana)
              </p>
            </div>
            <div className="text-right">
              <span
                className="badge badge-green"
                id="wsProgressText"
                style={{ fontSize: '0.85rem', padding: '0.35rem 0.85rem' }}
              >
                {workspaceData.progressPercent}% Selesai
              </span>
              <p className="text-xs text-muted mt-1 font-medium">
                Status:{' '}
                <strong style={{ color: 'var(--color-primary-green)' }}>
                  Sedang Berjalan
                </strong>
              </p>
            </div>
          </div>

          {/* Workspace Progress Bar */}
          <div
            className="dash-stat-progress"
            style={{
              height: '10px',
              background: 'var(--color-pale-green)',
              border: '1px solid var(--color-soft-green)',
            }}
          >
            <div
              className="dash-stat-bar"
              id="wsProgressBar"
              style={{
                width: `${workspaceData.progressPercent}%`,
                background:
                  'linear-gradient(90deg, var(--color-primary-green), var(--color-deep-green))',
              }}
            ></div>
          </div>

          {/* Quick Summary Metrics Bar */}
          <div className="ws-quick-stats-grid">
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-list-check"></i>
              </div>
              <div>
                <div className="ws-stat-label">Tugas Selesai</div>
                <div className="ws-stat-value">
                  {completedTasks} / {activeTasks.length} Tugas
                </div>
              </div>
            </div>
            <div className="ws-stat-item highlight">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-coins"></i>
              </div>
              <div>
                <div className="ws-stat-label">Realisasi Dana</div>
                <div className="ws-stat-value" style={{ color: 'var(--color-deep-green)' }}>
                  Rp 600 Juta{' '}
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 'normal',
                      color: 'var(--color-muted-gray)',
                    }}
                  >
                    / 750 Jt
                  </span>
                </div>
              </div>
            </div>
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-regular fa-calendar-check"></i>
              </div>
              <div>
                <div className="ws-stat-label">Jadwal Terdekat</div>
                <div className="ws-stat-value">18 Okt 2026</div>
              </div>
            </div>
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-seedling"></i>
              </div>
              <div>
                <div className="ws-stat-label">Capaian Dampak</div>
                <div className="ws-stat-value" style={{ color: 'var(--color-primary-green)' }}>
                  10.000 Pohon (67%)
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Structured Module Navigation */}
        <div className="ws-nav-container">
          {/* Module 1: Manajemen Proyek */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <i className="fa-solid fa-diagram-project" style={{ color: 'var(--color-primary-green)' }}></i> 1. Manajemen
            </div>
            <div className="ws-pills-row">
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-ringkasan' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-ringkasan')}
              >
                <i className="fa-solid fa-table-cells-large"></i> Ringkasan Proyek
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-milestone' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-milestone')}
              >
                <i className="fa-solid fa-list-check"></i> Tugas & Milestone{' '}
                <span className="tab-pbi-sub">PBI-15</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-anggota' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-anggota')}
              >
                <i className="fa-solid fa-user-group"></i> Tim Proyek{' '}
                <span className="tab-pbi-sub">PBI-11</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-jadwal' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-jadwal')}
              >
                <i className="fa-regular fa-calendar"></i> Jadwal Koordinasi{' '}
                <span className="tab-pbi-sub">PBI-13</span>
              </button>
            </div>
          </div>

          {/* Module 2: Komunikasi & Dokumen Legal */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <i className="fa-solid fa-comments" style={{ color: 'var(--color-primary-green)' }}></i> 2. Komunikasi
            </div>
            <div className="ws-pills-row">
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-pesan' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-pesan')}
              >
                <i className="fa-regular fa-comment-dots"></i> Pesan & Lampiran{' '}
                <span className="tab-pbi-sub">PBI-14</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-dokumen' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-dokumen')}
              >
                <i className="fa-solid fa-file-contract"></i> Dokumen & MoU{' '}
                <span className="tab-pbi-sub">PBI-12</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-laporan' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-laporan')}
              >
                <i className="fa-solid fa-file-lines"></i> Laporan Progres{' '}
                <span className="tab-pbi-sub">PBI-19</span>
              </button>
            </div>
          </div>

          {/* Module 3: Keuangan & Dampak ESG */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <i className="fa-solid fa-coins" style={{ color: 'var(--color-primary-green)' }}></i> 3. Keuangan & ESG
            </div>
            <div className="ws-pills-row">
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-anggaran' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-anggaran')}
              >
                <i className="fa-solid fa-wallet"></i> Alokasi Anggaran{' '}
                <span className="tab-pbi-sub">PBI-16</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-termin' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-termin')}
              >
                <i className="fa-solid fa-money-bill-transfer"></i> Termin Dana{' '}
                <span className="tab-pbi-sub">PBI-17</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-bukti' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-bukti')}
              >
                <i className="fa-solid fa-receipt"></i> Bukti Pengeluaran{' '}
                <span className="tab-pbi-sub">PBI-18</span>
              </button>
              <button
                type="button"
                className={`ws-tab-btn ${activeTab === 'ws-dampak' ? 'active' : ''}`}
                onClick={() => setActiveTab('ws-dampak')}
              >
                <i className="fa-solid fa-chart-pie"></i> Dampak ESG{' '}
                <span className="tab-pbi-sub">PBI-20</span>
              </button>
            </div>
          </div>
        </div>

        {/* TAB 1: RINGKASAN PROYEK */}
        {activeTab === 'ws-ringkasan' && (
          <div className="ws-tab-content active" id="ws-ringkasan">
            <div className="dash-two-cols">
              {/* Kolom Kiri: Tugas Utama */}
              <div className="dash-panel">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Tugas Prioritas Lapangan
                    </h3>
                    <p className="text-xs text-muted">
                      Centang tugas yang telah diselesaikan untuk memperbarui progres real-time:
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setActiveTab('ws-milestone')}
                  >
                    Lihat Semua <i className="fa-solid fa-arrow-right text-xs"></i>
                  </button>
                </div>

                <div id="wsTasksList">
                  <div className="flex justify-between items-center mb-3 text-xs text-muted font-bold">
                    <span>DAFTAR TUGAS PROYEK</span>
                    <span>
                      {completedTasks} dari {activeTasks.length} Selesai
                    </span>
                  </div>
                  {activeTasks.map((t) => (
                    <div
                      key={t.id}
                      className={`task-item-row ${t.completed || t.status === 'Selesai' ? 'completed' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`custom-checkbox ${t.completed || t.status === 'Selesai' ? 'checked' : ''}`}
                          onClick={() => toggleTaskStatus(t.id)}
                          role="button"
                          tabIndex={0}
                        >
                          {(t.completed || t.status === 'Selesai') && (
                            <i className="fa-solid fa-check text-xs"></i>
                          )}
                        </div>
                        <div>
                          <p className="task-text text-sm font-semibold">{t.title || t.text}</p>
                          <span className="text-xs text-muted">
                            {t.milestone}
                            {t.picName ? ` • PIC: ${t.picName}` : ''}
                            {t.dueDate ? ` • Tenggat: ${t.dueDate}` : ''}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`badge ${getStatusBadgeClass(t.status, t.completed)} text-xs`}
                      >
                        {t.status || (t.completed ? 'Selesai' : 'Belum Dimulai')}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  className="flex gap-2 mt-4 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  {canManageTasks && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openModal('taskForm', { mode: 'create', defaultType: 'task' })}
                    >
                      <i className="fa-solid fa-plus"></i> Tambah Tugas Proyek
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setActiveTab('ws-laporan')}
                  >
                    <i className="fa-solid fa-file-circle-check"></i> Unggah Laporan
                  </button>
                </div>
              </div>

              {/* Kolom Kanan: Koordinasi & Dokumen */}
              <div className="flex flex-col gap-4">
                <div className="dash-panel">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Jadwal Koordinasi Terdekat
                    </h3>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ws-jadwal')}
                    >
                      Lihat Jadwal
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div
                      style={{
                        background: 'var(--color-pale-green)',
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--color-soft-green)',
                        borderLeft: '4px solid var(--color-primary-green)',
                      }}
                    >
                      <div className="flex justify-between items-start">
                        <p
                          className="font-bold text-sm"
                          style={{ color: 'var(--color-charcoal)' }}
                        >
                          Kick-off Meeting Koordinasi Lapangan Tahap II
                        </p>
                        <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                          Wajib Hadir
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-1">
                        <i
                          className="fa-regular fa-clock"
                          style={{ color: 'var(--color-primary-green)' }}
                        ></i>{' '}
                        18 Okt 2026, 14:00 WIB • Google Meet
                      </p>
                      <p className="text-xs text-muted">Host: Siti Rahmawati (Yayasan Hutan Lestari)</p>
                      <div className="mt-3">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            showToast(
                              'Membuka tautan Google Meet: meet.google.com/cocare-csr-demak'
                            )
                          }
                        >
                          <i className="fa-solid fa-video"></i> Gabung Pertemuan
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        background: 'var(--bg-surface)',
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <p className="font-bold text-sm">Review Progres Triwulan II & Audit Anggaran</p>
                      <p className="text-xs text-muted mt-1">
                        <i className="fa-regular fa-clock"></i> 25 Okt 2026, 10:00 WIB
                      </p>
                      <p className="text-xs text-muted">Host: Bambang Sudiro (PT Pertiwi Nusantara)</p>
                    </div>
                  </div>
                </div>

                <div
                  className="dash-panel"
                  style={{
                    background: 'var(--color-pale-green)',
                    borderColor: 'var(--color-soft-green)',
                  }}
                >
                  <h4
                    className="font-bold text-sm mb-2"
                    style={{ color: 'var(--color-deep-green)' }}
                  >
                    <i className="fa-solid fa-file-contract"></i> Status Legalitas & Termin
                  </h4>
                  <p className="text-xs text-muted mb-3">
                    MoU Kerja Sama:{' '}
                    <strong style={{ color: 'var(--color-deep-green)' }}>
                      <i className="fa-solid fa-check text-green"></i> E-Signed Sah
                    </strong>{' '}
                    • Termin Aktif:{' '}
                    <strong style={{ color: 'var(--color-deep-green)' }}>
                      Termin 2 (Sedang Berjalan)
                    </strong>
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ws-dokumen')}
                    >
                      Buka Dokumen MoU
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('ws-termin')}
                    >
                      Detail Termin Dana
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ANGGOTA & PERAN (PBI-11 - Hapus Kolom Aksi Sesuai Permintaan) */}
        {activeTab === 'ws-anggota' && (
          <div className="ws-tab-content active" id="ws-anggota">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-base">Anggota Tim Kolaborasi & Hak Akses</h3>
                  <p className="text-xs text-muted mt-1">
                    Kelola anggota tim kerja sama, peran tanggung jawab, dan izin akses dalam workspace.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  id="btnOpenAddMember"
                  onClick={() => openModal('addMember')}
                >
                  <i className="fa-solid fa-user-plus"></i> Tambah Anggota
                </button>
              </div>

              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Nama Anggota</th>
                    <th>Peran dalam Proyek</th>
                    <th>Organisasi Asal</th>
                    <th>Email Kontak</th>
                  </tr>
                </thead>
                <tbody id="wsMembersList">
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i
                          className="fa-solid fa-users text-muted mb-2"
                          style={{ fontSize: '1.5rem', display: 'block' }}
                        ></i>
                        Belum ada anggota tim terdaftar dalam workspace proyek ini.
                      </td>
                    </tr>
                  ) : (
                    members.map((m, idx) => {
                      let badgeClass = 'badge-sand';
                      if (m.role === 'Project Sponsor' || m.role === 'Field Project Lead') {
                        badgeClass = 'badge-green';
                      } else if (m.role === 'CSR Finance PIC') {
                        badgeClass = 'badge-sand';
                      } else if (m.role === 'ESG Reporting Specialist') {
                        badgeClass = 'badge-green';
                      }

                      return (
                        <tr key={idx}>
                          <td><strong>{m.name}</strong></td>
                          <td><span className={`badge ${badgeClass}`}>{m.role}</span></td>
                          <td>{m.org || '-'}</td>
                          <td>{m.email}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: DOKUMEN & MOU (PBI-12) */}
        {activeTab === 'ws-dokumen' && (
          <div className="ws-tab-content active" id="ws-dokumen">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Dokumen Kerja Sama & Nota Kesepahaman (MoU)</h3>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  onClick={() => showToast('Simulasi unggah dokumen kontrak berhasil!')}
                >
                  <i className="fa-solid fa-upload"></i> Unggah Dokumen Baru
                </button>
              </div>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Nama Dokumen</th>
                    <th>Kategori</th>
                    <th>Tanggal Unggah</th>
                    <th>Status Legalitas</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Perjanjian_Kerjasama_MoU_CoCare_2026.pdf</strong></td>
                    <td>MoU Bersama</td>
                    <td>15 Jan 2026</td>
                    <td>
                      <span className="badge badge-green">
                        <i className="fa-solid fa-signature"></i> E-Signed Sah
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh dokumen MoU...')}
                      >
                        Unduh
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Surat_Perintah_Kerja_SPK_Termin1.pdf</strong></td>
                    <td>SPK Operasional</td>
                    <td>20 Jan 2026</td>
                    <td><span className="badge badge-green">Terverifikasi</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh dokumen SPK...')}
                      >
                        Unduh
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Kerangka_Acuan_Kerja_KAK_Teknis_Mangrove.pdf</strong></td>
                    <td>KAK Lapangan</td>
                    <td>10 Jan 2026</td>
                    <td><span className="badge badge-sand">Disetujui</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh dokumen KAK...')}
                      >
                        Unduh
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: JADWAL PERTEMUAN (PBI-13) */}
        {activeTab === 'ws-jadwal' && (
          <div className="ws-tab-content active" id="ws-jadwal">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Jadwal Rapat Koordinasi Kolaborasi</h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => showToast('Modal buat jadwal meeting baru dibuka!')}
                >
                  <i className="fa-solid fa-calendar-plus"></i> Buat Jadwal Pertemuan
                </button>
              </div>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Agenda Pertemuan</th>
                    <th>Waktu Pelaksanaan</th>
                    <th>Penyelenggara</th>
                    <th>Tautan Virtual</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Kick-off Meeting Koordinasi Lapangan Tahap II</strong></td>
                    <td>18 Okt 2026, 14:00 WIB</td>
                    <td>Siti Rahmawati (Mitra)</td>
                    <td>meet.google.com/cocare-csr-demak</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-green btn-sm"
                        onClick={() => showToast('Membuka video call...')}
                      >
                        Gabung
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Review Progres Triwulan II & Audit Anggaran</strong></td>
                    <td>25 Okt 2026, 10:00 WIB</td>
                    <td>Bambang Sudiro (Perusahaan)</td>
                    <td>meet.google.com/cocare-csr-review</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Kirim pengingat email kalender')}
                      >
                        Ingatkan
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: PESAN & LAMPIRAN (PBI-14) */}
        {activeTab === 'ws-pesan' && (
          <div className="ws-tab-content active" id="ws-pesan">
            <div className="chat-container">
              <div className="chat-messages" id="wsChatMessages">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chat-bubble ${msg.senderRole === 'perusahaan' ? 'me' : 'them'}`}
                  >
                    <div className="chat-bubble-sender">
                      {msg.senderName} ({msg.senderOrg})
                    </div>
                    <div>{msg.text}</div>
                    <div className="chat-bubble-time">{msg.time}</div>
                  </div>
                ))}
              </div>
              <div className="chat-input-bar">
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => showToast('Simulasi lampiran file (PDF/Foto) siap dilampirkan.')}
                  title="Lampirkan File"
                >
                  <i className="fa-solid fa-paperclip"></i>
                </button>
                <input
                  type="text"
                  id="wsChatInput"
                  className="form-input"
                  placeholder="Tulis pesan atau koordinasi kolaborasi..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendMessage();
                  }}
                />
                <button type="button" className="btn btn-primary" onClick={handleSendMessage}>
                  Kirim <i className="fa-solid fa-paper-plane text-xs"></i>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: MILESTONE & TUGAS (PBI-15) */}
        {activeTab === 'ws-milestone' && (
          <div className="ws-tab-content active" id="ws-milestone">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
                <div>
                  <h3 className="font-bold text-base">Manajemen Milestone & Tugas Proyek</h3>
                  <p className="text-xs text-muted mt-1">
                    Pantau progres pelaksanaan, PIC (anggota PBI-11), tenggat, dan status setiap milestone & tugas.
                  </p>
                </div>
                {canManageTasks && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      id="btnOpenAddTask"
                      onClick={() => openModal('taskForm', { mode: 'create', defaultType: 'task' })}
                    >
                      <i className="fa-solid fa-plus"></i> Tambah Tugas
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      id="btnOpenAddMilestone"
                      onClick={() =>
                        openModal('taskForm', { mode: 'create', defaultType: 'milestone' })
                      }
                    >
                      <i className="fa-solid fa-flag-checkered"></i> Tambah Milestone
                    </button>
                  </div>
                )}
              </div>

              {/* Progress Summary Banner */}
              <div
                style={{
                  background: 'var(--color-pale-green)',
                  border: '1px solid var(--color-soft-green)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.9rem 1.1rem',
                  marginBottom: '1rem',
                }}
              >
                <div className="flex justify-between items-center mb-2 flex-wrap gap-2">
                  <span className="text-xs font-bold" style={{ color: 'var(--color-deep-green)' }}>
                    PROGRES PELAKSANAAN KESELURUHAN
                  </span>
                  <span className="text-xs font-bold" style={{ color: 'var(--color-deep-green)' }}>
                    {completedTasks} / {activeTasks.length} Item Aktif Selesai ({workspaceData.progressPercent}%)
                  </span>
                </div>
                <div className="dash-stat-progress" style={{ height: '8px', background: '#FFFFFF' }}>
                  <div
                    className="dash-stat-bar"
                    style={{
                      width: `${workspaceData.progressPercent}%`,
                      background: 'var(--color-primary-green)',
                    }}
                  ></div>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div className="flex gap-2 flex-wrap">
                  {[
                    { id: 'aktif', label: `Semua Aktif (${tasks.filter((t) => !t.archived && t.status !== 'Diarsipkan').length})` },
                    { id: 'milestone', label: 'Milestone' },
                    { id: 'task', label: 'Tugas' },
                    { id: 'Dibatalkan', label: 'Dibatalkan' },
                    { id: 'archived', label: `Diarsipkan (${archivedTasks.length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`btn btn-sm ${taskFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setTaskFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="filterPicSelect" className="text-xs text-muted font-semibold">
                    Filter PIC:
                  </label>
                  <select
                    id="filterPicSelect"
                    className="form-select form-select-sm"
                    style={{ width: 'auto', minWidth: '180px' }}
                    value={picFilter}
                    onChange={(e) => setPicFilter(e.target.value)}
                  >
                    <option value="all">Semua PIC</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Task & Milestone List */}
              <div className="flex flex-col gap-3" id="wsMilestonesList">
                {filteredTasks.length === 0 ? (
                  <div
                    className="text-center text-muted"
                    style={{
                      padding: '2.5rem 1rem',
                      background: 'var(--bg-surface)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px dashed var(--border-color)',
                    }}
                  >
                    Tidak ada tugas atau milestone pada kategori filter ini.
                  </div>
                ) : (
                  filteredTasks.map((t) => {
                    const isArchived = Boolean(t.archived || t.status === 'Diarsipkan');
                    const isCancelled = t.status === 'Dibatalkan';
                    const isReferenced =
                      Boolean(t.isReferencedInReport) || referencedTaskIds.has(String(t.id));
                    const isDone = t.status === 'Selesai' || t.completed;
                    const borderColor = isDone
                      ? 'var(--accent-green)'
                      : isCancelled || isArchived
                        ? '#9CA3AF'
                        : 'var(--color-primary-green)';

                    return (
                      <div
                        key={t.id}
                        style={{
                          background: isArchived ? '#F9FAFB' : 'var(--bg-surface)',
                          padding: '1.15rem 1.25rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          borderLeft: `4px solid ${borderColor}`,
                          opacity: isArchived ? 0.85 : 1,
                        }}
                      >
                        <div className="flex justify-between items-start flex-wrap gap-2">
                          <div style={{ flex: '1 1 320px' }}>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span
                                className={`badge ${t.type === 'milestone' ? 'badge-green' : 'badge-sand'}`}
                                style={{ fontSize: '0.7rem' }}
                              >
                                {t.type === 'milestone' ? 'Milestone' : 'Tugas'}
                              </span>
                              {t.milestone && (
                                <span className="text-xs text-muted font-semibold">
                                  {t.milestone}
                                </span>
                              )}
                              {isReferenced && (
                                <span
                                  className="badge badge-sand"
                                  style={{ fontSize: '0.7rem' }}
                                  title="Item ini direferensikan dalam Laporan Progres sehingga akan diarsipkan (bukan dihapus permanen)."
                                >
                                  <i className="fa-solid fa-file-lines"></i> Direferensikan di Laporan
                                </span>
                              )}
                            </div>
                            <h4
                              className="font-bold text-sm"
                              style={{
                                textDecoration: isCancelled ? 'line-through' : 'none',
                                color: 'var(--color-charcoal)',
                              }}
                            >
                              {t.title || t.text}
                            </h4>
                            {t.description && (
                              <p className="text-xs text-muted mt-1">{t.description}</p>
                            )}
                            <div className="flex items-center gap-4 flex-wrap mt-2 text-xs text-muted">
                              <span>
                                <i className="fa-solid fa-user-check"></i> PIC:{' '}
                                <strong style={{ color: 'var(--color-charcoal)' }}>
                                  {t.picName || 'Belum ditentukan'}
                                </strong>
                              </span>
                              <span>
                                <i className="fa-regular fa-calendar"></i> Tenggat:{' '}
                                <strong style={{ color: 'var(--color-charcoal)' }}>
                                  {t.dueDate || '-'}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <span className={`badge ${getStatusBadgeClass(t.status, t.completed)}`}>
                              {t.status || (t.completed ? 'Selesai' : 'Belum Dimulai')}
                            </span>

                            {canManageTasks && !isArchived && (
                              <div className="flex items-center gap-2 flex-wrap">
                                <select
                                  aria-label={`Ubah status ${t.title || t.text}`}
                                  className="form-select form-select-sm"
                                  style={{ width: 'auto', fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                                  value={t.status || (t.completed ? 'Selesai' : 'Belum Dimulai')}
                                  onChange={(e) =>
                                    updateWorkspaceTask(t.id, { status: e.target.value })
                                  }
                                >
                                  <option value="Belum Dimulai">Belum Dimulai</option>
                                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                                  <option value="Selesai">Selesai</option>
                                  <option value="Dibatalkan">Dibatalkan</option>
                                </select>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    openModal('taskForm', { mode: 'edit', task: t })
                                  }
                                >
                                  <i className="fa-solid fa-pen"></i> Edit
                                </button>
                                {!isCancelled && (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => cancelWorkspaceTask(t.id)}
                                  >
                                    Batalkan
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{
                                    color: isReferenced ? 'var(--color-deep-green)' : '#DC2626',
                                  }}
                                  onClick={() => deleteOrArchiveWorkspaceTask(t.id)}
                                >
                                  <i
                                    className={`fa-solid ${isReferenced ? 'fa-box-archive' : 'fa-trash'}`}
                                  ></i>{' '}
                                  {isReferenced ? 'Arsipkan' : 'Hapus'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: ANGGARAN (PBI-16) */}
        {activeTab === 'ws-anggaran' && (
          <div className="ws-tab-content active" id="ws-anggaran">
            <div className="dash-panel">
              <div className="flex justify-between items-start flex-wrap gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Rencana dan Realisasi Anggaran CSR
                    </h3>
                    <span className="badge-pbi">PBI-16</span>
                  </div>
                  <p className="text-xs text-muted">
                    Periode berlaku:{' '}
                    <strong style={{ color: 'var(--color-charcoal)' }}>
                      {budgetPeriods.length > 0 ? budgetPeriods.join(', ') : 'Jan - Des 2026'}
                    </strong>
                  </p>
                </div>

                {canManageTasks && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openModal('budgetForm', { mode: 'create' })}
                  >
                    <i className="fa-solid fa-plus"></i> Tetapkan Pos Anggaran
                  </button>
                )}
              </div>

              {/* Ringkasan Anggaran, Realisasi, Sisa Dana, & Termin Rencana */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '0.85rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div
                  style={{
                    background: 'var(--color-pale-green)',
                    border: '1px solid var(--color-soft-green)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Total Anggaran Disepakati</div>
                  <div className="font-bold text-base mt-1" style={{ color: 'var(--color-charcoal)' }}>
                    {formatRp(totalBudgetPlan)}
                  </div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Total Realisasi Terpakai</div>
                  <div className="font-bold text-base text-green mt-1">
                    {formatRp(totalBudgetRealized)}
                  </div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Sisa Dana Anggaran</div>
                  <div
                    className="font-bold text-base mt-1"
                    style={{ color: totalBudgetRemaining < 0 ? '#DC2626' : 'var(--color-deep-green)' }}
                  >
                    {formatRp(totalBudgetRemaining)}
                  </div>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div className="text-xs text-muted font-semibold">Total Termin Rencana</div>
                  <div className="font-bold text-base mt-1" style={{ color: 'var(--color-charcoal)' }}>
                    {formatRp(totalDisbursementPlan)}
                  </div>
                </div>
              </div>

              {/* Filter Kategori & Status */}
              <div className="flex items-center gap-3 flex-wrap mb-4">
                <select
                  aria-label="Filter kategori anggaran"
                  className="form-select form-select-sm"
                  style={{ width: 'auto', fontSize: '0.8rem' }}
                  value={budgetCategoryFilter}
                  onChange={(e) => setBudgetCategoryFilter(e.target.value)}
                >
                  <option value="all">Semua Kategori</option>
                  {budgetCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter status persetujuan anggaran"
                  className="form-select form-select-sm"
                  style={{ width: 'auto', fontSize: '0.8rem' }}
                  value={budgetStatusFilter}
                  onChange={(e) => setBudgetStatusFilter(e.target.value)}
                >
                  <option value="all">Semua Status</option>
                  <option value="Disetujui">Disetujui</option>
                  <option value="Draft">Draft</option>
                  <option value="Direvisi">Direvisi</option>
                </select>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th>Pos Alokasi & Kategori</th>
                      <th>Periode Berlaku</th>
                      <th>Rencana Anggaran</th>
                      <th>Realisasi</th>
                      <th>Sisa Dana</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBudgetItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center text-muted" style={{ padding: '2rem' }}>
                          Belum ada pos anggaran pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredBudgetItems.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div className="font-bold text-sm" style={{ color: 'var(--color-charcoal)' }}>
                              {b.pos}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap mt-1">
                              <span className="text-xs text-muted">{b.category}</span>
                              {b.isReferencedInTransaction && (
                                <span
                                  className="badge badge-sand"
                                  style={{ fontSize: '0.68rem' }}
                                  title="Pos ini direferensikan oleh transaksi bukti pengeluaran/termin sehingga tidak dapat dihapus permanen."
                                >
                                  <i className="fa-solid fa-link"></i> Tereferensi Transaksi
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="text-xs">{b.period}</td>
                          <td className="font-semibold">{formatRp(b.plan)}</td>
                          <td className="font-bold text-green">{formatRp(b.realized)}</td>
                          <td
                            className="font-semibold"
                            style={{ color: b.remaining < 0 ? '#DC2626' : 'var(--color-charcoal)' }}
                          >
                            {formatRp(b.remaining)}
                          </td>
                          <td>
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`badge ${
                                  b.approvalStatus === 'Disetujui'
                                    ? 'badge-green'
                                    : 'badge-sand'
                                }`}
                                style={{ fontSize: '0.7rem' }}
                              >
                                {b.approvalStatus}
                              </span>
                              <span className="text-xs text-muted">{b.status}</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-1 flex-wrap">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openModal('budgetForm', { mode: 'history', item: b })}
                                title="Lihat riwayat & jejak audit"
                              >
                                <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                              </button>
                              {canManageTasks && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openModal('budgetForm', { mode: 'edit', item: b })}
                                  >
                                    <i className="fa-solid fa-pen"></i> Ubah
                                  </button>
                                  {b.approvalStatus === 'Draft' && (
                                    <button
                                      type="button"
                                      className="btn btn-green btn-sm"
                                      onClick={() =>
                                        approveWorkspaceBudgetItem(
                                          b.id,
                                          'Persetujuan anggaran oleh pengelola proyek',
                                        )
                                      }
                                    >
                                      <i className="fa-solid fa-check"></i> Setujui
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{
                                      color: b.canDeletePermanently
                                        ? '#DC2626'
                                        : 'var(--color-deep-green)',
                                    }}
                                    onClick={() =>
                                      deleteOrReviseWorkspaceBudgetItem(
                                        b.id,
                                        b.canDeletePermanently
                                          ? 'Hapus draft anggaran belum disetujui'
                                          : 'Revisi anggaran dengan jejak audit',
                                      )
                                    }
                                    title={
                                      b.canDeletePermanently
                                        ? 'Hapus permanen draft anggaran'
                                        : 'Catat revisi dengan jejak audit (tidak dihapus permanen)'
                                    }
                                  >
                                    <i
                                      className={`fa-solid ${
                                        b.canDeletePermanently ? 'fa-trash' : 'fa-file-shield'
                                      }`}
                                    ></i>{' '}
                                    {b.canDeletePermanently ? 'Hapus Draft' : 'Revisi Audit'}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: TERMIN PENCAIRAN DANA (PBI-17) */}
        {activeTab === 'ws-termin' && (
          <div className="ws-tab-content active" id="ws-termin">
            <div className="dash-panel">
              <div className="flex justify-between items-center flex-wrap gap-2 mb-4">
                <div>
                  <h3 className="font-bold text-base">Termin Pencairan Dana Program</h3>
                  <p className="text-xs text-muted">
                    Total Termin Rencana:{' '}
                    <strong style={{ color: 'var(--color-charcoal)' }}>
                      {formatRp(totalDisbursementPlan)}
                    </strong>{' '}
                    (dari total anggaran {formatRp(totalBudgetPlan)})
                  </p>
                </div>
              </div>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Tahap Termin</th>
                    <th>Nominal Dana</th>
                    <th>Tanggal Cair</th>
                    <th>Status Termin</th>
                    <th>Bukti Transfer & Aksi</th>
                  </tr>
                </thead>
                <tbody id="wsDisbursementList">
                  {disbursements.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.termin}</strong></td>
                      <td className="font-bold text-green">{d.amount}</td>
                      <td>{d.date}</td>
                      <td>
                        <span
                          className={`badge ${d.status === 'Dicairkan' ? 'badge-green' : 'badge-sand'}`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => showToast(`Mengunduh dokumen bukti transfer: ${d.proof}`)}
                          >
                            Lihat Bukti
                          </button>
                          {canManageTasks && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                const currentVal = parseRupiah(d.amountValue ?? d.amount);
                                const raw = window.prompt(
                                  `Sesuaikan nominal untuk ${d.termin} (Rp):`,
                                  String(currentVal),
                                );
                                if (raw === null) return;
                                const nextNum = Number(raw);
                                if (!Number.isFinite(nextNum) || nextNum < 0) {
                                  showToast('Nominal termin harus berupa angka >= 0.', 'fa-circle-exclamation');
                                  return;
                                }
                                updateWorkspaceDisbursement(d.id, {
                                  amount: formatRp(nextNum),
                                  amountValue: nextNum,
                                });
                              }}
                            >
                              <i className="fa-solid fa-pen"></i> Sesuaikan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 9: BUKTI PENGELUARAN (PBI-18) */}
        {activeTab === 'ws-bukti' && (
          <div className="ws-tab-content active" id="ws-bukti">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Bukti Pengeluaran & Nota Terverifikasi</h3>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  onClick={() => showToast('Simulasi unggah kwitansi/invoice berhasil!')}
                >
                  <i className="fa-solid fa-file-invoice-dollar"></i> Unggah Bukti Baru
                </button>
              </div>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Keterangan Bukti Pengeluaran</th>
                    <th>Nominal Nota</th>
                    <th>Tanggal Transaksi</th>
                    <th>Nama File Dokumen</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Nota Pembelian Bibit Mangrove CV Tani Bahari</td>
                    <td className="font-bold">Rp 180.000.000</td>
                    <td>22 Jan 2026</td>
                    <td className="text-xs text-muted">Invoice_Bibit_1.pdf</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh nota invoice...')}
                      >
                        Lihat Nota
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>Kwitansi Upah Padat Karya Tanam Nelayan Sayung</td>
                    <td className="font-bold">Rp 65.000.000</td>
                    <td>10 Feb 2026</td>
                    <td className="text-xs text-muted">Kwitansi_Padat_Karya.pdf</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh kwitansi...')}
                      >
                        Lihat Nota
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>Nota Bambu Pemecah Ombak & Pasak Pantai</td>
                    <td className="font-bold">Rp 95.000.000</td>
                    <td>28 Feb 2026</td>
                    <td className="text-xs text-muted">Nota_Bambu_Pemecah.pdf</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh nota...')}
                      >
                        Lihat Nota
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 10: LAPORAN PROGRES (PBI-19 & 21) */}
        {activeTab === 'ws-laporan' && (
          <div className="ws-tab-content active" id="ws-laporan">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Laporan Kemajuan Program CSR</h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => showToast('Form serah terima laporan progres dibuka!')}
                >
                  <i className="fa-solid fa-file-circle-check"></i> Unggah Laporan Progres
                </button>
              </div>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Judul Laporan</th>
                    <th>Tanggal Unggah</th>
                    <th>Status Review</th>
                    <th>Catatan Verifikator</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Laporan Kemajuan Triwulan I (Jan - Mar 2026)</strong></td>
                    <td>05 Apr 2026</td>
                    <td><span className="badge badge-green">Disetujui Perusahaan</span></td>
                    <td className="text-xs text-muted">Target penanaman kloter 1 tercapai sesuai KAK.</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh laporan...')}
                      >
                        Unduh
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Laporan Kemajuan Triwulan II (Apr - Jun 2026)</strong></td>
                    <td>10 Jul 2026</td>
                    <td><span className="badge badge-green">Disetujui Perusahaan</span></td>
                    <td className="text-xs text-muted">Pelatihan silvofishery terlaksana dengan baik.</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Mengunduh laporan...')}
                      >
                        Unduh
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 11: INDIKATOR DAMPAK ESG (PBI-20 & 22) */}
        {activeTab === 'ws-dampak' && (
          <div className="ws-tab-content active" id="ws-dampak">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-bold text-base">Pengukuran Dampak Sosial & Lingkungan (ESG)</h3>
                  <p className="text-xs text-muted">
                    Indikator terverifikasi berbasis sains dan metodologi lapangan
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => showToast('Ringkasan dampak ESG berhasil diekspor!')}
                >
                  <i className="fa-solid fa-file-pdf"></i> Ekspor Ringkasan Dampak
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.25rem',
                  }}
                >
                  <span className="text-xs text-muted font-bold">BIBIT MANGROVE TERTANAM</span>
                  <p className="text-2xl font-bold text-green mt-1">10.000 / 15.000 Pohon</p>
                  <span className="badge badge-green text-xs mt-2">
                    66.7% Tercapai (Survival Rate 89%)
                  </span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.25rem',
                  }}
                >
                  <span className="text-xs text-muted font-bold">ESTIMASI PENYERAPAN KARBON</span>
                  <p className="text-2xl font-bold text-primary mt-1">128 Ton CO2 eq/th</p>
                  <span className="badge badge-sand text-xs mt-2">Metrik IPCC Sesuai Target</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.25rem',
                  }}
                >
                  <span className="text-xs text-muted font-bold">KELOMPOK NELAYAN TERBINA</span>
                  <p className="text-2xl font-bold text-primary mt-1">4 Kelompok (60 Nelayan)</p>
                  <span className="badge badge-green text-xs mt-2">Kenaikan Pendapatan +32%</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.25rem',
                  }}
                >
                  <span className="text-xs text-muted font-bold">PANJANG PANTAI TERLINDUNGI</span>
                  <p className="text-2xl font-bold text-primary mt-1">400 Meter</p>
                  <span className="badge badge-green text-xs mt-2">Erosi Pantai Turun 95%</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

