'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

// Status badge styling helper
function statusBadge(status) {
  const map = {
    PENDING: { cls: 'badge-sand', icon: 'fa-clock', label: 'Menunggu Respon' },
    'Menunggu Respon Mitra': { cls: 'badge-sand', icon: 'fa-clock', label: 'Menunggu Respon' },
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
  const [activeTab, setActiveTab] = useState('directory');

  const isMitraLoggedIn = currentUser?.role === 'Mitra';

  // Fetch incoming interests for this mitra's partner org
  useEffect(() => {
    if (isMitraLoggedIn && currentUser?.id) {
      // Find partnerId that belongs to this mitra user's org
      const partnerOrg = partners.find(
        (p) => p.name === currentUser.org || p.name?.includes(currentUser.org?.split(' ').pop()),
      );
      if (partnerOrg) {
        fetchInterests({ partnerId: partnerOrg.id });
      } else {
        // Fallback: fetch all interests so the mitra can see any addressed to them
        fetchInterests({});
      }
    }
  }, [isMitraLoggedIn, currentUser?.id, currentUser?.org, partners, fetchInterests]);

  // Filter interests relevant to this mitra
  const myPartnerId = partners.find(
    (p) => p.name === currentUser?.org || p.name?.includes(currentUser?.org?.split(' ').pop() || '___'),
  )?.id;

  const incomingInterests = myPartnerId
    ? interests.filter((i) => String(i.partnerId) === String(myPartnerId))
    : interests;

  const pendingInterests = incomingInterests.filter(
    (i) => i.status === 'PENDING' || i.status === 'Menunggu Respon Mitra'
  );

  // Handle accept/reject submission
  const handleResponseSubmit = async (e) => {
    e.preventDefault();
    if (!responseModal) return;

    if (responseModal.action === 'REJECTED' && !reason.trim()) {
      showToast('Harap berikan alasan penolakan.', 'fa-circle-exclamation');
      return;
    }

    setProcessing(true);
    await updateInterestStatus(responseModal.interestId, responseModal.action, reason.trim());
    setProcessing(false);
    setResponseModal(null);
    setReason('');

    // Re-fetch to get fresh data
    if (myPartnerId) {
      fetchInterests({ partnerId: myPartnerId });
    }
  };

  return (
    <main className="view-section active" id="view-mitra">
      <div className="container-editorial">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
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
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => showToast('Form registrasi mitra baru dibuka!')}
            >
              <i className="fa-solid fa-plus"></i> Daftarkan Mitra Baru
            </button>
          </div>
        </div>

        {/* Tab navigation — only show "Permintaan Masuk" tab if Mitra is logged in */}
        {isMitraLoggedIn && (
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
              className={`btn btn-sm ${activeTab === 'incoming' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', position: 'relative' }}
              onClick={() => setActiveTab('incoming')}
            >
              <i className="fa-solid fa-inbox"></i> Permintaan Masuk
              {pendingInterests.length > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    background: '#ef4444',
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
                >
                  {pendingInterests.length}
                </span>
              )}
            </button>
          </div>
        )}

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
        {activeTab === 'incoming' && isMitraLoggedIn && (
          <div className="dash-panel">
            <div className="dash-panel-header">
              <h3 className="font-bold text-base">
                Permintaan Ketertarikan Masuk — {currentUser?.org || 'Organisasi Anda'}
              </h3>
              <span className="badge badge-sand">
                <span className="badge-pbi">PBI-09</span> Interest &amp; Match
              </span>
            </div>

            {incomingInterests.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center' }}>
                <i className="fa-solid fa-inbox text-muted" style={{ fontSize: '2.5rem', marginBottom: 12 }}></i>
                <p className="text-muted text-sm">
                  Belum ada permintaan ketertarikan yang masuk untuk organisasi Anda.
                </p>
              </div>
            ) : (
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Perusahaan</th>
                    <th>Program</th>
                    <th>Tanggal</th>
                    <th>Catatan Perusahaan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {incomingInterests.map((item) => {
                    const prog = programs.find((p) => p.id === item.programId) || {};
                    const isPending = item.status === 'PENDING' || item.status === 'Menunggu Respon Mitra';
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.companyName || `User #${item.companyId}`}</strong>
                        </td>
                        <td>
                          <strong>{prog.title || `Program #${item.programId}`}</strong>
                          <br />
                          <span className="text-xs text-muted">{prog.category || ''}</span>
                        </td>
                        <td className="text-sm">{item.date || '-'}</td>
                        <td className="text-xs text-muted" style={{ maxWidth: 200 }}>
                          {item.note || '-'}
                        </td>
                        <td>{statusBadge(item.status)}</td>
                        <td>
                          {isPending ? (
                            <div className="flex gap-1 flex-wrap">
                              <button
                                type="button"
                                className="btn btn-green btn-sm"
                                onClick={() => {
                                  setResponseModal({ interestId: item.id, action: 'ACCEPTED' });
                                  setReason('');
                                }}
                              >
                                <i className="fa-solid fa-check text-xs"></i> Terima
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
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
            <form onSubmit={handleResponseSubmit}>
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
