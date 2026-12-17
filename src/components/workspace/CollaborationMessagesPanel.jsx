'use client';

import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { collaborationApi, useCollaborationData, CollaborationModal, CollaborationHistory, CollaborationStatus, formatMeetingTime } from './CollaborationShared';

export default function CollaborationMessagesPanel({ workspaceId }) {
  const { currentUser, showToast } = useApp();
  const [through, setThrough] = useState('');
  const { data, loading, error, reload } = useCollaborationData(workspaceId, through ? `messages?through=${encodeURIComponent(through)}` : 'messages');
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [dialog, setDialog] = useState(null);
  const [editText, setEditText] = useState('');
  const [reason, setReason] = useState('');
  const [history, setHistory] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const input = useRef(null);
  const scroller = useRef(null);
  const nearBottom = useRef(true);
  useEffect(() => {
    if (nearBottom.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [data]);
  const items = data?.items || [];
  const send = async (event) => {
    event.preventDefault(); setBusy(true); setFormError('');
    try {
      const body = new FormData();
      body.append('text', text); files.forEach((file) => body.append('attachments', file));
      await collaborationApi(workspaceId, 'messages', { method: 'POST', body });
      setText(''); setFiles([]); if (input.current) input.current.value = '';
      nearBottom.current = true;
      showToast('Pesan berhasil dikirim.'); await reload();
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  };
  const open = async (mode, item) => {
    setDialog({ mode, item }); setEditText(item.text); setReason(''); setFormError(''); setHistory(null);
    if (mode === 'history') {
      try { setHistory(await collaborationApi(workspaceId, `messages/${item.id}/history`)); }
      catch (err) { setFormError(err.message); }
    }
  };
  const mutate = async (event) => {
    event.preventDefault(); setBusy(true); setFormError('');
    try {
      await collaborationApi(workspaceId, `messages/${dialog.item.id}`, {
        method: dialog.mode === 'edit' ? 'PATCH' : 'DELETE',
        body: { version: dialog.item.version, text: editText, reason },
      });
      showToast(dialog.mode === 'edit' ? 'Pesan berhasil diperbarui.' : 'Pesan berhasil dihapus.');
      setDialog(null); await reload();
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  };
  const download = async (item, file) => {
    try {
      const blob = await collaborationApi(workspaceId, `messages/${item.id}/attachments/${file.id}`, { download: true });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = file.name;
      anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setFormError(err.message); }
  };
  const loadOlder = async () => {
    setLoadingOlder(true);
    try {
      const result = await collaborationApi(workspaceId, `messages?before=${encodeURIComponent(data.nextCursor)}`);
      if (result.items.length) setThrough(result.items[0].id);
    } catch (err) { setFormError(err.message); } finally { setLoadingOlder(false); }
  };
  return <section className="dash-panel collab-panel">
    <header className="collab-heading"><div><h3>Pesan & Lampiran</h3><p className="collab-meta">Percakapan privat anggota proyek · perubahan diperbarui otomatis.</p></div></header>
    <CollaborationStatus loading={loading} error={error} retry={reload} />
    {data && <>
      <div className="collab-thread" id="wsChatMessages" ref={scroller} onScroll={() => {
        const el = scroller.current; nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}>
        {data.nextCursor && <button className="btn btn-secondary btn-sm" disabled={loadingOlder} onClick={loadOlder}>{loadingOlder ? 'Memuat…' : 'Muat pesan sebelumnya'}</button>}
        {!items.length && <p className="collab-empty">Belum ada pesan. Mulai koordinasi dengan tim proyek Anda.</p>}
        {items.map((item, index) => <div key={item.id}>
          {(index === 0 || formatMeetingTime(items[index - 1].createdAt).split(',')[0] !== formatMeetingTime(item.createdAt).split(',')[0]) &&
            <p className="collab-day">{new Date(item.createdAt).toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' })}</p>}
          <article className={`collab-message${String(item.senderId) === String(currentUser?.id) ? ' is-mine' : ''}`}>
            <strong>{item.senderName}</strong>
            <p className="collab-message-text">{item.status === 'DELETED' ? 'Pesan ini telah dihapus.' : item.text}</p>
            {!!item.attachments.length && <div className="collab-attachments">{item.attachments.map((file) => <button key={file.id} className="collab-file" onClick={() => download(item, file)}>
              <i className="fa-solid fa-paperclip" aria-hidden="true" /><span>{file.name}<small>{(file.size / 1024).toFixed(1)} KB · Unduh</small></span>
            </button>)}</div>}
            <p className="collab-meta">{formatMeetingTime(item.createdAt)}{item.edited ? ' · Diedit' : ''}</p>
            <div className="collab-actions">
              {item.canEdit && <button className="btn btn-secondary btn-sm" onClick={() => open('edit', item)}>Edit</button>}
              {item.canDelete && <button className="btn btn-danger btn-sm" onClick={() => open('delete', item)}>Hapus</button>}
              {item.canViewHistory && <button className="btn btn-secondary btn-sm" onClick={() => open('history', item)}>Riwayat</button>}
            </div>
          </article>
        </div>)}
      </div>
      {data.canWrite ? <form className="collab-composer" onSubmit={send}>
        <label htmlFor="wsChatInput">Pesan untuk tim</label>
        <textarea id="wsChatInput" className="form-textarea" rows={3} maxLength={5000} disabled={busy} value={text}
          placeholder="Tuliskan pesan koordinasi…" onChange={(e) => setText(e.target.value)} />
        <p className="collab-meta">PDF, JPEG, PNG · maksimal 5 berkas, masing-masing 10 MB. Pesan dapat diedit selama 15 menit.</p>
        <input ref={input} type="file" aria-label="Lampiran pesan" multiple accept=".pdf,.jpg,.jpeg,.png" disabled={busy} onChange={(e) => {
          const chosen = [...e.target.files];
          if (chosen.length > 5 || chosen.some((f) => !/\.(pdf|jpe?g|png)$/i.test(f.name) || !f.size || f.size > 10 * 1024 * 1024)) {
            setFormError('Pilih maksimal 5 berkas PDF/JPEG/PNG, tidak kosong dan maksimal 10 MB per berkas.');
            e.target.value = ''; setFiles([]); return;
          }
          setFiles(chosen); setFormError('');
        }} />
        {!!files.length && <ul className="collab-selected-files">{files.map((file, i) => <li key={`${file.name}-${i}`}>{file.name} <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => setFiles(files.filter((_, n) => n !== i))}>Lepas</button></li>)}</ul>}
        <button className="btn btn-primary" disabled={busy || (!text.trim() && !files.length)}>{busy ? 'Mengirim…' : 'Kirim Pesan'}</button>
      </form> : <p className="collab-notice">Workspace hanya dapat dibaca.</p>}
    </>}
    {formError && !dialog && <p className="collab-error" role="alert">{formError}</p>}
    {dialog && <CollaborationModal busy={busy} onClose={() => setDialog(null)} title={{ edit: 'Edit Pesan', delete: 'Hapus Pesan', history: 'Riwayat Pesan' }[dialog.mode]}>
      {dialog.mode === 'history' ? <>
        {history ? <CollaborationHistory entries={history} /> : !formError && <p>Memuat riwayat…</p>}
        {formError && <p className="collab-error" role="alert">{formError}</p>}
      </> : <form className="collab-form" onSubmit={mutate}>
        {dialog.mode === 'edit' ? <label>Isi pesan<textarea className="form-textarea" required={!dialog.item.attachments.length} maxLength={5000} value={editText} onChange={(e) => setEditText(e.target.value)} disabled={busy} /></label>
          : <><p>Isi pesan akan disembunyikan dari percakapan. Riwayat tetap tersimpan.</p><label>Alasan penghapusan<textarea className="form-textarea" required maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} /></label></>}
        {formError && <p className="collab-error" role="alert">{formError}</p>}
        <div className="collab-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : dialog.mode === 'edit' ? 'Simpan Perubahan' : 'Konfirmasi Hapus'}</button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setDialog(null)}>Batal</button></div>
      </form>}
    </CollaborationModal>}
  </section>;
}
