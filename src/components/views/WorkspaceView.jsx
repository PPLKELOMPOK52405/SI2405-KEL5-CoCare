'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';

// Matriks Peran Proyek (PBI-11 COCARE-56)
const ROLE_CATEGORIES = [
  {
    category: 'Pengelola Utama Proyek',
    badge: 'Penanggung Jawab',
    badgeColor: '#E8F5E9',
    badgeTextColor: '#2E7D32',
    roles: [
      {
        name: 'Project Sponsor',
        desc: 'Inisiator utama, penanggung jawab anggaran & kemitraan strategis.',
        icon: 'fa-solid fa-crown',
      },
      {
        name: 'Field Project Lead',
        desc: 'Pemimpin operasional lapangan dan koordinasi tim pelaksana.',
        icon: 'fa-solid fa-compass-drafting',
      },
    ],
  },
  {
    category: 'Spesialis Teknis & Tata Kelola',
    badge: 'Spesialis',
    badgeColor: '#E3F2FD',
    badgeTextColor: '#1565C0',
    roles: [
      {
        name: 'CSR Finance PIC',
        desc: 'Pengelola alokasi anggaran, termin dana, dan verifikasi kuitansi.',
        icon: 'fa-solid fa-wallet',
      },
      {
        name: 'M&E Specialist',
        desc: 'Pemantauan indikator capaian, milestone target, & evaluasi dampak.',
        icon: 'fa-solid fa-chart-line',
      },
      {
        name: 'ESG Reporting Specialist',
        desc: 'Penyusunan laporan standar keberlanjutan & kepatuhan metrik ESG.',
        icon: 'fa-solid fa-leaf',
      },
    ],
  },
  {
    category: 'Koordinasi & Lapangan',
    badge: 'Operasional',
    badgeColor: '#FFF3E0',
    badgeTextColor: '#E65100',
    roles: [
      {
        name: 'Project Coordinator',
        desc: 'Pengatur timeline kerja harian dan komunikasi lintas pihak.',
        icon: 'fa-solid fa-calendar-check',
      },
      {
        name: 'Field Officer',
        desc: 'Pelaksana teknis kegiatan dan pendampingan warga di lapangan.',
        icon: 'fa-solid fa-person-digging',
      },
    ],
  },
];

