'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import DeletePartnerProfileDialog from './DeletePartnerProfileDialog';
import { validatePartnerProfile } from '../../../shared/partnerProfileValidation.js';

type PartnerFormData = {
  visi: string;
  misi: string;
  pengalaman: string;
  portofolio: string;
  informasiLegalitas: string;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected';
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
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.8rem 0.95rem',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  font: 'inherit',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '0.45rem',
  color: 'var(--text-primary)',
  fontSize: '0.84rem',
  fontWeight: 600,
};

export default function PartnerProfileManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser } = useApp();
  const isEditMode = searchParams.get('mode') === 'edit';
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [formData, setFormData] = useState<PartnerFormData>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [showDelete, setShowDelete] = useState(false);

  const userEmail = currentUser?.email || '';
  const userHeaders = { 'x-user-email': userEmail };

  const loadProfile = useCallback(async () => {
    if (!userEmail) return;
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/partner-profiles/me', {
        cache: 'no-store',
        headers: userHeaders,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Gagal memuat profil mitra.');

      const loadedProfile = result.data as PartnerProfile | null;
      setProfile(loadedProfile);
      setFormData(loadedProfile ? {
        visi: loadedProfile.visi || '',
        misi: loadedProfile.misi || '',
        pengalaman: loadedProfile.pengalaman || '',
        portofolio: loadedProfile.portofolio || '',
        informasiLegalitas: loadedProfile.informasiLegalitas || '',
        verificationStatus: loadedProfile.verificationStatus || 'Pending',
      } : EMPTY_FORM);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Gagal memuat profil mitra.');
    } finally {
      setIsLoading(false);
    }
  }, [userEmail]);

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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validatePartnerProfile(formData);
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
          body: JSON.stringify(formData),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Gagal menyimpan profil mitra.');

      setProfile(result.data);
      setFormData({
        ...formData,
        verificationStatus: result.data.verificationStatus,
      });
      setFeedback('success');
      setMessage(result.message || 'Profil mitra berhasil disimpan.');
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
    setShowDelete(false);
    setFeedback('success');
    setMessage('Profil mitra berhasil dihapus.');
    router.replace('/partner-profile');
  };

  if (isLoading) {
    return (
      <main className="view-section active" style={{ minHeight: '65vh', padding: '3rem 1.5rem' }}>
        <div role="status" style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
          Memuat profil mitra...
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="view-section active" style={{ minHeight: '65vh', padding: '3rem 1.5rem' }}>
        <section style={cardStyle} role="alert" data-testid="error-message">
          <p>{loadError}</p>
          <button
            id="btn-muat-ulang-mitra"
            name="retry"
            data-testid="btn-muat-ulang-mitra"
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadProfile()}
          >
            Coba Lagi
          </button>
        </section>
      </main>
    );
  }

  if (profile && !isEditMode) {
    return (
      <main className="view-section active" style={{ minHeight: '75vh', padding: '3rem 1.5rem' }}>
        <section style={cardStyle} data-testid="partner-profile-summary">
          <div style={headerRowStyle}>
            <div>
              <span style={kickerStyle}>Profil Mitra Pelaksana</span>
              <h1 style={titleStyle}>{profile.organizationName}</h1>
              <span style={statusBadgeStyle(profile.verificationStatus)}>
                {profile.verificationStatus}
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              <button
                id="btn-edit-mitra"
                name="editProfile"
                data-testid="btn-edit-mitra"
                type="button"
                className="btn btn-primary"
                onClick={() => router.push('/partner-profile?mode=edit')}
              >
                Edit Profil
              </button>
              <button
                id="btn-hapus-mitra"
                name="deleteProfile"
                data-testid="btn-hapus-mitra"
                type="button"
                className="btn btn-danger"
                onClick={() => setShowDelete(true)}
              >
                Hapus Profil
              </button>
            </div>
          </div>

          {feedback === 'success' && (
            <FeedbackMessage kind="success" message={message} />
          )}

          <div style={summaryGridStyle}>
            <SummaryItem label="Visi" value={profile.visi} />
            <SummaryItem label="Misi" value={profile.misi} />
            <SummaryItem label="Pengalaman" value={profile.pengalaman} />
            <SummaryItem label="Portofolio" value={profile.portofolio || 'Belum ada portofolio.'} />
            <SummaryItem label="Informasi Legalitas" value={profile.informasiLegalitas} />
            <SummaryItem
              label="Keterikatan Proyek"
              value={profile.hasActiveProject ? 'Memiliki proyek aktif' : 'Tidak ada proyek aktif'}
            />
          </div>
        </section>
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

  return (
    <main className="view-section active" style={{ minHeight: '75vh', padding: '3rem 1.5rem' }}>
      <section style={cardStyle}>
        <div style={{ marginBottom: '2rem' }}>
          <span style={kickerStyle}>
            {isEditMode && profile ? 'Perbarui Profil — PBI-04' : 'Pendaftaran Profil — PBI-04'}
          </span>
          <h1 style={titleStyle}>
            {isEditMode && profile ? 'Edit Profil Mitra' : 'Profil Mitra Pelaksana'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Lengkapi informasi organisasi agar perusahaan dapat mengenali visi, pengalaman,
            portofolio, dan legalitas mitra.
          </p>
          <span style={statusBadgeStyle(isEditMode && profile ? 'Mode Edit' : 'Mode Create')}>
            {isEditMode && profile ? 'Mode Edit' : 'Mode Create'}
          </span>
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
            Profil mitra belum dibuat. Form ini digunakan untuk pendaftaran baru.
          </div>
        )}

        {feedback === 'success' && <FeedbackMessage kind="success" message={message} />}
        {feedback === 'error' && <FeedbackMessage kind="error" message={message} />}

        <form onSubmit={handleSubmit} noValidate>
          <div style={formGridStyle}>
            <Field label="Visi" htmlFor="visi">
              <textarea
                id="visi"
                name="visi"
                data-testid="input-visi"
                rows={4}
                maxLength={1000}
                value={formData.visi}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </Field>
            <Field label="Misi" htmlFor="misi">
              <textarea
                id="misi"
                name="misi"
                data-testid="input-misi"
                rows={4}
                value={formData.misi}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </Field>
            <Field label="Pengalaman" htmlFor="pengalaman">
              <textarea
                id="pengalaman"
                name="pengalaman"
                data-testid="input-pengalaman"
                rows={4}
                maxLength={1000}
                value={formData.pengalaman}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </Field>
            <Field label="Portofolio" htmlFor="portofolio">
              <textarea
                id="portofolio"
                name="portofolio"
                data-testid="input-portofolio"
                rows={4}
                value={formData.portofolio}
                onChange={handleChange}
                style={inputStyle}
              />
            </Field>
            <Field label="Informasi Legalitas" htmlFor="legalitas">
              <textarea
                id="legalitas"
                name="informasiLegalitas"
                data-testid="input-legalitas"
                rows={3}
                value={formData.informasiLegalitas}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </Field>
            <Field label="Status Verifikasi (Simulasi)" htmlFor="status-verifikasi">
              <select
                id="status-verifikasi"
                name="verificationStatus"
                data-testid="select-status-verifikasi"
                value={formData.verificationStatus}
                onChange={handleChange}
                style={inputStyle}
              >
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Rejected">Rejected</option>
              </select>
            </Field>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.5rem' }}>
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
                Hapus Profil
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
              {isSaving ? 'Menyimpan...' : profile ? 'Simpan Perubahan' : 'Simpan Profil Mitra'}
            </button>
          </div>
        </form>
      </section>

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
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={summaryItemStyle}>
      <span style={{ ...kickerStyle, marginBottom: '0.45rem' }}>{label}</span>
      <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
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
        marginBottom: '1.25rem',
        padding: '0.9rem 1rem',
        border: `1px solid var(${success ? '--color-primary-green' : '--accent-red'})`,
        borderRadius: 'var(--radius-md)',
        color: success ? 'var(--color-deep-green)' : 'var(--accent-red)',
        backgroundColor: success ? 'var(--color-soft-green)' : 'var(--bg-surface)',
      }}
    >
      {message}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  width: 'min(900px, 100%)',
  margin: '0 auto',
  padding: 'clamp(1.4rem, 4vw, 2.5rem)',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius-xl)',
  backgroundColor: 'var(--bg-card)',
  boxShadow: 'var(--shadow-subtle)',
};

