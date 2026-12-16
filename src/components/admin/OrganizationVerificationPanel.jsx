'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { authFetch, downloadProtectedFile } from '../../utils/authApi';

const statusLabel = { Pending: 'Pending', Verified: 'Verified', Rejected: 'Rejected' };

export default function OrganizationVerificationPanel({ showToast }) {
  const [records, setRecords] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [decision, setDecision] = useState('Pending');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await authFetch('/api/admin/verifications');
      setRecords(data.records || []);
      setOrganizations(data.organizations || []);
    } catch (err) {
      setError(err.message || 'Data verifikasi gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const selected = records.find((item) => String(item.id) === String(selectedId));
  const selectedDocuments = selected?.organization?.documents || selected?.documents || [];

  const startReview = async (profileId) => {
    setSaving(true);
    setError('');
    try {
      const record = await authFetch('/api/admin/verifications', {
        method: 'POST',
        body: JSON.stringify({ profileId }),
      });
      setSelectedId(record.id);
      setDecision('Pending');
      setReason('');
      await load();
      showToast('Catatan pemeriksaan dibuat.');
    } catch (err) {
      setError(err.message || 'Catatan pemeriksaan gagal dibuat.');
    } finally {
      setSaving(false);
    }
  };

  const saveDecision = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const updated = await authFetch(`/api/admin/verifications/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: decision, reason }),
      });
      setRecords((items) => items.map((item) => item.id === updated.id ? updated : item));
      setReason('');
      showToast(`Status verifikasi disimpan: ${updated.status}.`);
      await load();
    } catch (err) {
      setError(err.message || 'Keputusan gagal disimpan.');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const cancelDraft = async () => {
    if (!selected || !window.confirm(`Batalkan draft pemeriksaan ${selected.orgName}?`)) return;
    setSaving(true);
    setError('');
    try {
      await authFetch(`/api/admin/verifications/${selected.id}`, { method: 'DELETE' });
      setSelectedId(null);
      await load();
      showToast('Draft pemeriksaan dibatalkan.');
    } catch (err) {
      setError(err.message || 'Draft gagal dibatalkan.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="dash-panel" role="status">Memuat catatan verifikasi...</div>;

  return (
    <section className="admin-verification-panel" aria-labelledby="verification-heading">
      <div className="dash-panel">
        <div className="flex justify-between items-center flex-wrap gap-4 mb-4">
          <div>
            <h3 id="verification-heading" className="font-bold text-base">Pemeriksaan legalitas organisasi</h3>
            <p className="text-sm text-muted mt-1">Buka catatan untuk melihat dokumen dan riwayat keputusan.</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>Muat ulang</button>
        </div>

        {error && <p className="verification-error" role="alert">{error}</p>}

        {organizations.length > 0 && (
          <div className="verification-org-list" aria-label="Organisasi yang dapat diperiksa">
            {organizations.map((organization) => (
              <div className="verification-org-row" key={organization.id}>
                <div>
                  <strong>{organization.name}</strong>
                  <span className="text-sm text-muted">{organization.documents.length} dokumen · {organization.status}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!organization.canStartReview || saving}
                  onClick={() => void startReview(organization.id)}
                >
                  {organization.canStartReview ? 'Buat pemeriksaan' : 'Sudah diperiksa'}
                </button>
              </div>
            ))}
          </div>
        )}

        {records.length === 0 && organizations.length === 0 && (
          <div className="verification-empty"><strong>Belum ada pengajuan legalitas</strong><p>Pengajuan akan muncul setelah organisasi mengisi profil dan melampirkan dokumen.</p></div>
        )}
      </div>

      {records.length > 0 && (
        <div className="dash-panel">
          <h3 className="font-bold text-base mb-4">Riwayat pemeriksaan</h3>
          <div className="verification-record-list">
            {records.map((record) => (
              <button
                type="button"
                key={record.id}
                className={`verification-record ${String(selectedId) === String(record.id) ? 'is-selected' : ''}`}
                onClick={() => {
                  setSelectedId(record.id);
                  setDecision(record.status);
                  setReason('');
                }}
              >
                <span><strong>{record.orgName}</strong><small>{new Date(record.updatedAt).toLocaleDateString('id-ID')}</small></span>
                <span className={`badge ${record.status === 'Verified' && !record.cancelledAt ? 'badge-green' : 'badge-sand'}`}>{record.cancelledAt ? 'Dibatalkan' : statusLabel[record.status]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {selected && (
        <div className="dash-panel verification-detail">
          <div className="flex justify-between items-center flex-wrap gap-3 mb-4">
            <div><span className="text-xs text-muted">Organisasi</span><h3 className="font-bold text-base">{selected.orgName}</h3></div>
            {selected.isDraft && <button type="button" className="btn btn-danger btn-sm" disabled={saving} onClick={() => void cancelDraft()}>Batalkan draft</button>}
          </div>
          <h4 className="font-bold text-sm mb-2">Dokumen legalitas</h4>
          {selectedDocuments.length === 0 ? <p className="text-sm text-muted">Belum ada dokumen yang dilampirkan.</p> : (
            <ul className="verification-doc-list">
              {selectedDocuments.map((document, index) => (
                <li key={document.id || index}>
                  <span><strong>{document.name}</strong><small>{document.type} · Nomor {document.documentNumber}</small></span>
                  <span className="text-sm">{document.fileName}
                    {document.storedName && <button type="button" className="btn btn-secondary btn-sm" onClick={() => void downloadProtectedFile(`/api/partner-profiles/${selected.organization.id}/documents/${document.id}/file`, document.fileName).catch((err) => setError(err.message))}>Lihat berkas</button>}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {selected.reason && <p className="verification-reason"><strong>Alasan terakhir:</strong> {selected.reason}</p>}

          <h4 className="font-bold text-sm mt-5 mb-2">Riwayat keputusan</h4>
          <ol className="verification-history">
            {(selected.history || []).map((item, index) => (
              <li key={`${item.at || 'cancelled'}-${index}`}><strong>{item.action === 'CANCELLED' ? 'Draft dibatalkan' : item.status}</strong>{item.reason && <span>{item.reason}</span>}<small>{item.actor} · {item.at ? new Date(item.at).toLocaleString('id-ID') : ''}</small></li>
            ))}
          </ol>

          {!selected.cancelledAt && <form className="verification-decision" onSubmit={saveDecision}>
            <label htmlFor="verification-status">Keputusan</label>
            <select id="verification-status" value={decision} onChange={(event) => setDecision(event.target.value)}>
              <option value="Pending">Pending</option><option value="Verified">Verified</option><option value="Rejected">Rejected</option>
            </select>
            <label htmlFor="verification-reason">Alasan keputusan</label>
            <textarea id="verification-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={8} maxLength={1000} required rows={3} placeholder="Jelaskan hasil pemeriksaan atau dokumen yang perlu dilengkapi." />
            <div className="flex justify-between items-center flex-wrap gap-3"><span className="text-xs text-muted">Alasan ini ditampilkan kepada organisasi.</span><button type="submit" className="btn btn-green btn-sm" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan keputusan'}</button></div>
          </form>}
        </div>
      )}
    </section>
  );
}
