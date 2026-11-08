'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function AddMemberModal() {
  const {
    activeModal,
    closeModal,
    users,
    workspaceData,
    addWorkspaceMember,
    showToast,
  } = useApp();

  const [selectedUserEmail, setSelectedUserEmail] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [org, setOrg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (activeModal?.type === 'addMember') {
      setSelectedUserEmail('');
      setEmail('');
      setName('');
      setRole('');
      setOrg('');
      setIsSubmitting(false);
    }
  }, [activeModal]);

  if (activeModal?.type !== 'addMember') return null;

  // Registered user verification status
  const matchedUser = users.find(
    (u) => u.email.toLowerCase().trim() === email.toLowerCase().trim()
  );
  const isDuplicate = (workspaceData.members || []).some(
    (m) => m.email.toLowerCase().trim() === email.toLowerCase().trim()
  );

  const handleSelectUser = (userEmail) => {
    setSelectedUserEmail(userEmail);
    if (!userEmail) {
      setEmail('');
      setName('');
      setOrg('');
      return;
    }
    const found = users.find((u) => u.email === userEmail);
    if (found) {
      setEmail(found.email);
      setName(found.name);
      setOrg(found.org);
      if (found.role === 'perusahaan') {
        setRole('CSR Finance PIC');
      } else if (found.role === 'mitra') {
        setRole('Field Project Lead');
      }
    }
  };

  const handleEmailChange = (val) => {
    setEmail(val);
    const found = users.find((u) => u.email.toLowerCase().trim() === val.toLowerCase().trim());
    if (found) {
      setSelectedUserEmail(found.email);
      if (!name) setName(found.name);
      if (!org) setOrg(found.org);
    } else {
      setSelectedUserEmail('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !role.trim() || !name.trim()) {
      showToast('Harap lengkapi semua data wajib (*)!');
      return;
    }

    if (!matchedUser) {
      showToast('Gagal: Email belum terdaftar di direktori sistem.');
      return;
    }

    if (isDuplicate) {
      showToast('Gagal: Pengguna sudah terdaftar di workspace proyek ini.');
      return;
    }

    setIsSubmitting(true);
    const result = await addWorkspaceMember({
      email: email.trim(),
      name: name.trim(),
      role: role.trim(),
      org: org.trim() || matchedUser.org,
    });
    setIsSubmitting(false);

    if (result.success) {
      closeModal();
    }
  };

  let hintClass = 'member-verify-hint-bar';
  let hintIcon = 'fa-solid fa-circle-info';
  let hintText = 'Hanya akun terdaftar dan berstatus aktif yang dapat ditambahkan.';

  if (isDuplicate) {
    hintClass = 'member-verify-hint-bar warning';
    hintIcon = 'fa-solid fa-triangle-exclamation';
    hintText = 'Perhatian: Akun ini sudah menjadi anggota aktif dalam workspace proyek ini.';
  } else if (matchedUser) {
    hintClass = 'member-verify-hint-bar verified';
    hintIcon = 'fa-solid fa-circle-check';
    hintText = `Akun terverifikasi aktif: ${matchedUser.name} (${matchedUser.org || 'Pengguna Terdaftar'})`;
  } else if (email.trim().length > 0) {
    hintClass = 'member-verify-hint-bar warning';
    hintIcon = 'fa-solid fa-triangle-exclamation';
    hintText = 'Email belum terdaftar sebagai pengguna resmi Co-Care.';
  }

  return (
    <div
      className="modal-backdrop open"
      id="addMemberModal"
      onClick={(e) => {
        if (e.target.id === 'addMemberModal') closeModal();
      }}
      style={{ overflow: 'hidden' }}
    >
      <div
        className="modal-dialog modal-dialog-compact"
        style={{
          maxWidth: '540px',
          width: 'min(540px, 94vw)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          className="modal-header modal-header-compact"
          style={{
            padding: '1rem 1.4rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className="flex items-center gap-2">
            <span className="badge-pbi">PBI-11</span>
            <h3 className="modal-title" style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
              Tambah Anggota Proyek
            </h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={closeModal}
            aria-label="Tutup"
            style={{ fontSize: '1.5rem', lineHeight: 1 }}
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div
            className="modal-body modal-body-compact"
            style={{
              padding: '1.15rem 1.4rem',
              overflow: 'hidden',
            }}
          >
            <p className="text-xs text-muted mb-3" style={{ lineHeight: 1.4 }}>
              Tambahkan akun pengguna terdaftar ke dalam workspace kerja sama proyek untuk mendistribusikan peran dan tanggung jawab.
            </p>

            {/* Dropdown Akun Pengguna Terdaftar */}
            <div className="form-group mb-2">
              <label className="form-label" htmlFor="newMemberUserSelect" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Pilih dari Akun Terdaftar <span className="text-xs text-muted font-normal">(Direktori Pengguna)</span>
              </label>
              <select
                id="newMemberUserSelect"
                className="form-select form-select-sm"
                value={selectedUserEmail}
                onChange={(e) => handleSelectUser(e.target.value)}
              >
                <option value="">-- Pilih akun pengguna terdaftar --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.email}>
                    {u.name} — {u.email} ({u.org || u.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Grid 2 Kolom: Email & Peran */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="newMemberEmail" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Email Pengguna <span className="text-red">*</span>
                </label>
                <input
                  type="email"
                  id="newMemberEmail"
                  className="form-input form-input-sm"
                  placeholder="user@pertiwi.co.id"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  required
                />
              </div>
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="newMemberRole" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Peran dalam Proyek <span className="text-red">*</span>
                </label>
                <select
                  id="newMemberRole"
                  className="form-select form-select-sm"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                >
                  <option value="">-- Pilih Peran Proyek --</option>
                  <option value="Project Sponsor">Project Sponsor</option>
                  <option value="Field Project Lead">Field Project Lead</option>
                  <option value="CSR Finance PIC">CSR Finance PIC</option>
                  <option value="M&E Specialist">M&E Specialist</option>
                  <option value="Project Coordinator">Project Coordinator</option>
                  <option value="Field Officer">Field Officer</option>
                  <option value="ESG Reporting Specialist">ESG Reporting Specialist</option>
                </select>
              </div>
            </div>

            {/* Grid 2 Kolom: Nama Lengkap & Organisasi */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="newMemberName" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Nama Lengkap <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="newMemberName"
                  className="form-input form-input-sm"
                  placeholder="Nama lengkap anggota"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="newMemberOrg" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Organisasi / Entitas <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="newMemberOrg"
                  className="form-input form-input-sm"
                  placeholder="PT Pertiwi Nusantara"
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Live Status Hint Bar */}
            <div className={hintClass} id="newMemberEmailHint">
              <i className={hintIcon} style={{ fontSize: '0.8rem' }}></i> <span>{hintText}</span>
            </div>
          </div>

          <div
            className="modal-footer modal-footer-compact"
            style={{
              padding: '0.85rem 1.4rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.5rem',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={closeModal}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              id="btnSubmitAddMember"
              disabled={isSubmitting || !matchedUser || isDuplicate}
            >
              <i className="fa-solid fa-user-plus"></i>{' '}
              {isSubmitting ? 'Menyimpan...' : 'Tambah ke Proyek'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