export default function WorkspaceView() {
  const {
    workspaceData,
    currentRole,
    isMembersLoading,
    membersError,
    fetchWorkspaceMembers,
    updateWorkspaceMemberRole,
    removeWorkspaceMember,
    addWorkspaceDocument,
    updateWorkspaceDocument,
    removeWorkspaceDocument,
    toggleTaskStatus,
    sendWorkspaceMessage,
    openModal,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState(workspaceData.currentTab || 'ws-ringkasan');
  const [chatInput, setChatInput] = useState('');

  // Editing and removing member state (COCARE-56 AC-3, AC-4)
  const [editingMember, setEditingMember] = useState(null);
  const [newRoleInput, setNewRoleInput] = useState('');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  const [confirmRemoveMember, setConfirmRemoveMember] = useState(null);
  const [isRemovingMember, setIsRemovingMember] = useState(false);

  // Document states (PBI-12 Dokumen & MoU)
  const [isUploadDocModalOpen, setIsUploadDocModalOpen] = useState(false);
  const [docNameInput, setDocNameInput] = useState('');
  const [docCategoryInput, setDocCategoryInput] = useState('MoU Bersama');
  const [docFileError, setDocFileError] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');

  const [editingDoc, setEditingDoc] = useState(null);
  const [editDocName, setEditDocName] = useState('');
  const [editDocCategory, setEditDocCategory] = useState('');
  const [editDocVersion, setEditDocVersion] = useState('v1.0');

  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState(null);
  const [deleteDocReason, setDeleteDocReason] = useState('');

  // Fetch / refresh project members when entering ws-anggota tab
  useEffect(() => {
    if (activeTab === 'ws-anggota' && fetchWorkspaceMembers) {
      fetchWorkspaceMembers();
    }
  }, [activeTab, fetchWorkspaceMembers]);

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    sendWorkspaceMessage(chatInput.trim());
    setChatInput('');
  };

  const members = workspaceData.members || [];
  const tasks = workspaceData.tasks || [];
  const disbursements = workspaceData.disbursements || [];
  const messages = workspaceData.messages || [];

  // PBI-11 Safety Guards (AC-3, AC-4)
  const primaryLeads = useMemo(() => {
    return members.filter(
      (m) => m.role === 'Project Sponsor' || m.role === 'Field Project Lead'
    );
  }, [members]);

  const isEditingLastLead = useMemo(() => {
    if (!editingMember) return false;
    const isCurrentLead = ['Project Sponsor', 'Field Project Lead'].includes(editingMember.role);
    if (!isCurrentLead) return false;
    const remainingLeads = primaryLeads.filter((m) => String(m.id) !== String(editingMember.id));
    return remainingLeads.length === 0;
  }, [editingMember, primaryLeads]);

  const isSelectedRoleInvalidForLastLead =
    isEditingLastLead && !['Project Sponsor', 'Field Project Lead'].includes(newRoleInput);

  const isRemovingLastLead = useMemo(() => {
    if (!confirmRemoveMember) return false;
    const isTargetLead = ['Project Sponsor', 'Field Project Lead'].includes(confirmRemoveMember.role);
    if (!isTargetLead) return false;
    const remainingLeads = primaryLeads.filter((m) => String(m.id) !== String(confirmRemoveMember.id));
    return remainingLeads.length === 0;
  }, [confirmRemoveMember, primaryLeads]);

  const isOnlyOneMemberTotal = members.length <= 1;

  const completedTasks = tasks.filter((t) => t.completed).length;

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
                  {completedTasks} / {tasks.length} Tugas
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
                      {completedTasks} dari {tasks.length} Selesai
                    </span>
                  </div>
                  {tasks.map((t) => (
                    <div
                      key={t.id}
                      className={`task-item-row ${t.completed ? 'completed' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`custom-checkbox ${t.completed ? 'checked' : ''}`}
                          onClick={() => toggleTaskStatus(t.id)}
                          role="button"
                          tabIndex={0}
                        >
                          {t.completed && <i className="fa-solid fa-check text-xs"></i>}
                        </div>
                        <div>
                          <p className="task-text text-sm font-semibold">{t.text}</p>
                          <span className="text-xs text-muted">{t.milestone}</span>
                        </div>
                      </div>
                      <span
                        className={`badge ${t.completed ? 'badge-green' : 'badge-sand'} text-xs`}
                      >
                        {t.completed ? 'Selesai' : 'Belum Selesai'}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  className="flex gap-2 mt-4 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => showToast('Membuka modal tambah tugas baru...')}
                  >
                    <i className="fa-solid fa-plus"></i> Tambah Tugas Proyek
                  </button>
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

        {/* TAB 2: ANGGOTA & PERAN (PBI-11 - Read & Display Project Members) */}
        {activeTab === 'ws-anggota' && (
          <div className="ws-tab-content active" id="ws-anggota">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge-pbi">PBI-11</span>
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Anggota Tim Kolaborasi & Hak Akses
                    </h3>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Daftar anggota tim proyek {workspaceData.projectName || 'kolaborasi'}, peran tanggung jawab, dan status keanggotaan aktif.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fetchWorkspaceMembers && fetchWorkspaceMembers()}
                    title="Segarkan data anggota"
                    disabled={isMembersLoading}
                  >
                    <i className={`fa-solid fa-arrows-rotate ${isMembersLoading ? 'fa-spin' : ''}`}></i>{' '}
                    <span>Segarkan</span>
                  </button>
                  {currentRole !== 'Pengunjung' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      id="btnOpenAddMember"
                      onClick={() => openModal('addMember')}
                    >
                      <i className="fa-solid fa-user-plus"></i> Tambah Anggota
                    </button>
                  )}
                </div>
              </div>

              {/* Error State */}
              {membersError && (
                <div
                  style={{
                    padding: '1rem',
                    marginBottom: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#DC2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-exclamation"></i>
                    <span>{membersError}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fetchWorkspaceMembers && fetchWorkspaceMembers()}
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {/* Loading State */}
              {isMembersLoading ? (
                <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                  <i
                    className="fa-solid fa-spinner fa-spin text-green"
                    style={{ fontSize: '1.8rem', marginBottom: '0.75rem' }}
                  ></i>
                  <p className="text-sm text-muted font-medium">Memuat daftar anggota proyek...</p>
                </div>
              ) : (
                /* Responsive Table Container */
                <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="editorial-table">
                    <thead>
                      <tr>
                        <th>Nama Anggota</th>
                        <th>Peran dalam Proyek</th>
                        <th>Organisasi Asal</th>
                        <th>Email Akun</th>
                        <th>Status</th>
                        {currentRole !== 'Pengunjung' && <th style={{ textAlign: 'center' }}>Aksi</th>}
                      </tr>
                    </thead>
                    <tbody id="wsMembersList">
                      {members.length === 0 ? (
                        /* Empty State */
                        <tr>
                          <td colSpan={currentRole !== 'Pengunjung' ? 6 : 5} className="text-center text-muted" style={{ padding: '3rem 1rem' }}>
                            <div
                              style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                background: 'var(--bg-surface)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '0.75rem',
                              }}
                            >
                              <i className="fa-solid fa-users text-muted" style={{ fontSize: '1.4rem' }}></i>
                            </div>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                              Belum ada anggota tim terdaftar
                            </h4>
                            <p className="text-xs text-muted mt-1" style={{ maxWidth: '360px', margin: '0.25rem auto 1rem auto' }}>
                              Workspace proyek ini belum memiliki anggota tambahan selain inisiator.
                            </p>
                            {currentRole !== 'Pengunjung' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openModal('addMember')}
                              >
                                <i className="fa-solid fa-user-plus"></i> Tambah Anggota Pertama
                              </button>
                            )}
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
                            <tr key={m.id || idx}>
                              <td>
                                <div className="flex items-center gap-2">
                                  <div
                                    style={{
                                      width: '28px',
                                      height: '28px',
                                      borderRadius: '50%',
                                      background: 'var(--color-pale-green)',
                                      color: 'var(--color-deep-green)',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                    }}
                                  >
                                    {(m.name || 'U').slice(0, 1).toUpperCase()}
                                  </div>
                                  <strong>{m.name}</strong>
                                </div>
                              </td>
                              <td>
                                <span className={`badge ${badgeClass}`}>{m.role}</span>
                              </td>
                              <td>{m.org || '-'}</td>
                              <td>
                                <span style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{m.email}</span>
                              </td>
                              <td>
                                <span className="badge badge-green" style={{ fontSize: '0.7rem' }}>
                                  <i className="fa-solid fa-circle-check" style={{ fontSize: '0.65rem' }}></i> Aktif
                                </span>
                              </td>
                              {currentRole !== 'Pengunjung' && (
                                <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                  <div className="flex items-center justify-center gap-2">
                                    <button
                                      type="button"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        padding: '0.4rem 0.8rem',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        color: 'var(--color-primary-green)',
                                        background: 'var(--color-pale-green)',
                                        border: '1px solid #D2E0CE',
                                        borderRadius: 'var(--radius-pill)',
                                        cursor: 'pointer',
                                        transition: 'all 0.18s ease',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#E2ECD8';
                                        e.currentTarget.style.borderColor = 'var(--color-primary-green)';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.background = 'var(--color-pale-green)';
                                        e.currentTarget.style.borderColor = '#D2E0CE';
                                        e.currentTarget.style.transform = 'none';
                                      }}
                                      onClick={() => {
                                        setEditingMember(m);
                                        setNewRoleInput(m.role);
                                      }}
                                      title={`Ubah peran ${m.name}`}
                                    >
                                      <i className="fa-solid fa-user-pen" style={{ fontSize: '0.75rem' }}></i>
                                      <span>Ubah Peran</span>
                                    </button>

                                    <button
                                      type="button"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        padding: '0.4rem 0.8rem',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        color: '#DC2626',
                                        background: '#FEF2F2',
                                        border: '1px solid #FECACA',
                                        borderRadius: 'var(--radius-pill)',
                                        cursor: 'pointer',
                                        transition: 'all 0.18s ease',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#FEE2E2';
                                        e.currentTarget.style.borderColor = '#DC2626';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.background = '#FEF2F2';
                                        e.currentTarget.style.borderColor = '#FECACA';
                                        e.currentTarget.style.transform = 'none';
                                      }}
                                      onClick={() => setConfirmRemoveMember(m)}
                                      title={`Keluarkan ${m.name} dari proyek`}
                                    >
                                      <i className="fa-solid fa-user-minus" style={{ fontSize: '0.75rem' }}></i>
                                      <span>Keluarkan</span>
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Dialog: Ubah Peran Anggota Proyek (COCARE-56 AC-3 Premium UX) */}
            {editingMember && (
              <div
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(16, 23, 27, 0.72)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  zIndex: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1.25rem',
                }}
                onClick={() => !isUpdatingRole && setEditingMember(null)}
              >
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    maxWidth: '620px',
                    width: '100%',
                    maxHeight: '92vh',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'fadeInModal 0.2s ease-out',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div
                    style={{
                      padding: '1.25rem 1.75rem',
                      borderBottom: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="badge-pbi" style={{ fontSize: '0.68rem', padding: '0.15rem 0.5rem' }}>
                          PBI-11 • Matriks Otorisasi
                        </span>
                      </div>
                      <h3
                        style={{
                          fontSize: '1.18rem',
                          fontWeight: 800,
                          color: 'var(--color-charcoal)',
                          margin: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <i className="fa-solid fa-user-gear text-green"></i> Ubah Peran Anggota Tim
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={isUpdatingRole}
                      onClick={() => setEditingMember(null)}
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        border: 'none',
                        background: 'rgba(0,0,0,0.05)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-muted-gray)',
                        fontSize: '1.3rem',
                        lineHeight: 1,
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.1)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,0,0,0.05)')}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Body Content (Scrollable) */}
                  <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1 }}>
                    {/* Profil Anggota Card */}
                    <div
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '16px',
                        padding: '1rem 1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.85rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            background: 'var(--color-pale-green)',
                            color: 'var(--color-deep-green)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1rem',
                            fontWeight: 800,
                            border: '1px solid #D2E0CE',
                          }}
                        >
                          {(editingMember.name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            {editingMember.name}
                          </h4>
                          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-muted-gray)' }}>
                            <i className="fa-regular fa-envelope mr-1"></i> {editingMember.email} •{' '}
                            <i className="fa-regular fa-building mr-1"></i> {editingMember.org || '-'}
                          </p>
                        </div>
                      </div>
                      <span className="badge badge-green" style={{ fontSize: '0.72rem', padding: '0.3rem 0.65rem' }}>
                        <i className="fa-solid fa-circle-check"></i> Anggota Aktif
                      </span>
                    </div>

                    {/* Live Diff Role Comparison */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.85rem 1.25rem',
                        background: '#FAF8F5',
                        borderRadius: '14px',
                        border: '1px solid #E6E0D6',
                        marginBottom: '1.5rem',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            textTransform: 'uppercase',
                            fontWeight: 800,
                            letterSpacing: '0.04em',
                            color: 'var(--color-muted-gray)',
                            display: 'block',
                            marginBottom: '0.3rem',
                          }}
                        >
                          Peran Saat Ini
                        </span>
                        <span className="badge badge-sand" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                          {editingMember.role}
                        </span>
                      </div>

                      <div
                        style={{
                          padding: '0 1rem',
                          color: 'var(--color-primary-green)',
                          fontSize: '1.2rem',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <i className="fa-solid fa-arrow-right"></i>
                      </div>

                      <div style={{ flex: 1, textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            textTransform: 'uppercase',
                            fontWeight: 800,
                            letterSpacing: '0.04em',
                            color: 'var(--color-muted-gray)',
                            display: 'block',
                            marginBottom: '0.3rem',
                          }}
                        >
                          Peran Baru Terpilih
                        </span>
                        <span
                          className={`badge ${
                            newRoleInput === editingMember.role ? 'badge-sand' : 'badge-green'
                          }`}
                          style={{ fontSize: '0.82rem', fontWeight: 700 }}
                        >
                          {newRoleInput || editingMember.role}
                        </span>
                      </div>
                    </div>

                    {/* Matriks Peran Berkelompok */}
                    <div className="mb-2">
                      <label
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: 'var(--color-charcoal)',
                          display: 'block',
                          marginBottom: '0.65rem',
                        }}
                      >
                        Pilih Peran Baru dari Matriks Hak Akses <span className="text-danger">*</span>
                      </label>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                        {ROLE_CATEGORIES.map((cat, cIdx) => (
                          <div key={cIdx}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                marginBottom: '0.5rem',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.03em',
                                  color: cat.badgeTextColor,
                                  background: cat.badgeColor,
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: 'var(--radius-pill)',
                                }}
                              >
                                {cat.badge}
                              </span>
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                                {cat.category}
                              </span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.5rem' }}>
                              {cat.roles.map((r) => {
                                const isSelected = newRoleInput === r.name;
                                const isCurrent = editingMember.role === r.name;

                                return (
                                  <div
                                    key={r.name}
                                    onClick={() => !isUpdatingRole && setNewRoleInput(r.name)}
                                    style={{
                                      padding: '0.75rem 0.9rem',
                                      borderRadius: '12px',
                                      border: isSelected
                                        ? '2px solid var(--color-primary-green)'
                                        : '1px solid var(--border-color)',
                                      background: isSelected ? 'var(--color-pale-green)' : '#FFFFFF',
                                      cursor: isUpdatingRole ? 'not-allowed' : 'pointer',
                                      transition: 'all 0.15s ease',
                                      display: 'flex',
                                      alignItems: 'flex-start',
                                      gap: '0.65rem',
                                      position: 'relative',
                                      boxShadow: isSelected ? '0 2px 6px rgba(83, 111, 80, 0.15)' : 'none',
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: '18px',
                                        height: '18px',
                                        borderRadius: '50%',
                                        border: isSelected
                                          ? '5px solid var(--color-primary-green)'
                                          : '2px solid var(--color-border-neutral)',
                                        background: '#FFFFFF',
                                        marginTop: '0.1rem',
                                        flexShrink: 0,
                                        transition: 'all 0.15s ease',
                                      }}
                                    ></div>
                                    <div style={{ flex: 1 }}>
                                      <div className="flex items-center justify-between gap-1">
                                        <strong style={{ fontSize: '0.84rem', color: 'var(--color-charcoal)' }}>
                                          {r.name}
                                        </strong>
                                        {isCurrent && (
                                          <span
                                            style={{
                                              fontSize: '0.65rem',
                                              padding: '0.1rem 0.4rem',
                                              borderRadius: '4px',
                                              background: '#ECE7DC',
                                              color: 'var(--color-muted-gray)',
                                              fontWeight: 600,
                                            }}
                                          >
                                            Saat Ini
                                          </span>
                                        )}
                                      </div>
                                      <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.72rem', color: 'var(--color-muted-gray)', lineHeight: 1.35 }}>
                                        {r.desc}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Warning jika ini pengelola utama terakhir dan ingin diubah ke non-lead */}
                    {isSelectedRoleInvalidForLastLead && (
                      <div
                        style={{
                          marginTop: '1.25rem',
                          padding: '0.85rem 1rem',
                          background: '#FEF2F2',
                          border: '1px solid #FECACA',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation" style={{ color: '#DC2626', marginTop: '0.15rem' }}></i>
                        <div>
                          <h5 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#B91C1C' }}>
                            Perubahan Peran Dibatasi Sistem
                          </h5>
                          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: '#DC2626', lineHeight: 1.4 }}>
                            <strong>{editingMember.name}</strong> saat ini merupakan satu-satunya pengelola utama aktif ({editingMember.role}) pada workspace ini.
                            Sistem mewajibkan minimal satu pengelola utama (Project Sponsor atau Field Project Lead). Tetapkan anggota lain sebagai pengelola utama terlebih dahulu sebelum mengganti peran ini.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div
                    style={{
                      padding: '1.15rem 1.75rem',
                      borderTop: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                    }}
                  >
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-muted-gray)' }}>
                      <i className="fa-solid fa-shield-halved text-green mr-1"></i> Perubahan peran langsung berlaku pada hak akses modul.
                    </p>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ borderRadius: 'var(--radius-pill)', padding: '0.45rem 1.1rem' }}
                        disabled={isUpdatingRole}
                        onClick={() => setEditingMember(null)}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        id="btnSubmitEditRole"
                        className="btn btn-primary btn-sm"
                        style={{
                          borderRadius: 'var(--radius-pill)',
                          padding: '0.45rem 1.25rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                        }}
                        disabled={
                          isUpdatingRole ||
                          !newRoleInput ||
                          newRoleInput === editingMember.role ||
                          isSelectedRoleInvalidForLastLead
                        }
                        onClick={async () => {
                          setIsUpdatingRole(true);
                          const res = await updateWorkspaceMemberRole(editingMember.id, newRoleInput);
                          setIsUpdatingRole(false);
                          if (res.success) {
                            setEditingMember(null);
                          }
                        }}
                      >
                        {isUpdatingRole ? (
                          <>
                            <i className="fa-solid fa-spinner fa-spin"></i> Menyimpan...
                          </>
                        ) : newRoleInput === editingMember.role ? (
                          'Peran Sama'
                        ) : isSelectedRoleInvalidForLastLead ? (
                          'Peran Dibatasi'
                        ) : (
                          <>
                            <i className="fa-solid fa-check"></i> Simpan Perubahan Peran
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Dialog: Konfirmasi Keluarkan Anggota (COCARE-56 AC-4 Premium UX) */}
            {confirmRemoveMember && (
              <div
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(16, 23, 27, 0.72)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  zIndex: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1.25rem',
                }}
                onClick={() => !isRemovingMember && setConfirmRemoveMember(null)}
              >
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    maxWidth: '540px',
                    width: '100%',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    border: '1px solid #FECACA',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'fadeInModal 0.2s ease-out',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Danger Header */}
                  <div
                    style={{
                      padding: '1.25rem 1.75rem',
                      borderBottom: '1px solid #FEE2E2',
                      background: '#FFF5F5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                          color: '#DC2626',
                          background: '#FEE2E2',
                          padding: '0.15rem 0.5rem',
                          borderRadius: 'var(--radius-pill)',
                          display: 'inline-block',
                          marginBottom: '0.25rem',
                        }}
                      >
                        Pencabutan Hak Akses Tim
                      </span>
                      <h3
                        style={{
                          fontSize: '1.18rem',
                          fontWeight: 800,
                          color: '#B91C1C',
                          margin: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation"></i> Konfirmasi Keluarkan Anggota
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={isRemovingMember}
                      onClick={() => setConfirmRemoveMember(null)}
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        border: 'none',
                        background: 'rgba(220, 38, 38, 0.08)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#B91C1C',
                        fontSize: '1.3rem',
                        lineHeight: 1,
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(220, 38, 38, 0.15)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(220, 38, 38, 0.08)')}
                      aria-label="Tutup"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Body Content */}
                  <div style={{ padding: '1.5rem 1.75rem' }}>
                    <p style={{ margin: '0 0 1rem 0', fontSize: '0.92rem', color: 'var(--color-charcoal)', lineHeight: 1.5 }}>
                      Apakah Anda yakin ingin mengeluarkan anggota tim berikut dari workspace proyek?
                    </p>

                    {/* Member Summary Card */}
                    <div
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '16px',
                        padding: '1rem 1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          background: '#FEE2E2',
                          color: '#B91C1C',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.05rem',
                          fontWeight: 800,
                          border: '1px solid #FECACA',
                          flexShrink: 0,
                        }}
                      >
                        {(confirmRemoveMember.name || 'U').slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                            {confirmRemoveMember.name}
                          </h4>
                          <span className="badge badge-sand" style={{ fontSize: '0.72rem' }}>
                            {confirmRemoveMember.role}
                          </span>
                        </div>
                        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-muted-gray)' }}>
                          <i className="fa-regular fa-envelope mr-1"></i> {confirmRemoveMember.email} •{' '}
                          <i className="fa-regular fa-building mr-1"></i> {confirmRemoveMember.org || '-'}
                        </p>
                      </div>
                    </div>

                    {/* Dampak & Konsekuensi Checklist */}
                    <div
                      style={{
                        background: '#FFF8F8',
                        border: '1px solid #FEE2E2',
                        borderRadius: '14px',
                        padding: '1rem 1.15rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#B91C1C',
                          display: 'block',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <i className="fa-solid fa-circle-exclamation mr-1"></i> Dampak Pengeluaran Anggota:
                      </span>
                      <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.78rem', color: '#7F1D1D', lineHeight: 1.55 }}>
                        <li>Akses login akun ini ke ruang kerja proyek akan dicabut seketika.</li>
                        <li>Hak approval alokasi dana, milestone tugas, dan pengunggahan MoU akan dinonaktifkan.</li>
                        <li style={{ color: 'var(--color-deep-green)' }}>
                          <i className="fa-solid fa-check text-green mr-1"></i> Dokumen dan riwayat kontribusi yang telah diselesaikan sebelumnya tetap aman tercatat dalam sistem.
                        </li>
                      </ul>
                    </div>

                    {/* Block Warning jika Target adalah Lead Utama Terakhir atau Anggota Terakhir */}
                    {(isRemovingLastLead || isOnlyOneMemberTotal) && (
                      <div
                        style={{
                          padding: '0.9rem 1rem',
                          background: '#FEF2F2',
                          border: '2px solid #DC2626',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                        }}
                      >
                        <i className="fa-solid fa-ban" style={{ color: '#DC2626', fontSize: '1.1rem', marginTop: '0.1rem' }}></i>
                        <div>
                          <h5 style={{ margin: 0, fontSize: '0.84rem', fontWeight: 800, color: '#B91C1C' }}>
                            Aksi Ditolak oleh Aturan Keamanan Proyek
                          </h5>
                          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.76rem', color: '#991B1B', lineHeight: 1.45 }}>
                            {isRemovingLastLead
                              ? `Sistem mencegah pengeluaran "${confirmRemoveMember.name}" karena beliau adalah satu-satunya pengelola utama aktif (${confirmRemoveMember.role}). Ruang kolaborasi wajib memiliki minimal 1 pengelola utama.`
                              : 'Proyek wajib memiliki minimal 1 anggota aktif terdaftar.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Danger Footer */}
                  <div
                    style={{
                      padding: '1.15rem 1.75rem',
                      borderTop: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '0.75rem',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ borderRadius: 'var(--radius-pill)', padding: '0.45rem 1.1rem' }}
                      disabled={isRemovingMember}
                      onClick={() => setConfirmRemoveMember(null)}
                    >
                      Batal, Pertahankan Anggota
                    </button>
                    <button
                      type="button"
                      id="btnSubmitRemoveMember"
                      className="btn btn-sm"
                      style={{
                        background: '#DC2626',
                        color: '#FFFFFF',
                        border: '1px solid #B91C1C',
                        fontWeight: 700,
                        borderRadius: 'var(--radius-pill)',
                        padding: '0.45rem 1.25rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        opacity: isRemovingLastLead || isOnlyOneMemberTotal ? 0.5 : 1,
                        cursor: isRemovingLastLead || isOnlyOneMemberTotal ? 'not-allowed' : 'pointer',
                        boxShadow: '0 2px 4px rgba(220, 38, 38, 0.2)',
                      }}
                      disabled={isRemovingMember || isRemovingLastLead || isOnlyOneMemberTotal}
                      onClick={async () => {
                        setIsRemovingMember(true);
                        const res = await removeWorkspaceMember(confirmRemoveMember.id, confirmRemoveMember.name);
                        setIsRemovingMember(false);
                        if (res.success) {
                          setConfirmRemoveMember(null);
                        }
                      }}
                    >
                      {isRemovingMember ? (
                        <>
                          <i className="fa-solid fa-spinner fa-spin"></i> Memproses Pengeluaran...
                        </>
                      ) : isRemovingLastLead || isOnlyOneMemberTotal ? (
                        'Aksi Dicegah Sistem'
                      ) : (
                        <>
                          <i className="fa-solid fa-user-xmark"></i> Ya, Keluarkan Anggota
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DOKUMEN & MOU (PBI-12) */}
        {activeTab === 'ws-dokumen' && (
          <div className="ws-tab-content active" id="ws-dokumen">
            <div className="dash-panel">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge-pbi">PBI-12</span>
                    <h3 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      Dokumen Kerja Sama & Nota Kesepahaman (MoU)
                    </h3>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Repositori dokumen legal, MoU kemitraan, kerangka acuan kerja, dan audit trail versi dokumen proyek.
                  </p>
                </div>
                {currentRole !== 'Pengunjung' && (
                  <button
                    type="button"
                    className="btn btn-green btn-sm"
                    id="btnUploadDocModal"
                    onClick={() => {
                      setDocNameInput('');
                      setDocCategoryInput('MoU Bersama');
                      setDocFileError('');
                      setSelectedFileName('');
                      setIsUploadDocModalOpen(true);
                    }}
                  >
                    <i className="fa-solid fa-upload"></i> Unggah Dokumen Baru
                  </button>
                )}
              </div>

              <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table className="editorial-table">
                  <thead>
                    <tr>
                      <th style={{ minWidth: '220px' }}>Nama Dokumen</th>
                      <th style={{ minWidth: '140px' }}>Kategori</th>
                      <th style={{ minWidth: '110px' }}>Tanggal Unggah</th>
                      <th style={{ minWidth: '130px' }}>Status Legalitas</th>
                      <th style={{ minWidth: '200px', textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody id="wsDocumentsList">
                    {(workspaceData.documents || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                          Belum ada dokumen yang diunggah pada proyek ini.
                        </td>
                      </tr>
                    ) : (
                      (workspaceData.documents || []).map((doc) => (
                        <tr key={doc.id} id={`docRow_${doc.id}`}>
                          <td>
                            <strong>{doc.name}</strong>
                            {doc.version && (
                              <span className="badge badge-sand ml-2" style={{ fontSize: '0.68rem' }}>
                                {doc.version}
                              </span>
                            )}
                          </td>
                          <td>{doc.type}</td>
                          <td>{doc.date}</td>
                          <td>
                            <span
                              className={`badge ${
                                doc.status?.includes('Dicabut') || doc.status?.includes('Tidak Berlaku')
                                  ? 'badge-sand text-danger'
                                  : 'badge-green'
                              }`}
                            >
                              {doc.status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                id={`btnDownloadDoc_${doc.id}`}
                                style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                                onClick={() => showToast(`Mengunduh dokumen: ${doc.name}...`)}
                                title="Unduh Dokumen"
                              >
                                <i className="fa-solid fa-download"></i> Unduh
                              </button>

                              {currentRole !== 'Pengunjung' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    id={`btnEditDoc_${doc.id}`}
                                    style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                                    onClick={() => {
                                      setEditingDoc(doc);
                                      setEditDocName(doc.name);
                                      setEditDocCategory(doc.type);
                                      setEditDocVersion(doc.version || 'v2.0');
                                    }}
                                    title="Ganti Versi & Metadata"
                                  >
                                    <i className="fa-solid fa-code-compare"></i> Versi
                                  </button>

                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    id={`btnDeleteDoc_${doc.id}`}
                                    style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', color: '#DC2626' }}
                                    onClick={() => {
                                      setConfirmDeleteDoc(doc);
                                      setDeleteDocReason('');
                                    }}
                                    title="Tandai Tidak Berlaku / Hapus"
                                  >
                                    <i className="fa-solid fa-trash-can"></i> Cabut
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

            {/* Modal Unggah Dokumen Baru (PBI-12) */}
            {isUploadDocModalOpen && (
              <div
                className="modal-backdrop open"
                id="uploadDocModal"
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(16, 23, 27, 0.72)',
                  backdropFilter: 'blur(8px)',
                  zIndex: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1rem',
                }}
                onClick={() => setIsUploadDocModalOpen(false)}
              >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '500px',
                    width: '100%',
                    padding: '1.5rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      <i className="fa-solid fa-file-arrow-up text-green mr-2"></i> Unggah Dokumen Proyek / MoU
                    </h4>
                    <button
                      type="button"
                      className="modal-close"
                      onClick={() => setIsUploadDocModalOpen(false)}
                      style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}
                    >
                      &times;
                    </button>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!docNameInput.trim()) {
                        setDocFileError('Nama dokumen wajib diisi.');
                        return;
                      }
                      if (docFileError) return;

                      const newDoc = {
                        name: docNameInput.trim().endsWith('.pdf') || docNameInput.trim().endsWith('.docx')
                          ? docNameInput.trim()
                          : `${docNameInput.trim()}.pdf`,
                        type: docCategoryInput,
                        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
                        status: 'Terverifikasi (v1.0)',
                        version: 'v1.0',
                      };

                      const res = await addWorkspaceDocument(newDoc);
                      if (res.success) {
                        setIsUploadDocModalOpen(false);
                      }
                    }}
                  >
                    <div className="form-group mb-3">
                      <label className="label-sm font-semibold mb-1" htmlFor="docNameInput">
                        Nama Dokumen <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        id="docNameInput"
                        className="input-text w-full"
                        placeholder="Contoh: MoU_Kerjasama_2026.pdf"
                        value={docNameInput}
                        onChange={(e) => {
                          setDocNameInput(e.target.value);
                          if (docFileError && !e.target.value.includes('.exe')) setDocFileError('');
                        }}
                        required
                      />
                    </div>

                    <div className="form-group mb-3">
                      <label className="label-sm font-semibold mb-1" htmlFor="docCategorySelect">
                        Kategori Dokumen <span className="text-danger">*</span>
                      </label>
                      <select
                        id="docCategorySelect"
                        className="input-select w-full"
                        value={docCategoryInput}
                        onChange={(e) => setDocCategoryInput(e.target.value)}
                      >
                        <option value="MoU Bersama">MoU Bersama</option>
                        <option value="SPK Legal">SPK Legal</option>
                        <option value="KAK Lapangan">KAK Lapangan</option>
                        <option value="Laporan Legalitas">Laporan Legalitas</option>
                      </select>
                    </div>

                    <div className="form-group mb-3">
                      <label className="label-sm font-semibold mb-1" htmlFor="docFileInput">
                        Pilih File (Maks. 10MB, Format .pdf / .docx) <span className="text-danger">*</span>
                      </label>
                      <input
                        type="file"
                        id="docFileInput"
                        className="input-text w-full"
                        accept=".pdf,.docx"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          setSelectedFileName(file.name);
                          if (!docNameInput) setDocNameInput(file.name);

                          // Validasi Ekstensi (EP)
                          const ext = file.name.split('.').pop()?.toLowerCase();
                          if (ext !== 'pdf' && ext !== 'docx') {
                            setDocFileError('Format file tidak diizinkan! Hanya file .pdf dan .docx yang diterima.');
                            return;
                          }

                          // Validasi Ukuran Maksimal 10MB (BVA: 10MB = 10 * 1024 * 1024)
                          const maxBytes = 10 * 1024 * 1024;
                          if (file.size > maxBytes) {
                            setDocFileError('Ukuran file melebihi batas maksimum 10MB!');
                            return;
                          }

                          setDocFileError('');
                        }}
                      />
                      <p className="text-xs text-muted mt-1">
                        Batas ukuran file: 10MB (Boundary Value Analysis). Format didukung: PDF, DOCX.
                      </p>
                    </div>

                    {/* File error message */}
                    {docFileError && (
                      <div
                        id="docFileErrorMessage"
                        style={{
                          padding: '0.65rem 0.85rem',
                          background: '#FEF2F2',
                          border: '1px solid #FECACA',
                          borderRadius: '8px',
                          color: '#DC2626',
                          fontSize: '0.78rem',
                          marginBottom: '1rem',
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation mr-1"></i>
                        {docFileError}
                      </div>
                    )}

                    <div className="flex justify-end gap-2 mt-4">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setIsUploadDocModalOpen(false)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        id="btnSubmitUploadDoc"
                        className="btn btn-primary btn-sm"
                        disabled={!!docFileError || !docNameInput.trim()}
                      >
                        <i className="fa-solid fa-cloud-arrow-up"></i> Simpan Dokumen
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Modal Ganti Versi & Metadata Dokumen (PBI-12 UC-12) */}
            {editingDoc && (
              <div
                className="modal-backdrop open"
                id="editDocModal"
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(16, 23, 27, 0.72)',
                  backdropFilter: 'blur(8px)',
                  zIndex: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1rem',
                }}
                onClick={() => setEditingDoc(null)}
              >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '500px',
                    width: '100%',
                    padding: '1.5rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-base" style={{ color: 'var(--color-charcoal)' }}>
                      <i className="fa-solid fa-code-compare text-green mr-2"></i> Perbarui Versi & Metadata Dokumen
                    </h4>
                    <button
                      type="button"
                      className="modal-close"
                      onClick={() => setEditingDoc(null)}
                      style={{ background: 'transparent', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}
                    >
                      &times;
                    </button>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await updateWorkspaceDocument(editingDoc.id, {
                        name: editDocName.trim() || editingDoc.name,
                        type: editDocCategory || editingDoc.type,
                        version: editDocVersion.trim() || 'v2.0',
                        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
                      });
                      if (res.success) {
                        setEditingDoc(null);
                      }
                    }}
                  >
                    <div className="form-group mb-3">
                      <label className="label-sm font-semibold mb-1">Nama Dokumen</label>
                      <input
                        type="text"
                        id="editDocNameInput"
                        className="input-text w-full"
                        value={editDocName}
                        onChange={(e) => setEditDocName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group mb-3">
                      <label className="label-sm font-semibold mb-1">Versi Dokumen Baru</label>
                      <input
                        type="text"
                        id="editDocVersionInput"
                        className="input-text w-full"
                        placeholder="Contoh: v2.0 atau Revisi_Final"
                        value={editDocVersion}
                        onChange={(e) => setEditDocVersion(e.target.value)}
                        required
                      />
                    </div>

                    <div className="flex justify-end gap-2 mt-4">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingDoc(null)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        id="btnSubmitEditDoc"
                        className="btn btn-primary btn-sm"
                      >
                        Simpan Versi Baru
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Modal Tandai Tidak Berlaku / Cabut Dokumen (PBI-12 UC-12 Audit Trail) */}
            {confirmDeleteDoc && (
              <div
                className="modal-backdrop open"
                id="deleteDocModal"
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(16, 23, 27, 0.72)',
                  backdropFilter: 'blur(8px)',
                  zIndex: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1rem',
                }}
                onClick={() => setConfirmDeleteDoc(null)}
              >
                <div
                  className="modal-box"
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    maxWidth: '480px',
                    width: '100%',
                    padding: '1.5rem',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                    border: '1px solid #FECACA',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <h4 className="font-bold text-base mb-2" style={{ color: '#DC2626' }}>
                    <i className="fa-solid fa-triangle-exclamation mr-2"></i> Cabut / Hapus Dokumen
                  </h4>
                  <p className="text-sm mb-3">
                    Apakah Anda yakin ingin mencabut dokumen <strong>{confirmDeleteDoc.name}</strong>? Tindakan ini akan dicatat ke dalam audit trail legalitas proyek.
                  </p>

                  <div className="form-group mb-3">
                    <label className="label-sm font-semibold mb-1" htmlFor="deleteDocReasonInput">
                      Alasan Pencabutan / Penghapusan <span className="text-danger">* (Wajib Audit)</span>
                    </label>
                    <textarea
                      id="deleteDocReasonInput"
                      className="input-text w-full"
                      rows={3}
                      placeholder="Tuliskan alasan resmi pencabutan dokumen ini..."
                      value={deleteDocReason}
                      onChange={(e) => setDeleteDocReason(e.target.value)}
                    ></textarea>
                    {!deleteDocReason.trim() && (
                      <p className="text-xs text-danger mt-1">
                        * Alasan wajib diisi sebelum konfirmasi pencabutan dokumen.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 mt-4">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setConfirmDeleteDoc(null)}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      id="btnConfirmDeleteDoc"
                      className="btn btn-danger btn-sm"
                      style={{ background: '#DC2626', color: '#fff', borderColor: '#DC2626' }}
                      disabled={!deleteDocReason.trim()}
                      onClick={async () => {
                        const res = await removeWorkspaceDocument(confirmDeleteDoc.id, deleteDocReason.trim());
                        if (res.success) {
                          setConfirmDeleteDoc(null);
                        }
                      }}
                    >
                      Ya, Cabut Dokumen
                    </button>
                  </div>
                </div>
              </div>
            )}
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
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base">Rencana Milestone Proyek</h3>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => showToast('Modal tambah milestone dibuka!')}
                >
                  <i className="fa-solid fa-plus"></i> Tambah Milestone
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: '4px solid var(--accent-green)',
                  }}
                >
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-sm">
                      Milestone 1: Penanaman Awal & Proteksi Fisik (Bulan 1-3)
                    </h4>
                    <span className="badge badge-green">100% Selesai</span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Penanaman 5.000 bibit mangrove dan 400 meter pemecah ombak bambu berhasil
                    diselesaikan.
                  </p>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: '4px solid var(--accent-green)',
                  }}
                >
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-sm">
                      Milestone 2: Penanaman Lanjutan & Pemberdayaan Nelayan (Bulan 4-8)
                    </h4>
                    <span className="badge badge-green">50% Sedang Berjalan</span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Pelatihan silvofishery selesai, saat ini proses penanaman 10.000 bibit kloter
                    kedua.
                  </p>
                </div>
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: '4px solid var(--border-color)',
                  }}
                >
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-sm">
                      Milestone 3: Monitoring Kelangsungan Hidup & Laporan Akhir (Bulan 9-12)
                    </h4>
                    <span className="badge badge-sand">Belum Dimulai</span>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Audit kelangsungan hidup (survival rate) dan penyusunan buku laporan dampak
                    ESG.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: ANGGARAN (PBI-16) */}
        {activeTab === 'ws-anggaran' && (
          <div className="ws-tab-content active" id="ws-anggaran">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">Rencana dan Realisasi Anggaran CSR</h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Pos Alokasi Anggaran</th>
                    <th>Rencana Biaya</th>
                    <th>Realisasi Terpakai</th>
                    <th>Status Penyerapan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Pengadaan Bibit Rhizophora (15.000 pohon)</td>
                    <td>Rp 300.000.000</td>
                    <td className="font-bold text-green">Rp 300.000.000</td>
                    <td><span className="badge badge-green">100% Selesai</span></td>
                  </tr>
                  <tr>
                    <td>Pemecah Ombak Bambu & Logistik</td>
                    <td>Rp 200.000.000</td>
                    <td className="font-bold text-green">Rp 200.000.000</td>
                    <td><span className="badge badge-green">100% Selesai</span></td>
                  </tr>
                  <tr>
                    <td>Pelatihan Nelayan & Bibit Kepiting</td>
                    <td>Rp 150.000.000</td>
                    <td className="font-bold text-green">Rp 75.000.000</td>
                    <td><span className="badge badge-sand">50% Berjalan</span></td>
                  </tr>
                  <tr>
                    <td>Monitoring Ilmiah & Laporan ESG</td>
                    <td>Rp 100.000.000</td>
                    <td className="font-bold text-green">Rp 25.000.000</td>
                    <td><span className="badge badge-sand">25% Berjalan</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 8: TERMIN PENCAIRAN DANA (PBI-17) */}
        {activeTab === 'ws-termin' && (
          <div className="ws-tab-content active" id="ws-termin">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">Termin Pencairan Dana Program</h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Tahap Termin</th>
                    <th>Nominal Dana</th>
                    <th>Tanggal Cair</th>
                    <th>Status Termin</th>
                    <th>Bukti Transfer</th>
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
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => showToast(`Mengunduh dokumen bukti transfer: ${d.proof}`)}
                        >
                          Lihat Bukti
                        </button>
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

