'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

const STATUS_OPTIONS = [
  'Belum Dimulai',
  'Sedang Berjalan',
  'Selesai',
  'Dibatalkan',
];

export default function TaskModal() {
  const {
    activeModal,
    closeModal,
    workspaceData,
    createWorkspaceTask,
    updateWorkspaceTask,
    showToast,
  } = useApp();

  const isOpen = activeModal?.type === 'taskForm';
  const mode = activeModal?.payload?.mode || 'create';
  const editingTask = activeModal?.payload?.task || null;
  const members = workspaceData?.members || [];

  const [type, setType] = useState('task');
  const [title, setTitle] = useState('');
  const [milestone, setMilestone] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Belum Dimulai');
  const [picId, setPicId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && editingTask) {
      setType(editingTask.type || 'task');
      setTitle(editingTask.title || editingTask.text || '');
      setMilestone(editingTask.milestone || '');
      setDescription(editingTask.description || '');
      setDueDate(editingTask.dueDate || '');
      setStatus(editingTask.status || (editingTask.completed ? 'Selesai' : 'Belum Dimulai'));
      setPicId(editingTask.picId ? String(editingTask.picId) : '');
    } else {
      setType(activeModal?.payload?.defaultType || 'task');
      setTitle('');
      setMilestone('');
      setDescription('');
      setDueDate('');
      setStatus('Belum Dimulai');
      setPicId(members.length > 0 ? String(members[0].id) : '');
    }
    setIsSubmitting(false);
  }, [isOpen, mode, editingTask, activeModal?.payload?.defaultType, members]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Judul milestone/tugas wajib diisi.', 'fa-circle-exclamation');
      return;
    }
    if (!dueDate) {
      showToast('Tenggat waktu wajib diisi.', 'fa-circle-exclamation');
      return;
    }
    if (!picId) {
      showToast('PIC wajib dipilih dari anggota tim proyek (PBI-11).', 'fa-circle-exclamation');
      return;
    }

    setIsSubmitting(true);
    const payload = {
      type,
      title: title.trim(),
      milestone: milestone.trim(),
      description: description.trim(),
      dueDate,
      status,
      picId: Number(picId),
    };

    if (mode === 'edit' && editingTask) {
      await updateWorkspaceTask(editingTask.id, payload, { closeOnSuccess: true });
    } else {
      await createWorkspaceTask(payload);
    }
    setIsSubmitting(false);
  };

  return (
    <div
      className="modal-backdrop open"
      id="taskModal"
      onClick={(e) => {
        if (e.target.id === 'taskModal') closeModal();
      }}
      style={{ overflow: 'hidden' }}
    >
      <div
        className="modal-dialog modal-dialog-compact"
        style={{
          maxWidth: '580px',
          width: 'min(580px, 94vw)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          className="modal-header modal-header-compact"
          style={{
            padding: '1rem 1.4rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className="flex items-center gap-2">
            <span className="badge-pbi">PBI-15</span>
            <h3 className="modal-title" style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
              {mode === 'edit' ? 'Edit Milestone / Tugas' : 'Tambah Milestone / Tugas Baru'}
            </h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={closeModal}
            aria-label="Tutup"
            style={{ fontSize: '1.5rem', lineHeight: 1 }}
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div
            className="modal-body modal-body-compact"
            style={{ padding: '1.15rem 1.4rem', maxHeight: '72vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="taskType" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Tipe Item <span className="text-red">*</span>
                </label>
                <select
                  id="taskType"
                  className="form-select form-select-sm"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="task">Tugas Pelaksanaan</option>
                  <option value="milestone">Milestone Utama</option>
                </select>
              </div>

              <div className="form-group mb-0">
                <label className="form-label" htmlFor="taskStatus" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Status <span className="text-red">*</span>
                </label>
                <select
                  id="taskStatus"
                  className="form-select form-select-sm"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group mb-2">
              <label className="form-label" htmlFor="taskTitle" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Judul {type === 'milestone' ? 'Milestone' : 'Tugas'} <span className="text-red">*</span>
              </label>
              <input
                id="taskTitle"
                type="text"
                className="form-input form-input-sm"
                placeholder="Contoh: Penanaman 5.000 bibit mangrove sektor selatan"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }} className="mb-2">
              <div className="form-group mb-0">
                <label className="form-label" htmlFor="taskDueDate" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Tenggat Waktu <span className="text-red">*</span>
                </label>
                <input
                  id="taskDueDate"
                  type="date"
                  className="form-input form-input-sm"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label" htmlFor="taskMilestoneGroup" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Kelompok / Tahap Milestone
                </label>
                <input
                  id="taskMilestoneGroup"
                  type="text"
                  className="form-input form-input-sm"
                  placeholder="Contoh: Tahap 2 - Penanaman Lanjutan"
                  value={milestone}
                  onChange={(e) => setMilestone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group mb-2">
              <label className="form-label" htmlFor="taskPic" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                PIC / Penanggung Jawab (Anggota PBI-11) <span className="text-red">*</span>
              </label>
              <select
                id="taskPic"
                className="form-select form-select-sm"
                value={picId}
                onChange={(e) => setPicId(e.target.value)}
                required
              >
                <option value="">-- Pilih PIC dari Tim Proyek (PBI-11) --</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.role} ({m.org || 'Tim Proyek'})
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted mt-1">
                Hanya anggota proyek yang terdaftar pada Tim Proyek (PBI-11) yang dapat ditugaskan sebagai PIC.
              </p>
            </div>

            <div className="form-group mb-0">
              <label className="form-label" htmlFor="taskDescription" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Detail / Keterangan Tugas
              </label>
              <textarea
                id="taskDescription"
                className="form-input form-input-sm"
                rows={3}
                placeholder="Rincian target output, lokasi pelaksanaan, atau catatan koordinasi..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div
            className="modal-footer"
            style={{
              padding: '0.85rem 1.4rem',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.6rem',
            }}
          >
            <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
              <i className="fa-solid fa-check"></i>{' '}
              {isSubmitting ? 'Menyimpan...' : mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Tugas / Milestone'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
