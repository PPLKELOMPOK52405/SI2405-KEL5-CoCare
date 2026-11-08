'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';

const AVAILABLE_ROLES = [
  'Project Sponsor',
  'Field Project Lead',
  'CSR Finance PIC',
  'M&E Specialist',
  'Project Coordinator',
  'Field Officer',
  'ESG Reporting Specialist',
];

export default function AddMemberModal() {
  const {
    activeModal,
    closeModal,
    users,
    workspaceData,
    addWorkspaceMember,
    showToast,
  } = useApp();

  const [emailInput, setEmailInput] = useState('');
  const [name, setName] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [org, setOrg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Autocomplete state
  const [showUserSuggestions, setShowUserSuggestions] = useState(false);
  const [showRoleSuggestions, setShowRoleSuggestions] = useState(false);

  const userDropdownRef = useRef(null);
  const roleDropdownRef = useRef(null);

  useEffect(() => {
    if (activeModal?.type === 'addMember') {
      setEmailInput('');
      setName('');
      setRoleInput('');
      setOrg('');
      setIsSubmitting(false);
      setShowUserSuggestions(false);
      setShowRoleSuggestions(false);
    }
  }, [activeModal]);

  // Click outside listener to close dropdown suggestions
  useEffect(() => {
    function handleClickOutside(event) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setShowUserSuggestions(false);
      }
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target)) {
        setShowRoleSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (activeModal?.type !== 'addMember') return null;

  // Filtered users for suggestions based on typed input
  const trimmedEmail = emailInput.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (!trimmedEmail) return true;
    return (
      u.name.toLowerCase().includes(trimmedEmail) ||
      u.email.toLowerCase().includes(trimmedEmail) ||
      (u.org && u.org.toLowerCase().includes(trimmedEmail))
    );
  });

  // Filtered roles for suggestions
  const trimmedRole = roleInput.trim().toLowerCase();
  const filteredRoles = AVAILABLE_ROLES.filter((r) => {
    if (!trimmedRole) return true;
    return r.toLowerCase().includes(trimmedRole);
  });

  // Registered user verification status
  const matchedUser = users.find(
    (u) => u.email.toLowerCase().trim() === emailInput.toLowerCase().trim()
  );
  const isDuplicate = (workspaceData.members || []).some(
    (m) => m.email.toLowerCase().trim() === emailInput.toLowerCase().trim()
  );

  const handleSelectUser = (user) => {
    setEmailInput(user.email);
    setName(user.name);
    setOrg(user.org || '');
    if (!roleInput) {
      if (user.role === 'perusahaan') {
        setRoleInput('CSR Finance PIC');
      } else if (user.role === 'mitra') {
        setRoleInput('Field Project Lead');
      }
    }
    setShowUserSuggestions(false);
  };

  const handleEmailChange = (val) => {
    setEmailInput(val);
    setShowUserSuggestions(true);
    const found = users.find((u) => u.email.toLowerCase().trim() === val.toLowerCase().trim());
    if (found) {
      if (!name) setName(found.name);
      if (!org) setOrg(found.org);
      if (!roleInput) {
        if (found.role === 'perusahaan') setRoleInput('CSR Finance PIC');
        else if (found.role === 'mitra') setRoleInput('Field Project Lead');
      }
    }
  };

  const handleSelectRole = (roleName) => {
    setRoleInput(roleName);
    setShowRoleSuggestions(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emailInput.trim() || !roleInput.trim() || !name.trim()) {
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
      email: emailInput.trim(),
      name: name.trim(),
      role: roleInput.trim(),
      org: org.trim() || matchedUser.org,
    });
    setIsSubmitting(false);

    if (result.success) {
      closeModal();
    }
  };

  let hintClass = 'member-verify-hint-bar';
  let hintIcon = 'fa-solid fa-circle-info';
  let hintText = 'Ketik email atau nama pengguna, lalu pilih dari daftar yang disarankan.';

  if (isDuplicate) {
    hintClass = 'member-verify-hint-bar warning';
    hintIcon = 'fa-solid fa-triangle-exclamation';
    hintText = 'Perhatian: Akun ini sudah menjadi anggota aktif dalam workspace proyek ini.';
  } else if (matchedUser) {
    hintClass = 'member-verify-hint-bar verified';
    hintIcon = 'fa-solid fa-circle-check';
    hintText = `Akun terverifikasi aktif: ${matchedUser.name} (${matchedUser.org || 'Pengguna Terdaftar'})`;
  } else if (emailInput.trim().length > 0) {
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
          overflow: 'visible',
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
              overflow: 'visible',
            }}
          >
            <p className="text-xs text-muted mb-3" style={{ lineHeight: 1.4 }}>
              Ketikkan email atau nama akun terdaftar. Sistem akan memberikan saran dan mengisi data profil secara otomatis.
            </p>

            {/* Grid 2 Kolom: Email & Peran (Keduanya dilengkapi Autocomplete & Autofill) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
              
              {/* Kolom 1: Email Pengguna dengan Autocomplete & Autofill */}
              <div className="form-group mb-0" ref={userDropdownRef} style={{ position: 'relative' }}>
                <label className="form-label" htmlFor="newMemberEmail" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Email Pengguna <span className="text-red">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    id="newMemberEmail"
                    className="form-input form-input-sm"
                    placeholder="Ketik email / nama..."
                    value={emailInput}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    onFocus={() => setShowUserSuggestions(true)}
                    autoComplete="off"
                    required
                  />
                  {matchedUser && (
                    <i
                      className="fa-solid fa-circle-check text-green"
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '0.85rem',
                        pointerEvents: 'none',
                      }}
                      title="Akun terverifikasi"
                    ></i>
                  )}
                </div>

                {/* Dropdown Saran Pengguna */}
                {showUserSuggestions && filteredUsers.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      right: 0,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
                      maxHeight: '180px',
                      overflowY: 'auto',
                      zIndex: 150,
                    }}
                  >
                    {filteredUsers.slice(0, 5).map((u) => {
                      const isAlreadyMember = (workspaceData.members || []).some(
                        (m) => m.email.toLowerCase() === u.email.toLowerCase()
                      );
                      return (
                        <div
                          key={u.id}
                          onClick={() => handleSelectUser(u)}
                          style={{
                            padding: '0.5rem 0.75rem',
                            cursor: 'pointer',
                            borderBottom: '1px solid var(--border-subtle)',
                            background: 'transparent',
                            transition: 'var(--transition)',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--bg-surface)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
                              {u.name}
                            </span>
                            {isAlreadyMember && (
                              <span style={{ fontSize: '0.65rem', color: '#B45309', fontWeight: 600 }}>
                                (Sudah Ada)
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                            {u.email}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--color-deep-green)', marginTop: '2px' }}>
                            {u.org || u.role}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Kolom 2: Peran dalam Proyek dengan Autocomplete */}
              <div className="form-group mb-0" ref={roleDropdownRef} style={{ position: 'relative' }}>
                <label className="form-label" htmlFor="newMemberRole" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Peran Proyek <span className="text-red">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="newMemberRole"
                    className="form-input form-input-sm"
                    placeholder="Pilih / ketik peran..."
                    value={roleInput}
                    onChange={(e) => {
                      setRoleInput(e.target.value);
                      setShowRoleSuggestions(true);
                    }}
                    onFocus={() => setShowRoleSuggestions(true)}
                    autoComplete="off"
                    required
                  />
                  <i
                    className="fa-solid fa-chevron-down text-xs text-muted"
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '0.7rem',
                      pointerEvents: 'none',
                    }}
                  ></i>
                </div>

                {/* Dropdown Saran Peran Proyek */}
                {showRoleSuggestions && filteredRoles.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      right: 0,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
                      maxHeight: '160px',
                      overflowY: 'auto',
                      zIndex: 150,
                    }}
                  >
                    {filteredRoles.map((r) => (
                      <div
                        key={r}
                        onClick={() => handleSelectRole(r)}
                        style={{
                          padding: '0.45rem 0.75rem',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          color: 'var(--color-charcoal)',
                          borderBottom: '1px solid var(--border-subtle)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--bg-surface)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <i className="fa-solid fa-user-tag text-xs text-muted mr-1"></i> {r}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Grid 2 Kolom: Nama Lengkap & Organisasi (Otomatis Terisi / Autofill) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="newMemberName" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Nama Lengkap <span className="text-red">*</span> <span className="text-xs text-muted font-normal">(Autofill)</span>
                </label>
                <input
                  type="text"
                  id="newMemberName"
                  className="form-input form-input-sm"
                  placeholder="Nama terisi otomatis..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="newMemberOrg" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Organisasi / Entitas <span className="text-red">*</span> <span className="text-xs text-muted font-normal">(Autofill)</span>
                </label>
                <input
                  type="text"
                  id="newMemberOrg"
                  className="form-input form-input-sm"
                  placeholder="Instansi terisi otomatis..."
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
