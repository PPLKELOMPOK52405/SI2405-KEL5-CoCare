'use client';

import React, { useCallback, useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import ModerationPanel from '../moderation/ModerationPanel';
import UserAdministrationPanel from '../admin/UserAdministrationPanel';
import OrganizationVerificationPanel from '../admin/OrganizationVerificationPanel';
import ReportReviewPanel from '../workspace/ReportReviewPanel';

export default function AdminView() {
  const { adminData, setAdminData, users, showToast, adminTab, setAdminTab, getAuthHeaders } = useApp();
  const activeTab = adminTab;
  const setActiveTab = setAdminTab;
  const [moderationStats, setModerationStats] = useState({
    reports: null,
    unassigned: null,
    activeCases: null,
  });

  const handleModerationStats = useCallback((stats) => {
    setModerationStats(stats);
  }, []);

  const [configForm, setConfigForm] = useState({
    maxUploadMb: adminData.systemConfig?.maxUploadMb ?? 25,
    autoMatchingThreshold: adminData.systemConfig?.autoMatchingThreshold ?? 85,
    allowManualAccountCreation: adminData.systemConfig?.allowManualAccountCreation !== false,
    selfRegistrationEnabled: adminData.systemConfig?.selfRegistrationEnabled !== false,
  });
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    if (adminData?.systemConfig) {
      setConfigForm({
        maxUploadMb: adminData.systemConfig.maxUploadMb ?? 25,
        autoMatchingThreshold: adminData.systemConfig.autoMatchingThreshold ?? 85,
        allowManualAccountCreation: adminData.systemConfig.allowManualAccountCreation !== false,
        selfRegistrationEnabled: adminData.systemConfig.selfRegistrationEnabled !== false,
      });
    }
  }, [adminData?.systemConfig]);

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          maxUploadMb: Number(configForm.maxUploadMb),
          autoMatchingThreshold: Number(configForm.autoMatchingThreshold),
          allowManualAccountCreation: Boolean(configForm.allowManualAccountCreation),
          selfRegistrationEnabled: Boolean(configForm.selfRegistrationEnabled),
        }),
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.error || 'Gagal menyimpan konfigurasi.');
      setAdminData((prev) => ({ ...prev, systemConfig: updated }));
      showToast('Konfigurasi operasional berhasil disimpan!', 'fa-circle-check');
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan konfigurasi.', 'fa-circle-exclamation');
    } finally {
      setSavingConfig(false);
    }
  };

  const companyCount = (users || []).filter((u) => u.role === 'Perusahaan' && u.status === 'Aktif').length;
  const partnerCount = (users || []).filter((u) => u.role === 'Mitra' && u.status === 'Aktif').length;
  const pendingUserCount = (users || []).filter((u) => u.status === 'Menunggu Review').length;

  const exportBackup = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(adminData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `Backup_CoCare_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Data cadangan Co-Care berhasil diunduh!');
  };

  return (
    <main className="view-section active" id="view-dash-admin">
      <div className="container-editorial admin-page">
        <header className="app-hero">
          <div>
            <span className="badge badge-sand mb-2">
              <i className="fa-solid fa-user-shield" aria-hidden="true"></i>
              Portal Administrasi &amp; Tata Kelola
            </span>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Platform Super Admin
            </h1>
            <p className="text-muted text-sm mt-1">
              Verifikasi legalitas, kepatuhan PDP, penanganan moderasi, dan audit trail.
            </p>
          </div>
          <button type="button" className="btn btn-green btn-sm" onClick={exportBackup}>
            <i className="fa-solid fa-database"></i> Backup Data Co-Care
          </button>
        </header>

        {/* Admin Stat Summary */}
        <div className="dash-metrics-grid mb-6">
          <div className="dash-stat-card">
            <span className="dash-stat-title">Akun Perusahaan</span>
            <div className="dash-stat-value">{companyCount}</div>
            <span className="text-xs text-muted">Aktif & terverifikasi</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Mitra Terdaftar</span>
            <div className="dash-stat-value">{partnerCount}</div>
            <span className="text-xs text-muted">Yayasan & NGO aktif</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Akun Menunggu Review</span>
            <div className="dash-stat-value text-green">{pendingUserCount}</div>
            <span className="text-xs text-muted">Menunggu aktivasi admin</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Laporan Pengaduan</span>
            <div className="dash-stat-value text-red">
              {moderationStats.reports ?? '—'}
            </div>
            <span className="text-xs text-muted">
              {moderationStats.unassigned ?? '—'} belum dibuat kasus •{' '}
              {moderationStats.activeCases ?? '—'} kasus aktif
            </span>
          </div>
        </div>

        <div className="admin-workspace">
          {/* Admin Navigation Tabs — rel kiri agar panel kerja lebih lega */}
          <nav className="admin-tabs-nav" aria-label="Navigasi panel administrator">
            <div className="admin-sidebar-head">
              <div className="admin-sidebar-brand">
                <span className="admin-sidebar-logo" aria-hidden="true">
                  <svg className="line-icon">
                    <use href="#icon-leaf"></use>
                  </svg>
                </span>
                <div>
                  <strong>Portal Admin</strong>
                  <span>Super Admin Platform</span>
                </div>
              </div>
            </div>
            <div className="admin-nav-group">
              <span className="admin-nav-group-label">Operasional</span>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'adm-verifikasi' ? 'active' : ''}`}
                onClick={() => setActiveTab('adm-verifikasi')}
              >
                <i className="fa-solid fa-building-shield" aria-hidden="true"></i>
                Verifikasi Organisasi
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'adm-review' ? 'active' : ''}`}
                onClick={() => setActiveTab('adm-review')}
              >
                <i className="fa-solid fa-file-circle-check" aria-hidden="true"></i>
                Review Laporan Program
              </button>
              <button
                type="button"
                id="adminModerationTab"
                className={`admin-tab-btn ${activeTab === 'adm-moderasi' ? 'active' : ''}`}
                onClick={() => setActiveTab('adm-moderasi')}
              >
                <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
                Moderasi &amp; Pelaporan
              </button>
            </div>
            <div className="admin-nav-group">
              <span className="admin-nav-group-label">Manajemen</span>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'adm-akun' ? 'active' : ''}`}
                onClick={() => setActiveTab('adm-akun')}
              >
                <i className="fa-solid fa-users-gear" aria-hidden="true"></i>
                Akun &amp; Status Pengguna
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'adm-audit' ? 'active' : ''}`}
                onClick={() => setActiveTab('adm-audit')}
              >
                <i className="fa-solid fa-clipboard-list" aria-hidden="true"></i>
                Audit Trail Aktivitas
              </button>
              <button
                type="button"
                className={`admin-tab-btn ${activeTab === 'adm-config' ? 'active' : ''}`}
                onClick={() => setActiveTab('adm-config')}
              >
                <i className="fa-solid fa-gear" aria-hidden="true"></i>
                Konfigurasi Operasional
              </button>
            </div>
          </nav>

          <div className="admin-tab-panels">

        {/* TAB 1: VERIFIKASI ORGANISASI */}
        {activeTab === 'adm-verifikasi' && (
          <div className="admin-tab-content active" id="adm-verifikasi">
            <OrganizationVerificationPanel showToast={showToast} />
          </div>
        )}

        {/* TAB 2: AKUN PENGGUNA (PBI-25) */}
        {activeTab === 'adm-akun' && (
          <div className="admin-tab-content active" id="adm-akun">
            <UserAdministrationPanel />
          </div>
        )}

        {/* TAB 3: REVIEW LAPORAN PROGRAM (PBI-21) */}
        {activeTab === 'adm-review' && (
          <div className="admin-tab-content active" id="adm-review">
            <ReportReviewPanel />
          </div>
        )}

        {/* TAB 4: MODERASI & PELAPORAN */}
        {activeTab === 'adm-moderasi' && (
          <div className="admin-tab-content active" id="adm-moderasi">
            <ModerationPanel onStatsChange={handleModerationStats} />
          </div>
        )}

        {/* TAB 5: AUDIT TRAIL */}
        {activeTab === 'adm-audit' && (
          <div className="admin-tab-content active" id="adm-audit">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">
                Penelusuran Audit Log Aktivitas Platform
              </h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Waktu Log</th>
                    <th>User / Akun</th>
                    <th>Deskripsi Aktivitas</th>
                    <th>Alamat IP</th>
                  </tr>
                </thead>
                <tbody id="adminAuditLogsBody">
                  {(adminData.auditLogs || []).map((log) => (
                    <tr key={log.id}>
                      <td className="text-xs font-semibold">{log.time}</td>
                      <td><strong>{log.user}</strong></td>
                      <td>{log.action}</td>
                      <td className="text-xs text-muted">{log.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: KONFIGURASI OPERASIONAL & BACKUP */}
        {activeTab === 'adm-config' && (
          <div className="admin-tab-content active" id="adm-config">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">Pengaturan Operasional Sistem</h3>
              <div className="flex flex-col gap-4 max-w-md">
                <div>
                  <label className="form-label">Batas Maksimal Ukuran Lampiran (MB)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={configForm.maxUploadMb}
                    onChange={(e) => setConfigForm({ ...configForm, maxUploadMb: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Threshold Kecocokan AI Matching Engine (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={configForm.autoMatchingThreshold}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, autoMatchingThreshold: e.target.value })
                    }
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="cfgAllowManualAccountCreation"
                    type="checkbox"
                    checked={configForm.allowManualAccountCreation}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        allowManualAccountCreation: e.target.checked,
                      })
                    }
                  />
                  <label htmlFor="cfgAllowManualAccountCreation" className="text-sm font-medium">
                    Izinkan Admin membuat akun manual (PBI-25)
                  </label>
                </div>
                <div>
                  <label className="form-label">Jadwal Auto-Backup Cadangan Data</label>
                  <input
                    type="text"
                    className="form-input"
                    value={adminData.systemConfig?.backupLastRun || 'Setiap Hari, 04:00 WIB'}
                    readOnly
                  />
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    id="btnSaveAdminConfig"
                    className="btn btn-primary"
                    disabled={savingConfig}
                    onClick={handleSaveConfig}
                  >
                    {savingConfig ? 'Menyimpan...' : 'Simpan Perubahan Konfigurasi'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
          </div>
        </div>
      </div>
    </main>
  );
}

