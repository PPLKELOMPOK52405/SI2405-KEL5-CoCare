'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import DeletePartnerProfileDialog from './DeletePartnerProfileDialog';
import { validatePartnerProfile } from '../../../shared/partnerProfileValidation.js';
import { downloadProtectedFile } from '../../utils/authApi';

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
  verificationReason?: string;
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

const DRAFT_KEY = 'cocare_partner_profile_draft';

const FORM_SECTIONS = [
  { id: 'section-identitas', label: 'Identitas & Visi Misi', icon: 'fa-bullseye' },
  { id: 'section-pengalaman', label: 'Pengalaman & Portofolio', icon: 'fa-award' },
  { id: 'section-legalitas', label: 'Dokumen Legalitas', icon: 'fa-file-contract' },
  { id: 'section-status', label: 'Status Verifikasi', icon: 'fa-user-shield' },
] as const;

const FIELD_INPUT_IDS: Record<string, string> = {
  visi: 'visi',
  misi: 'misi',
  pengalaman: 'pengalaman',
  informasiLegalitas: 'legalitas',
};

function computeFieldErrors(form: PartnerFormData): Record<string, string> {
  const errors: Record<string, string> = {};
  const visi = form.visi.trim();
  const pengalaman = form.pengalaman.trim();
  const legalitas = form.informasiLegalitas.trim();

  if (!visi) errors.visi = 'Visi wajib diisi.';
  else if (visi.length < 20) errors.visi = `Visi minimal 20 karakter (saat ini ${visi.length}).`;
  else if (visi.length > 1000) errors.visi = 'Visi maksimal 1000 karakter.';

  if (!form.misi.trim()) errors.misi = 'Misi wajib diisi.';

  if (!pengalaman) errors.pengalaman = 'Pengalaman wajib diisi.';
  else if (pengalaman.length < 20) errors.pengalaman = `Pengalaman minimal 20 karakter (saat ini ${pengalaman.length}).`;
  else if (pengalaman.length > 1000) errors.pengalaman = 'Pengalaman maksimal 1000 karakter.';

  if (!legalitas) errors.informasiLegalitas = 'Informasi legalitas wajib diisi.';
  else if (legalitas.length < 5) errors.informasiLegalitas = 'Informasi legalitas minimal 5 karakter.';

  return errors;
}

