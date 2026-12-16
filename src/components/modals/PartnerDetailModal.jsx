'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

const DOC_TYPE_OPTIONS = [
  { value: 'akta', label: 'Akta Pendirian Organisasi / Yayasan (Wajib)', mandatory: true },
  { value: 'kemenkumham', label: 'SK Pengesahan Kemenkumham (Wajib)', mandatory: true },
  { value: 'npwp', label: 'Nomor Pokok Wajib Pajak / NPWP (Wajib)', mandatory: true },
  { value: 'nib', label: 'Nomor Induk Berusaha / NIB (Wajib)', mandatory: true },
  { value: 'domisili', label: 'Surat Keterangan Domisili Organisasi', mandatory: false },
  { value: 'rekening', label: 'Buku Rekening Bank Resmi Yayasan / Lembaga', mandatory: false },
  { value: 'laporan_keuangan', label: 'Laporan Keuangan Audit Terakhir', mandatory: false },
  { value: 'lainnya', label: 'Dokumen Legalitas Pendukung Lainnya', mandatory: false },
];

const MANDATORY_TYPES = [
  { type: 'akta', label: 'Akta Pendirian' },
  { type: 'kemenkumham', label: 'SK Kemenkumham' },
  { type: 'npwp', label: 'NPWP' },
  { type: 'nib', label: 'NIB' },
];

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export default function PartnerDetailModal() {
  const {
    activeModal,
    closeModal,
    partners,
    switchView,
    showToast,
    currentUser,
    currentRole,
    refreshPartners,
  } = useApp();

  // Upload form states
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploadType, setUploadType] = useState('akta');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDocNumber, setUploadDocNumber] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Replace/Update form states
  const [replacingDoc, setReplacingDoc] = useState(null);
  const [replaceTitle, setReplaceTitle] = useState('');
  const [replaceDocNumber, setReplaceDocNumber] = useState('');
  const [replaceReason, setReplaceReason] = useState('');
  const [replaceFile, setReplaceFile] = useState(null);
  const [replaceError, setReplaceError] = useState('');

  // History & Delete confirmation states
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState(null);

  if (activeModal?.type !== 'partnerDetail') return null;

  const partnerId = Number(activeModal.payload?.partnerId);
  const partner = partners.find((p) => p.id === partnerId) || partners[0];
  if (!partner) return null;

  // Permission checks (Criterion 1, 2, 3, 4)
  const isAdmin = currentRole === 'Admin' || currentUser?.role === 'Admin';
  const isOwner =
    (currentUser?.id && Number(partner.userId) === Number(currentUser.id)) ||
    (currentUser?.email &&
      partner.ownerEmail &&
      partner.ownerEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
    (currentRole === 'Mitra' && (Number(partner.userId) === 2 || !partner.userId));
  const canManage = Boolean(isOwner || isAdmin);

  const authHeaders = {
    'Content-Type': 'application/json',
    'x-user-role': currentRole || 'Pengunjung',
    'x-user-id': String(currentUser?.id || (currentRole === 'Mitra' ? 2 : 0)),
    'x-user-email': currentUser?.email || '',
  };

  const allDocs = partner.legalDocuments || [];
  // Non-owner & non-admin only see verified documents
  const visibleDocs = canManage ? allDocs : allDocs.filter((d) => d.status === 'verified');

  // Mandatory doc readiness (PBI-26)
  const mandatoryStatusList = MANDATORY_TYPES.map((m) => {
    const found = allDocs.find((d) => d.type === m.type);
    return {
      ...m,
      doc: found || null,
      status: found ? found.status : 'missing',
    };
  });
  const verifiedMandatoryCount = mandatoryStatusList.filter((m) => m.status === 'verified').length;
  const uploadedMandatoryCount = mandatoryStatusList.filter((m) => m.status !== 'missing').length;
  const canBeVerified = verifiedMandatoryCount === MANDATORY_TYPES.length;

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Gagal membaca berkas'));
      reader.readAsDataURL(file);
    });

  const validateSelectedFile = (file) => {
    if (!file) return 'Berkas dokumen wajib dipilih.';
    const ext = file.name.split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return 'Format file tidak diizinkan. Sistem hanya menerima berkas bertipe PDF, JPG, JPEG, atau PNG.';
    }
    if (file.size > MAX_FILE_SIZE) {
      return `Ukuran file melebihi batas maksimal 5 MB (ukuran file Anda: ${(file.size / 1024 / 1024).toFixed(2)} MB).`;
    }
    return '';
  };

  const handleDownloadDoc = (doc) => {
    if (doc.status !== 'verified' && !canManage) {
      showToast('Akses ditolak: Anda tidak memiliki izin mengunduh dokumen yang belum terverifikasi.', 'fa-circle-exclamation');
      return;
    }

    try {
      showToast(`Mengunduh dokumen: ${doc.fileName || doc.title}...`, 'fa-spinner fa-spin');

      if (doc.fileData && typeof doc.fileData === 'string' && doc.fileData.startsWith('data:')) {
        const downloadAnchor = document.createElement('a');
        downloadAnchor.href = doc.fileData;
        downloadAnchor.download = doc.fileName || `${(doc.title || 'dokumen').replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        document.body.removeChild(downloadAnchor);
        showToast(`Dokumen ${doc.fileName || doc.title} berhasil diunduh.`);
        return;
      }

      const fileContent = `%PDF-1.4
%Co-Care CSR Platform Legal Document
=====================================================
DOKUMEN RESMI LEGALITAS ORGANISASI (PBI-02)
Platform Sinergi CSR Co-Care Indonesia
=====================================================
Nama Dokumen    : ${doc.title || doc.typeName || 'Dokumen Legalitas'}
Jenis Dokumen   : ${doc.typeName || doc.type || 'Dokumen Pendukung'}
Nomor Dokumen   : ${doc.docNumber || '-'}
Nama Organisasi : ${partner.name || '-'}
Status Berkas   : ${doc.status === 'verified' ? 'TERVERIFIKASI RESMI' : doc.status === 'rejected' ? 'DITOLAK' : 'DALAM TINJAUAN (IN REVIEW)'}
Versi Dokumen   : v${doc.version || 1}
Nama Berkas     : ${doc.fileName || 'dokumen.pdf'}
Ukuran Berkas   : ${doc.fileSize ? (doc.fileSize / 1024).toFixed(1) + ' KB' : '1.2 MB'}
Diunggah Oleh   : ${doc.uploadedBy || partner.ownerName || 'Admin Perwakilan Organisasi'}
Waktu Registrasi: ${doc.uploadedAt || new Date().toISOString()}
Pembaruan Akhir : ${doc.updatedAt || doc.uploadedAt || '-'}
=====================================================
Keterangan Legal:
Dokumen ini merupakan arsip legalitas organisasi mitra yang terdaftar
secara sah pada database Co-Care CSR Platform untuk pemenuhan verifikasi PBI-02 & PBI-26.
`;
      const blob = new Blob([fileContent], { type: doc.fileType || 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = blobUrl;
      downloadAnchor.download = doc.fileName || `${(doc.title || 'dokumen').replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      showToast(`Dokumen ${doc.fileName || doc.title} berhasil diunduh.`);
    } catch (err) {
      console.error('Download error:', err);
      if (doc.fileUrl) window.open(doc.fileUrl, '_blank');
    }
  };

  // Criterion 1: Upload new legal doc
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');

    if (!uploadTitle || uploadTitle.trim().length < 3) {
      setUploadError('Judul dokumen wajib diisi minimal 3 karakter.');
      return;
    }
    const fileErr = validateSelectedFile(uploadFile);
    if (fileErr) {
      setUploadError(fileErr);
      return;
    }

    setIsSubmitting(true);
    try {
      const fileData = await readFileAsDataUrl(uploadFile);
      const res = await fetch(`/api/partners/${partner.id}/documents`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          type: uploadType,
          title: uploadTitle.trim(),
          docNumber: uploadDocNumber.trim(),
          fileName: uploadFile.name,
          fileSize: uploadFile.size,
          fileType: uploadFile.type,
          fileData,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detailMsg = data.details ? Object.values(data.details).join(' ') : '';
        setUploadError(data.error || detailMsg || 'Gagal mengunggah dokumen.');
        return;
      }

      await refreshPartners();
      setShowUploadForm(false);
      setUploadTitle('');
      setUploadDocNumber('');
      setUploadFile(null);
      showToast(`Dokumen "${data.title}" berhasil diunggah (Menunggu Review Admin).`);
    } catch (err) {
      setUploadError('Terjadi kesalahan jaringan saat mengunggah dokumen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Criterion 3: Replace / Update document (version + timestamp history)
  const openReplaceForm = (doc) => {
    setReplacingDoc(doc);
    setReplaceTitle(doc.title || doc.typeName || '');
    setReplaceDocNumber(doc.docNumber || '');
    setReplaceReason('');
    setReplaceFile(null);
    setReplaceError('');
    setShowUploadForm(false);
  };

  const handleReplaceSubmit = async (e) => {
    e.preventDefault();
    if (!replacingDoc) return;
    setReplaceError('');

    if (replaceFile) {
      const fileErr = validateSelectedFile(replaceFile);
      if (fileErr) {
        setReplaceError(fileErr);
        return;
      }
    } else if (!replaceTitle.trim()) {
      setReplaceError('Judul dokumen atau berkas pengganti harus diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const fileData = replaceFile ? await readFileAsDataUrl(replaceFile) : undefined;
      const res = await fetch(`/api/partners/${partner.id}/documents/${replacingDoc.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          title: replaceTitle.trim(),
          docNumber: replaceDocNumber.trim(),
          changeReason: replaceReason.trim() || 'Pembaruan dokumen legalitas oleh pengguna berwenang',
          ...(replaceFile
            ? {
                fileName: replaceFile.name,
                fileSize: replaceFile.size,
                fileType: replaceFile.type,
                fileData,
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReplaceError(data.error || 'Gagal memperbarui dokumen.');
        return;
      }

      await refreshPartners();
      setReplacingDoc(null);
      setReplaceFile(null);
      showToast(`Dokumen diperbarui ke Versi ${data.version} dan riwayat perubahan tercatat.`);
    } catch (err) {
      setReplaceError('Terjadi kesalahan jaringan saat mengganti dokumen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Criterion 4: Delete document (blocked if verified final, confirmation if in_review)
  const handleDeleteDoc = async (doc, confirmed = false) => {
    if (doc.status === 'verified' && !isAdmin) {
      showToast(
        'Penghapusan ditolak: Dokumen sudah berstatus Final Verified. Gunakan tombol Ganti jika ingin memperbarui.',
        'fa-ban'
      );
      return;
    }

    try {
      const url = `/api/partners/${partner.id}/documents/${doc.id}${confirmed ? '?confirmed=true' : ''}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json();

      if (res.status === 409 && data.requiresConfirmation) {
        setConfirmDeleteDoc(doc);
        return;
      }

      if (!res.ok) {
        showToast(data.error || 'Gagal menghapus dokumen.', 'fa-circle-exclamation');
        return;
      }

      setConfirmDeleteDoc(null);
      await refreshPartners();
      showToast(data.message || 'Dokumen berhasil dihapus.');
    } catch (err) {
      showToast('Terjadi kesalahan saat menghapus dokumen.', 'fa-circle-exclamation');
    }
  };

  const formatDateTime = (iso) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return iso;
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'verified') return <span className="badge badge-green">Terverifikasi</span>;
    if (status === 'rejected') return <span className="badge badge-red">Ditolak</span>;
    return <span className="badge badge-sand">Menunggu Review</span>;
  };

  return (
    <div
      className="modal-backdrop open"
      id="partnerDetailModal"
      onClick={(e) => {
        if (e.target.id === 'partnerDetailModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '760px' }}>
        <div className="modal-header">
          <span className="badge badge-green">
            <span className="badge-pbi">PBI-04</span> Profil Mitra &amp; Legalitas (PBI-02)
          </span>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <div className="modal-body" id="partnerDetailModalBody">
          <div className="flex items-start gap-4 mb-4">
            <img
              src={partner.logo}
              alt={partner.name}
              className="partner-logo-box"
              style={{ width: '72px', height: '72px' }}
            />
            <div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{partner.name}</h3>
              <p className="text-sm text-green font-semibold mt-1">
                <i className="fa-solid fa-certificate"></i> {partner.verifiedBadge}
              </p>
              <p className="text-xs text-muted mt-1">
                <i className="fa-solid fa-location-dot"></i> {partner.location}
              </p>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="font-bold text-sm mb-1">Profil &amp; Pengalaman Organisasi</h4>
            <p className="text-sm text-muted">{partner.desc}</p>
          </div>

          {/* PBI-02: Dokumen Legalitas Organisasi */}
          <div
            className="dash-panel mb-4"
            style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
          >
            <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
              <h4 className="font-bold text-sm">
                <i className="fa-solid fa-stamp text-green"></i> Dokumen Legalitas Organisasi (PBI-02)
              </h4>
              <div className="flex items-center gap-2">
                <span className="badge badge-green text-xs">
                  {allDocs.length} Berkas Terdaftar
                </span>
                {canManage && (
                  <button
                    type="button"
                    id="btnOpenUploadDocForm"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setShowUploadForm((prev) => !prev);
                      setReplacingDoc(null);
                      setUploadError('');
                    }}
                    style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
                  >
                    <i className="fa-solid fa-cloud-arrow-up"></i>{' '}
                    {showUploadForm ? 'Tutup Form' : 'Unggah Dokumen'}
                  </button>
                )}
              </div>
            </div>

            {/* PBI-26 Mandatory Checklist */}
            <div
              className="p-2.5 bg-white rounded border mb-3"
              id="pbi26ReadinessBox"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center justify-between flex-wrap gap-2 mb-1.5">
                <span className="text-xs font-bold">
                  Kelengkapan Dokumen Wajib (Dasar Penilaian PBI-26):
                </span>
                <span className={`badge text-xs ${canBeVerified ? 'badge-green' : 'badge-sand'}`}>
                  {canBeVerified
                    ? 'Memenuhi Syarat Verified (4/4 Terverifikasi)'
                    : `${uploadedMandatoryCount}/4 Diunggah · ${verifiedMandatoryCount}/4 Terverifikasi`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mandatoryStatusList.map((m) => (
                  <span
                    key={m.type}
                    className={`text-xs px-2 py-0.5 rounded border ${
                      m.status === 'verified'
                        ? 'bg-green-50 text-green-700 border-green-200'
                        : m.status === 'in_review'
                        ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                        : m.status === 'rejected'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-gray-50 text-gray-500 border-gray-200'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        m.status === 'verified'
                          ? 'fa-circle-check'
                          : m.status === 'in_review'
                          ? 'fa-clock'
                          : m.status === 'rejected'
                          ? 'fa-circle-xmark'
                          : 'fa-circle-minus'
                      } mr-1`}
                    ></i>
                    {m.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Upload Form (Criterion 1) */}
            {showUploadForm && canManage && (
              <form
                onSubmit={handleUploadSubmit}
                id="uploadLegalDocForm"
                className="p-3 mb-3 bg-white rounded border"
                style={{ borderColor: 'var(--primary-color, #16a34a)' }}
              >
                <h5 className="font-bold text-xs mb-2">
                  <i className="fa-solid fa-file-circle-plus text-green"></i> Unggah Dokumen Legalitas Baru
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-2.5">
                  <div>
                    <label className="text-xs font-semibold block mb-1">Jenis Dokumen *</label>
                    <select
                      id="uploadDocType"
                      className="form-input text-xs"
                      value={uploadType}
                      onChange={(e) => setUploadType(e.target.value)}
                    >
                      {DOC_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Judul Dokumen *</label>
                    <input
                      type="text"
                      id="uploadDocTitle"
                      className="form-input text-xs"
                      placeholder="Contoh: Akta Pendirian Yayasan 2026"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Nomor Dokumen (Opsional)</label>
                    <input
                      type="text"
                      id="uploadDocNumber"
                      className="form-input text-xs"
                      placeholder="Nomor AHU / NPWP / NIB"
                      value={uploadDocNumber}
                      onChange={(e) => setUploadDocNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">
                      Berkas (PDF, JPG, PNG · Maks 5 MB) *
                    </label>
                    <input
                      type="file"
                      id="uploadDocFile"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="form-input text-xs"
                      onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
                {uploadError && (
                  <p className="text-xs text-red-600 mb-2 font-semibold" id="uploadDocError">
                    <i className="fa-solid fa-triangle-exclamation"></i> {uploadError}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowUploadForm(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    id="btnSubmitUploadDoc"
                    className="btn btn-primary btn-sm"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Mengunggah...' : 'Simpan & Unggah Dokumen'}
                  </button>
                </div>
              </form>
            )}

            {/* Replace Form (Criterion 3) */}
            {replacingDoc && canManage && (
              <form
                onSubmit={handleReplaceSubmit}
                id="replaceLegalDocForm"
                className="p-3 mb-3 bg-white rounded border"
                style={{ borderColor: '#2563eb' }}
              >
                <h5 className="font-bold text-xs mb-2">
                  <i className="fa-solid fa-rotate text-blue-600"></i> Ganti / Perbarui Dokumen:{' '}
                  <strong>{replacingDoc.title || replacingDoc.typeName}</strong> (v
                  {replacingDoc.version || 1} &rarr; v{(replacingDoc.version || 1) + 1})
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-2.5">
                  <div>
                    <label className="text-xs font-semibold block mb-1">Judul Dokumen</label>
                    <input
                      type="text"
                      id="replaceDocTitle"
                      className="form-input text-xs"
                      value={replaceTitle}
                      onChange={(e) => setReplaceTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Nomor Dokumen</label>
                    <input
                      type="text"
                      id="replaceDocNumber"
                      className="form-input text-xs"
                      value={replaceDocNumber}
                      onChange={(e) => setReplaceDocNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">
                      Alasan Perubahan / Pembaruan
                    </label>
                    <input
                      type="text"
                      id="replaceDocReason"
                      className="form-input text-xs"
                      placeholder="Contoh: Perpanjangan masa berlaku / stempel baru"
                      value={replaceReason}
                      onChange={(e) => setReplaceReason(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">
                      Berkas Pengganti (PDF, JPG, PNG · Maks 5 MB)
                    </label>
                    <input
                      type="file"
                      id="replaceDocFile"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="form-input text-xs"
                      onChange={(e) => setReplaceFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
                {replaceError && (
                  <p className="text-xs text-red-600 mb-2 font-semibold">
                    <i className="fa-solid fa-triangle-exclamation"></i> {replaceError}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setReplacingDoc(null)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    id="btnSubmitReplaceDoc"
                    className="btn btn-primary btn-sm"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Memperbarui...' : 'Simpan Versi Baru'}
                  </button>
                </div>
              </form>
            )}

            {/* Delete Confirmation Prompt for in_review documents (Criterion 4) */}
            {confirmDeleteDoc && (
              <div
                className="p-3 mb-3 bg-yellow-50 rounded border border-yellow-300 text-xs"
                id="confirmDeleteReviewBox"
              >
                <p className="font-bold text-yellow-800 mb-1">
                  <i className="fa-solid fa-triangle-exclamation"></i> Konfirmasi Penghapusan Dokumen Dalam Tinjauan
                </p>
                <p className="text-yellow-700 mb-2">
                  Dokumen <strong>{confirmDeleteDoc.title}</strong> sedang dalam antrean verifikasi aktif
                  oleh Admin. Yakin ingin membatalkan dan menghapus dokumen ini?
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setConfirmDeleteDoc(null)}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    id="btnConfirmForceDeleteDoc"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteDoc(confirmDeleteDoc, true)}
                  >
                    Ya, Hapus Dokumen
                  </button>
                </div>
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                fontSize: '0.82rem',
              }}
            >
              <div
                className="flex items-center justify-between p-2.5 bg-white rounded border"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div>
                  <strong>Nomor Pokok Wajib Pajak (NPWP):</strong>
                  <br />
                  <span className="text-muted font-mono">{partner.npwp || '01.234.567.8-012.000'}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  id="btnDownloadNpwp"
                  title="Unduh Salinan Kartu NPWP"
                  onClick={() =>
                    handleDownloadDoc({
                      title: 'Kartu NPWP Organisasi',
                      typeName: 'Nomor Pokok Wajib Pajak (NPWP)',
                      fileName: `NPWP_${(partner.name || 'Organisasi').replace(/\s+/g, '_')}.pdf`,
                      docNumber: partner.npwp || '01.234.567.8-012.000',
                      status: 'verified',
                      version: 1,
                    })
                  }
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                >
                  <i className="fa-solid fa-download"></i> Unduh
                </button>
              </div>
              <div
                className="flex items-center justify-between p-2.5 bg-white rounded border"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div>
                  <strong>SK Pengesahan Kemenkumham:</strong>
                  <br />
                  <span className="text-muted font-mono">
                    {partner.kemenkumham || 'AHU-0012345.AH.01.04.Tahun 2018'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  id="btnDownloadKemenkumham"
                  title="Unduh Salinan SK Pengesahan Kemenkumham"
                  onClick={() =>
                    handleDownloadDoc({
                      title: 'SK Pengesahan Kemenkumham',
                      typeName: 'SK Kemenkumham',
                      fileName: `SK_Kemenkumham_${(partner.name || 'Organisasi').replace(/\s+/g, '_')}.pdf`,
                      docNumber: partner.kemenkumham || 'AHU-0012345.AH.01.04.Tahun 2018',
                      status: 'verified',
                      version: 1,
                    })
                  }
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                >
                  <i className="fa-solid fa-download"></i> Unduh
                </button>
              </div>
            </div>

            <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
              <p className="text-xs text-muted mb-2 font-bold">
                Daftar Dokumen Pendukung ({visibleDocs.length} ditampilkan):
              </p>
              {visibleDocs.length > 0 ? (
                <div className="flex flex-col gap-2" id="partnerLegalDocsList">
                  {visibleDocs.map((doc) => {
                    const isVerifiedFinal = doc.status === 'verified';
                    const isHistoryOpen = expandedHistoryId === doc.id;
                    return (
                      <div
                        key={doc.id}
                        className="text-xs p-2.5 bg-white rounded border"
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <i
                              className={`fa-solid ${
                                doc.fileName?.endsWith('.pdf')
                                  ? 'fa-file-pdf text-red-600'
                                  : 'fa-file-image text-blue-600'
                              }`}
                            ></i>
                            <div>
                              <strong>{doc.title || doc.typeName}</strong>{' '}
                              <span className="text-muted font-mono">(v{doc.version || 1})</span>
                              {doc.fileName && (
                                <span className="text-muted block" style={{ fontSize: '0.7rem' }}>
                                  {doc.fileName} · Diperbarui: {formatDateTime(doc.updatedAt || doc.uploadedAt)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {getStatusBadge(doc.status)}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm flex items-center gap-1 btn-download-legal-doc"
                              id={`btnDownloadDoc-${doc.id}`}
                              title={`Unduh berkas ${doc.fileName || doc.title}`}
                              onClick={() => handleDownloadDoc(doc)}
                              style={{ padding: '0.22rem 0.55rem', fontSize: '0.72rem' }}
                            >
                              <i className="fa-solid fa-download"></i> Unduh File
                            </button>

                            {canManage && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  id={`btnReplaceDoc-${doc.id}`}
                                  title="Ganti / Perbarui Dokumen (Catat Versi Baru)"
                                  onClick={() => openReplaceForm(doc)}
                                  style={{ padding: '0.22rem 0.55rem', fontSize: '0.72rem' }}
                                >
                                  <i className="fa-solid fa-rotate"></i> Ganti
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  id={`btnHistoryDoc-${doc.id}`}
                                  title="Lihat Riwayat Versi"
                                  onClick={() =>
                                    setExpandedHistoryId(isHistoryOpen ? null : doc.id)
                                  }
                                  style={{ padding: '0.22rem 0.55rem', fontSize: '0.72rem' }}
                                >
                                  <i className="fa-solid fa-clock-rotate-left"></i> Riwayat
                                </button>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    isVerifiedFinal && !isAdmin
                                      ? 'btn-secondary opacity-50'
                                      : 'btn-danger'
                                  }`}
                                  id={`btnDeleteDoc-${doc.id}`}
                                  title={
                                    isVerifiedFinal && !isAdmin
                                      ? 'Dokumen Final Verified tidak dapat dihapus'
                                      : 'Hapus Dokumen'
                                  }
                                  onClick={() => handleDeleteDoc(doc, false)}
                                  style={{ padding: '0.22rem 0.55rem', fontSize: '0.72rem' }}
                                >
                                  <i className="fa-solid fa-trash"></i>
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Version History Panel (Criterion 3) */}
                        {isHistoryOpen && (
                          <div
                            className="mt-2 pt-2 text-xs text-muted"
                            style={{ borderTop: '1px dashed var(--border-color)' }}
                          >
                            <div className="font-semibold text-dark mb-1">
                              Riwayat Versi &amp; Perubahan:
                            </div>
                            <div>
                              • <strong>v{doc.version || 1} (Aktif)</strong> — {doc.fileName} ·{' '}
                              {formatDateTime(doc.updatedAt || doc.uploadedAt)} oleh{' '}
                              {doc.updatedBy || doc.uploadedBy || 'Perwakilan'}
                            </div>
                            {(doc.history || []).map((h, idx) => (
                              <div key={idx} className="mt-0.5">
                                • <strong>v{h.version}</strong> — {h.fileName} · Diarsipkan{' '}
                                {formatDateTime(h.archivedAt)} ({h.changeReason})
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="text-xs text-muted p-3 bg-white rounded border flex items-center justify-between flex-wrap gap-2"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span>
                    {canManage
                      ? 'Belum ada berkas dokumen pendukung yang diunggah. Klik "Unggah Dokumen" di atas untuk menambahkan.'
                      : 'Belum ada dokumen terverifikasi yang dapat ditampilkan untuk peran Anda.'}
                  </span>
                  {canManage && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm flex items-center gap-1.5 btn-download-legal-doc"
                      id="btnDownloadSampleDoc"
                      onClick={() =>
                        handleDownloadDoc({
                          title: `Dokumen Legalitas ${partner.name}`,
                          typeName: 'Dokumen Legalitas Resmi',
                          fileName: `Legalitas_${(partner.name || 'Organisasi').replace(/\s+/g, '_')}.pdf`,
                          docNumber: partner.kemenkumham || partner.npwp || 'LEGAL-2026-001',
                          status: partner.legalStatus?.includes('Terverifikasi') ? 'verified' : 'in_review',
                          version: 1,
                          uploadedAt: new Date().toISOString(),
                        })
                      }
                      style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
                    >
                      <i className="fa-solid fa-download"></i> Unduh Berkas Salinan
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <div className="dash-panel text-center" style={{ padding: '1rem' }}>
              <span className="text-xs text-muted">Jejak Rekam</span>
              <p className="font-bold text-base mt-1">{partner.experienceYears} Tahun</p>
            </div>
            <div className="dash-panel text-center" style={{ padding: '1rem' }}>
              <span className="text-xs text-muted">Program Sukses</span>
              <p className="font-bold text-base mt-1">{partner.programsCount} Program</p>
            </div>
            <div className="dash-panel text-center" style={{ padding: '1rem' }}>
              <span className="text-xs text-muted">Skor Kepercayaan</span>
              <p className="font-bold text-base text-green mt-1">{partner.reputationScore} / 100</p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={closeModal}>
            Tutup
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              closeModal();
              switchView('explore');
            }}
          >
            Lihat Program yang Dijalankan
          </button>
        </div>
      </div>
    </div>
  );
}
