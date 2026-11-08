'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';

export default function RoleModal() {
  const { activeModal, closeModal, currentRole, switchRole } = useApp();

  if (activeModal?.type !== 'role') return null;

  const roles = [
    {
      id: 'Pengunjung',
      title: 'Pengunjung',
      desc: 'Jelajahi program dan mitra secara publik',
      icon: '#icon-user',
      color: 'text-green',
    },
    {
      id: 'Perusahaan',
      title: 'Perusahaan / Sponsor CSR',
      desc: 'PT Pertiwi Nusantara Tbk (Penyedia Anggaran)',
      icon: '#icon-user',
      color: 'text-green',
    },
    {
      id: 'Mitra',
      title: 'Organisasi / Mitra Pelaksana',
      desc: 'Yayasan Hutan Lestari Indonesia (Pengusul & Pelaksana)',
      icon: '#icon-heart',
      color: 'text-green',
    },
    {
      id: 'Admin',
      title: 'Administrator Platform',
      badge: 'SUPER ADMIN',
      desc: 'Verifikasi Dokumen, Moderasi & Audit Trail',
      icon: '#icon-shield',
      color: 'text-red',
    },
  ];

  const handleSelect = (roleId) => {
    switchRole(roleId);
    closeModal();
  };

  return (
    <div
      className="modal-backdrop open"
      id="roleModal"
      onClick={(e) => {
        if (e.target.id === 'roleModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '480px' }}>
        <div className="modal-header">
          <h3 className="modal-title">Ganti Perspektif Pengguna (Demo)</h3>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>
        <div className="modal-body">
          <p className="text-sm text-muted mb-4">
            Pilih role untuk menguji seluruh alur kerja sistem kolaborasi CSR:
          </p>
          <div className="flex flex-col gap-3">
            {roles.map((r) => {
              const isActive = currentRole === r.id;
              return (
                <div
                  key={r.id}
                  className={`role-option-card ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelect(r.id)}
                  role="button"
                  tabIndex={0}
                >
                  <div className={`role-active-check ${r.id === 'Admin' ? 'admin-check' : ''}`}>
                    {isActive && (
                      <svg className="line-icon">
                        <use href="#icon-check"></use>
                      </svg>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <svg className={`line-icon ${r.color}`}>
                      <use href={r.icon}></use>
                    </svg>
                    <div>
                      <h4 className="font-bold text-sm">
                        {r.title}{' '}
                        {r.badge && (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              color: '#DC2626',
                              fontWeight: 700,
                              marginLeft: '4px',
                            }}
                          >
                            {r.badge}
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-muted">{r.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

