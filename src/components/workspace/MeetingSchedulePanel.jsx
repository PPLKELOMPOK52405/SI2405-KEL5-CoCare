'use client';

import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { collaborationApi, useCollaborationData, CollaborationModal, CollaborationHistory, CollaborationStatus, formatMeetingTime } from './CollaborationShared';

const emptyForm = { agenda: '', startsAt: '', endsAt: '', participantIds: [], location: '', link: '' };
// Form input always uses WIB, independently of the browser's local timezone.
const toInput = (iso) => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 16);

export default function MeetingSchedulePanel({ workspaceId, summary = false }) {
  const { data, loading, error, reload } = useCollaborationData(workspaceId, 'meetings');
  const { showToast } = useApp();
  const [filter, setFilter] = useState('');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [history, setHistory] = useState(null);
  const open = (mode, item = null) => {
    setDialog({ mode, item }); setFormError(''); setReason(''); setHistory(null);
    setForm(item ? { ...item, startsAt: toInput(item.startsAt), endsAt: toInput(item.endsAt) } : emptyForm);
  };
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setFormError('');
    try {
      if (dialog.mode === 'cancel') {
        await collaborationApi(workspaceId, `meetings/${dialog.item.id}/cancel`, {
          method: 'POST', body: { version: dialog.item.version, reason },
        });
      } else {
        await collaborationApi(workspaceId, dialog.item ? `meetings/${dialog.item.id}` : 'meetings', {
          method: dialog.item ? 'PATCH' : 'POST',
          body: { ...form, startsAt: new Date(`${form.startsAt}+07:00`).toISOString(),
            endsAt: new Date(`${form.endsAt}+07:00`).toISOString() },
        });
      }
      showToast(dialog.mode === 'cancel' ? 'Pertemuan berhasil dibatalkan.' : 'Jadwal berhasil disimpan.');
      setDialog(null); await reload();
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  };
  const loadHistory = async (item) => {
    open('detail', item);
    try { setHistory(await collaborationApi(workspaceId, `meetings/${item.id}/history`)); }
    catch (err) { setFormError(err.message); }
  };
  const items = (data?.items || []).filter((item) => summary
    ? item.status === 'SCHEDULED' && !item.hasEnded
    : !filter || item.status === filter);
  if (summary) return <div className="collab-summary">
    <CollaborationStatus loading={loading} error={error} retry={reload} />
    {!loading && !error && (items.length ? items.slice(0, 2).map((item) => <article key={item.id} className="collab-card">
      <strong>{item.agenda}</strong><p className="collab-meta">{formatMeetingTime(item.startsAt)}</p>
      {item.link && <a className="btn btn-secondary btn-sm" href={item.link} target="_blank" rel="noopener noreferrer">Gabung pertemuan</a>}
    </article>) : <p className="collab-empty">Belum ada pertemuan mendatang.</p>)}
  </div>;
  return <section className="dash-panel collab-panel">
    <header className="collab-heading"><div><h3>Jadwal Koordinasi</h3><p className="collab-meta">Agenda, peserta, dan perubahan jadwal dalam satu tempat.</p></div>
      <button className="btn btn-primary btn-sm" disabled={!data?.canWrite} onClick={() => open('create')}>Buat Jadwal Pertemuan</button>
    </header>
    <CollaborationStatus loading={loading} error={error} retry={reload} />
    {data && <>
      {!data.canWrite && <p className="collab-notice">Workspace hanya dapat dibaca.</p>}
      <label className="collab-filter">Status <select className="form-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">Semua jadwal</option><option value="SCHEDULED">Terjadwal</option><option value="CANCELLED">Dibatalkan</option>
      </select></label>
      {!items.length && <p className="collab-empty">Belum ada jadwal untuk ditampilkan.</p>}
      <div className="collab-meetings">{items.map((item) => <article className="collab-card" key={item.id}>
        <div className="collab-heading"><h4>{item.agenda}</h4><span className={`badge ${item.status === 'CANCELLED' ? 'badge-sand' : 'badge-green'}`}>
          {item.status === 'CANCELLED' ? 'Dibatalkan' : item.hasEnded ? 'Telah berlangsung' : 'Terjadwal'}
        </span></div>
        <p>{formatMeetingTime(item.startsAt)} — {formatMeetingTime(item.endsAt)}</p>
        <p className="collab-meta">Oleh {item.creatorName} · {item.participants.length} peserta</p>
        {item.cancellationReason && <p className="collab-notice">Alasan pembatalan: {item.cancellationReason}</p>}
        <div className="collab-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => loadHistory(item)}>Detail & Riwayat</button>
          {item.canManage && <><button className="btn btn-secondary btn-sm" onClick={() => open('edit', item)}>Ubah</button>
            <button className="btn btn-danger btn-sm" onClick={() => open('cancel', item)}>Batalkan</button></>}
        </div>
      </article>)}</div>
    </>}
    {dialog && <CollaborationModal busy={busy} onClose={() => setDialog(null)}
      title={{ create: 'Buat Jadwal Pertemuan', edit: 'Ubah Jadwal Pertemuan', detail: 'Detail Pertemuan', cancel: 'Batalkan Pertemuan' }[dialog.mode]}>
      {dialog.mode === 'detail' ? <div className="collab-form">
        <h4>{dialog.item.agenda}</h4><p>{formatMeetingTime(dialog.item.startsAt)} — {formatMeetingTime(dialog.item.endsAt)}</p>
        <p>Peserta: {dialog.item.participants.map((p) => p.name).join(', ')}</p>
        {dialog.item.location && <p>Lokasi: {dialog.item.location}</p>}
        {dialog.item.link && <a href={dialog.item.link} target="_blank" rel="noopener noreferrer">Buka tautan pertemuan ↗</a>}
        {dialog.item.cancellationReason && <p>Alasan pembatalan: {dialog.item.cancellationReason}</p>}
        <h4>Riwayat perubahan</h4>{history ? <CollaborationHistory entries={history} /> : !formError && <p>Memuat riwayat…</p>}
        {formError && <p role="alert" className="collab-error">{formError}</p>}
      </div> : <form className="collab-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          {dialog.mode === 'cancel' ? <>
            <p>Pertemuan “{dialog.item.agenda}” tetap tercatat dengan status Dibatalkan.</p>
            <label>Alasan pembatalan<textarea className="form-textarea" required maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
          </> : <>
            <label>Agenda<textarea className="form-textarea" required maxLength={2000} value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} /></label>
            <div className="collab-form-grid">
              <label>Mulai (WIB)<input className="form-input" type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
              <label>Selesai (WIB)<input className="form-input" type="datetime-local" required value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></label>
            </div>
            <fieldset className="collab-participants"><legend>Peserta · pilih minimal satu anggota</legend>
              {(data?.members || []).map((m) => <label key={m.id}>
                <input type="checkbox" checked={form.participantIds.some((id) => String(id) === String(m.userId))}
                  onChange={(e) => setForm({ ...form, participantIds: e.target.checked ? [...form.participantIds, m.userId] : form.participantIds.filter((id) => String(id) !== String(m.userId)) })} />
                <span>{m.name}<small>{m.role}</small></span>
              </label>)}
            </fieldset>
            <label>Lokasi (opsional)<input className="form-input" maxLength={250} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
            <label>Tautan pertemuan (opsional)<input className="form-input" type="url" placeholder="https://meet.google.com/…" maxLength={1000} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} /></label>
          </>}
        </fieldset>
        {formError && <p className="collab-error" role="alert">{formError}</p>}
        <div className="collab-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : dialog.mode === 'cancel' ? 'Konfirmasi Pembatalan' : 'Simpan Jadwal'}</button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setDialog(null)}>Kembali</button></div>
      </form>}
    </CollaborationModal>}
  </section>;
}

export function NextMeetingLabel({ workspaceId }) {
  const { data, error, loading } = useCollaborationData(workspaceId, 'meetings');
  const next = data?.items.find((m) => m.status === 'SCHEDULED' && !m.hasEnded);
  return <>{loading ? 'Memuat…' : error ? 'Tidak tersedia' : next
    ? new Date(next.startsAt).toLocaleDateString('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' })
    : 'Belum dijadwalkan'}</>;
}
