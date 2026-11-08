'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function CompanyDashboardView() {
  const { programs, switchView, openModal, showToast, matchingCriteria } = useApp();

  const totalBudget = programs.reduce((acc, curr) => acc + (curr.budget || 0), 0);
  const totalBeneficiaries = programs.reduce((acc, curr) => acc + (curr.beneficiariesCount || 0), 0);
  const activeCriteria = matchingCriteria?.[0];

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
              PT Pertiwi Nusantara Tbk
            </h1>
            <p className="text-muted text-sm mt-1">
              Prioritas CSR:{' '}
              <strong>
                {activeCriteria
                  ? `${activeCriteria.sdgs?.join(' & ')} • ${activeCriteria.location || activeCriteria.locations?.join(', ')}`
                  : 'SDG #13 Penanganan Perubahan Iklim & SDG #6 Air Bersih'}
              </strong>{' '}
              • Periode 2026
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => showToast('Ekspor laporan CSR/ESG berhasil diunduh (PDF)!')}
            >
              <i className="fa-solid fa-download"></i> Ekspor Laporan ESG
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
            <span className="dash-stat-title">Realisasi Anggaran</span>
            <div className="dash-stat-value text-green">Rp 2.95 Miliar</div>
            <span className="text-xs text-muted">65.5% anggaran terserap tertib</span>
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
              <h3 className="font-bold text-base">Proposal Masuk & Rekomendasi</h3>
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
      </div>
    </main>
  );
}