const titleStyle: React.CSSProperties = {
  margin: '0.35rem 0 0.75rem',
  color: 'var(--text-primary)',
  fontSize: 'clamp(1.5rem, 3vw, 2rem)',
  letterSpacing: '-0.03em',
};

const kickerStyle: React.CSSProperties = {
  display: 'block',
  color: 'var(--color-primary-green)',
  fontSize: '0.75rem',
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
};

const headerRowStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '1rem',
  marginBottom: '1.75rem',
};

const formGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
  gap: '1.25rem',
};

const summaryGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
  gap: '0.85rem',
};

const summaryItemStyle: React.CSSProperties = {
  minWidth: 0,
  padding: '1rem',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--bg-surface)',
};

function statusBadgeStyle(status: string): React.CSSProperties {
  const isPending = status === 'Pending';
  const isRejected = status === 'Rejected';
  return {
    display: 'inline-flex',
    marginTop: '0.7rem',
    padding: '0.3rem 0.75rem',
    borderRadius: 'var(--radius-pill)',
    color: isPending ? 'var(--accent-amber)' : isRejected ? 'var(--accent-red)' : 'var(--color-deep-green)',
    backgroundColor: isPending || isRejected ? 'var(--bg-surface)' : 'var(--color-soft-green)',
    border: '1px solid var(--border-color)',
    fontSize: '0.75rem',
    fontWeight: 700,
  };
}
