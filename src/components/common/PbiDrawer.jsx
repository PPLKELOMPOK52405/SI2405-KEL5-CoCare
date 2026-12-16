'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function PbiDrawer() {
  const {
    isPbiDrawerOpen,
    togglePbiDrawer,
    switchView,
    currentRole,
    setAdminTab,
  } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const pbiList = [
    {
      group: '1. Profil & Organisasi',
      icon: 'fa-building',
      items: [
        { code: 'PBI-01', title: 'CRUD Profil Organisasi', view: 'mitra' },
        { code: 'PBI-02', title: 'CRUD Dokumen Legalitas Organisasi', view: 'mitra' },
        { code: 'PBI-03', title: 'CRUD Profil & Prioritas CSR Perusahaan', view: 'dash-company' },
        { code: 'PBI-04', title: 'CRUD Profil Mitra Pelaksana Program', view: 'partner-profile' },
      ],
    },
    {
      group: '2. Program, Matching & Shortlist',
      icon: 'fa-magnifying-glass',
      items: [
        { code: 'PBI-05', title: 'CRUD Program CSR & Proposal', view: 'explore' },
        { code: 'PBI-06', title: 'CRUD Target Penerima Manfaat', view: 'explore' },
        { code: 'PBI-07', title: 'Matching, Pencarian & Filter', view: 'explore' },
        { code: 'PBI-08', title: 'Shortlist & Rekomendasi Mitra', view: 'saved' },
        { code: 'PBI-09', title: 'Ketertarikan & Mutual Match', view: 'saved' },
      ],
    },
    {
      group: '3. Kolaborasi & Manajemen Proyek',
      icon: 'fa-handshake',
      items: [
        { code: 'PBI-10', title: 'Ruang Proyek Kolaborasi', view: 'workspace' },
        { code: 'PBI-11', title: 'Anggota dan Peran Proyek', view: 'workspace' },
        { code: 'PBI-12', title: 'Dokumen Kerja Sama & MoU', view: 'workspace' },
        { code: 'PBI-13', title: 'Jadwal Pertemuan Kolaborasi', view: 'workspace' },
        { code: 'PBI-14', title: 'Pesan & Lampiran Kolaborasi', view: 'workspace' },
        { code: 'PBI-15', title: 'Milestone & Tugas Proyek', view: 'workspace' },
      ],
    },
    {
      group: '4. Anggaran, Bukti & Dampak ESG',
      icon: 'fa-coins',
      items: [
        { code: 'PBI-16', title: 'Rencana & Realisasi Anggaran', view: 'workspace' },
        { code: 'PBI-17', title: 'Termin Pencairan Dana', view: 'workspace' },
        { code: 'PBI-18', title: 'Bukti Penggunaan Dana', view: 'workspace' },
        { code: 'PBI-19', title: 'Laporan Progres Program', view: 'workspace' },
        { code: 'PBI-20', title: 'Indikator Dampak Program', view: 'workspace' },
        { code: 'PBI-21', title: 'Review Laporan Program', view: 'dash-admin' },
        { code: 'PBI-22', title: 'Pelaporan Ringkasan CSR/ESG', view: 'dash-company' },
      ],
    },
    {
      group: '5. Administrasi, Moderasi & Audit',
      icon: 'fa-user-shield',
      items: [
        { code: 'PBI-23', title: 'Laporan Penyalahgunaan', view: 'reports' },
        { code: 'PBI-24', title: 'Tindak Lanjut Moderasi', view: 'dash-admin' },
        { code: 'PBI-25', title: 'Akun & Status Pengguna', view: 'dash-admin' },
        { code: 'PBI-26', title: 'Verifikasi Organisasi', view: 'dash-admin' },
        { code: 'PBI-27', title: 'Audit Trail Aktivitas', view: 'dash-admin' },
        { code: 'PBI-28', title: 'Konfigurasi & Backup Data', view: 'dash-admin' },
      ],
    },
  ];

  const handleNavigate = (item) => {
    if (
      item.code === 'PBI-24' ||
      (item.code === 'PBI-23' && currentRole === 'Admin')
    ) {
      setAdminTab('adm-moderasi');
      switchView('dash-admin');
    } else {
      switchView(item.view);
    }
    togglePbiDrawer();
  };

  const filteredGroups = pbiList
    .map((grp) => {
      const filteredItems = grp.items.filter(
        (it) =>
          it.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          it.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          grp.group.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return { ...grp, items: filteredItems };
    })
    .filter((grp) => grp.items.length > 0);

  return (
    <>
      <div
        className="pbi-floating-badge"
        onClick={togglePbiDrawer}
        title="Buka Daftar 28 PBI"
        role="button"
        tabIndex={0}
      >
        <i className="fa-solid fa-list-check"></i>
        <span>Panduan 28 PBI</span>
      </div>

      <div className={`pbi-drawer ${isPbiDrawerOpen ? 'open' : ''}`} id="pbiDrawer">
        <div className="pbi-drawer-header">
          <div>
            <h3 className="font-bold text-base">Cakupan 28 PBI Co-Care</h3>
            <p className="text-xs text-muted">Struktur implementasi seluruh Product Backlog Items</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={togglePbiDrawer}>
            &times;
          </button>
        </div>

        <div className="pbi-drawer-search">
          <input
            type="text"
            id="pbiDrawerSearchInput"
            className="form-input text-xs"
            placeholder="Cari PBI (misal: MoU, Anggaran, Mitra)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="pbi-drawer-list">
          {filteredGroups.map((grp, gIdx) => (
            <div className="pbi-category-section" key={gIdx}>
              <div className="pbi-category-title">
                <i className={`fa-solid ${grp.icon}`}></i> {grp.group}
              </div>
              {grp.items.map((it) => (
                <div
                  className="pbi-row-item"
                  key={it.code}
                  onClick={() => handleNavigate(it)}
                  role="button"
                  tabIndex={0}
                >
                  <span>
                    <strong>{it.code}:</strong> {it.title}
                  </span>
                  <span className="badge badge-green text-xs">Uji Fitur</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

