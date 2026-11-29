'use client';

import React, { useCallback, useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import ModerationPanel from '../moderation/ModerationPanel';
import UserAdministrationPanel from '../admin/UserAdministrationPanel';

export default function AdminView() {
  const { adminData, setAdminData, users, showToast, adminTab, setAdminTab, getAuthHeaders } = useApp();
  const activeTab = adminTab;
  const setActiveTab = setAdminTab;
  const [verifications, setVerifications] = useState(adminData.verifications || []);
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

  const handleApprove = (id) => {
    setVerifications((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: 'Terverifikasi' } : v))
    );
    showToast('Organisasi berhasil diverifikasi!');
  };

  const handleReject = (id) => {
    setVerifications((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: 'Ditolak' } : v))
    );
    showToast('Permohonan verifikasi telah ditolak.');
  };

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
      <div className="container-editorial">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
          <div>
            <span className="badge badge-sand mb-2">
              <i className="fa-solid fa-user-shield"></i> Portal Administrasi & Tata Kelola
            </span>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Platform Super Admin
            </h1>
            <p className="text-muted text-sm mt-1">
              Verifikasi legalitas, kepatuhan PDP, penanganan moderasi, dan audit trail.
            </p>
          </div>
          <button type="button" className="btn btn-green btn-sm" onClick={exportBackup}>
            <i className="fa-solid fa-database"></i> Backup Data Co-Care (PBI-28)
          </button>
        </div>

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

        {/* Admin Navigation Tabs */}
        <div className="admin-tabs-nav">
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'adm-verifikasi' ? 'active' : ''}`}
            onClick={() => setActiveTab('adm-verifikasi')}
          >
            Verifikasi Organisasi (PBI-26 & PBI-02)
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'adm-akun' ? 'active' : ''}`}
            onClick={() => setActiveTab('adm-akun')}
          >
            Akun & Status Pengguna (PBI-25)
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'adm-review' ? 'active' : ''}`}
            onClick={() => setActiveTab('adm-review')}
          >
            Review Laporan Program (PBI-21)
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'adm-moderasi' ? 'active' : ''}`}
            onClick={() => setActiveTab('adm-moderasi')}
          >
            Moderasi & Pelaporan (PBI-23 & 24)
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'adm-audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('adm-audit')}
          >
            Audit Trail Aktivitas (PBI-27)
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'adm-config' ? 'active' : ''}`}
            onClick={() => setActiveTab('adm-config')}
          >
            Konfigurasi Operasional (PBI-28)
          </button>
        </div>

        {/* TAB 1: VERIFIKASI ORGANISASI */}
        {activeTab === 'adm-verifikasi' && (
          <div className="admin-tab-content active" id="adm-verifikasi">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">
                Daftar Pengajuan Verifikasi Legalitas Organisasi
              </h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Nama Organisasi</th>
                    <th>Tipe Entitas</th>
                    <th>Tanggal Pengajuan</th>
                    <th>Dokumen Dilampirkan</th>
                    <th>Status</th>
                    <th>Tindakan Verifikator</th>
                  </tr>
                </thead>
                <tbody id="adminVerificationTableBody">
                  {verifications.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.orgName}</strong></td>
                      <td><span className="badge badge-sand">{item.type}</span></td>
                      <td>{item.date}</td>
                      <td className="text-xs">{item.docs}</td>
                      <td>
                        <span
                          className={`badge ${
                            item.status === 'Terverifikasi' ? 'badge-green' : 'badge-sand'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>
                        {item.status === 'Menunggu Verifikasi' ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              className="btn btn-green btn-sm"
                              onClick={() => handleApprove(item.id)}
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleReject(item.id)}
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted">Selesai</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: AKUN PENGGUNA (PBI-25) */}
        {activeTab === 'adm-akun' && (
          <div className="admin-tab-content active" id="adm-akun">
            <UserAdministrationPanel />
          </div>
        )}

        {/* TAB 3: REVIEW LAPORAN PROGRAM */}
        {activeTab === 'adm-review' && (
          <div className="admin-tab-content active" id="adm-review">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">
                Audit & Review Laporan Pertanggungjawaban
              </h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Program Kolaborasi</th>
                    <th>Pelapor</th>
                    <th>Periode Laporan</th>
                    <th>Status Validasi</th>
                    <th>Aksi Review</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Restorasi Mangrove Demak</td>
                    <td>Yayasan Hutan Lestari</td>
                    <td>Triwulan II 2026</td>
                    <td><span className="badge badge-green">Lolos Audit</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Buka rincian audit...')}
                      >
                        Tinjau
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>Akses Air Bersih Gunungkidul</td>
                    <td>Yayasan Tirta Mandiri</td>
                    <td>Triwulan I 2026</td>
                    <td><span className="badge badge-green">Lolos Audit</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Buka rincian audit...')}
                      >
                        Tinjau
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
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
    </main>
  );
}

