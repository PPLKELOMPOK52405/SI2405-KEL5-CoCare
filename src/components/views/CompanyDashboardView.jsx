'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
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

export default function CompanyDashboardView() {
  const {
    programs,
    interests,
    switchView,
    openModal,
    showToast,
    currentUser,
    matchingCriteria,
    fetchInterests,
    updateInterestStatus,
    deleteInterestData,
  } = useApp();

  const [cancellingId, setCancellingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [csrProfile, setCsrProfile] = useState(null);
  const [isLoadingCsrProfile, setIsLoadingCsrProfile] = useState(true);

  // Fetch profil CSR perusahaan dari backend (PBI-03)
  useEffect(() => {
    let isMounted = true;
    async function loadCsrProfile() {
      try {
        const res = await fetch('/api/csr-profile', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (isMounted) setCsrProfile(json.data || null);
        }
      } catch (err) {
        console.warn('Gagal memuat profil CSR:', err);
      } finally {
        if (isMounted) setIsLoadingCsrProfile(false);
      }
    }
    loadCsrProfile();
    return () => { isMounted = false; };
  }, []);

  const totalBudget = programs.reduce((acc, curr) => acc + (curr.budget || 0), 0);
  const totalBeneficiaries = programs.reduce((acc, curr) => acc + (curr.beneficiariesCount || 0), 0);
  const activeCriteria = matchingCriteria?.[0];

  // Fetch interests for this company on mount
  useEffect(() => {
    if (currentUser?.id) {
      fetchInterests({ companyId: currentUser.id });
    }
  }, [currentUser?.id, fetchInterests]);

  // Derived stats
  const pendingCount = interests.filter((i) => i.status === 'PENDING' || i.status === 'Menunggu Respon Mitra').length;
  const matchCount = interests.filter((i) => i.status === 'ACCEPTED' || i.status === 'Mutual Match').length;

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

  return (
    <main className="view-section active" id="view-dash-company">
      <div className="container-editorial">
        {/* Greeting Header Card */}
        <div className="dash-header-card">
          <div>
            <span className="badge badge-green mb-2">
              <i className="fa-solid fa-building"></i> Dashboard Perusahaan
            </span>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              {currentUser?.org || 'PT Pertiwi Nusantara Tbk'}
            </h1>
            {csrProfile ? (
              <p className="text-muted text-sm mt-1">
                Prioritas CSR:{' '}
                <strong>
                  {csrProfile.temaSDGsLabel || (csrProfile.pilarSdgs ? `SDG #${csrProfile.pilarSdgs}` : '')}
                  {csrProfile.fokusCsr ? ` — ${csrProfile.fokusCsr}` : ''}
                </strong>
                {csrProfile.wilayahPrioritas ? ` • Wilayah: ${csrProfile.wilayahPrioritas}` : ''}
              </p>
            ) : (
              <p className="text-muted text-sm mt-1">
                Prioritas CSR:{' '}
                <strong>
                  {activeCriteria
                    ? `${activeCriteria.sdgs?.join(' & ')} • ${activeCriteria.location || activeCriteria.locations?.join(', ')}`
                    : 'SDG #13 Penanganan Perubahan Iklim & SDG #6 Air Bersih'}
                </strong>{' '}
                • Periode 2026
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const el = document.getElementById('company-esg-reports-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <i className="fa-solid fa-file-contract"></i> Laporan CSR/ESG
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openModal('createMatchingCriteria')}
              title="Atur Kriteria Matching CSR (PBI-07)"
            >
              <i className="fa-solid fa-sliders"></i> Atur Kriteria
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => switchView('explore')}
            >
              <i className="fa-solid fa-magnifying-glass"></i> Cari Program
            </button>
          </div>
        </div>

        {/* 4 High Level Stat Cards */}
        <div className="dash-metrics-grid">
          <div className="dash-stat-card">
            <span className="dash-stat-title">Program CSR Aktif</span>
            <div className="dash-stat-value">6 Inisiatif</div>
            <span className="text-xs text-muted">4 sedang berjalan, 2 persiapan</span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Total Anggaran CSR</span>
            <div className="dash-stat-value" id="dashTotalBudgetVal">
              Rp {(totalBudget / 1000000000).toFixed(1)} Miliar
            </div>
            <div className="dash-stat-progress">
              <div className="dash-stat-bar" style={{ width: '65%' }}></div>
            </div>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Ketertarikan Terkirim</span>
            <div className="dash-stat-value">{interests.length} Pengajuan</div>
            <span className="text-xs text-muted">
              {pendingCount} menunggu, {matchCount} mutual match
            </span>
          </div>
          <div className="dash-stat-card">
            <span className="dash-stat-title">Penerima Manfaat</span>
            <div className="dash-stat-value" id="dashTotalBeneficiariesVal">
              {totalBeneficiaries.toLocaleString('id-ID')}+ Jiwa
            </div>
            <span className="text-xs text-muted">Tersebar di 12 kabupaten</span>
          </div>
        </div>

        {/* Two Columns: Active Programs & Proposals */}
        <div className="dash-two-cols">
          {/* Left: Active Programs Table */}
          <div className="dash-panel">
            <div className="dash-panel-header">
              <h3 className="font-bold text-base">Program CSR yang Sedang Berjalan</h3>
              <span className="badge badge-sand">
                <span className="badge-pbi">PBI-03</span> Prioritas Aktif
              </span>
            </div>

            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Nama Program</th>
                  <th>Mitra Pelaksana</th>
                  <th>Realisasi Dana</th>
                  <th>Progres</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Restorasi Mangrove Demak</strong></td>
                  <td>Yayasan Hutan Lestari</td>
                  <td>Rp 600jt / Rp 750jt</td>
                  <td><span className="badge badge-green">68%</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => switchView('workspace')}
                    >
                      Buka Workspace
                    </button>
                  </td>
                </tr>
                <tr>
                  <td><strong>Air Bersih Gunungkidul</strong></td>
                  <td>Yayasan Tirta Mandiri</td>
                  <td>Rp 260jt / Rp 520jt</td>
                  <td><span className="badge badge-green">50%</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => showToast('Membuka workspace Air Bersih...')}
                    >
                      Buka
                    </button>
                  </td>
                </tr>
                <tr>
                  <td><strong>Coding Pelajar Pelosok</strong></td>
                  <td>Yayasan Generasi Maju</td>
                  <td>Rp 200jt / Rp 680jt</td>
                  <td><span className="badge badge-sand">30%</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => showToast('Membuka workspace Coding Pelajar...')}
                    >
                      Buka
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Right: Proposal Masuk & Rekomendasi */}
          <div className="dash-panel">
            <div className="dash-panel-header">
              <h3 className="font-bold text-base">Proposal Masuk &amp; Rekomendasi</h3>
              <span className="badge badge-sand">
                <span className="badge-pbi">PBI-08</span> Rekomendasi
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm">Desa Mandiri Energi Mikrohidro</h4>
                    <p className="text-xs text-muted">Yayasan Sahabat Bumi • Enrekang</p>
                  </div>
                  <span className="badge badge-green">91% Match</span>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openModal('programDetail', { programId: 5 })}
                  >
                    Tinjau Proposal
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => showToast('Disimpan ke shortlist')}
                  >
                    Simpan
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-sm">Pencegahan Stunting Pangan Lokal</h4>
                    <p className="text-xs text-muted">Yayasan Sehat Anak • TTS NTT</p>
                  </div>
                  <span className="badge badge-green">96% Match</span>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openModal('programDetail', { programId: 6 })}
                  >
                    Tinjau Proposal
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => showToast('Disimpan ke shortlist')}
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ──────── PBI-09: Daftar Ketertarikan Terkirim ──────── */}
        <div className="dash-panel mt-6">
          <div className="dash-panel-header">
            <h3 className="font-bold text-base">Riwayat Ketertarikan Terkirim</h3>
            <span className="badge badge-sand">
              <span className="badge-pbi">PBI-09</span> Interest &amp; Match
            </span>
          </div>

          {interests.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <p className="text-muted text-sm">
                Belum ada ketertarikan yang diajukan. Jelajahi program dan kirim minat Anda!
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm mt-3"
                onClick={() => switchView('explore')}
              >
                <i className="fa-solid fa-search"></i> Jelajahi Program
              </button>
            </div>
          ) : (
            <table className="editorial-table" id="tableRiwayatKetertarikan" data-testid="table-riwayat-ketertarikan">
              <thead>
                <tr>
                  <th>Program CSR</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Catatan Anda</th>
                  <th>Alasan Mitra</th>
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
                      <td className="text-sm">{item.date || '-'}</td>
                      <td>{statusBadge(item.status)}</td>
                      <td className="text-xs text-muted" style={{ maxWidth: 200 }}>{item.note || '-'}</td>
                      <td className="text-xs text-muted" style={{ maxWidth: 200 }}>
                        {item.reason || '-'}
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
