'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

// Status badge styling helper
function statusBadge(status) {
  const map = {
    PENDING: { cls: 'badge-sand', icon: 'fa-clock', label: 'Menunggu Respon Mitra' },
    'Menunggu Respon Mitra': { cls: 'badge-sand', icon: 'fa-clock', label: 'Menunggu Respon Mitra' },
    ACCEPTED: { cls: 'badge-green', icon: 'fa-handshake', label: 'Diterima (Mutual Match)' },
    'Mutual Match': { cls: 'badge-green', icon: 'fa-handshake', label: 'Diterima (Mutual Match)' },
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

export default function MitraView() {
  const {
    partners,
    programs,
    interests,
    openModal,
    showToast,
    currentUser,
    fetchInterests,
    updateInterestStatus,
  } = useApp();

  // State for the response modal
  const [responseModal, setResponseModal] = useState(null); // { interestId, action: 'ACCEPTED'|'REJECTED' }
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);

  // Tab: 'directory' (default mitra listing) or 'incoming' (incoming interest requests)
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('tab');
      if (q === 'incoming') return 'incoming';
    }
    return 'directory';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('tab');
      if (q === 'incoming') {
        setActiveTab('incoming');
      }
    }
  }, []);
  // Filter mitra organization in incoming tab: 'mine' | 'all' | string(partnerId)
  const [partnerFilter, setPartnerFilter] = useState('all');

  const isMitraLoggedIn = currentUser?.role === 'Mitra';

  // Fetch all incoming interests so data is fresh and supports demo switching
  useEffect(() => {
    fetchInterests({});
  }, [fetchInterests]);

  // Find partnerId that belongs to currently logged in mitra org
  const myPartnerId = partners.find(
    (p) => p.name === currentUser?.org || p.name?.includes(currentUser?.org?.split(' ').pop() || '___'),
  )?.id;

  // Filter interests relevant to the chosen partner filter
  const incomingInterests = interests.filter((i) => {
    if (partnerFilter === 'all') return true;
    const targetId = partnerFilter === 'mine' ? myPartnerId : partnerFilter;
    if (!targetId) return true;
    return String(i.partnerId) === String(targetId);
  });

  const myPendingInterests = interests.filter(
    (i) => (String(i.partnerId) === String(myPartnerId)) && (i.status === 'PENDING' || i.status === 'Menunggu Respon Mitra')
  );

  const totalPendingInterests = interests.filter(
    (i) => i.status === 'PENDING' || i.status === 'Menunggu Respon Mitra'
  );

  const pendingInterests = incomingInterests.filter(
    (i) => i.status === 'PENDING' || i.status === 'Menunggu Respon Mitra'
  );

  // Handle accept/reject submission
  const handleResponseSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!responseModal) return;

    const domVal = typeof document !== 'undefined' ? (document.getElementById('responseReasonInput')?.value || '') : '';
    const currentReason = (reason || domVal).trim();

    if (responseModal.action === 'REJECTED' && !currentReason) {
      showToast('Harap berikan alasan penolakan.', 'fa-circle-exclamation');
      return;
    }

    setProcessing(true);
    await updateInterestStatus(responseModal.interestId, responseModal.action, currentReason);
    setProcessing(false);
    setResponseModal(null);
    setReason('');

    // Re-fetch all interests to get fresh state
    fetchInterests({});
  };

  return (
    <main className="view-section active" id="view-mitra">
      <div className="container-editorial">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4 app-hero">
          <div>
            <span className="badge badge-green mb-2">
              <i className="fa-solid fa-users"></i> Direktori Mitra Pelaksana
            </span>
            <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Organisasi &amp; Mitra Terverifikasi
            </h1>
            <p className="text-muted text-sm mt-1">
              Lembaga nirlaba, yayasan, dan pelaksana program sosial teruji di seluruh Indonesia.
            </p>
          </div>
          <div className="flex gap-2">
            {currentUser?.role === 'Mitra' ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => switchView('partner-profile')}
                id="btnKelolaProfilMitra"
              >
                <i className="fa-solid fa-building-user"></i> Kelola Profil &amp; Legalitas Saya
              </button>
            ) : currentUser?.role === 'Admin' ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => switchView('dash-admin')}
                id="btnAdminVerifikasiMitra"
              >
                <i className="fa-solid fa-stamp"></i> Verifikasi Legalitas Mitra (Admin)
              </button>
            ) : null}
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-3 mb-6" style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: 0 }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'directory' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }}
            onClick={() => setActiveTab('directory')}
          >
            <i className="fa-solid fa-users"></i> Direktori Mitra
          </button>
          <button
            type="button"
            id="tabIncomingInterests"
            data-testid="tab-incoming-interests"
            data-active={activeTab === 'incoming' ? 'true' : 'false'}
            className={`btn btn-sm ${activeTab === 'incoming' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', position: 'relative' }}
            onClick={() => setActiveTab('incoming')}
          >
            <i className="fa-solid fa-inbox"></i> Permintaan Masuk
            {(myPendingInterests.length > 0 || totalPendingInterests.length > 0) && (
              <span
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  background: myPendingInterests.length > 0 ? '#ef4444' : '#eab308',
                  color: '#fff',
                  borderRadius: '50%',
                  width: 20,
                  height: 20,
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title={
                  myPendingInterests.length > 0
                    ? `${myPendingInterests.length} permintaan masuk untuk organisasi Anda`
                    : `${totalPendingInterests.length} permintaan masuk untuk mitra lain (mode demo)`
                }
              >
                {myPendingInterests.length > 0 ? myPendingInterests.length : totalPendingInterests.length}
              </span>
            )}
          </button>
        </div>

        {/* ═══════ TAB: Direktori Mitra ═══════ */}
        {activeTab === 'directory' && (
          <div className="partners-grid" id="partnersGridContainer">
            {partners.map((partner) => (
              <div className="partner-card" key={partner.id}>
                <div className="partner-card-head">
                  <img src={partner.logo} alt={partner.name} className="partner-logo-box" />
                  <div>
                    <h3 className="partner-name">{partner.name}</h3>
                    <p className="partner-focus-badge">
                      <i className="fa-solid fa-certificate"></i> {partner.verifiedBadge}
                    </p>
                    <p className="text-xs text-muted">{partner.location}</p>
                  </div>
                </div>

                <p className="partner-desc">{partner.desc}</p>

                <div className="partner-stats-row">
                  <div>
                    <span className="text-xs text-muted">Pengalaman</span>
                    <p className="font-bold text-sm">{partner.experienceYears} Tahun</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted">Program Sukses</span>
                    <p className="font-bold text-sm">{partner.programsCount} Program</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted">Kredibilitas</span>
                    <p className="font-bold text-sm text-green">{partner.reputationScore}/100</p>
                  </div>
                </div>

                <div className="flex justify-between items-center mt-2">
                  <span className="badge badge-outline text-xs">
                    {partner.legalStatus ? partner.legalStatus.split('&')[0] : 'Yayasan'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openModal('partnerDetail', { partnerId: partner.id })}
                  >
                    Lihat Profil Lengkap
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ═══════ TAB: Permintaan Masuk (Incoming Interests) ═══════ */}
        {activeTab === 'incoming' && (
          <div className="dash-panel">
            <div className="dash-panel-header">
              <div>
                <h3 className="font-bold text-base">
                  Permintaan Ketertarikan Masuk —{' '}
                  {partnerFilter === 'all'
                    ? 'Semua Permintaan Masuk'
                    : partnerFilter === 'mine'
                    ? (currentUser?.org || 'Organisasi Anda')
                    : (partners.find((p) => String(p.id) === String(partnerFilter))?.name || 'Organisasi Pilihan')}
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Kelola respon persetujuan proposal CSR untuk menghasilkan kesepakatan Mutual Match.
                </p>
              </div>
              <span className="badge badge-sand">
                <span className="badge-pbi">PBI-09</span> Interest &amp; Match
              </span>
            </div>

            {/* Filter Organisasi Mitra (Demo Helper & Multi-tenancy Switcher) */}
            <div
              style={{
                background: 'rgba(53, 75, 54, 0.04)',
                border: '1px solid var(--color-soft-green)',
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div className="flex justify-between items-center flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-deep-green)' }}>
                    <i className="fa-solid fa-filter" style={{ marginRight: 6 }}></i>
                    Filter Permintaan:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      className={`btn btn-sm ${partnerFilter === 'all' ? 'btn-primary' : 'btn-outline'}`}
                      style={{ borderRadius: 'var(--radius-pill)', fontSize: '0.75rem', padding: '0.25rem 0.75rem' }}
                      onClick={() => setPartnerFilter('all')}
                    >
                      🌐 Semua Permintaan ({interests.length})
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${partnerFilter === 'mine' ? 'btn-primary' : 'btn-outline'}`}
                      style={{ borderRadius: 'var(--radius-pill)', fontSize: '0.75rem', padding: '0.25rem 0.75rem' }}
                      onClick={() => setPartnerFilter('mine')}
                    >
                      🏢 Organisasi Saya ({currentUser?.org || 'Mitra Login'})
                    </button>
                  </div>
                  <select
                    className="select select-sm"
                    style={{
                      background: '#fff',
                      border: '1px solid var(--color-soft-green)',
                      borderRadius: 'var(--radius-pill)',
                      padding: '0.35rem 0.85rem',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      color: 'var(--color-charcoal)',
                      cursor: 'pointer',
                    }}
                    value={partnerFilter}
                    onChange={(e) => setPartnerFilter(e.target.value)}
                  >
                    <option value="all">
                      🌐 Semua Permintaan Masuk ({interests.length} Program)
                    </option>
                    <option value="mine">
                      🏢 Organisasi Saya ({currentUser?.org || 'Mitra Login'})
                    </option>
                    <optgroup label="Pilih Berdasarkan Mitra:">
                      {partners.map((p) => {
                        const count = interests.filter(
                          (i) => String(i.partnerId) === String(p.id)
                        ).length;
                        return (
                          <option key={p.id} value={p.id}>
                            {p.name} {count > 0 ? `(${count} Permintaan)` : ''}
                          </option>
                        );
                      })}
                    </optgroup>
                  </select>
                </div>

                <span className="text-xs text-muted">
                  <i className="fa-solid fa-circle-info" style={{ marginRight: 4, color: 'var(--color-primary-green)' }}></i>
                  Login aktif: <strong>{currentUser?.name}</strong> ({currentUser?.org})
                </span>
              </div>
            </div>

            {/* Notification alert if user has 0 pending but other mitra have pending items */}
            {partnerFilter === 'mine' && myPendingInterests.length === 0 && totalPendingInterests.length > 0 && (
              <div
                style={{
                  background: 'rgba(234, 179, 8, 0.08)',
                  border: '1px solid rgba(234, 179, 8, 0.3)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.25rem',
                  fontSize: '0.825rem',
                  color: '#854d0e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 6 }}></i>
                  Terdapat <strong>{totalPendingInterests.length} pengajuan ketertarikan baru</strong> yang ditujukan ke mitra lain (misal: Yayasan Sehat Anak Bangsa atau Yayasan Tirta Mandiri).
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
                  onClick={() => setPartnerFilter('all')}
                >
                  <i className="fa-solid fa-eye" style={{ marginRight: 4 }}></i>
                  Tampilkan Semua Permintaan
                </button>
              </div>
            )}

            {incomingInterests.length === 0 ? (
              <div style={{ padding: '2.5rem 1rem', textAlign: 'center' }}>
                <i className="fa-solid fa-inbox text-muted" style={{ fontSize: '2.5rem', marginBottom: 12 }}></i>
                <h4 style={{ fontWeight: 700, color: 'var(--color-charcoal)' }}>Belum Ada Permintaan Masuk</h4>
                <p className="text-muted text-sm mt-1">
                  Belum ada permintaan ketertarikan yang masuk untuk organisasi ini.
                </p>
                {partnerFilter === 'mine' && totalPendingInterests.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm mt-3"
                    onClick={() => setPartnerFilter('all')}
                  >
                    Beralih ke Semua Mitra (Lihat {totalPendingInterests.length} Pengajuan Baru)
                  </button>
                )}
              </div>
            ) : (
              <table className="editorial-table" id="tablePermintaanMasuk" data-testid="table-permintaan-masuk">
                <thead>
                  <tr>
                    <th>Perusahaan</th>
                    <th>Program &amp; Mitra Tujuan</th>
                    <th>Tanggal</th>
                    <th>Catatan Perusahaan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {incomingInterests.map((item) => {
                    const prog = programs.find((p) => p.id === item.programId) || {};
                    const targetPartner = partners.find((p) => String(p.id) === String(item.partnerId));
                    const isPending = item.status === 'PENDING' || item.status === 'Menunggu Respon Mitra';
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.companyName || `User #${item.companyId}`}</strong>
                        </td>
                        <td>
                          <strong>{prog.title || `Program #${item.programId}`}</strong>
                          <br />
                          <span className="text-xs text-muted" style={{ display: 'block' }}>
                            {prog.category || 'CSR'}
                          </span>
                          <span
                            className="badge badge-sand text-xs mt-1"
                            style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem' }}
                          >
                            <i className="fa-solid fa-handshake" style={{ marginRight: 4 }}></i>
                            {targetPartner?.name || `Mitra #${item.partnerId}`}
                          </span>
                        </td>
                        <td className="text-sm">{item.date || '-'}</td>
                        <td className="text-xs text-muted" style={{ maxWidth: 220, lineHeight: 1.45 }}>
                          {item.note || '-'}
                        </td>
                        <td>{statusBadge(item.status)}</td>
                        <td>
                          {isPending ? (
                            <div className="flex gap-1 flex-wrap">
                              <button
                                type="button"
                                id={`btn-accept-${item.id}`}
                                className="btn btn-green btn-sm btn-action-accept"
                                onClick={() => {
                                  setResponseModal({ interestId: item.id, action: 'ACCEPTED' });
                                  setReason('');
                                }}
                              >
                                <i className="fa-solid fa-check text-xs"></i> Terima
                              </button>
                              <button
                                type="button"
                                id={`btn-reject-${item.id}`}
                                className="btn btn-danger btn-sm btn-action-reject"
                                onClick={() => {
                                  setResponseModal({ interestId: item.id, action: 'REJECTED' });
                                  setReason('');
                                }}
                              >
                                <i className="fa-solid fa-times text-xs"></i> Tolak
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted">
                              {item.reason && (
                                <>
                                  <i className="fa-solid fa-message text-xs" style={{ marginRight: 4 }}></i>
                                  {item.reason}
                                </>
                              )}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* ═══════ Response Modal (Accept/Reject with Reason) ═══════ */}
      {responseModal && (
        <div
          className="modal-backdrop open"
          id="responseModal"
          onClick={(e) => {
            if (e.target.id === 'responseModal') {
              setResponseModal(null);
              setReason('');
            }
          }}
        >
          <div className="modal-dialog" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {responseModal.action === 'ACCEPTED'
                  ? 'Terima Ketertarikan'
                  : 'Tolak Ketertarikan'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => {
                  setResponseModal(null);
                  setReason('');
                }}
              >
                &times;
              </button>
            </div>
            <form noValidate onSubmit={handleResponseSubmit}>
              <div className="modal-body">
                <p className="text-sm text-muted mb-4">
                  {responseModal.action === 'ACCEPTED'
                    ? 'Dengan menerima, Anda dan perusahaan akan membentuk Mutual Match dan dapat mulai berkolaborasi di Workspace.'
                    : 'Harap berikan alasan penolakan agar perusahaan memahami keputusan Anda.'}
                </p>
                <div className="form-group mb-0">
                  <label className="form-label">
                    {responseModal.action === 'ACCEPTED'
                      ? 'Catatan Penerimaan (Opsional)'
                      : 'Alasan Penolakan (Wajib)'}
                  </label>
                  <textarea
                    id="responseReasonInput"
                    data-testid="response-reason-input"
                    className="form-textarea"
                    rows={3}
                    placeholder={
                      responseModal.action === 'ACCEPTED'
                        ? 'Tambahkan catatan untuk perusahaan (opsional)...'
                        : 'Jelaskan alasan penolakan ketertarikan ini...'
                    }
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required={responseModal.action === 'REJECTED'}
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setResponseModal(null);
                    setReason('');
                  }}
                  disabled={processing}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  id="btnSubmitResponse"
                  data-testid="btn-submit-response"
                  className={`btn ${responseModal.action === 'ACCEPTED' ? 'btn-green' : 'btn-danger'}`}
                  disabled={processing}
                >
                  {processing
                    ? 'Memproses...'
                    : responseModal.action === 'ACCEPTED'
                      ? 'Terima & Bentuk Match'
                      : 'Tolak Ketertarikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
