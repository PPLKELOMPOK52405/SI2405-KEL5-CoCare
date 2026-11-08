'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function WorkspaceView() {
  const {
    workspaceData,
    currentRole,
    isMembersLoading,
    membersError,
    fetchWorkspaceMembers,
    toggleTaskStatus,
    sendWorkspaceMessage,
    openModal,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState(workspaceData.currentTab || 'ws-ringkasan');
  const [chatInput, setChatInput] = useState('');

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
                      </tr>
                    </thead>
                    <tbody id="wsMembersList">
                      {members.length === 0 ? (
                        /* Empty State */
                        <tr>
                          <td colSpan={5} className="text-center text-muted" style={{ padding: '3rem 1rem' }}>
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
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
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

