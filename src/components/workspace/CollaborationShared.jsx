'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './collaboration.css';

export async function collaborationApi(workspaceId, endpoint, options = {}) {
  const multipart = options.body instanceof FormData;
  const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceId)}/${endpoint}`, {
    ...options, cache: 'no-store',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('cocare_token') || ''}`,
      ...(!multipart && options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    body: options.body ? (multipart ? options.body : JSON.stringify(options.body)) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || data.message || 'Permintaan gagal. Silakan coba lagi.');
  }
  return options.download ? response.blob() : response.json();
}

export function useCollaborationData(workspaceId, endpoint) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const controller = useRef(null);
  const reload = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    try {
      const result = await collaborationApi(workspaceId, endpoint, { signal: request.signal });
      if (!request.signal.aborted) { setData(result); setError(''); }
    } catch (err) {
      if (!request.signal.aborted) { setError(err.message); setData(null); }
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  }, [workspaceId, endpoint]);
  useEffect(() => {
    reload();
    const refresh = () => { if (document.visibilityState === 'visible') reload(); };
    const interval = setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(interval);
      controller.current?.abort();
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reload]);
  return { data, error, loading, reload };
}

export const formatMeetingTime = (value) => new Date(value).toLocaleString('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
}) + ' WIB';

export function CollaborationStatus({ loading, error, retry }) {
  if (loading) return <p className="collab-empty" role="status">Memuat data kolaborasi…</p>;
  if (error) return <div className="collab-error" role="alert">{error} <button className="btn btn-secondary btn-sm" onClick={retry}>Coba lagi</button></div>;
  return null;
}

export function CollaborationModal({ title, children, onClose, busy = false }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return createPortal(
    <div className="modal-backdrop open collab-backdrop" onClick={(e) => {
      if (e.target === e.currentTarget && !busy) onClose();
    }}>
      <div className="modal-dialog collab-dialog" role="dialog" aria-modal="true" aria-labelledby="collab-modal-title"
        ref={ref} tabIndex={-1} onKeyDown={(e) => {
          if (e.key === 'Escape' && !busy) closeRef.current();
          if (e.key === 'Tab') {
            const nodes = [...ref.current.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]')];
            const first = nodes[0], last = nodes.at(-1);
            if (!nodes.length) { e.preventDefault(); return; }
            if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        }}>
        <header className="collab-modal-head"><h3 id="collab-modal-title">{title}</h3>
          <button type="button" className="btn btn-secondary btn-sm" aria-label="Tutup dialog" disabled={busy} onClick={onClose}>×</button>
        </header>
        <div className="collab-modal-body">{children}</div>
      </div>
    </div>, document.body,
  );
}

export function CollaborationHistory({ entries }) {
  const labels = { CREATED: 'Jadwal dibuat', UPDATED: 'Jadwal diperbarui', CANCELLED: 'Jadwal dibatalkan', SENT: 'Pesan dikirim', EDITED: 'Pesan diedit', DELETED: 'Pesan dihapus' };
  return <ol className="collab-history">{entries.map((entry) => <li key={entry.id}>
    <strong>{labels[entry.action] || entry.action}</strong>
    <p className="collab-meta">{entry.actorName} · {formatMeetingTime(entry.at)}</p>
    {entry.before?.agenda && <p>Agenda sebelumnya: {entry.before.agenda}<br />{formatMeetingTime(entry.before.startsAt)}</p>}
    {entry.before?.text && <p className="collab-message-text">Isi sebelumnya: {entry.before.text}</p>}
    {entry.before?.reason && <p>Alasan: {entry.before.reason}</p>}
  </li>)}</ol>;
}
