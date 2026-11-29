'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

const MANDATORY_DOC_KEYS = ['akta', 'kemenkumham', 'npwp', 'nib'];

export default function AdminView() {
  const { adminData, showToast, partners, refreshPartners, currentUser, openModal } = useApp();
  const [activeTab, setActiveTab] = useState('adm-verifikasi');
  const [verifications, setVerifications] = useState(adminData.verifications || []);
  const [expandedPartnerId, setExpandedPartnerId] = useState(null);

  const adminHeaders = {
    'Content-Type': 'application/json',
    'x-user-role': 'Admin',
    'x-user-id': String(currentUser?.id || 1),
    'x-user-email': currentUser?.email || 'admin@co-care.id',
  };

  const getPartnerCompliance = (partner) => {
    const docs = partner.legalDocuments || [];
    const uploadedTypes = new Set(docs.map((d) => d.type));
    const verifiedTypes = new Set(docs.filter((d) => d.status === 'verified').map((d) => d.type));
    const missingCount = MANDATORY_DOC_KEYS.filter((t) => !uploadedTypes.has(t)).length;
    const unverifiedCount = MANDATORY_DOC_KEYS.filter((t) => !verifiedTypes.has(t)).length;
    const canBeVerified = missingCount === 0 && unverifiedCount === 0;
    return {
      totalDocs: docs.length,
      uploadedMandatory: MANDATORY_DOC_KEYS.length - missingCount,
      verifiedMandatory: MANDATORY_DOC_KEYS.length - unverifiedCount,
      canBeVerified,
    };
  };

  const handleVerifyDoc = async (partnerId, docId, status) => {
    try {
      const res = await fetch(`/api/partners/${partnerId}/documents/${docId}/verify`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          status,
          notes: status === 'verified' ? 'Disetujui oleh Admin Verifikator' : 'Ditolak oleh Admin Verifikator',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gagal memverifikasi dokumen.', 'fa-circle-exclamation');
        return;
      }
      await refreshPartners();
      showToast(
        status === 'verified'
          ? `Dokumen "${data.doc?.title}" disetujui (Verified).`
          : `Dokumen "${data.doc?.title}" ditolak.`
      );
    } catch {
      showToast('Terjadi kesalahan saat memverifikasi dokumen.', 'fa-circle-exclamation');
    }
  };

  const handleVerifyPartnerFinal = async (partner, action = 'approve') => {
    try {
      const res = await fetch(`/api/partners/${partner.id}/verify`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Organisasi belum memenuhi syarat Verified (PBI-26).', 'fa-triangle-exclamation');
        return;
      }
      await refreshPartners();
      showToast(
        action === 'approve'
          ? `Organisasi "${partner.name}" resmi dinyatakan Verified (PBI-26)!`
          : `Verifikasi organisasi "${partner.name}" ditolak.`
      );
    } catch {
      showToast('Terjadi kesalahan saat memproses verifikasi organisasi.', 'fa-circle-exclamation');
    }
  };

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
            <div className="dash-stat-value">48</div>
            <span className="text-xs text-muted">Aktif & terverifikasi</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Mitra Terdaftar</span>
            <div className="dash-stat-value">124</div>
            <span className="text-xs text-muted">Yayasan & NGO aktif</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Permohonan Verifikasi</span>
            <div className="dash-stat-value text-green">2</div>
            <span className="text-xs text-muted">Menunggu review dokumen</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Laporan Pengaduan</span>
            <div className="dash-stat-value text-red">1</div>
            <span className="text-xs text-muted">Perlu tindakan moderasi</span>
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

            {/* PBI-02 & PBI-26: Verifikasi Dokumen Legalitas Mitra Nyata */}
            <div className="dash-panel mt-6">
              <div className="flex justify-between items-center flex-wrap gap-2 mb-4">
                <div>
                  <h3 className="font-bold text-base">
                    Audit Kelengkapan Dokumen Wajib &amp; Verifikasi Organisasi (PBI-02 &amp; PBI-26)
                  </h3>
                  <p className="text-xs text-muted">
                    Organisasi hanya dapat dinyatakan <strong>Verified</strong> apabila seluruh 4 dokumen wajib
                    (Akta Pendirian, SK Kemenkumham, NPWP, NIB) telah lengkap dan terverifikasi.
                  </p>
                </div>
              </div>
              <table className="editorial-table" id="adminPartnerComplianceTable">
                <thead>
                  <tr>
                    <th>Organisasi Mitra</th>
                    <th>Kelengkapan Wajib (PBI-26)</th>
                    <th>Status Legalitas</th>
                    <th>Aksi Verifikasi</th>
                  </tr>
                </thead>
                <tbody>
                  {(partners || []).map((partner) => {
                    const comp = getPartnerCompliance(partner);
                    const isExpanded = expandedPartnerId === partner.id;
                    return (
                      <React.Fragment key={partner.id}>
                        <tr>
                          <td>
                            <strong>{partner.name}</strong>
                            <div className="text-xs text-muted">{partner.location}</div>
                          </td>
                          <td>
                            <span className={`badge ${comp.canBeVerified ? 'badge-green' : 'badge-sand'}`}>
                              {comp.uploadedMandatory}/4 Diunggah · {comp.verifiedMandatory}/4 Verified
                            </span>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                partner.verifiedBadge?.includes('Gold') ? 'badge-green' : 'badge-sand'
                              }`}
                            >
                              {partner.verifiedBadge || 'Belum Terverifikasi'}
                            </span>
                          </td>
                          <td>
                            <div className="flex gap-1.5 flex-wrap">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  setExpandedPartnerId(isExpanded ? null : partner.id)
                                }
                              >
                                <i className="fa-solid fa-folder-open"></i>{' '}
                                {isExpanded ? 'Tutup Berkas' : `Tinjau Berkas (${comp.totalDocs})`}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openModal('partnerDetail', { partnerId: partner.id })}
                              >
                                Detail
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${comp.canBeVerified ? 'btn-green' : 'btn-secondary'}`}
                                onClick={() => handleVerifyPartnerFinal(partner, 'approve')}
                                title={
                                  comp.canBeVerified
                                    ? 'Setujui Status Verified (PBI-26)'
                                    : 'Belum memenuhi syarat 4 dokumen wajib terverifikasi'
                                }
                              >
                                <i className="fa-solid fa-shield-check"></i> Verifikasi PBI-26
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={4} style={{ background: 'var(--bg-surface)', padding: '0.85rem' }}>
                              {(partner.legalDocuments || []).length === 0 ? (
                                <span className="text-xs text-muted">
                                  Organisasi ini belum mengunggah berkas dokumen legalitas.
                                </span>
                              ) : (
                                <div className="flex flex-col gap-2">
                                  {partner.legalDocuments.map((doc) => (
                                    <div
                                      key={doc.id}
                                      className="flex items-center justify-between text-xs p-2 bg-white rounded border flex-wrap gap-2"
                                      style={{ borderColor: 'var(--border-color)' }}
                                    >
                                      <div>
                                        <strong>{doc.title || doc.typeName}</strong>{' '}
                                        <span className="text-muted">(v{doc.version || 1})</span> ·{' '}
                                        <span className="font-mono text-muted">{doc.fileName}</span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`badge ${
                                            doc.status === 'verified'
                                              ? 'badge-green'
                                              : doc.status === 'rejected'
                                              ? 'badge-red'
                                              : 'badge-sand'
                                          }`}
                                        >
                                          {doc.status === 'verified'
                                            ? 'Terverifikasi'
                                            : doc.status === 'rejected'
                                            ? 'Ditolak'
                                            : 'Menunggu Review'}
                                        </span>
                                        {doc.status !== 'verified' && (
                                          <button
                                            type="button"
                                            className="btn btn-green btn-sm"
                                            onClick={() => handleVerifyDoc(partner.id, doc.id, 'verified')}
                                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                                          >
                                            Setujui
                                          </button>
                                        )}
                                        {doc.status !== 'rejected' && (
                                          <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            onClick={() => handleVerifyDoc(partner.id, doc.id, 'rejected')}
                                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                                          >
                                            Tolak
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: AKUN PENGGUNA */}
        {activeTab === 'adm-akun' && (
          <div className="admin-tab-content active" id="adm-akun">
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">Manajemen Akun dan Hak Akses</h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Email Pengguna</th>
                    <th>Role</th>
                    <th>Organisasi</th>
                    <th>Status Akun</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>bambang@pertiwi.co.id</strong></td>
                    <td>Perusahaan CSR</td>
                    <td>PT Pertiwi Nusantara</td>
                    <td><span className="badge badge-green">Aktif</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Status akun diperbarui.')}
                      >
                        Kelola
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>siti@hutanlestari.org</strong></td>
                    <td>Mitra Pelaksana</td>
                    <td>Yayasan Hutan Lestari</td>
                    <td><span className="badge badge-green">Aktif</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Status akun diperbarui.')}
                      >
                        Kelola
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td><strong>pending@mitra.org</strong></td>
                    <td>Mitra Pelaksana</td>
                    <td>Yayasan Samudera Biru</td>
                    <td><span className="badge badge-sand">Menunggu Review</span></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => showToast('Verifikasi akun disetujui.')}
                      >
                        Aktivasi
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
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
            <div className="dash-panel">
              <h3 className="font-bold text-base mb-4">
                Laporan Penyalahgunaan & Moderasi Platform
              </h3>
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Pihak / Konten Terlapor</th>
                    <th>Pelapor</th>
                    <th>Alasan Laporan</th>
                    <th>Waktu Kejadian</th>
                    <th>Status Kasus</th>
                    <th>Tindakan</th>
                  </tr>
                </thead>
                <tbody id="adminAbuseTableBody">
                  {(adminData.abuseReports || []).map((rep) => (
                    <tr key={rep.id}>
                      <td><strong>{rep.reportedName}</strong></td>
                      <td>{rep.reporter}</td>
                      <td className="text-xs">{rep.reason}</td>
                      <td>{rep.date}</td>
                      <td><span className="badge badge-sand">{rep.status}</span></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            showToast(
                              'Tindakan moderasi: Peringatan resmi dikirimkan kepada pihak terlapor.'
                            )
                          }
                        >
                          Tindak Lanjut
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                  <input type="number" className="form-input" defaultValue={25} />
                </div>
                <div>
                  <label className="form-label">Threshold Kecocokan AI Matching Engine (%)</label>
                  <input type="number" className="form-input" defaultValue={85} />
                </div>
                <div>
                  <label className="form-label">Jadwal Auto-Backup Cadangan Data</label>
                  <input
                    type="text"
                    className="form-input"
                    value="Setiap Hari, 04:00 WIB"
                    readOnly
                  />
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => showToast('Konfigurasi operasional berhasil disimpan!')}
                  >
                    Simpan Perubahan Konfigurasi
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