export default function PartnerProfileManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, showToast } = useApp();
  const isEditMode = searchParams.get('mode') === 'edit';
  const queryProfileId = searchParams.get('id');

  const isAdmin = currentUser?.role === 'Admin';
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [formData, setFormData] = useState<PartnerFormData>(EMPTY_FORM);
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(FORM_SECTIONS[0].id);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const draftRestoredRef = useRef(false);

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
  const storedToken = typeof window === 'undefined' ? '' : localStorage.getItem('cocare_token') || '';

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const authHeaders = storedToken ? { Authorization: `Bearer ${storedToken}` } : {};
      if (isAdmin) {
        // Admin loads all profiles and selects the target profile
        const response = await fetch('/api/partner-profiles', { cache: 'no-store', headers: authHeaders });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Gagal memuat profil mitra.');

        const profiles: PartnerProfile[] = result.data || [];
        const target = queryProfileId
          ? profiles.find((p) => String(p.id) === String(queryProfileId)) || profiles[0]
          : profiles[0] || null;

        setProfile(target);
        if (target) {
          const docList = target.legalDocuments || [];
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
          setDocuments([]);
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
          headers: authHeaders,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Gagal memuat profil mitra.');

        const loadedProfile = result.data as PartnerProfile | null;
        setProfile(loadedProfile);
        if (loadedProfile) {
          const docList = loadedProfile.legalDocuments || [];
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
          setDocuments([]);
          setFormData(EMPTY_FORM);
        }
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Gagal memuat profil mitra.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, queryProfileId, userEmail, storedToken]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // Item 21: pulihkan draft otomatis saat belum ada profil tersimpan
  useEffect(() => {
    if (isLoading || profile || draftRestoredRef.current) return;
    draftRestoredRef.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as
        | { formData?: Partial<PartnerFormData>; documents?: LegalDocument[] }
        | null;
      if (!parsed?.formData) return;
      const restoredDocuments = Array.isArray(parsed.documents) ? parsed.documents : [];
      setFormData({
        ...EMPTY_FORM,
        ...parsed.formData,
        verificationStatus: 'Pending',
        legalDocuments: restoredDocuments,
      });
      setDocuments(restoredDocuments);
      showToast?.('Draft profil sebelumnya berhasil dipulihkan.');
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [isLoading, profile, showToast]);

  // Item 21: simpan draft otomatis (debounce) selama profil belum tersimpan
  useEffect(() => {
    if (isLoading || profile) return;
    const hasContent = Boolean(
      formData.visi
        || formData.misi
        || formData.pengalaman
        || formData.portofolio
        || formData.informasiLegalitas
        || documents.length,
    );
    if (!hasContent) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ formData, documents, savedAt: new Date().toISOString() }),
        );
      } catch {
        /* penyimpanan draft bersifat opsional */
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [formData, documents, isLoading, profile]);

  // Item 15: gulir ke pesan feedback dan sembunyikan otomatis saat sukses
  useEffect(() => {
    if (feedback === 'idle') return;
    feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (feedback !== 'success') return;
    const timer = setTimeout(() => {
      setFeedback('idle');
      setMessage('');
    }, 6000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Item 11: sorot bagian formulir yang sedang terlihat
  useEffect(() => {
    const sections = FORM_SECTIONS
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveSection(visible[0].target.id);
      },
      { rootMargin: '-140px 0px -55% 0px', threshold: [0, 0.15, 0.4] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isLoading, profile, isEditMode]);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setFeedback('idle');
    setMessage('');
  };

  // PBI-02: Document Upload handler
  const applySelectedFile = (file: File) => {
    setUploadError('');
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadError('');
      return;
    }
    applySelectedFile(file);
  };

  // Item 20: terima berkas lewat drag & drop
  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) applySelectedFile(file);
  };

  const handleAddDocument = async () => {
    if (!profile?.id) {
      setUploadError('Simpan profil organisasi terlebih dahulu sebelum mengunggah dokumen.');
      return;
    }
    if (!uploadFile || !newDocName.trim() || !newDocNumber.trim()) {
      setUploadError('Pilih berkas, isi nama dokumen, dan isi nomor dokumen.');
      return;
    }
    setIsSaving(true);
    setUploadError('');
    try {
      const body = new FormData();
      body.append('file', uploadFile);
      body.append('name', newDocName.trim());
      body.append('type', newDocCategory);
      body.append('documentNumber', newDocNumber.trim());
      const token = localStorage.getItem('cocare_token');
      const response = await fetch(`/api/partner-profiles/${profile.id}/documents`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Dokumen gagal diunggah.');
      const updated = [...documents, result.data as LegalDocument];
      setDocuments(updated);
      setFormData((prev) => ({ ...prev, legalDocuments: updated }));
      setUploadFile(null);
      setNewDocName('');
      setNewDocNumber('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      showToast?.('Dokumen legalitas tersimpan.');
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Dokumen gagal diunggah.');
    } finally {
      setIsSaving(false);
    }
  };

  // PBI-02: Ganti Berkas (Replace Document)
  const handleTriggerReplace = (docId: string) => {
    setReplacingDocId(docId);
    if (replaceFileInputRef.current) {
      replaceFileInputRef.current.click();
    }
  };

  const handleExecuteReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingDocId || !profile?.id) return;
    setIsSaving(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const token = localStorage.getItem('cocare_token');
      const response = await fetch(`/api/partner-profiles/${profile.id}/documents/${replacingDocId}/file`, {
        method: 'PUT',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Berkas gagal diganti.');
      const updated = documents.map((doc) => doc.id === replacingDocId ? result.data as LegalDocument : doc);
      setDocuments(updated);
      setFormData((prev) => ({ ...prev, legalDocuments: updated }));
      showToast?.('Berkas dokumen berhasil diganti.');
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Berkas gagal diganti.');
    } finally {
      setIsSaving(false);
      setReplacingDocId(null);
      if (replaceFileInputRef.current) replaceFileInputRef.current.value = '';
    }
  };

  // PBI-02: Hapus Berkas (Delete Document)
  const handleDeleteDocument = async (docId: string) => {
    if (!profile?.id) return;
    setIsSaving(true);
    try {
      const token = localStorage.getItem('cocare_token');
      const response = await fetch(`/api/partner-profiles/${profile.id}/documents/${docId}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok) throw new Error(result.message || 'Dokumen gagal dihapus.');
      const updated = documents.filter((doc) => doc.id !== docId);
      setDocuments(updated);
      setFormData((prev) => ({ ...prev, legalDocuments: updated }));
      showToast?.('Dokumen legalitas dihapus.');
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Dokumen gagal dihapus.');
    } finally {
      setIsSaving(false);
    }
  };

  // PBI-02: Melihat / Mengunduh Dokumen
  const handleDownloadDoc = async (doc: LegalDocument) => {
    if (!profile?.id) return;
    try {
      await downloadProtectedFile(`/api/partner-profiles/${profile.id}/documents/${doc.id}/file`, doc.fileName);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Berkas tidak dapat diunduh.');
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Item 12: validasi per-field sebelum mengirim payload
    const fieldValidationErrors = computeFieldErrors(formData);
    if (Object.keys(fieldValidationErrors).length > 0) {
      setFieldErrors(fieldValidationErrors);
      setFeedback('error');
      setMessage('Mohon lengkapi kolom yang ditandai sebelum menyimpan.');
      const firstInvalid = Object.keys(fieldValidationErrors)[0];
      const targetId = FIELD_INPUT_IDS[firstInvalid] || firstInvalid;
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setFieldErrors({});

    // Prepare payload with documents
    const payload: PartnerFormData = {
      ...formData,
      legalDocuments: documents,
      verificationStatus: profile?.verificationStatus || 'Pending',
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
          headers: { ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}), 'Content-Type': 'application/json' },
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
      if (!profile) {
        localStorage.removeItem(DRAFT_KEY);
        router.replace('/partner-profile');
      }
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
    localStorage.removeItem(DRAFT_KEY);
    setFeedback('success');
    setMessage('Profil mitra berhasil dihapus.');
    showToast?.('Profil mitra telah dihapus.');
    router.replace('/partner-profile');
  };

  // Item 14: skeleton loading agar transisi lebih halus
  if (isLoading) {
    return <PartnerProfileSkeleton />;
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
    // Item 10: ringkasan kelengkapan profil
    const completenessChecks = [
      { label: 'Visi organisasi', done: (profile.visi || '').trim().length >= 20 },
      { label: 'Misi organisasi', done: Boolean((profile.misi || '').trim()) },
      { label: 'Pengalaman pelaksanaan', done: (profile.pengalaman || '').trim().length >= 20 },
      { label: 'Informasi legalitas', done: (profile.informasiLegalitas || '').trim().length >= 5 },
      { label: 'Dokumen legalitas', done: documents.length > 0 },
    ];
    const completenessDone = completenessChecks.filter((item) => item.done).length;
    const completenessPercent = Math.round((completenessDone / completenessChecks.length) * 100);

    return (
      <main className="view-section active" style={{ minHeight: '75vh', padding: '2.5rem 1.5rem' }}>
        {replaceInputElement}
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          {/* Header Bar */}
          <section style={cardStyle} data-testid="partner-profile-summary">
            <div style={headerRowStyle} className="app-hero app-hero-bleed">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  <span className="badge badge-sand">
                    <i className="fa-solid fa-building"></i> Profil Organisasi
                  </span>
                  <span className="badge badge-sand">
                    <i className="fa-solid fa-file-shield"></i> Dokumen Legalitas
                  </span>
                  <span className="badge badge-sand">
                    <i className="fa-solid fa-user-check"></i> Mitra Pelaksana
                  </span>
                </div>
                <h1 style={{ ...titleStyle, color: '#FBF7EE' }}>{profile.organizationName}</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  <span style={statusBadgeStyle(profile.verificationStatus)}>
                    {profile.verificationStatus === 'Verified' && <i className="fa-solid fa-circle-check"></i>}
                    {profile.verificationStatus === 'Pending' && <i className="fa-solid fa-clock-rotate-left"></i>}
                    {profile.verificationStatus === 'Rejected' && <i className="fa-solid fa-triangle-exclamation"></i>}
                    {' '}Status Verifikasi: {profile.verificationStatus}
                  </span>
                  {profile.verificationReason && <p className="text-sm text-muted">Alasan: {profile.verificationReason}</p>}
                  <span style={{ fontSize: '0.82rem', color: 'rgba(246, 241, 230, 0.72)' }}>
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

            {feedback !== 'idle' && (
              <div ref={feedbackRef} className="partner-feedback">
                <FeedbackMessage kind={feedback} message={message} />
              </div>
            )}

            {/* Item 10: Kelengkapan Profil */}
            <div style={completenessCardStyle} role="region" aria-label="Kelengkapan profil mitra">
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                <div>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                    <i className="fa-solid fa-clipboard-check" style={{ color: 'var(--color-primary-green)' }} aria-hidden="true"></i>
                    Kelengkapan Profil
                  </strong>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {completenessPercent === 100
                      ? 'Semua informasi dan dokumen wajib sudah lengkap.'
                      : 'Lengkapi bagian berikut agar profil siap ditinjau Administrator.'}
                  </p>
                </div>
                <span className="badge badge-sand" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                  {completenessDone}/{completenessChecks.length} · {completenessPercent}%
                </span>
              </div>
              <div
                className="partner-progress"
                role="progressbar"
                aria-valuenow={completenessPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Persentase kelengkapan profil"
              >
                <span style={{ width: `${completenessPercent}%` }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.4rem 1rem', marginTop: '0.9rem' }}>
                {completenessChecks.map((item) => (
                  <div
                    key={item.label}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: item.done ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                  >
                    <i
                      className={`fa-solid ${item.done ? 'fa-circle-check' : 'fa-circle-xmark'}`}
                      style={{ color: item.done ? 'var(--color-primary-green)' : 'var(--accent-amber)' }}
                      aria-hidden="true"
                    ></i>
                    <span>{item.label}</span>
                    <span className="sr-only">{item.done ? '(lengkap)' : '(belum lengkap)'}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Verification Link (Only visible for Super Admin) */}
            {isAdmin && (
              <div style={adminControlBoxStyle}>
                <strong>Catatan pemeriksaan</strong>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Tetapkan atau koreksi keputusan beserta alasannya dari tab Verifikasi Organisasi di panel Admin.
                </p>
              </div>
            )}

            {/* Profile Overview Details */}
            <div style={summaryGridStyle}>
              <SummaryItem
                icon="fa-bullseye"
                label="Visi Organisasi"
                value={profile.visi || 'Belum diisi.'}
              />
              <SummaryItem
                icon="fa-list-check"
                label="Misi Organisasi"
                value={profile.misi || 'Belum diisi.'}
              />
              <SummaryItem
                icon="fa-award"
                label="Rekam Jejak Pengalaman"
                value={profile.pengalaman || 'Belum diisi.'}
              />
              <SummaryItem
                icon="fa-folder-open"
                label="Portofolio Program CSR"
                value={profile.portofolio || 'Belum ada portofolio terlampir.'}
              />
              <SummaryItem
                icon="fa-file-signature"
                label="Ringkasan Legalitas & Perizinan"
                value={profile.informasiLegalitas || 'Belum diisi.'}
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
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              {doc.type} • {doc.documentNumber}
                            </span>
                          </div>
                        </div>
                        <span style={docStatusBadgeStyle(doc.status)}>
                          {doc.status}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                        <span><i className="fa-solid fa-paperclip"></i> {doc.fileName} ({doc.fileSize})</span>
                        <div className="partner-doc-actions" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className="partner-doc-action"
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
          <div className="app-hero app-hero-bleed app-hero-stack" style={{ marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
              <span className="badge badge-sand">
                <i className="fa-solid fa-building"></i> Organisasi
              </span>
              <span className="badge badge-sand">
                <i className="fa-solid fa-file-shield"></i> Dokumen Legalitas
              </span>
              <span className="badge badge-sand">
                <i className="fa-solid fa-user-check"></i> Profil Mitra
              </span>
            </div>
            <h1 style={{ ...titleStyle, color: '#FBF7EE' }}>
              {isEditMode && profile ? 'Edit Profil & Dokumen Mitra' : 'Pendaftaran Profil Mitra Pelaksana'}
            </h1>
            <p style={{ color: 'rgba(246, 241, 230, 0.78)', lineHeight: 1.6, margin: '0 0 0.85rem' }}>
              Lengkapi informasi resmi organisasi, visi, misi, pengalaman lapangan, dan unggah dokumen legalitas (SK Kemenkumham & NPWP) agar siap ditinjau oleh Administrator Co-Care.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <span style={statusBadgeStyle(isEditMode && profile ? 'Mode Edit' : 'Mode Create')}>
                {isEditMode && profile ? 'Mode Edit Profil' : 'Mode Pendaftaran Baru'}
              </span>
              {profile && (
                <span style={statusBadgeStyle(formData.verificationStatus)}>
                  Status Verifikasi: {formData.verificationStatus}
                </span>
              )}
            </div>
          </div>

          {/* Item 11: navigasi cepat antar bagian formulir */}
          <nav className="partner-section-nav" aria-label="Navigasi bagian formulir profil mitra">
            {FORM_SECTIONS.map((section) => (
              <button
                key={section.id}
                type="button"
                className={`partner-section-chip${activeSection === section.id ? ' is-active' : ''}`}
                onClick={() => document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                aria-current={activeSection === section.id ? 'true' : undefined}
              >
                <i className={`fa-solid ${section.icon}`} aria-hidden="true"></i>
                {section.label}
              </button>
            ))}
          </nav>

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

          {feedback !== 'idle' && (
            <div ref={feedbackRef} className="partner-feedback">
              <FeedbackMessage kind={feedback} message={message} />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* SECTION 1: VISI & MISI ORGANISASI (PBI-01 & PBI-04) */}
            <div id="section-identitas" className="partner-form-section" style={sectionBoxStyle}>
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
                  error={fieldErrors.visi}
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
                    aria-invalid={Boolean(fieldErrors.visi)}
                    aria-describedby={fieldErrors.visi ? 'visi-error' : undefined}
                    style={inputStyle}
                  />
                </Field>

                <Field
                  label="Misi Organisasi *"
                  htmlFor="misi"
                  counterText={`${formData.misi.length} karakter`}
                  isCounterValid={formData.misi.trim().length > 0}
                  error={fieldErrors.misi}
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
                    aria-invalid={Boolean(fieldErrors.misi)}
                    aria-describedby={fieldErrors.misi ? 'misi-error' : undefined}
                    style={inputStyle}
                  />
                </Field>
              </div>
            </div>

            {/* SECTION 2: PENGALAMAN & PORTOFOLIO (PBI-04) */}
            <div id="section-pengalaman" className="partner-form-section" style={sectionBoxStyle}>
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
                  error={fieldErrors.pengalaman}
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
                    aria-invalid={Boolean(fieldErrors.pengalaman)}
                    aria-describedby={fieldErrors.pengalaman ? 'pengalaman-error' : undefined}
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
            <div id="section-legalitas" className="partner-form-section" style={sectionBoxStyle}>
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
                error={fieldErrors.informasiLegalitas}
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
                  aria-invalid={Boolean(fieldErrors.informasiLegalitas)}
                  aria-describedby={fieldErrors.informasiLegalitas ? 'legalitas-error' : undefined}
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

                {/* Item 20: area unggah dengan dukungan drag & drop */}
                <div
                  className={`partner-upload-zone${isDraggingFile ? ' is-dragging' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();
                    setIsDraggingFile(false);
                  }}
                  onDrop={handleFileDrop}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Pilih atau tarik berkas dokumen legalitas"
                >
                  <i className={uploadFile ? getFileIcon(uploadFile.name) : 'fa-solid fa-cloud-arrow-up'} aria-hidden="true"></i>
                  <div>
                    <strong>{uploadFile ? uploadFile.name : 'Tarik & lepas berkas di sini'}</strong>
                    <span>
                      {uploadFile
                        ? `(${(uploadFile.size / (1024 * 1024)).toFixed(1)} MB) · klik untuk mengganti`
                        : 'atau klik untuk memilih berkas · PDF, DOCX, JPG, PNG · maks. 10 MB'}
                    </span>
                  </div>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.docx,.doc,.jpg,.jpeg,.png"
                  style={{ display: 'none' }}
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={handleAddDocument}
                    disabled={isSaving}
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '0.84rem', padding: '0.55rem 1rem' }}
                  >
                    <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-plus'}`}></i>
                    {' '}{isSaving ? 'Mengunggah...' : 'Lampirkan Dokumen'}
                  </button>

                  {uploadFile && !isSaving && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.84rem', padding: '0.55rem 1rem' }}
                      onClick={() => {
                        setUploadFile(null);
                        setUploadError('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      Batalkan pilihan
                    </button>
                  )}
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
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                {doc.type} • {doc.documentNumber}
                              </div>
                            </div>
                          </div>
                          <span style={docStatusBadgeStyle(doc.status)}>
                            {doc.status}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                          <span>{doc.fileName} ({doc.fileSize})</span>
                          <div className="partner-doc-actions" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="partner-doc-action"
                              onClick={() => handleDownloadDoc(doc)}
                              style={docActionBtnStyle}
                              title="Unduh / Lihat Dokumen"
                            >
                              <i className="fa-solid fa-download"></i> Unduh
                            </button>
                            <button
                              type="button"
                              className="partner-doc-action"
                              onClick={() => handleTriggerReplace(doc.id)}
                              style={docActionBtnStyle}
                              title="Ganti Berkas dengan Versi Baru"
                            >
                              <i className="fa-solid fa-arrow-right-arrow-left"></i> Ganti
                            </button>
                            <button
                              type="button"
                              className="partner-doc-action partner-doc-action-danger"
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

            {/* SECTION 4: STATUS VERIFIKASI (ADMIN) / RINGKASAN READ-ONLY (MITRA) */}
            {isAdmin ? (
              <div id="section-status" className="partner-form-section" style={sectionBoxStyle}>
                <div style={sectionHeaderStyle}>
                  <div style={{ ...sectionIconStyle, backgroundColor: 'var(--color-soft-green)' }}>
                    <i className="fa-solid fa-user-shield"></i>
                  </div>
                  <div>
                    <h2 style={sectionTitleStyle}>4. Status Verifikasi Organisasi (Otoritas Admin)</h2>
                    <p style={sectionDescStyle}>
                      Sebagai Super Admin, Anda berwenang mengubah status verifikasi mitra ini (Pending, Verified, atau Rejected).
                    </p>
                  </div>
                </div>
                <div style={{ padding: '1rem', backgroundColor: 'var(--color-pale-green)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-primary-green)', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', color: 'var(--color-deep-green)', fontWeight: 700, fontSize: '0.86rem' }}>
                    <i className="fa-solid fa-shield-halved"></i> Anda login sebagai Super Admin
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                    Keputusan dan alasannya dikelola pada tab Verifikasi Organisasi di panel Admin.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={statusBadgeStyle(formData.verificationStatus)}>Status Verifikasi: {formData.verificationStatus}</span>
                  {profile?.verificationReason && (
                    <p className="text-sm text-muted" style={{ margin: 0 }}>Alasan: {profile.verificationReason}</p>
                  )}
                </div>
              </div>
            ) : (
              /* Item 13: mitra hanya melihat ringkasan status yang padat, bukan section penuh */
              <div id="section-status" className="partner-form-section partner-status-banner" role="status">
                <i className="fa-solid fa-shield-halved partner-status-icon" aria-hidden="true"></i>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={statusBadgeStyle(formData.verificationStatus)}>
                      {formData.verificationStatus === 'Verified' && <i className="fa-solid fa-circle-check"></i>}
                      {formData.verificationStatus === 'Pending' && <i className="fa-solid fa-clock-rotate-left"></i>}
                      {formData.verificationStatus === 'Rejected' && <i className="fa-solid fa-triangle-exclamation"></i>}
                      {' '}Status Verifikasi: {formData.verificationStatus}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      <i className="fa-solid fa-lock" aria-hidden="true"></i> Dikelola Super Admin
                    </span>
                  </div>
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {formData.verificationStatus === 'Verified'
                      ? 'Selamat! Dokumen legalitas dan profil organisasi Anda telah diverifikasi oleh Administrator Co-Care. Profil Anda aktif dan dapat berkolaborasi pada proyek CSR.'
                      : formData.verificationStatus === 'Rejected'
                      ? 'Pengajuan verifikasi memerlukan perbaikan. Mohon periksa kembali berkas legalitas yang diunggah dan simpan pembaruan untuk ditinjau ulang.'
                      : 'Dokumen legalitas dan profil organisasi Anda saat ini berstatus Menunggu Peninjauan (Pending). Administrator Co-Care akan memeriksa keabsahan dokumen sebelum mengaktifkan status Terverifikasi.'}
                  </p>
                  {profile?.verificationReason && (
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      Alasan pemeriksaan: {profile.verificationReason}
                    </p>
                  )}
                  <span style={{ display: 'block', marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    * Sesuai tata kelola platform Co-Care, perwakilan mitra tidak dapat mengubah status verifikasi secara mandiri.
                  </span>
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

            {/* ACTION BUTTONS */}
            <div className="partner-form-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '2rem', justifyContent: 'flex-end' }}>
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
  error,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  counterText?: string;
  isCounterValid?: boolean;
  error?: string;
}) {
  return (
    <div className={`partner-field${error ? ' has-error' : ''}`} style={{ marginBottom: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
        <label htmlFor={htmlFor} style={labelStyle}>{label}</label>
        {counterText && (
          <span style={{ fontSize: '0.78rem', color: isCounterValid ? 'var(--color-primary-green)' : 'var(--accent-red)', fontWeight: 500 }}>
            {counterText}
          </span>
        )}
      </div>
      {children}
      {error && (
        <p className="partner-field-error" id={`${htmlFor}-error`} role="alert">
          <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

// Item 14: kerangka pemuatan (skeleton) untuk halaman profil
function PartnerProfileSkeleton() {
  return (
    <main className="view-section active" style={{ minHeight: '75vh', padding: '2.5rem 1.5rem' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <section style={cardStyle} role="status" aria-live="polite">
          <span className="sr-only">Memuat data profil dan dokumen mitra...</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }} aria-hidden="true">
            <div className="partner-skeleton" style={{ width: '120px', height: '22px', borderRadius: '999px' }} />
            <div className="partner-skeleton" style={{ width: '150px', height: '22px', borderRadius: '999px' }} />
            <div className="partner-skeleton" style={{ width: '110px', height: '22px', borderRadius: '999px' }} />
          </div>
          <div className="partner-skeleton" style={{ width: 'min(60%, 380px)', height: '32px', marginTop: '1rem' }} aria-hidden="true" />
          <div className="partner-skeleton" style={{ width: 'min(40%, 260px)', height: '22px', marginTop: '0.65rem', borderRadius: '999px' }} aria-hidden="true" />
          <div className="partner-skeleton" style={{ width: '100%', height: '14px', marginTop: '1.75rem' }} aria-hidden="true" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0.85rem', marginTop: '1.5rem' }} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="partner-skeleton" style={{ height: '104px', borderRadius: 'var(--radius-md)' }} />
            ))}
          </div>
        </section>
      </div>
    </main>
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
  fontSize: '0.78rem',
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
  border: 'none',
  color: 'var(--color-primary-green)',
  cursor: 'pointer',
  fontSize: '0.78rem',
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

const completenessCardStyle: React.CSSProperties = {
  padding: '1.15rem 1.35rem',
  marginBottom: '1.5rem',
  borderRadius: 'var(--radius-lg)',
  border: '1px solid var(--border-subtle)',
  backgroundColor: 'var(--bg-surface)',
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
    fontSize: '0.78rem',
    fontWeight: 700,
    backgroundColor: isVerified ? 'var(--color-soft-green)' : isReview ? '#FEF3C7' : '#FEE2E2',
    color: isVerified ? 'var(--color-deep-green)' : isReview ? 'var(--accent-amber)' : 'var(--accent-red)',
  };
}
