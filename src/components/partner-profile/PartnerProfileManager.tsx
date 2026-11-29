'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import DeletePartnerProfileDialog from './DeletePartnerProfileDialog';
import { validatePartnerProfile } from '../../../shared/partnerProfileValidation.js';

export type LegalDocument = {
  id: string;
  name: string;
  type: string;
  documentNumber: string;
  fileName: string;
  fileSize: string;
  uploadDate: string;
  fileUrl?: string;
  status: 'Siap Ditinjau' | 'Terverifikasi' | 'Perlu Revisi';
};

type PartnerFormData = {
  visi: string;
  misi: string;
  pengalaman: string;
  portofolio: string;
  informasiLegalitas: string;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected';
  legalDocuments?: LegalDocument[];
};

type PartnerProfile = PartnerFormData & {
  id: number | string;
  organizationId: string;
  organizationName: string;
  hasActiveProject: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type Feedback = 'idle' | 'success' | 'error';

const EMPTY_FORM: PartnerFormData = {
  visi: '',
  misi: '',
  pengalaman: '',
  portofolio: '',
  informasiLegalitas: '',
  verificationStatus: 'Pending',
  legalDocuments: [],
};

const DEFAULT_DOC_SAMPLES: LegalDocument[] = [
  {
    id: 'doc-sk-01',
    name: 'Surat Keputusan Pengesahan Badan Hukum',
    type: 'SK Kemenkumham',
    documentNumber: 'AHU-0014298.AH.01.04.Tahun 2018',
    fileName: 'SK_Kemenkumham_Pengesahan.pdf',
    fileSize: '2.4 MB',
    uploadDate: '15 Jan 2026',
    status: 'Siap Ditinjau',
  },
  {
    id: 'doc-npwp-01',
    name: 'Nomor Pokok Wajib Pajak Badan / Organisasi',
    type: 'NPWP Organisasi',
    documentNumber: '01.234.567.8-901.000',
    fileName: 'NPWP_Badan_Organisasi.pdf',
    fileSize: '1.1 MB',
    uploadDate: '15 Jan 2026',
    status: 'Siap Ditinjau',
  },
];

export default function PartnerProfileManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, showToast } = useApp();
  const isEditMode = searchParams.get('mode') === 'edit';
  const queryProfileId = searchParams.get('id');

  const isAdmin = currentUser?.role === 'Admin';
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<PartnerProfile[]>([]);
  const [formData, setFormData] = useState<PartnerFormData>(EMPTY_FORM);
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [showDelete, setShowDelete] = useState(false);

  // Form Upload state for PBI-02
  const [newDocCategory, setNewDocCategory] = useState('SK Kemenkumham');
  const [newDocName, setNewDocName] = useState('');
  const [newDocNumber, setNewDocNumber] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [replacingDocId, setReplacingDocId] = useState<string | null>(null);

  const userEmail = currentUser?.email || '';
  const userHeaders = { 'x-user-email': userEmail };

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      if (isAdmin) {
        // Admin loads all profiles and selects the target profile
        const response = await fetch('/api/partner-profiles', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Gagal memuat profil mitra.');

        const profiles: PartnerProfile[] = result.data || [];
        setAllProfiles(profiles);

        const target = queryProfileId
          ? profiles.find((p) => String(p.id) === String(queryProfileId)) || profiles[0]
          : profiles[0] || null;

        setProfile(target);
        if (target) {
          const docList = target.legalDocuments && target.legalDocuments.length > 0
            ? target.legalDocuments
            : DEFAULT_DOC_SAMPLES;
          setDocuments(docList);
          setFormData({
            visi: target.visi || '',
            misi: target.misi || '',
            pengalaman: target.pengalaman || '',
            portofolio: target.portofolio || '',
            informasiLegalitas: target.informasiLegalitas || '',
            verificationStatus: target.verificationStatus || 'Pending',
            legalDocuments: docList,
          });
        } else {
          setDocuments(DEFAULT_DOC_SAMPLES);
          setFormData(EMPTY_FORM);
        }
      } else {
        // Regular Mitra loads their own profile
        if (!userEmail) {
          setIsLoading(false);
          return;
        }
        const response = await fetch('/api/partner-profiles/me', {
          cache: 'no-store',
          headers: userHeaders,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Gagal memuat profil mitra.');

        const loadedProfile = result.data as PartnerProfile | null;
        setProfile(loadedProfile);
        if (loadedProfile) {
          const docList = loadedProfile.legalDocuments && loadedProfile.legalDocuments.length > 0
            ? loadedProfile.legalDocuments
            : (loadedProfile.informasiLegalitas ? DEFAULT_DOC_SAMPLES : []);
          setDocuments(docList);
          setFormData({
            visi: loadedProfile.visi || '',
            misi: loadedProfile.misi || '',
            pengalaman: loadedProfile.pengalaman || '',
            portofolio: loadedProfile.portofolio || '',
            informasiLegalitas: loadedProfile.informasiLegalitas || '',
            verificationStatus: loadedProfile.verificationStatus || 'Pending',
            legalDocuments: docList,
          });
        } else {
          setDocuments(DEFAULT_DOC_SAMPLES);
          setFormData(EMPTY_FORM);
        }
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Gagal memuat profil mitra.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, queryProfileId, userEmail]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setFeedback('idle');
    setMessage('');
  };

  // PBI-02: Document Upload handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'image/jpeg',
      'image/png',
    ];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|docx|doc|jpg|jpeg|png)$/i)) {
      setUploadError('Hanya format PDF, DOCX, JPG, atau PNG yang diperbolehkan.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran berkas maksimal adalah 10 MB.');
      return;
    }
    setUploadFile(file);
    if (!newDocName) {
      setNewDocName(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile && !newDocName) {
      setUploadError('Silakan pilih berkas atau tuliskan nama dokumen.');
      return;
    }

    const docSize = uploadFile
      ? `${(uploadFile.size / (1024 * 1024)).toFixed(1)} MB`
      : '1.5 MB';
    const docFileName = uploadFile ? uploadFile.name : `${newDocName.replace(/\s+/g, '_')}.pdf`;

    const newDoc: LegalDocument = {
      id: `doc-${Date.now()}`,
      name: newDocName || `${newDocCategory} Resmi`,
      type: newDocCategory,
      documentNumber: newDocNumber || 'NOMOR-SEDANG-DIVERIFIKASI',
      fileName: docFileName,
      fileSize: docSize,
      uploadDate: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
      status: 'Siap Ditinjau',
    };

    const updated = [...documents, newDoc];
    setDocuments(updated);
    setFormData((prev) => ({
      ...prev,
      legalDocuments: updated,
      // Auto-supplement legal summary if blank or too short
      informasiLegalitas:
        prev.informasiLegalitas.trim().length >= 5
          ? prev.informasiLegalitas
          : `Dokumen Legalitas: ${newDoc.type} (${newDoc.documentNumber})`,
    }));

    // Reset upload form
    setUploadFile(null);
    setNewDocName('');
    setNewDocNumber('');
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast?.('Dokumen legalitas berhasil dilampirkan!');
  };

  // PBI-02: Ganti Berkas (Replace Document)
  const handleTriggerReplace = (docId: string) => {
    setReplacingDocId(docId);
    if (replaceFileInputRef.current) {
      replaceFileInputRef.current.click();
    }
  };

  const handleExecuteReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingDocId) return;

    const docSize = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    const updated = documents.map((doc) =>
      doc.id === replacingDocId
        ? {
            ...doc,
            fileName: file.name,
            fileSize: docSize,
            uploadDate: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
            status: 'Siap Ditinjau' as const,
          }
        : doc,
    );

    setDocuments(updated);
    setFormData((prev) => ({ ...prev, legalDocuments: updated }));
    setReplacingDocId(null);
    if (replaceFileInputRef.current) replaceFileInputRef.current.value = '';
    showToast?.(`Berkas dokumen berhasil diperbarui dengan ${file.name}.`);
  };

  // PBI-02: Hapus Berkas (Delete Document)
  const handleDeleteDocument = (docId: string) => {
    const updated = documents.filter((doc) => doc.id !== docId);
    setDocuments(updated);
    setFormData((prev) => ({ ...prev, legalDocuments: updated }));
    showToast?.('Dokumen legalitas dihapus dari daftar.');
  };

  // PBI-02: Melihat / Mengunduh Dokumen
  const handleDownloadDoc = (doc: LegalDocument) => {
    const fileContent = `================================================================================
                    CO-CARE CSR COLLABORATION PLATFORM
              Sistem Repositori Legalitas Organisasi (PBI-02)
================================================================================

Nama Dokumen       : ${doc.name}
Kategori Berkas    : ${doc.type}
Nomor Surat/Izin   : ${doc.documentNumber || '-'}
Nama Berkas Asli   : ${doc.fileName}
Ukuran Berkas      : ${doc.fileSize}
Tanggal Pengunggahan: ${doc.uploadDate}
Status Verifikasi  : ${doc.status}

INFORMASI ORGANISASI:
- Nama Organisasi  : ${profile?.organizationName || currentUser?.org || 'Mitra Pelaksana'}
- Nomor Identitas  : ${profile?.organizationId || 'ORG-002'}
- Pengunggah       : ${currentUser?.name || 'Perwakilan Organisasi'} (${currentUser?.email || ''})

RINGKASAN LEGALITAS:
${formData.informasiLegalitas || 'Dokumen resmi terdaftar pada kepatuhan Co-Care.'}
================================================================================
Dokumen ini diunduh secara sah melalui platform Co-Care CSR.
`;
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.fileName || `${doc.name}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast?.(`Mengunduh berkas ${doc.fileName}...`);
  };

  // Admin Quick Verification Status Action
  const handleAdminStatusChange = async (newStatus: 'Pending' | 'Verified' | 'Rejected') => {
    if (!isAdmin || !profile) return;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/partner-profiles/${profile.id}/status`, {
        method: 'PATCH',
        headers: { ...userHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationStatus: newStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Gagal mengubah status verifikasi.');

      setProfile(result.data);
      setFormData((prev) => ({ ...prev, verificationStatus: newStatus }));
      setFeedback('success');
      setMessage(`Status verifikasi berhasil diubah menjadi: ${newStatus}`);
      showToast?.(`Status mitra berhasil diperbarui: ${newStatus}`);
    } catch (err) {
      setFeedback('error');
      setMessage(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Prepare payload with documents
    const payload: PartnerFormData = {
      ...formData,
      legalDocuments: documents,
      // If not Admin, enforce that verificationStatus cannot be changed by the user
      verificationStatus: isAdmin
        ? formData.verificationStatus
        : (profile?.verificationStatus || 'Pending'),
    };

    const validation = validatePartnerProfile(payload);
    if (!validation.valid) {
      setFeedback('error');
      setMessage(validation.errors.join(' '));
      return;
    }

    setIsSaving(true);
    setFeedback('idle');
    setMessage('');
    try {
      const response = await fetch(
        profile ? `/api/partner-profiles/${profile.id}` : '/api/partner-profiles',
        {
          method: profile ? 'PUT' : 'POST',
          headers: { ...userHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Gagal menyimpan profil mitra.');

      setProfile(result.data);
      setFormData({
        ...formData,
        verificationStatus: result.data.verificationStatus,
        legalDocuments: result.data.legalDocuments || documents,
      });
      setFeedback('success');
      setMessage(result.message || 'Profil mitra dan berkas legalitas berhasil disimpan.');
      showToast?.('Profil mitra berhasil diperbarui!');
      if (!profile) router.replace('/partner-profile');
    } catch (error) {
      setFeedback('error');
      setMessage(error instanceof Error ? error.message : 'Gagal menyimpan profil mitra.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleted = () => {
    setProfile(null);
    setFormData(EMPTY_FORM);
    setDocuments([]);
    setShowDelete(false);
    setFeedback('success');
    setMessage('Profil mitra berhasil dihapus.');
    showToast?.('Profil mitra telah dihapus.');
    router.replace('/partner-profile');
  };

  if (isLoading) {
    return (
      <main className="view-section active" style={{ minHeight: '65vh', padding: '3rem 1.5rem' }}>
        <div role="status" style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
          <i className="fa-solid fa-spinner fa-spin fa-2x" style={{ marginBottom: '1rem', color: 'var(--color-primary-green)' }}></i>
          <p>Memuat data profil dan dokumen mitra...</p>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="view-section active" style={{ minHeight: '65vh', padding: '3rem 1.5rem' }}>
        <section style={cardStyle} role="alert" data-testid="error-message">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--accent-red)' }}>
            <i className="fa-solid fa-triangle-exclamation fa-lg"></i>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Gagal Memuat Profil</h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{loadError}</p>
          <button
            id="btn-muat-ulang-mitra"
            name="retry"
            data-testid="btn-muat-ulang-mitra"
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadProfile()}
            style={{ marginTop: '1rem' }}
          >
            <i className="fa-solid fa-rotate-right"></i> Coba Lagi
          </button>
        </section>
      </main>
    );
  }

  // Hidden file input for document replacement
  const replaceInputElement = (
    <input
      type="file"
      ref={replaceFileInputRef}
      onChange={handleExecuteReplace}
      accept=".pdf,.docx,.doc,.jpg,.jpeg,.png"
      style={{ display: 'none' }}
    />
  );

  // SUMMARY VIEW (When profile exists and not in edit mode)
  if (profile && !isEditMode) {
    return (
      <main className="view-section active" style={{ minHeight: '75vh', padding: '2.5rem 1.5rem' }}>
        {replaceInputElement}
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          {/* Header Bar */}
          <section style={cardStyle} data-testid="partner-profile-summary">
            <div style={headerRowStyle}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  <span className="badge badge-sand">
                    <i className="fa-solid fa-building"></i> PBI-01 Profil Organisasi
                  </span>
                  <span className="badge badge-sand">
                    <i className="fa-solid fa-file-shield"></i> PBI-02 Dokumen Legalitas
                  </span>
                  <span className="badge badge-sand">
                    <i className="fa-solid fa-user-check"></i> PBI-04 Mitra Pelaksana
                  </span>
                </div>
                <h1 style={titleStyle}>{profile.organizationName}</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  <span style={statusBadgeStyle(profile.verificationStatus)}>
                    {profile.verificationStatus === 'Verified' && <i className="fa-solid fa-circle-check"></i>}
                    {profile.verificationStatus === 'Pending' && <i className="fa-solid fa-clock-rotate-left"></i>}
                    {profile.verificationStatus === 'Rejected' && <i className="fa-solid fa-triangle-exclamation"></i>}
                    {' '}Status Verifikasi: {profile.verificationStatus}
                  </span>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    ID: {profile.organizationId}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <button
                  id="btn-edit-mitra"
                  name="editProfile"
                  data-testid="btn-edit-mitra"
                  type="button"
                  className="btn btn-primary"
                  onClick={() => router.push('/partner-profile?mode=edit')}
                >
                  <i className="fa-solid fa-pen-to-square"></i> Edit Profil & Dokumen
                </button>
                <button
                  id="btn-hapus-mitra"
                  name="deleteProfile"
                  data-testid="btn-hapus-mitra"
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setShowDelete(true)}
                >
                  <i className="fa-solid fa-trash-can"></i> Hapus Profil
                </button>
              </div>
            </div>

            {feedback === 'success' && <FeedbackMessage kind="success" message={message} />}
            {feedback === 'error' && <FeedbackMessage kind="error" message={message} />}

            {/* Admin Verification Control Box (Only visible for Super Admin) */}
            {isAdmin && (
              <div style={adminControlBoxStyle}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--color-primary-green)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      <i className="fa-solid fa-user-shield"></i> Panel Kontrol Verifikator Admin (PBI-02 & PBI-26)
                    </span>
                    <h3 style={{ margin: '0.2rem 0', fontSize: '1rem', color: 'var(--text-primary)' }}>
                      Tinjauan Status Verifikasi Organisasi
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Sebagai Super Admin, Anda berwenang memvalidasi dokumen legalitas mitra ini dan menetapkan status kelayakan kemitraan.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ backgroundColor: 'var(--color-primary-green)', fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
                      onClick={() => void handleAdminStatusChange('Verified')}
                      disabled={isSaving || profile.verificationStatus === 'Verified'}
                    >
                      <i className="fa-solid fa-check"></i> Setujui (Verified)
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
                      onClick={() => void handleAdminStatusChange('Rejected')}
                      disabled={isSaving || profile.verificationStatus === 'Rejected'}
                    >
                      <i className="fa-solid fa-xmark"></i> Tolak (Rejected)
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
                      onClick={() => void handleAdminStatusChange('Pending')}
                      disabled={isSaving || profile.verificationStatus === 'Pending'}
                    >
                      <i className="fa-solid fa-clock"></i> Tahan (Pending)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Profile Overview Details */}
            <div style={summaryGridStyle}>
              <SummaryItem
                icon="fa-bullseye"
                label="Visi Organisasi"
                value={profile.visi}
              />
              <SummaryItem
                icon="fa-list-check"
                label="Misi Organisasi"
                value={profile.misi}
              />
              <SummaryItem
                icon="fa-award"
                label="Rekam Jejak Pengalaman"
                value={profile.pengalaman}
              />
              <SummaryItem
                icon="fa-folder-open"
                label="Portofolio Program CSR"
                value={profile.portofolio || 'Belum ada portofolio terlampir.'}
              />
              <SummaryItem
                icon="fa-file-signature"
                label="Ringkasan Legalitas & Perizinan"
                value={profile.informasiLegalitas}
              />
              <SummaryItem
                icon="fa-handshake"
                label="Keterikatan Proyek Aktif"
                value={profile.hasActiveProject ? 'Memiliki proyek kerja sama aktif dalam workspace' : 'Belum ada proyek aktif terikat'}
              />
            </div>

            {/* Legal Documents Section (PBI-02) */}
            <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <i className="fa-solid fa-folder-closed" style={{ color: 'var(--color-primary-green)' }}></i>
                    Berkas Legalitas Terunggah (PBI-02)
                  </h3>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Dokumen resmi yang diserahkan untuk proses peninjauan dan audit legalitas.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => router.push('/partner-profile?mode=edit#section-legalitas')}
                  style={{ fontSize: '0.8rem' }}
                >
                  <i className="fa-solid fa-upload"></i> Unggah / Kelola Berkas
                </button>
              </div>

              {documents.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-color)' }}>
                  <i className="fa-solid fa-file-circle-question fa-2x" style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}></i>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                    Belum ada berkas dokumen digital yang dilampirkan. Klik &ldquo;Kelola Berkas&rdquo; untuk mengunggah SK Kemenkumham atau NPWP.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '0.85rem' }}>
                  {documents.map((doc) => (
                    <div key={doc.id} style={docCardStyle}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <div style={docIconBadgeStyle(doc.fileName)}>
                            <i className={getFileIcon(doc.fileName)}></i>
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                              {doc.name}
                            </h4>
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                              {doc.type} • {doc.documentNumber}
                            </span>
                          </div>
                        </div>
                        <span style={docStatusBadgeStyle(doc.status)}>
                          {doc.status}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                        <span><i className="fa-solid fa-paperclip"></i> {doc.fileName} ({doc.fileSize})</span>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => handleDownloadDoc(doc)}
                            style={docActionBtnStyle}
                            title="Unduh / Lihat Dokumen"
                          >
                            <i className="fa-solid fa-download"></i> Unduh
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {showDelete && (
          <DeletePartnerProfileDialog
            profile={profile}
            userEmail={userEmail}
            onCancel={() => setShowDelete(false)}
            onDeleted={handleDeleted}
          />
        )}
      </main>
    );
  }

  // EDIT / CREATE FORM VIEW
  return (
    <main className="view-section active" style={{ minHeight: '75vh', padding: '2.5rem 1.5rem' }}>
      {replaceInputElement}
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>
        <section style={cardStyle}>
          {/* Header Banner */}
          <div style={{ marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
              <span className="badge badge-sand">
                <i className="fa-solid fa-building"></i> PBI-01 Organisasi
              </span>
              <span className="badge badge-sand">
                <i className="fa-solid fa-file-shield"></i> PBI-02 Dokumen Legalitas
              </span>
              <span className="badge badge-sand">
                <i className="fa-solid fa-user-check"></i> PBI-04 Profil Mitra
              </span>
            </div>
            <h1 style={titleStyle}>
              {isEditMode && profile ? 'Edit Profil & Dokumen Mitra' : 'Pendaftaran Profil Mitra Pelaksana'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 0.85rem' }}>
              Lengkapi informasi resmi organisasi, visi, misi, pengalaman lapangan, dan unggah dokumen legalitas (SK Kemenkumham & NPWP) agar siap ditinjau oleh Administrator Co-Care.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <span style={statusBadgeStyle(isEditMode && profile ? 'Mode Edit' : 'Mode Create')}>
                {isEditMode && profile ? 'Mode Edit Profil' : 'Mode Pendaftaran Baru'}
              </span>
              {profile && (
                <span style={statusBadgeStyle(formData.verificationStatus)}>
                  Status: {formData.verificationStatus}
                </span>
              )}
            </div>
          </div>

          {isEditMode && !profile && (
            <div
              role="status"
              data-testid="create-mode-notice"
              style={{
                marginBottom: '1.25rem',
                padding: '0.85rem 1rem',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <i className="fa-solid fa-circle-info" style={{ marginRight: '0.5rem', color: 'var(--color-primary-green)' }}></i>
              Profil mitra belum terdaftar. Formulir ini otomatis dialihkan ke mode pembuatan profil baru.
            </div>
          )}

          {feedback === 'success' && <FeedbackMessage kind="success" message={message} />}
          {feedback === 'error' && <FeedbackMessage kind="error" message={message} />}

          <form onSubmit={handleSubmit} noValidate>
            {/* SECTION 1: VISI & MISI ORGANISASI (PBI-01 & PBI-04) */}
            <div style={sectionBoxStyle}>
              <div style={sectionHeaderStyle}>
                <div style={sectionIconStyle}>
                  <i className="fa-solid fa-bullseye"></i>
                </div>
                <div>
                  <h2 style={sectionTitleStyle}>1. Identitas, Visi & Misi Organisasi</h2>
                  <p style={sectionDescStyle}>
                    Jelaskan komitmen jangka panjang dan langkah operasional organisasi dalam pemberdayaan masyarakat.
                  </p>
                </div>
              </div>

              <div style={formGridStyle}>
                <Field
                  label="Visi Organisasi *"
                  htmlFor="visi"
                  counterText={`${formData.visi.length} / 1000 karakter (minimal 20)`}
                  isCounterValid={formData.visi.trim().length >= 20 && formData.visi.trim().length <= 1000}
                >
                  <textarea
                    id="visi"
                    name="visi"
                    data-testid="input-visi"
                    rows={4}
                    maxLength={1000}
                    value={formData.visi}
                    onChange={handleChange}
                    placeholder="Contoh: Mewujudkan masyarakat tangguh, mandiri, dan lingkungan pesisir yang lestari melalui konservasi berbasis komunitas..."
                    required
                    style={inputStyle}
                  />
                </Field>

                <Field
                  label="Misi Organisasi *"
                  htmlFor="misi"
                  counterText={`${formData.misi.length} karakter`}
                  isCounterValid={formData.misi.trim().length > 0}
                >
                  <textarea
                    id="misi"
                    name="misi"
                    data-testid="input-misi"
                    rows={4}
                    value={formData.misi}
                    onChange={handleChange}
                    placeholder="Contoh: 1. Melaksanakan penanaman mangrove dan restorasi lahan kritis.&#10;2. Membangun kapasitas ekonomi warga pesisir melalui pelatihan UMKM..."
                    required
                    style={inputStyle}
                  />
                </Field>
              </div>
            </div>

            {/* SECTION 2: PENGALAMAN & PORTOFOLIO (PBI-04) */}
            <div style={sectionBoxStyle}>
              <div style={sectionHeaderStyle}>
                <div style={sectionIconStyle}>
                  <i className="fa-solid fa-award"></i>
                </div>
                <div>
                  <h2 style={sectionTitleStyle}>2. Rekam Jejak Pengalaman & Portofolio</h2>
                  <p style={sectionDescStyle}>
                    Tunjukkan rekam jejak pelaksanaan program sosial/CSR dan dampak nyata yang telah dicapai organisasi.
                  </p>
                </div>
              </div>

              <div style={formGridStyle}>
                <Field
                  label="Pengalaman Pelaksanaan Program *"
                  htmlFor="pengalaman"
                  counterText={`${formData.pengalaman.length} / 1000 karakter (minimal 20)`}
                  isCounterValid={formData.pengalaman.trim().length >= 20 && formData.pengalaman.trim().length <= 1000}
                >
                  <textarea
                    id="pengalaman"
                    name="pengalaman"
                    data-testid="input-pengalaman"
                    rows={4}
                    maxLength={1000}
                    value={formData.pengalaman}
                    onChange={handleChange}
                    placeholder="Contoh: Melaksanakan program konservasi dan pemberdayaan pesisir sejak 2018 dengan 15.000 pohon tertanam di 4 kabupaten..."
                    required
                    style={inputStyle}
                  />
                </Field>

                <Field
                  label="Portofolio Program CSR (Opsional)"
                  htmlFor="portofolio"
                  counterText={`${formData.portofolio.length} karakter`}
                  isCounterValid={true}
                >
                  <textarea
                    id="portofolio"
                    name="portofolio"
                    data-testid="input-portofolio"
                    rows={4}
                    value={formData.portofolio}
                    onChange={handleChange}
                    placeholder="Contoh: Tautan laporan tahunan, situs web dokumentasi program, atau nama program unggulan yang pernah dikerjasamakan..."
                    style={inputStyle}
                  />
                </Field>
              </div>
            </div>

            {/* SECTION 3: DOKUMEN LEGALITAS & PERIZINAN (PBI-02) */}
            <div id="section-legalitas" style={sectionBoxStyle}>
              <div style={sectionHeaderStyle}>
                <div style={sectionIconStyle}>
                  <i className="fa-solid fa-file-contract"></i>
                </div>
                <div>
                  <h2 style={sectionTitleStyle}>3. Dokumen Legalitas & Perizinan Organisasi (PBI-02)</h2>
                  <p style={sectionDescStyle}>
                    Sebagai perwakilan organisasi, unggah, tinjau, ganti, dan kelola dokumen legalitas resmi agar organisasi Anda siap ditinjau.
                  </p>
                </div>
              </div>

              <Field
                label="Ringkasan / Keterangan Legalitas Resmi *"
                htmlFor="legalitas"
                counterText={`${formData.informasiLegalitas.length} karakter (minimal 5)`}
                isCounterValid={formData.informasiLegalitas.trim().length >= 5}
              >
                <textarea
                  id="legalitas"
                  name="informasiLegalitas"
                  data-testid="input-legalitas"
                  rows={3}
                  value={formData.informasiLegalitas}
                  onChange={handleChange}
                  placeholder="Contoh: Akta Notaris No. 12 Tahun 2018, SK Kemenkumham AHU-0014298.AH.01.04.2018, NPWP Yayasan 01.234.567.8-901.000"
                  required
                  style={inputStyle}
                />
              </Field>

              {/* UPLOAD TOOLBAR FOR PBI-02 */}
              <div style={docUploadCardStyle}>
                <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <i className="fa-solid fa-cloud-arrow-up" style={{ color: 'var(--color-primary-green)' }}></i>
                  Unggah Berkas Dokumen Legalitas Baru
                </h4>
                <p style={{ margin: '0 0 1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Unggah berkas resmi dalam format <strong>PDF, DOCX, JPG, atau PNG</strong> (maksimal 10 MB per berkas).
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label style={labelStyle}>Kategori Dokumen</label>
                    <select
                      value={newDocCategory}
                      onChange={(e) => setNewDocCategory(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="SK Kemenkumham">SK Kemenkumham (Pengesahan Hukum)</option>
                      <option value="NPWP Organisasi">NPWP Organisasi / Yayasan</option>
                      <option value="Akta Notaris">Akta Notaris / Pendirian Organisasi</option>
                      <option value="Izin Operasional">Izin Operasional / Tanda Daftar LKS</option>
                      <option value="Dokumen Legal Lainnya">Dokumen Legal Pendukung Lainnya</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Nama / Judul Dokumen</label>
                    <input
                      type="text"
                      placeholder="Contoh: SK Kemenkumham Pengesahan"
                      value={newDocName}
                      onChange={(e) => setNewDocName(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Nomor Registrasi / SK</label>
                    <input
                      type="text"
                      placeholder="Contoh: AHU-0014298.AH.01.04"
                      value={newDocNumber}
                      onChange={(e) => setNewDocNumber(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.55rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                    }}
                  >
                    <i className="fa-solid fa-paperclip"></i>
                    {uploadFile ? uploadFile.name : 'Pilih File Dokumen'}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".pdf,.docx,.doc,.jpg,.jpeg,.png"
                      style={{ display: 'none' }}
                    />
                  </label>

                  {uploadFile && (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      ({(uploadFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleAddDocument}
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '0.84rem', padding: '0.55rem 1rem' }}
                  >
                    <i className="fa-solid fa-plus"></i> Lampirkan Dokumen
                  </button>
                </div>

                {uploadError && (
                  <div style={{ marginTop: '0.65rem', color: 'var(--accent-red)', fontSize: '0.8rem' }}>
                    <i className="fa-solid fa-circle-exclamation"></i> {uploadError}
                  </div>
                )}
              </div>

              {/* LIST OF UPLOADED DOCUMENTS */}
              <div style={{ marginTop: '1.25rem' }}>
                <h4 style={{ margin: '0 0 0.65rem', fontSize: '0.88rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700 }}>
                  Daftar Berkas Terlampir ({documents.length} Dokumen)
                </h4>

                {documents.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                    Belum ada dokumen yang dilampirkan. Lampirkan minimal 1 dokumen legalitas utama seperti SK Kemenkumham atau NPWP.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: '0.75rem' }}>
                    {documents.map((doc) => (
                      <div key={doc.id} style={docCardStyle}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={docIconBadgeStyle(doc.fileName)}>
                              <i className={getFileIcon(doc.fileName)}></i>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                                {doc.name}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                                {doc.type} • {doc.documentNumber}
                              </div>
                            </div>
                          </div>
                          <span style={docStatusBadgeStyle(doc.status)}>
                            {doc.status}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                          <span>{doc.fileName} ({doc.fileSize})</span>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              onClick={() => handleDownloadDoc(doc)}
                              style={docActionBtnStyle}
                              title="Unduh / Lihat Dokumen"
                            >
                              <i className="fa-solid fa-download"></i> Unduh
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTriggerReplace(doc.id)}
                              style={docActionBtnStyle}
                              title="Ganti Berkas dengan Versi Baru"
                            >
                              <i className="fa-solid fa-arrow-right-arrow-left"></i> Ganti
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDocument(doc.id)}
                              style={{ ...docActionBtnStyle, color: 'var(--accent-red)' }}
                              title="Hapus Dokumen"
                            >
                              <i className="fa-solid fa-trash"></i> Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SECTION 4: STATUS VERIFIKASI (ROLE-BASED: ADMIN ONLY CAN EDIT) */}
            <div style={sectionBoxStyle}>
              <div style={sectionHeaderStyle}>
                <div style={{ ...sectionIconStyle, backgroundColor: isAdmin ? 'var(--color-soft-green)' : 'var(--bg-surface)' }}>
                  <i className={`fa-solid ${isAdmin ? 'fa-user-shield' : 'fa-lock'}`}></i>
                </div>
                <div>
                  <h2 style={sectionTitleStyle}>
                    4. Status Verifikasi Organisasi {isAdmin ? '(Otoritas Admin)' : '(Tinjauan Khusus Admin)'}
                  </h2>
                  <p style={sectionDescStyle}>
                    {isAdmin
                      ? 'Sebagai Super Admin, Anda berwenang mengubah status verifikasi mitra ini (Pending, Verified, atau Rejected).'
                      : 'Status verifikasi dikelola secara terpusat oleh Super Admin Co-Care setelah berkas legalitas resmi ditinjau.'}
                  </p>
                </div>
              </div>

              {isAdmin ? (
                /* Admin view: Fully editable selector with fast actions */
                <div>
                  <div style={{ padding: '1rem', backgroundColor: 'var(--color-pale-green)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-primary-green)', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', color: 'var(--color-deep-green)', fontWeight: 700, fontSize: '0.86rem' }}>
                      <i className="fa-solid fa-shield-halved"></i> Anda login sebagai Super Admin
                    </div>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                      Pilih status hasil verifikasi dokumen legalitas mitra di bawah ini, atau gunakan tombol cepat.
                    </p>
                  </div>

                  <Field label="Status Verifikasi (Otoritas Admin)" htmlFor="status-verifikasi">
                    <select
                      id="status-verifikasi"
                      name="verificationStatus"
                      data-testid="select-status-verifikasi"
                      value={formData.verificationStatus}
                      onChange={handleChange}
                      style={inputStyle}
                    >
                      <option value="Pending">Pending (Menunggu Peninjauan)</option>
                      <option value="Verified">Verified (Terverifikasi Resmi & Layak)</option>
                      <option value="Rejected">Rejected (Ditolak / Memerlukan Perbaikan)</option>
                    </select>
                  </Field>
                </div>
              ) : (
                /* Mitra / non-admin view: STRICTLY READ-ONLY with clear security notice */
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', padding: '1.25rem', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '1.5rem', color: 'var(--color-primary-green)', marginTop: '0.2rem' }}>
                      <i className="fa-solid fa-shield-check"></i>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                        <span style={statusBadgeStyle(formData.verificationStatus)}>
                          {formData.verificationStatus === 'Verified' && <i className="fa-solid fa-circle-check"></i>}
                          {formData.verificationStatus === 'Pending' && <i className="fa-solid fa-clock-rotate-left"></i>}
                          {formData.verificationStatus === 'Rejected' && <i className="fa-solid fa-triangle-exclamation"></i>}
                          {' '}Status Saat Ini: {formData.verificationStatus}
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          <i className="fa-solid fa-lock"></i> Otoritas Khusus Super Admin
                        </span>
                      </div>
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                        {formData.verificationStatus === 'Verified'
                          ? 'Selamat! Dokumen legalitas dan profil organisasi Anda telah diverifikasi oleh Administrator Co-Care. Profil Anda aktif dan dapat berkolaborasi pada proyek CSR.'
                          : formData.verificationStatus === 'Rejected'
                          ? 'Pengajuan verifikasi memerlukan perbaikan. Mohon periksa kembali berkas legalitas yang diunggah dan simpan pembaruan untuk ditinjau ulang.'
                          : 'Dokumen legalitas dan profil organisasi Anda saat ini berstatus Menunggu Peninjauan (Pending). Administrator Co-Care akan memeriksa keabsahan dokumen sebelum mengaktifkan status Terverifikasi.'}
                      </p>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        * Sesuai tata kelola platform Co-Care, perwakilan mitra tidak dapat mengubah status verifikasi secara mandiri.
                      </span>
                    </div>
                  </div>

                  {/* Hidden or read-only input preserving data-testid compatibility */}
                  <select
                    id="status-verifikasi"
                    name="verificationStatus"
                    data-testid="select-status-verifikasi"
                    value={formData.verificationStatus}
                    disabled
                    style={{ display: 'none' }}
                  >
                    <option value={formData.verificationStatus}>{formData.verificationStatus}</option>
                  </select>
                </div>
              )}
            </div>

            {/* ACTION BUTTONS */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '2rem', justifyContent: 'flex-end' }}>
              <button
                id="btn-batal-mitra"
                name="cancel"
                data-testid="btn-batal-mitra"
                type="button"
                className="btn btn-secondary"
                onClick={() => router.push(profile ? '/partner-profile' : '/mitra')}
                disabled={isSaving}
              >
                Batal
              </button>
              {profile && (
                <button
                  id="btn-hapus-mitra"
                  name="deleteProfile"
                  data-testid="btn-hapus-mitra"
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setShowDelete(true)}
                  disabled={isSaving}
                >
                  <i className="fa-solid fa-trash-can"></i> Hapus Profil
                </button>
              )}
              <button
                id="btn-simpan-mitra"
                name="saveProfile"
                data-testid="btn-simpan-mitra"
                type="submit"
                className="btn btn-primary"
                disabled={isSaving}
              >
                <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`}></i>
                {' '}{isSaving ? 'Menyimpan...' : profile ? 'Simpan Perubahan' : 'Simpan Profil & Dokumen Mitra'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {showDelete && profile && (
        <DeletePartnerProfileDialog
          profile={profile}
          userEmail={userEmail}
          onCancel={() => setShowDelete(false)}
          onDeleted={handleDeleted}
        />
      )}
    </main>
  );
}

function Field({
  label,
  htmlFor,
  children,
  counterText,
  isCounterValid = true,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  counterText?: string;
  isCounterValid?: boolean;
}) {
  return (
    <div style={{ marginBottom: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
        <label htmlFor={htmlFor} style={labelStyle}>{label}</label>
        {counterText && (
          <span style={{ fontSize: '0.75rem', color: isCounterValid ? 'var(--color-primary-green)' : 'var(--accent-red)', fontWeight: 500 }}>
            {counterText}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function SummaryItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: string;
}) {
  return (
    <div style={summaryItemStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.45rem' }}>
        {icon && <i className={`fa-solid ${icon}`} style={{ color: 'var(--color-primary-green)', fontSize: '0.85rem' }}></i>}
        <span style={kickerStyle}>{label}</span>
      </div>
      <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
        {value}
      </p>
    </div>
  );
}

function FeedbackMessage({ kind, message }: { kind: 'success' | 'error'; message: string }) {
  const success = kind === 'success';
  return (
    <div
      role="alert"
      data-testid={success ? 'success-message' : 'error-message'}
      style={{
        marginBottom: '1.5rem',
        padding: '0.9rem 1.1rem',
        border: `1px solid var(${success ? '--color-primary-green' : '--accent-red'})`,
        borderRadius: 'var(--radius-md)',
        color: success ? 'var(--color-deep-green)' : 'var(--accent-red)',
        backgroundColor: success ? 'var(--color-soft-green)' : 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.65rem',
        fontSize: '0.88rem',
      }}
    >
      <i className={`fa-solid ${success ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}></i>
      <span>{message}</span>
    </div>
  );
}

function getFileIcon(fileName: string): string {
  if (fileName.endsWith('.pdf')) return 'fa-solid fa-file-pdf';
  if (fileName.match(/\.(docx|doc)$/i)) return 'fa-solid fa-file-word';
  if (fileName.match(/\.(jpg|jpeg|png)$/i)) return 'fa-solid fa-file-image';
  return 'fa-solid fa-file-lines';
}

const cardStyle: React.CSSProperties = {
  width: '100%',
  margin: '0 auto',
  padding: 'clamp(1.4rem, 3.5vw, 2.5rem)',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius-xl)',
  backgroundColor: 'var(--bg-card)',
  boxShadow: 'var(--shadow-subtle)',
};

const titleStyle: React.CSSProperties = {
  margin: '0.35rem 0 0.5rem',
  color: 'var(--text-primary)',
  fontSize: 'clamp(1.5rem, 2.8vw, 2rem)',
  letterSpacing: '-0.03em',
  fontWeight: 800,
};

const kickerStyle: React.CSSProperties = {
  display: 'inline-block',
  color: 'var(--color-primary-green)',
  fontSize: '0.76rem',
  fontWeight: 700,
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
};

const headerRowStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '1rem',
  marginBottom: '1.5rem',
};

const sectionBoxStyle: React.CSSProperties = {
  padding: '1.35rem',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-lg)',
  backgroundColor: 'var(--bg-card)',
  marginBottom: '1.35rem',
};

const sectionHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '0.85rem',
  marginBottom: '1.2rem',
};

const sectionIconStyle: React.CSSProperties = {
  width: '36px',
  height: '36px',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--color-pale-green)',
  color: 'var(--color-primary-green)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '1rem',
  flexShrink: 0,
};

const sectionTitleStyle: React.CSSProperties = {
  margin: '0 0 0.2rem',
  fontSize: '1.05rem',
  color: 'var(--text-primary)',
  fontWeight: 700,
};

const sectionDescStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '0.82rem',
  color: 'var(--text-secondary)',
  lineHeight: 1.4,
};

const formGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
  gap: '1.25rem',
};

const summaryGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
  gap: '0.85rem',
};

const summaryItemStyle: React.CSSProperties = {
  minWidth: 0,
  padding: '1.1rem',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-surface)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.75rem 0.95rem',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  font: 'inherit',
  fontSize: '0.9rem',
  outline: 'none',
  transition: 'border-color 0.2s ease',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  color: 'var(--text-primary)',
  fontSize: '0.84rem',
  fontWeight: 600,
};

const docUploadCardStyle: React.CSSProperties = {
  padding: '1.1rem',
  backgroundColor: 'var(--bg-surface)',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--border-color)',
  marginTop: '0.85rem',
};

const docCardStyle: React.CSSProperties = {
  padding: '0.85rem 1rem',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-card)',
  boxShadow: 'var(--shadow-subtle)',
};

const docIconBadgeStyle = (fileName: string): React.CSSProperties => {
  const isPdf = fileName.endsWith('.pdf');
  const isWord = fileName.match(/\.(docx|doc)$/i);
  return {
    width: '32px',
    height: '32px',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isPdf ? '#FEE2E2' : isWord ? '#DBEAFE' : 'var(--color-soft-green)',
    color: isPdf ? '#DC2626' : isWord ? '#2563EB' : 'var(--color-deep-green)',
    fontSize: '0.95rem',
    flexShrink: 0,
  };
};

const docActionBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: 'var(--color-primary-green)',
  cursor: 'pointer',
  fontSize: '0.74rem',
  fontWeight: 600,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.25rem',
  padding: '0.2rem 0.4rem',
  borderRadius: 'var(--radius-sm)',
};

const adminControlBoxStyle: React.CSSProperties = {
  padding: '1.15rem 1.35rem',
  backgroundColor: 'var(--color-pale-green)',
  borderRadius: 'var(--radius-lg)',
  border: '1px solid var(--color-primary-green)',
  marginBottom: '1.5rem',
};

function statusBadgeStyle(status: string): React.CSSProperties {
  const isPending = status === 'Pending';
  const isRejected = status === 'Rejected';
  const isVerified = status === 'Verified';
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.85rem',
    borderRadius: 'var(--radius-pill)',
    color: isPending ? 'var(--accent-amber)' : isRejected ? 'var(--accent-red)' : isVerified ? 'var(--color-deep-green)' : 'var(--text-secondary)',
    backgroundColor: isPending ? '#FEF3C7' : isRejected ? '#FEE2E2' : isVerified ? 'var(--color-soft-green)' : 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    fontSize: '0.78rem',
    fontWeight: 700,
  };
}

function docStatusBadgeStyle(status: string): React.CSSProperties {
  const isVerified = status === 'Terverifikasi';
  const isReview = status === 'Siap Ditinjau';
  return {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.2rem 0.55rem',
    borderRadius: 'var(--radius-pill)',
    fontSize: '0.72rem',
    fontWeight: 700,
    backgroundColor: isVerified ? 'var(--color-soft-green)' : isReview ? '#FEF3C7' : '#FEE2E2',
    color: isVerified ? 'var(--color-deep-green)' : isReview ? 'var(--accent-amber)' : 'var(--accent-red)',
  };
}
