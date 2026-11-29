'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';

const ROLES = ['Perusahaan', 'Mitra', 'Admin', 'Pengunjung'];
const STATUSES = ['Aktif', 'Menunggu Review', 'Nonaktif'];

function AdminPortalModal({ children, onBackdropClick }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    document.body.classList.add('modal-open');
    return () => {
      document.body.classList.remove('modal-open');
    };
  }, []);
  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="modal-backdrop open"
      style={{ zIndex: 1200 }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onBackdropClick) onBackdropClick();
      }}
    >
      {children}
    </div>,
    document.body
  );
}

function getStatusBadgeClass(status) {
  if (status === 'Aktif') return 'badge-green';
  if (status === 'Menunggu Review') return 'badge-sand';
  return 'badge-red';
}

export default function UserAdministrationPanel() {
  const { currentUser, getAuthHeaders, showToast, setUsers: setGlobalUsers } = useApp();

  const [userList, setUserList] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, pending: 0, inactive: 0 });
  const [policyConfig, setPolicyConfig] = useState({
    allowManualAccountCreation: true,
    selfRegistrationEnabled: true,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [detailUser, setDetailUser] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form states
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Perusahaan',
    org: '',
    phone: '',
    status: 'Aktif',
  });
  const [createError, setCreateError] = useState('');

  const [editForm, setEditForm] = useState({ role: 'Perusahaan', status: 'Aktif', reason: '' });
  const [editError, setEditError] = useState('');

  const [deleteAction, setDeleteAction] = useState('deactivate');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (roleFilter !== 'Semua') params.set('role', roleFilter);
      if (statusFilter !== 'Semua') params.set('status', statusFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memuat data akun pengguna.');
      }

      setUserList(data.users || []);
      if (data.summary) setSummary(data.summary);
      if (data.config) setPolicyConfig(data.config);
      if (!searchQuery.trim() && roleFilter === 'Semua' && statusFilter === 'Semua') {
        setGlobalUsers(data.users || []);
      }
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat memuat daftar akun.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, roleFilter, statusFilter, getAuthHeaders, setGlobalUsers]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleOpenCreate = () => {
    if (!policyConfig.allowManualAccountCreation) {
      showToast(
        'Pembuatan akun manual dinonaktifkan karena kebijakan registrasi mandiri aktif.',
        'fa-ban'
      );
      return;
    }
    setCreateForm({
      name: '',
      email: '',
      password: '',
      role: 'Perusahaan',
      org: '',
      phone: '',
      status: 'Aktif',
    });
    setCreateError('');
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!createForm.name.trim() || !createForm.email.trim() || !createForm.org.trim()) {
      setCreateError('Nama lengkap, email, dan nama organisasi wajib diisi.');
      return;
    }
    if (createForm.password.trim().length < 6) {
      setCreateError('Password minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat akun pengguna.');
      }
      showToast(data.message || 'Akun pengguna berhasil dibuat.', 'fa-circle-check');
      setIsCreateOpen(false);
      await fetchUsers();
    } catch (err) {
      setCreateError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (user) => {
    setEditUser(user);
    setEditForm({ role: user.role, status: user.status, reason: '' });
    setEditError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setEditError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${editUser.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui akun pengguna.');
      }
      showToast(data.message || 'Role/status akun berhasil diperbarui.', 'fa-circle-check');
      setEditUser(null);
      await fetchUsers();
    } catch (err) {
      setEditError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDelete = (user) => {
    const hasDeps = Boolean(user.dependencies?.hasDependencies);
    setDeleteTarget(user);
    setDeleteAction(hasDeps ? 'deactivate' : 'permanent');
    setDeleteReason('');
    setDeleteError('');
  };

  const handleConfirmDelete = async (e) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setDeleteError('');
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/admin/users/${deleteTarget.id}?action=${encodeURIComponent(deleteAction)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          body: JSON.stringify({ action: deleteAction, reason: deleteReason }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses penghapusan/penonaktifan akun.');
      }
      showToast(data.message || 'Tindakan pada akun berhasil diproses.', 'fa-circle-check');
      setDeleteTarget(null);
      await fetchUsers();
    } catch (err) {
      setDeleteError(err.message);
      showToast(err.message, 'fa-circle-exclamation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dash-panel" id="pbi25UserAdminPanel">
      {/* Header + Action */}
      <div className="flex justify-between items-start flex-wrap gap-4 mb-4">
        <div>
          <span className="badge badge-sand mb-1">
            <span className="badge-pbi">PBI-25</span> User Administration
          </span>
          <h3 className="font-bold text-base">Manajemen Akun, Role, dan Status Pengguna</h3>
          <p className="text-xs text-muted mt-1">
            Total {summary.total} akun terdaftar • {summary.active} Aktif • {summary.pending} Menunggu Review • {summary.inactive} Nonaktif
          </p>
        </div>

        <button
          type="button"
          id="btnOpenCreateUserModal"
          className={`btn btn-sm ${policyConfig.allowManualAccountCreation ? 'btn-green' : 'btn-secondary'}`}
          onClick={handleOpenCreate}
          title={
            policyConfig.allowManualAccountCreation
              ? 'Buat akun pengguna baru secara manual'
              : 'Dinonaktifkan karena mode registrasi mandiri aktif'
          }
        >
          <i className="fa-solid fa-user-plus"></i> Tambah Akun Manual
        </button>
      </div>

      {/* Policy Notice */}
      <div
        className="mb-4"
        style={{
          padding: '0.75rem 1rem',
          borderRadius: 'var(--radius-md)',
          background: policyConfig.allowManualAccountCreation ? '#F0FDF4' : '#FFFBEB',
          border: `1px solid ${policyConfig.allowManualAccountCreation ? '#BBF7D0' : '#FDE68A'}`,
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <span>
          <i
            className={`fa-solid ${policyConfig.allowManualAccountCreation ? 'fa-circle-check text-green' : 'fa-shield-halved'}`}
            style={{ marginRight: '0.45rem' }}
          ></i>
          {policyConfig.allowManualAccountCreation ? (
            <>
              <strong>Kebijakan Akun:</strong> Pembuatan akun manual oleh Admin{' '}
              <strong>diizinkan</strong> (pengecekan duplikasi email registrasi mandiri aktif).
            </>
          ) : (
            <>
              <strong>Kebijakan Akun:</strong> Mode <strong>Registrasi Mandiri</strong> aktif —
              pembuatan akun manual oleh Admin dinonaktifkan untuk mencegah duplikasi akun.
            </>
          )}
        </span>
        <span className="text-xs text-muted">Atur di tab Konfigurasi Sistem</span>
      </div>

      {/* Search & Filters */}
      <div
        className="flex flex-wrap gap-3 mb-4 items-center"
        style={{
          background: 'var(--bg-surface)',
          padding: '0.85rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div style={{ flex: '1 1 240px', position: 'relative' }}>
          <input
            id="adminUserSearchInput"
            type="text"
            className="form-input"
            placeholder="Cari nama, email, atau organisasi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ fontSize: '0.84rem' }}
          />
        </div>
        <select
          id="adminUserRoleFilter"
          className="form-input"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{ width: 'auto', minWidth: '160px', fontSize: '0.84rem' }}
        >
          <option value="Semua">Semua Role</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          id="adminUserStatusFilter"
          className="form-input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: 'auto', minWidth: '175px', fontSize: '0.84rem' }}
        >
          <option value="Semua">Semua Status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {(searchQuery || roleFilter !== 'Semua' || statusFilter !== 'Semua') && (
          <button
            type="button"
            id="btnResetUserFilters"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearchQuery('');
              setRoleFilter('Semua');
              setStatusFilter('Semua');
            }}
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Loading / Error / Empty / Table */}
      {loading ? (
        <div className="text-center py-8 text-muted text-sm" id="adminUsersLoading">
          <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem' }}></i>
          Memuat daftar akun pengguna...
        </div>
      ) : error ? (
        <div
          id="adminUsersError"
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            textAlign: 'center',
          }}
        >
          <p className="text-sm font-semibold mb-2">{error}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchUsers}>
            Coba Lagi
          </button>
        </div>
      ) : userList.length === 0 ? (
        <div
          id="adminUsersEmpty"
          style={{
            padding: '2rem',
            textAlign: 'center',
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-color)',
          }}
        >
          <i className="fa-solid fa-users-slash text-muted" style={{ fontSize: '1.5rem' }}></i>
          <p className="font-semibold text-sm mt-2">Tidak ada akun pengguna yang sesuai filter.</p>
          <p className="text-xs text-muted mt-1">
            Ubah kata kunci pencarian atau reset filter role/status.
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="editorial-table" id="adminUsersTable">
            <thead>
              <tr>
                <th>Pengguna</th>
                <th>Role</th>
                <th>Organisasi</th>
                <th>Status Akun</th>
                <th>Relasi Data</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {userList.map((u) => {
                const isSelf = currentUser && String(currentUser.id) === String(u.id);
                const depCount = u.dependencies?.total || 0;
                return (
                  <tr key={u.id} id={`userRow_${u.id}`}>
                    <td>
                      <div className="font-semibold text-sm">
                        {u.name}{' '}
                        {isSelf && (
                          <span className="badge badge-sand" style={{ fontSize: '0.68rem' }}>
                            Anda
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted">{u.email}</div>
                    </td>
                    <td>
                      <span className="badge badge-sand">{u.role}</span>
                    </td>
                    <td className="text-sm">{u.org}</td>
                    <td>
                      <span
                        className={`badge ${getStatusBadgeClass(u.status)}`}
                        style={
                          u.status === 'Nonaktif'
                            ? { background: '#FEE2E2', color: '#991B1B', borderColor: '#FECACA' }
                            : undefined
                        }
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="text-xs text-muted">
                      {depCount > 0 ? (
                        <span title="Memiliki riwayat proyek/transaksi/audit">
                          <i className="fa-solid fa-link text-green"></i> {depCount} relasi
                        </span>
                      ) : (
                        <span>Tidak ada</span>
                      )}
                    </td>
                    <td>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          type="button"
                          id={`btnUserDetail_${u.id}`}
                          className="btn btn-secondary btn-sm"
                          onClick={() => setDetailUser(u)}
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          id={`btnEditUser_${u.id}`}
                          className="btn btn-secondary btn-sm"
                          disabled={u.anonymized}
                          onClick={() => handleOpenEdit(u)}
                        >
                          Kelola Role/Status
                        </button>
                        <button
                          type="button"
                          id={`btnDeleteUser_${u.id}`}
                          className="btn btn-secondary btn-sm"
                          disabled={isSelf}
                          style={
                            isSelf
                              ? { opacity: 0.45, cursor: 'not-allowed' }
                              : { color: '#B91C1C', borderColor: '#FECACA' }
                          }
                          onClick={() => handleOpenDelete(u)}
                        >
                          {depCount > 0 ? 'Nonaktif/Anonim' : 'Hapus'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: DETAIL AKUN */}
      {detailUser && (
        <AdminPortalModal onBackdropClick={() => setDetailUser(null)}>
          <div className="modal-dialog" style={{ maxWidth: '540px', width: '95vw' }}>
            <div className="modal-header">
              <h3 className="modal-title">Detail Akun Pengguna</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setDetailUser(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body" style={{ padding: '1.25rem' }}>
              <div className="flex flex-col gap-2 text-sm mb-4">
                <div><strong>Nama:</strong> {detailUser.name}</div>
                <div><strong>Email:</strong> {detailUser.email}</div>
                <div><strong>Role:</strong> {detailUser.role}</div>
                <div><strong>Organisasi:</strong> {detailUser.org}</div>
                <div><strong>Status:</strong> {detailUser.status}</div>
                {detailUser.deactivationReason && (
                  <div className="text-xs text-red">
                    <strong>Alasan Nonaktif:</strong> {detailUser.deactivationReason}
                  </div>
                )}
              </div>

              <div
                style={{
                  background: 'var(--bg-surface)',
                  padding: '0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="font-bold text-xs mb-2">
                  Jejak Relasi Data (Kebijakan Retensi PBI-25)
                </div>
                <div className="text-xs text-muted flex flex-col gap-1">
                  <span>Proyek Workspace: {detailUser.dependencies?.breakdown?.workspaces || 0}</span>
                  <span>Keanggotaan Proyek: {detailUser.dependencies?.breakdown?.members || 0}</span>
                  <span>Ketertarikan / Shortlist: {(detailUser.dependencies?.breakdown?.interests || 0) + (detailUser.dependencies?.breakdown?.shortlist || 0)}</span>
                  <span>Dokumen Diunggah: {detailUser.dependencies?.breakdown?.documents || 0}</span>
                  <span>Riwayat Audit Log: {detailUser.dependencies?.breakdown?.auditLogs || 0}</span>
                  <span>Profil CSR / Mitra: {detailUser.dependencies?.breakdown?.profiles || 0}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDetailUser(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </AdminPortalModal>
      )}

      {/* MODAL 2: TAMBAH AKUN MANUAL */}
      {isCreateOpen && (
        <AdminPortalModal onBackdropClick={() => setIsCreateOpen(false)}>
          <div className="modal-dialog" style={{ maxWidth: '520px', width: '95vw' }} id="createUserModal">
            <div className="modal-header">
              <h3 className="modal-title">Buat Akun Pengguna Baru</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsCreateOpen(false)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body flex flex-col gap-3" style={{ padding: '1.25rem' }}>
                {createError && (
                  <div
                    role="alert"
                    style={{
                      padding: '0.65rem',
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      color: '#991B1B',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.8rem',
                    }}
                  >
                    {createError}
                  </div>
                )}
                <div>
                  <label className="form-label">Nama Lengkap *</label>
                  <input
                    id="createUserName"
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Email Resmi *</label>
                  <input
                    id="createUserEmail"
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Password Awal (min. 6 karakter) *</label>
                  <input
                    id="createUserPassword"
                    type="password"
                    className="form-input"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Organisasi / Instansi *</label>
                  <input
                    id="createUserOrg"
                    type="text"
                    className="form-input"
                    value={createForm.org}
                    onChange={(e) => setCreateForm({ ...createForm, org: e.target.value })}
                    required
                  />
                </div>
                <div className="flex gap-3">
                  <div style={{ flex: 1 }}>
                    <label className="form-label">Role</label>
                    <select
                      id="createUserRole"
                      className="form-input"
                      value={createForm.role}
                      onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="form-label">Status Awal</label>
                    <select
                      id="createUserStatus"
                      className="form-input"
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  id="btnSubmitCreateUser"
                  className="btn btn-green btn-sm"
                  disabled={submitting}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Akun'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortalModal>
      )}

      {/* MODAL 3: UBAH ROLE & STATUS */}
      {editUser && (
        <AdminPortalModal onBackdropClick={() => setEditUser(null)}>
          <div className="modal-dialog" style={{ maxWidth: '480px', width: '95vw' }} id="editUserModal">
            <div className="modal-header">
              <h3 className="modal-title">Kelola Role & Status Akun</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditUser(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body flex flex-col gap-3" style={{ padding: '1.25rem' }}>
                <div className="text-sm">
                  <strong>{editUser.name}</strong> ({editUser.email})
                </div>
                {editError && (
                  <div
                    role="alert"
                    style={{
                      padding: '0.65rem',
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      color: '#991B1B',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.8rem',
                    }}
                  >
                    {editError}
                  </div>
                )}
                <div>
                  <label className="form-label">Role Pengguna</label>
                  <select
                    id="editUserRoleSelect"
                    className="form-input"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Status Akun</label>
                  <select
                    id="editUserStatusSelect"
                    className="form-input"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {editForm.status === 'Nonaktif' && (
                    <p className="text-xs text-red mt-1">
                      Penonaktifan akan langsung memblokir akses login dan sesi pengguna ini.
                    </p>
                  )}
                </div>
                <div>
                  <label className="form-label">Catatan / Alasan Perubahan (Audit Log)</label>
                  <input
                    id="editUserReasonInput"
                    type="text"
                    className="form-input"
                    placeholder="Contoh: Verifikasi legalitas disetujui / Penyesuaian hak akses"
                    value={editForm.reason}
                    onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditUser(null)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  id="btnSubmitEditUser"
                  className="btn btn-primary btn-sm"
                  disabled={submitting}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortalModal>
      )}

      {/* MODAL 4: KONFIRMASI PENONAKTIFAN / ANONIMISASI / HAPUS */}
      {deleteTarget && (
        <AdminPortalModal onBackdropClick={() => setDeleteTarget(null)}>
          <div className="modal-dialog" style={{ maxWidth: '500px', width: '95vw' }} id="deleteUserModal">
            <div className="modal-header">
              <h3 className="modal-title">
                {deleteTarget.dependencies?.hasDependencies
                  ? 'Nonaktifkan / Anonimisasi Akun'
                  : 'Hapus atau Nonaktifkan Akun'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setDeleteTarget(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleConfirmDelete}>
              <div className="modal-body flex flex-col gap-3" style={{ padding: '1.25rem' }}>
                <div className="text-sm">
                  Target: <strong>{deleteTarget.name}</strong> ({deleteTarget.email})
                </div>

                {deleteTarget.dependencies?.hasDependencies ? (
                  <div
                    style={{
                      padding: '0.75rem',
                      background: '#FFFBEB',
                      border: '1px solid #FDE68A',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.8rem',
                    }}
                  >
                    <strong>Proteksi Integritas Data:</strong> Akun ini memiliki{' '}
                    <strong>{deleteTarget.dependencies.total}</strong> keterkaitan proyek,
                    transaksi, atau jejak audit, sehingga <strong>tidak dapat dihapus permanen</strong>.
                    Pilih penonaktifan atau anonimisasi.
                  </div>
                ) : (
                  <div className="text-xs text-muted">
                    Akun ini tidak memiliki relasi proyek/transaksi/audit dan dapat dihapus permanen atau dinonaktifkan.
                  </div>
                )}

                {deleteError && (
                  <div
                    role="alert"
                    style={{
                      padding: '0.65rem',
                      background: '#FEF2F2',
                      border: '1px solid #FECACA',
                      color: '#991B1B',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.8rem',
                    }}
                  >
                    {deleteError}
                  </div>
                )}

                <div>
                  <label className="form-label">Tindakan Kebijakan</label>
                  <select
                    id="deleteActionSelect"
                    className="form-input"
                    value={deleteAction}
                    onChange={(e) => setDeleteAction(e.target.value)}
                  >
                    <option value="deactivate">Nonaktifkan Akun (Blokir Akses, Simpan Riwayat)</option>
                    <option value="anonymize">Anonimisasi PII & Nonaktifkan Akun</option>
                    {!deleteTarget.dependencies?.hasDependencies && (
                      <option value="permanent">Hapus Permanen Akun</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="form-label">Alasan Tindakan</label>
                  <input
                    id="deleteReasonInput"
                    type="text"
                    className="form-input"
                    placeholder="Contoh: Permintaan penghentian kerja sama / pelanggaran kebijakan"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDeleteTarget(null)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  id="btnConfirmDeleteUser"
                  className="btn btn-primary btn-sm"
                  style={{ background: '#DC2626', borderColor: '#DC2626', color: '#FFFFFF' }}
                  disabled={submitting}
                >
                  {submitting ? 'Memproses...' : 'Konfirmasi Tindakan'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortalModal>
      )}
    </div>
  );
}
