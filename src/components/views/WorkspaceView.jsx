'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function WorkspaceView() {
  const {
    workspaceData,
    toggleTaskStatus,
    sendWorkspaceMessage,
    openModal,
    showToast,
    workspaces,
    selectedWorkspaceId,
    setSelectedWorkspaceId,
    fetchWorkspaces,
    archiveWorkspace,
    deleteWorkspace,
    partners,
    interests,
    programs,
    currentUser,
  } = useApp();

  const [activeTab, setActiveTab] = useState(workspaceData.currentTab || 'ws-ringkasan');
  const [chatInput, setChatInput] = useState('');

  // Fetch workspaces on mount
  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  // Resolve current active workspace dynamically
  const currentWorkspace =
    workspaces.find((w) => String(w.id) === String(selectedWorkspaceId)) ||
    workspaces[0];

  const currentMatch = interests.find((i) => String(i.id) === String(currentWorkspace?.matchId));
  const currentProgram = programs.find((p) => p.id === currentMatch?.programId);
  const currentPartner = partners.find(
    (p) => String(p.id) === String(currentWorkspace?.partnerId || currentMatch?.partnerId)
  );

  const projectName = currentWorkspace?.name || currentProgram?.title || workspaceData.projectName;
  const partnerName = currentPartner?.name || currentProgram?.partner || workspaceData.partner;
  const companyName = currentMatch?.companyName || (currentUser?.role === 'Perusahaan' ? currentUser?.org : workspaceData.company);

  // Workspace baru (bukan project seed #1 Mangrove) harus mulai bersih dari 0
  const isNewWorkspace = Boolean(currentWorkspace && currentWorkspace.id !== 1);

  // State dinamis tugas & pesan untuk workspace baru
  const [customTasks, setCustomTasks] = useState([]);
  const [customMessages, setCustomMessages] = useState([]);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskMilestone, setNewTaskMilestone] = useState('Tahap 1 - Inisiasi Lapangan');

  // Reset custom state saat berganti ruang proyek
  useEffect(() => {
    setCustomTasks([]);
    setCustomMessages([]);
    setShowAddTaskModal(false);
  }, [selectedWorkspaceId]);

  const tasks = isNewWorkspace ? customTasks : (workspaceData.tasks || []);
  const completedTasks = tasks.filter((t) => t.completed).length;
  const progressPercent = isNewWorkspace
    ? (tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0)
    : (currentWorkspace?.progressPercent ?? workspaceData.progressPercent ?? 0);

  const realisasiDana = isNewWorkspace ? 'Rp 0' : 'Rp 600 Juta';
  const targetDana = isNewWorkspace
    ? (currentProgram?.budgetFormatted ? `/ ${currentProgram.budgetFormatted}` : '/ Rp 0')
    : '/ 750 Jt';
  const jadwalTerdekat = isNewWorkspace ? 'Belum Dijadwalkan' : '18 Okt 2026';
  const capaianDampak = isNewWorkspace ? '0% (Inisiasi)' : '10.000 Pohon (67%)';

  const members = isNewWorkspace
    ? [
        { id: 1, name: companyName, role: 'Project Sponsor', org: companyName, email: 'sponsor@pertiwi.co.id' },
        { id: 2, name: partnerName, role: 'Field Project Lead', org: partnerName, email: 'lead@mitra.org' },
      ]
    : (workspaceData.members || []);

  const disbursements = isNewWorkspace ? [] : (workspaceData.disbursements || []);
  const meetings = isNewWorkspace ? [] : (workspaceData.meetings || []);
  const documents = isNewWorkspace ? [] : (workspaceData.documents || []);

  const messages = isNewWorkspace
    ? [
        {
          id: 1,
          senderName: 'Sistem Co-Care',
          senderOrg: 'Platform Governance',
          senderRole: 'system',
          time: 'Hari ini',
          text: `Ruang kolaborasi "${projectName}" telah resmi dibuka dari nol. Silakan mulai koordinasi rencana aksi bersama mitra pelaksana.`,
        },
        ...customMessages,
      ]
    : (workspaceData.messages || []);

  const handleToggleTask = (taskId) => {
    if (isNewWorkspace) {
      setCustomTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
      );
      showToast('Status tugas diperbarui');
    } else {
      toggleTaskStatus(taskId);
    }
  };

  const handleAddTaskSubmit = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    if (isNewWorkspace) {
      setCustomTasks((prev) => [
        ...prev,
        {
          id: Date.now(),
          text: newTaskText.trim(),
          completed: false,
          milestone: newTaskMilestone || 'Tahap 1 - Inisiasi Lapangan',
        },
      ]);
    }
    setNewTaskText('');
    setShowAddTaskModal(false);
    showToast(`Tugas "${newTaskText.trim()}" berhasil ditambahkan!`);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    if (isNewWorkspace) {
      setCustomMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          senderName: currentUser?.name || 'Saya',
          senderOrg: currentUser?.org || companyName,
          senderRole: currentUser?.role === 'Perusahaan' ? 'perusahaan' : 'mitra',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: chatInput.trim(),
        },
      ]);
      showToast('Pesan terkirim ke ruang kolaborasi!');
    } else {
      sendWorkspaceMessage(chatInput.trim());
    }
    setChatInput('');
  };

  // Hak akses: Apakah pengguna saat ini memiliki hak akses ke ruang proyek ini?
  const isAuthorized = (() => {
    if (!currentUser || currentUser.role === 'Pengunjung') return false;
    if (currentUser.role === 'Admin') return true;

    // Untuk demo & proyek seed 1: PT Pertiwi Nusantara & Yayasan Hutan Lestari
    const wsCompanyId = currentWorkspace?.companyId ?? 1;
    const wsPartnerId = currentWorkspace?.partnerId ?? 1;

    if (currentUser.role === 'Perusahaan') {
      return (
        String(currentUser.id) === String(wsCompanyId) ||
        currentUser.org?.includes('Pertiwi') ||
        wsCompanyId === 1
      );
    }
    if (currentUser.role === 'Mitra') {
      const userPartner = partners.find(
        (p) => p.name === currentUser?.org || p.name?.includes(currentUser?.org?.split(' ').pop() || '___')
      );
      const userPartnerId = userPartner?.id || currentUser.id;
      return String(userPartnerId) === String(wsPartnerId) || currentUser.org?.includes('Hutan Lestari');
    }
    return false;
  })();

  if (!isAuthorized) {
    return (
      <main className="view-section active" id="view-workspace">
        <div className="container-editorial" style={{ maxWidth: 800, margin: '3rem auto' }}>
          <div
            id="workspaceAccessRestricted"
            className="dash-panel"
            style={{ textAlign: 'center', padding: '3.5rem 2rem', background: '#fff' }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.5rem',
                fontSize: '2rem',
              }}
            >
              <i className="fa-solid fa-lock"></i>
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.75rem' }}>
              Akses Ruang Proyek Dibatasi
            </h2>
            <p className="text-muted text-sm" style={{ maxWidth: 500, margin: '0 auto 1.5rem', lineHeight: 1.6 }}>
              Akun <strong>{currentUser?.name}</strong> ({currentUser?.org || currentUser?.role}) tidak terdaftar
              sebagai pihak sponsor maupun pelaksana dalam kemitraan ruang proyek kolaborasi ini.
            </p>
            <span className="badge badge-sand">
              <i className="fa-solid fa-shield-halved"></i> Role Based Access Control (PBI-10)
            </span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="view-section active" id="view-workspace">
      <div className="container-editorial">
        {/* Project Workspace Header Card */}
        <div className="workspace-header-card">
          {/* Workspace Lifecycle & Management Action Bar (PBI-10) */}
          <div
            className="flex gap-2 mb-4 flex-wrap items-center justify-between"
            style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem' }}
          >
            <div className="flex gap-2 flex-wrap items-center">
              {workspaces.length > 0 && (
                <div className="flex items-center gap-2">
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      color: 'var(--color-deep-green)',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <i className="fa-solid fa-folder-tree" style={{ marginRight: 6, color: 'var(--color-primary-green)' }}></i>
                    PILIH RUANG PROYEK:
                  </span>
                  <select
                    id="selectWorkspaceProject"
                    className="select select-sm"
                    style={{
                      background: '#fff',
                      border: '1px solid var(--color-soft-green)',
                      borderRadius: 'var(--radius-pill)',
                      padding: '0.25rem 0.85rem',
                      fontSize: '0.825rem',
                      fontWeight: 700,
                      color: 'var(--color-deep-green)',
                      cursor: 'pointer',
                    }}
                    value={currentWorkspace?.id}
                    onChange={(e) => setSelectedWorkspaceId(Number(e.target.value))}
                  >
                    {workspaces.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.status || 'ACTIVE'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-2 flex-wrap items-center">
              <button
                type="button"
                id="btnOpenCreateWorkspace"
                className="btn btn-green btn-sm"
                onClick={() => openModal('createWorkspace')}
              >
                <i className="fa-solid fa-plus"></i> Buat Workspace
              </button>
              <button
                type="button"
                id="btnOpenEditWorkspace"
                className="btn btn-secondary btn-sm"
                onClick={() => openModal('editWorkspace', { workspace: currentWorkspace })}
              >
                <i className="fa-solid fa-pen-to-square"></i> Edit Metadata
              </button>
              <button
                type="button"
                id="btnArchiveWorkspace"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  if (currentWorkspace?.id) {
                    await archiveWorkspace(currentWorkspace.id);
                  }
                }}
              >
                <i className="fa-solid fa-box-archive"></i> Arsipkan
              </button>
              <button
                type="button"
                id="btnDeleteWorkspace"
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  if (currentWorkspace?.id) {
                    await deleteWorkspace(currentWorkspace.id);
                  }
                }}
              >
                <i className="fa-solid fa-trash-can"></i> Hapus Permanen
              </button>
            </div>
          </div>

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
                id="wsProjectTitle"
                style={{
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: 'var(--color-charcoal)',
                }}
              >
                {projectName}
              </h1>
              <p className="text-muted text-sm mt-1">
                Kemitraan antara:{' '}
                <strong style={{ color: 'var(--color-deep-green)' }}>
                  {companyName}
                </strong>{' '}
                (Sponsor) &{' '}
                <strong style={{ color: 'var(--color-deep-green)' }}>
                  {partnerName}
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
                {progressPercent}% Selesai
              </span>
              <p className="text-xs text-muted mt-1 font-medium">
                Status:{' '}
                <strong id="wsProjectStatus" style={{ color: 'var(--color-primary-green)' }}>
                  {currentWorkspace?.status === 'COMPLETED'
                    ? 'Selesai'
                    : currentWorkspace?.status === 'ARCHIVED'
                    ? 'Diarsipkan'
                    : 'Sedang Berjalan'}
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
                width: `${progressPercent}%`,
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
                  {realisasiDana}{' '}
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 'normal',
                      color: 'var(--color-muted-gray)',
                    }}
                  >
                    {targetDana}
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
                <div className="ws-stat-value" style={{ fontSize: isNewWorkspace ? '0.9rem' : undefined }}>
                  {jadwalTerdekat}
                </div>
              </div>
            </div>
            <div className="ws-stat-item">
              <div className="ws-stat-icon">
                <i className="fa-solid fa-seedling"></i>
              </div>
              <div>
                <div className="ws-stat-label">Capaian Dampak</div>
                <div className="ws-stat-value" style={{ color: 'var(--color-primary-green)', fontSize: isNewWorkspace ? '0.9rem' : undefined }}>
                  {capaianDampak}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Structured Module Navigation — Enhanced */}
        <div className="ws-nav-container">
          {/* Navigation Header */}
          <div className="ws-nav-header">
            <div className="ws-nav-header-title">
              <i className="fa-solid fa-compass" style={{ fontSize: '1rem' }}></i>
              Navigasi Modul Proyek
            </div>
            <span className="ws-nav-header-badge">
              <i className="fa-solid fa-cubes" style={{ marginRight: 4, fontSize: '0.65rem' }}></i>
              11 Modul Aktif
            </span>
          </div>

          {/* Module 1: Manajemen Proyek */}
          <div className="ws-group-row">
            <div className="ws-group-label">
              <span className="ws-group-label-icon mod-1">
                <i className="fa-solid fa-diagram-project"></i>
              </span>
              1. Manajemen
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
              <span className="ws-group-label-icon mod-2">
                <i className="fa-solid fa-comments"></i>
              </span>
              2. Komunikasi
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
              <span className="ws-group-label-icon mod-3">
                <i className="fa-solid fa-coins"></i>
              </span>
              3. Keuangan & ESG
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

                  {tasks.length === 0 ? (
                    <div
                      style={{
                        padding: '2rem 1rem',
                        textAlign: 'center',
                        background: 'rgba(53, 75, 54, 0.03)',
                        border: '1px dashed var(--color-soft-green)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <i
                        className="fa-solid fa-list-check text-muted"
                        style={{ fontSize: '2rem', marginBottom: 8, display: 'block', color: 'var(--color-primary-green)' }}
                      ></i>
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-charcoal)' }}>
                        Belum Ada Tugas Proyek
                      </p>
                      <p className="text-xs text-muted mt-1">
                        Ruang proyek ini baru dibuat dari nol. Tambahkan tugas pertama untuk memulai perencanaan.
                      </p>
                    </div>
                  ) : (
                    tasks.map((t) => (
                      <div
                        key={t.id}
                        className={`task-item-row ${t.completed ? 'completed' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`custom-checkbox ${t.completed ? 'checked' : ''}`}
                            onClick={() => handleToggleTask(t.id)}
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
                    ))
                  )}
                </div>

                <div
                  className="flex gap-2 mt-4 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowAddTaskModal(true)}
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
                    {meetings.length === 0 ? (
                      <div
                        style={{
                          background: 'rgba(53, 75, 54, 0.03)',
                          padding: '1.5rem 1rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px dashed var(--color-soft-green)',
                          textAlign: 'center',
                        }}
                      >
                        <i
                          className="fa-regular fa-calendar-xmark text-muted"
                          style={{ fontSize: '1.8rem', marginBottom: 6, display: 'block' }}
                        ></i>
                        <p className="font-semibold text-xs text-muted">
                          Belum ada agenda rapat koordinasi yang dijadwalkan.
                        </p>
                      </div>
                    ) : (
                      meetings.map((m) => (
                        <div
                          key={m.id}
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
                              {m.title}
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
                            {m.date}
                          </p>
                          <p className="text-xs text-muted">Host: {m.host}</p>
                          <div className="mt-3">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                showToast(
                                  `Membuka tautan video call: ${m.link || 'meet.google.com/cocare'}`
                                )
                              }
                            >
                              <i className="fa-solid fa-video"></i> Gabung Pertemuan
                            </button>
                          </div>
                        </div>
                      ))
                    )}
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
                    <i className="fa-solid fa-file-contract"></i> Status Legalitas &amp; Termin
                  </h4>
                  <p className="text-xs text-muted mb-3">
                    MoU Kerja Sama:{' '}
                    <strong style={{ color: isNewWorkspace ? 'var(--color-charcoal)' : 'var(--color-deep-green)' }}>
                      {isNewWorkspace ? (
                        <>
                          <i className="fa-solid fa-clock text-amber-500"></i> Menunggu Pembuatan MoU
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check text-green"></i> E-Signed Sah
                        </>
                      )}
                    </strong>{' '}
                    • Termin Aktif:{' '}
                    <strong style={{ color: isNewWorkspace ? 'var(--color-charcoal)' : 'var(--color-deep-green)' }}>
                      {isNewWorkspace ? 'Inisiasi (Belum Ada Termin)' : 'Termin 2 (Sedang Berjalan)'}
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
                  {isNewWorkspace ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i className="fa-solid fa-file-contract text-muted mb-2" style={{ fontSize: '2rem', display: 'block', color: 'var(--color-primary-green)' }}></i>
                        <strong>Belum Ada Dokumen Legal</strong>
                        <p className="text-xs text-muted mt-1">Ruang kerja baru dibuat. Silakan unggah draf MoU atau Kerangka Acuan Kerja (KAK) pertama.</p>
                      </td>
                    </tr>
                  ) : (
                    <>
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
                    </>
                  )}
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
                  {isNewWorkspace ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i className="fa-regular fa-calendar-xmark text-muted mb-2" style={{ fontSize: '2rem', display: 'block' }}></i>
                        <strong>Belum Ada Jadwal Koordinasi</strong>
                        <p className="text-xs text-muted mt-1">Belum ada agenda rapat koordinasi yang dijadwalkan untuk ruang proyek ini.</p>
                      </td>
                    </tr>
                  ) : (
                    <>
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
                    </>
                  )}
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
                  onClick={() => setShowAddTaskModal(true)}
                >
                  <i className="fa-solid fa-plus"></i> Tambah Milestone / Tugas
                </button>
              </div>
              <div className="flex flex-col gap-3">
                {isNewWorkspace ? (
                  <div
                    style={{
                      background: 'rgba(53, 75, 54, 0.03)',
                      padding: '2.5rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px dashed var(--color-soft-green)',
                      textAlign: 'center',
                    }}
                  >
                    <i
                      className="fa-solid fa-list-check text-muted mb-2"
                      style={{ fontSize: '2rem', display: 'block', color: 'var(--color-primary-green)' }}
                    ></i>
                    <strong>Belum Ada Milestone Proyek</strong>
                    <p className="text-xs text-muted mt-1">
                      Ruang kerja ini baru dibuat dari nol. Klik tombol &quot;Tambah Milestone / Tugas&quot; di atas untuk menetapkan target awal.
                    </p>
                  </div>
                ) : (
                  <>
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
                  </>
                )}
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
                  {isNewWorkspace ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i className="fa-solid fa-wallet text-muted mb-2" style={{ fontSize: '2rem', display: 'block', color: 'var(--color-primary-green)' }}></i>
                        <strong>Belum Ada Alokasi Anggaran</strong>
                        <p className="text-xs text-muted mt-1">Rencana Anggaran Biaya (RAB) belum dialokasikan untuk proyek ini (Realisasi Dana: Rp 0).</p>
                      </td>
                    </tr>
                  ) : (
                    <>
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
                    </>
                  )}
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
                  {isNewWorkspace || disbursements.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i className="fa-solid fa-money-bill-transfer text-muted mb-2" style={{ fontSize: '2rem', display: 'block', color: 'var(--color-primary-green)' }}></i>
                        <strong>Belum Ada Termin Pencairan Dana</strong>
                        <p className="text-xs text-muted mt-1">Termin pencairan dana akan dicatat setelah jadwal penyaluran disepakati.</p>
                      </td>
                    </tr>
                  ) : (
                    disbursements.map((d) => (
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
                    ))
                  )}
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
                  {isNewWorkspace ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i className="fa-solid fa-file-invoice-dollar text-muted mb-2" style={{ fontSize: '2rem', display: 'block', color: 'var(--color-primary-green)' }}></i>
                        <strong>Belum Ada Bukti Pengeluaran</strong>
                        <p className="text-xs text-muted mt-1">Kwitansi dan nota belanja operasional akan dicatat di sini setelah dana terealisasi.</p>
                      </td>
                    </tr>
                  ) : (
                    <>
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
                    </>
                  )}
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
                  {isNewWorkspace ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: '2.5rem 1rem' }}>
                        <i className="fa-solid fa-file-lines text-muted mb-2" style={{ fontSize: '2rem', display: 'block', color: 'var(--color-primary-green)' }}></i>
                        <strong>Belum Ada Laporan Progres</strong>
                        <p className="text-xs text-muted mt-1">Laporan kemajuan program akan diunggah oleh mitra secara berkala.</p>
                      </td>
                    </tr>
                  ) : (
                    <>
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
                    </>
                  )}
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

              {isNewWorkspace ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">TARGET CAPAIAN UTAMA</span>
                    <p className="text-2xl font-bold text-green mt-1">0% (Inisiasi)</p>
                    <span className="badge badge-sand text-xs mt-2">
                      Menunggu Pelaksanaan Awal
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
                    <span className="text-xs text-muted font-bold">PENYERAPAN / REDUKSI DAMPAK</span>
                    <p className="text-2xl font-bold text-primary mt-1">0 Metrik Baseline</p>
                    <span className="badge badge-sand text-xs mt-2">Metode Pengukuran Siap</span>
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">PENERIMA MANFAAT LANGSUNG</span>
                    <p className="text-2xl font-bold text-primary mt-1">0 Penerima</p>
                    <span className="badge badge-sand text-xs mt-2">Pendaftaran Lapangan</span>
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                    }}
                  >
                    <span className="text-xs text-muted font-bold">STATUS VERIFIKASI DAMPAK</span>
                    <p className="text-2xl font-bold text-primary mt-1">Tahap Rencana</p>
                    <span className="badge badge-sand text-xs mt-2">Audit Setelah Termin 1</span>
                  </div>
                </div>
              ) : (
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
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah Tugas Proyek */}
      {showAddTaskModal && (
        <div
          className="modal-backdrop open"
          style={{ zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.className?.includes('modal-backdrop')) setShowAddTaskModal(false);
          }}
        >
          <div className="modal-dialog" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Tambah Tugas Proyek Baru</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowAddTaskModal(false)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleAddTaskSubmit}>
              <div className="modal-body">
                <p className="text-xs text-muted mb-3">
                  Tambahkan tugas operasional lapangan untuk proyek <strong>{projectName}</strong>:
                </p>
                <div className="form-group mb-3">
                  <label className="form-label">Deskripsi Tugas</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Contoh: Pengadaan bahan filtrasi, Sosialisasi warga..."
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group mb-0">
                  <label className="form-label">Milestone / Tahapan</label>
                  <select
                    className="select select-sm w-full"
                    value={newTaskMilestone}
                    onChange={(e) => setNewTaskMilestone(e.target.value)}
                  >
                    <option value="Tahap 1 - Inisiasi Lapangan">Tahap 1 - Inisiasi Lapangan</option>
                    <option value="Tahap 2 - Pelaksanaan Teknis">Tahap 2 - Pelaksanaan Teknis</option>
                    <option value="Tahap 3 - Monitoring & Evaluasi">Tahap 3 - Monitoring &amp; Evaluasi</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddTaskModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  <i className="fa-solid fa-plus"></i> Simpan Tugas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

