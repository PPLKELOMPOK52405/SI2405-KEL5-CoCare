'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import {
  viewProposalDocument,
  downloadProposalDocument,
} from '../../utils/proposalGenerator';

export default function ProgramDetailModal() {
  const router = useRouter();
  const {
    activeModal,
    closeModal,
    programs,
    partners,
    savedProgramIds,
    toggleBookmark,
    openModal,
    showToast,
    fetchBeneficiaries,
    addBeneficiary,
    updateBeneficiary,
    deleteBeneficiary,
    deleteProgram,
    currentRole,
    currentUser,
  } = useApp();

  const [innerTab, setInnerTab] = useState('overview');
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // PBI-06 Beneficiaries State
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [isLoadingTargets, setIsLoadingTargets] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTargetId, setEditingTargetId] = useState(null);

  // Form Fields for Beneficiary Target
  const [categoryInput, setCategoryInput] = useState('');
  const [targetCountInput, setTargetCountInput] = useState('');
  const [unitInput, setUnitInput] = useState('Orang');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [isSubmittingTarget, setIsSubmittingTarget] = useState(false);
  const [targetErrorMessage, setTargetErrorMessage] = useState('');

  const isOpen = activeModal?.type === 'programDetail';
  const programId = Number(activeModal?.payload?.programId);
  const prog = programs.find((p) => p.id === programId) || programs[0];

  const canManageProgram = React.useMemo(() => {
    if (!prog) return false;
    if (currentRole === 'Admin') return true;
    if (currentRole !== 'Mitra' || !currentUser) return false;

    const org = (currentUser.org || '').trim().toLowerCase();
    const myPartner = org
      ? (partners || []).find((pt) => {
          const pName = (pt.name || '').trim().toLowerCase();
          return pName === org || pName.startsWith(`${org} `) || org.startsWith(`${pName} `);
        })
      : null;
    const myDerivedId = myPartner?.id
      ? String(myPartner.id)
      : currentUser.id
      ? String(1000 + Number(currentUser.id))
      : null;

    const progPartnerId = String(prog.partner_id ?? prog.partnerId ?? '');
    if (myDerivedId && progPartnerId === myDerivedId) return true;

    const progPartnerName = (prog.partner_name || prog.partner || '').trim().toLowerCase();
    if (!org || !progPartnerName) return false;
    return (
      progPartnerName === org ||
      progPartnerName.startsWith(`${org} `) ||
      org.startsWith(`${progPartnerName} `)
    );
  }, [prog, currentRole, currentUser, partners]);

  // Load beneficiaries when modal opens or programId changes
  useEffect(() => {
    if (isOpen && prog?.id) {
      loadBeneficiaries(prog.id);
      setShowAddForm(false);
      setEditingTargetId(null);
      setTargetErrorMessage('');
      if (activeModal?.payload?.initialTab) {
        setInnerTab(activeModal.payload.initialTab);
      } else {
        setInnerTab('overview');
      }
    }
  }, [isOpen, prog?.id, activeModal?.payload?.initialTab]);

  const loadBeneficiaries = async (pId) => {
    setIsLoadingTargets(true);
    try {
      const data = await fetchBeneficiaries(pId);
      setBeneficiaries(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingTargets(false);
    }
  };

  if (!isOpen || !prog) return null;

  const isSaved = savedProgramIds.includes(prog.id);

  const handleClose = () => {
    setIsReviewOpen(false);
    closeModal();
  };

  const handleDownload = () => {
    downloadProposalDocument(prog);
    showToast(
      `Dokumen "${prog.proposalFile || 'Proposal_Program.pdf'}" berhasil diunduh ke komputer Anda.`,
      'fa-circle-check'
    );
  };

  // Total beneficiaries calculation
  const totalBeneficiaries = beneficiaries.reduce((sum, b) => sum + (Number(b.target_count) || 0), 0);

  // Reset Beneficiary Form
  const resetForm = () => {
    setCategoryInput('');
    setTargetCountInput('');
    setUnitInput('Orang');
    setDescriptionInput('');
    setEditingTargetId(null);
    setShowAddForm(false);
  };

  // Start editing a beneficiary row
  const startEdit = (target) => {
    setEditingTargetId(target.id);
    setCategoryInput(target.category || '');
    setTargetCountInput(String(target.target_count || ''));
    setUnitInput(target.unit || 'Orang');
    setDescriptionInput(target.description || '');
    setShowAddForm(true);
  };

  // Handle Submit Beneficiary (Add / Edit)
  const handleSubmitBeneficiary = async (e) => {
    e.preventDefault();
    setTargetErrorMessage('');

    if (!categoryInput.trim()) {
      const msg = 'Kategori penerima manfaat wajib diisi!';
      setTargetErrorMessage(msg);
      showToast(msg, 'fa-circle-exclamation');
      return;
    }

    const countNum = Number(targetCountInput);
    if (isNaN(countNum) || countNum <= 0) {
      const msg = 'Jumlah sasaran harus berupa angka lebih dari 0!';
      setTargetErrorMessage(msg);
      showToast(msg, 'fa-circle-exclamation');
      return;
    }

    if (!unitInput.trim()) {
      const msg = 'Satuan penerima manfaat tidak boleh kosong!';
      setTargetErrorMessage(msg);
      showToast(msg, 'fa-circle-exclamation');
      return;
    }

    setIsSubmittingTarget(true);

    try {
      const payload = {
        category: categoryInput.trim(),
        target_count: countNum,
        unit: unitInput.trim(),
        description: descriptionInput.trim(),
      };

      if (editingTargetId) {
        // [AC-3] Update Target
        const res = await updateBeneficiary(editingTargetId, payload);
        if (res.success) {
          await loadBeneficiaries(prog.id);
          resetForm();
        } else if (res.error) {
          setTargetErrorMessage(res.error);
        }
      } else {
        // [AC-1] Add Target
        const res = await addBeneficiary(prog.id, payload);
        if (res.success) {
          await loadBeneficiaries(prog.id);
          resetForm();
        } else if (res.error) {
          setTargetErrorMessage(res.error);
        }
      }
    } finally {
      setIsSubmittingTarget(false);
    }
  };

  // Handle Delete Beneficiary
  const handleDeleteBeneficiary = async (target) => {
    // [AC-4] Proteksi: Cek apakah target sudah masuk laporan final
    if (target.is_reported) {
      showToast(
        'Penghapusan ditolak: Target penerima manfaat ini telah digunakan dalam laporan final program. Data historis harus dipertahankan dan hanya dapat dikoreksi melalui riwayat laporan.',
        'fa-triangle-exclamation'
      );
      return;
    }

    if (!window.confirm(`Apakah Anda yakin ingin menghapus target sasaran "${target.category}"?`)) {
      return;
    }

    const res = await deleteBeneficiary(target.id);
    if (res.success) {
      setBeneficiaries((prev) => prev.filter((b) => b.id !== target.id));
    }
  };

  // Handle Delete Program
  const handleDeleteProgram = async () => {
    if (prog.has_active_project || prog.status === 'Sedang Berjalan') {
      showToast(
        'Penghapusan ditolak (AC-4): Program sedang terikat dalam proyek aktif. Program hanya dapat dinonaktifkan.',
        'fa-triangle-exclamation'
      );
      return;
    }

    if (window.confirm(`Hapus program "${prog.title}"? Tindakan ini tidak dapat dibatalkan.`)) {
      const res = await deleteProgram(prog.id);
      if (res.success) {
        closeModal();
      }
    }
  };

  return (
    <>
      <div
        className="modal-backdrop open"
      id="programDetailModal"
      onClick={(e) => {
        if (e.target.id === 'programDetailModal') handleClose();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '840px' }}>
        {/* Modal Header */}
        <div className="modal-header">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="badge badge-sand">
                <span className="badge-pbi">PBI-05 &amp; PBI-06</span> Katalog &amp; Sasaran Dampak
              </span>
              <span className={`badge ${prog.status === 'Sedang Berjalan' ? 'badge-blue' : 'badge-green'}`}>
                <i className="fa-solid fa-circle-dot text-xs"></i> {prog.status || 'Membuka Mitra'}
              </span>
            </div>
            <h3 className="modal-title" id="modalProgramHeaderTitle">
              {prog.title}
            </h3>
            <p className="text-xs text-muted mt-1">
              <i className="fa-solid fa-building-ngo text-green"></i> {prog.partner || 'Mitra Co-Care'} •{' '}
              <i className="fa-solid fa-location-dot"></i> {prog.location}
            </p>
          </div>
          <button type="button" className="modal-close-btn" onClick={handleClose}>
            &times;
          </button>
        </div>

        {/* Structured Modal Sub-Tabs */}
        <div className="modal-tabs-header">
          <button
            type="button"
            className={`modal-tab-pill ${innerTab === 'overview' ? 'active' : ''}`}
            onClick={() => setInnerTab('overview')}
          >
            <i className="fa-solid fa-circle-info"></i> 1. Ikhtisar &amp; Masalah
          </button>
          <button
            type="button"
            className={`modal-tab-pill ${innerTab === 'beneficiaries' ? 'active' : ''}`}
            onClick={() => setInnerTab('beneficiaries')}
          >
            <i className="fa-solid fa-users"></i> 2. Target Penerima Manfaat (PBI-06)
          </button>
          <button
            type="button"
            className={`modal-tab-pill ${innerTab === 'budget' ? 'active' : ''}`}
            onClick={() => setInnerTab('budget')}
          >
            <i className="fa-solid fa-file-invoice-dollar"></i> 3. Anggaran &amp; Proposal
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          {/* TAB 1: OVERVIEW */}
          {innerTab === 'overview' && (
            <div className="modal-subtab-pane active" id="modalTabOverview">
              <div
                style={{
                  height: '220px',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  position: 'relative',
                  marginBottom: '1.25rem',
                }}
              >
                <img
                  src={prog.img || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80'}
                  alt={prog.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span
                  className="badge badge-sand"
                  style={{ position: 'absolute', top: '1rem', left: '1rem', fontWeight: 700 }}
                >
                  {prog.category}
                </span>
                <span
                  className="badge badge-green"
                  style={{ position: 'absolute', top: '1rem', right: '1rem' }}
                >
                  <i className="fa-solid fa-shield-halved"></i> Mitra Terverifikasi
                </span>
              </div>

              <div className="dash-panel mb-4" style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-xs text-muted font-bold block">TARGET DANA</span>
                    <p className="text-base font-bold text-green mt-1">
                      {prog.budgetFormatted || `Rp ${prog.budget?.toLocaleString('id-ID')}`}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-muted font-bold block">TIMELINE PELAKSANAAN</span>
                    <p className="text-base font-bold mt-1">{prog.timeline}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted font-bold block">KECELARASAN CSR</span>
                    <p className="text-base font-bold text-green mt-1">{prog.matchScore || 95}% Match Score</p>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <h4 className="font-bold text-sm mb-1 text-charcoal">Tujuan &amp; Capaian Program (Objectives)</h4>
                <p className="text-sm text-muted leading-relaxed">{prog.objectives || prog.desc}</p>
              </div>

              {prog.background && (
                <div className="mb-4">
                  <h4 className="font-bold text-sm mb-1 text-charcoal">Latar Belakang Permasalahan</h4>
                  <p className="text-sm text-muted leading-relaxed">{prog.background}</p>
                </div>
              )}

              {prog.kpi && (
                <div className="mb-4">
                  <h4 className="font-bold text-sm mb-1 text-charcoal">Indikator Kinerja Utama (KPI)</h4>
                  <p className="text-sm text-muted leading-relaxed">
                    <i className="fa-solid fa-chart-line text-green mr-1"></i> {prog.kpi}
                  </p>
                </div>
              )}

              <div>
                <h4 className="font-bold text-sm mb-2 text-charcoal">Kesesuaian Tema SDGs</h4>
                <div className="flex gap-2 flex-wrap">
                  {(prog.sdgs || []).map((s, idx) => (
                    <span className="badge badge-sand text-xs" key={idx}>
                      <i className="fa-solid fa-bullseye text-green"></i> {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BENEFICIARIES (PBI-06) */}
          {innerTab === 'beneficiaries' && (
            <div className="modal-subtab-pane active" id="modalTabBeneficiaries">
              {/* Summary Metric Header */}
              <div
                className="dash-panel mb-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--color-border-neutral)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.25rem',
                }}
              >
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-xs text-muted font-bold block">TOTAL ESTIMASI SASARAN</span>
                    <p className="text-2xl font-bold text-green mt-1">
                      {totalBeneficiaries > 0 ? totalBeneficiaries.toLocaleString('id-ID') : prog.beneficiariesCount || 0}
                    </p>
                    <span className="text-xs text-muted">Akumulasi seluruh kelompok target</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted font-bold block">JUMLAH KELOMPOK TARGET</span>
                    <p className="text-2xl font-bold mt-1">{beneficiaries.length} Kategori</p>
                    <span className="text-xs text-muted">Baseline indikator dampak (PBI-20)</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted font-bold block">STATUS VERIFIKASI DATA</span>
                    <p className="text-2xl font-bold text-green mt-1">
                      {beneficiaries.some((b) => b.is_reported) ? 'Tercatat Final' : 'Aktif / Draft'}
                    </p>
                    <span className="text-xs text-muted">Terdokumentasi dalam sistem</span>
                  </div>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h4 className="font-bold text-sm text-charcoal">
                    Rincian Target Penerima Manfaat Program
                  </h4>
                  <p className="text-xs text-muted">
                    Sesuai Acceptance Criteria PBI-06, data yang telah masuk laporan final dipertahankan dan diproteksi dari penghapusan.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => loadBeneficiaries(prog.id)}
                    title="Segarkan data dari database"
                  >
                    <i className="fa-solid fa-arrows-rotate"></i> Segarkan
                  </button>
                  {canManageProgram && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        if (showAddForm && !editingTargetId) {
                          setShowAddForm(false);
                        } else {
                          resetForm();
                          setShowAddForm(true);
                        }
                      }}
                    >
                      <i className={`fa-solid ${showAddForm ? 'fa-xmark' : 'fa-plus'}`}></i>{' '}
                      {showAddForm ? 'Tutup Form' : 'Tambah Sasaran'}
                    </button>
                  )}
                </div>
              </div>

              {/* Form Tambah / Edit Target Penerima Manfaat */}
              {showAddForm && (
                <div
                  style={{
                    backgroundColor: 'var(--color-pale-green)',
                    border: '1px solid var(--color-border-neutral)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.25rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  <div className="flex justify-between items-center mb-3">
                    <h5 className="font-bold text-sm text-charcoal">
                      <i className="fa-solid fa-user-plus text-green"></i>{' '}
                      {editingTargetId ? 'Ubah Data Target Penerima Manfaat' : 'Tambah Target Penerima Manfaat Baru'}
                    </h5>
                    <button
                      type="button"
                      className="text-xs text-muted hover:underline"
                      onClick={resetForm}
                    >
                      Batal
                    </button>
                  </div>
                  <form onSubmit={handleSubmitBeneficiary} noValidate>
                    {targetErrorMessage && (
                      <div
                        role="alert"
                        data-testid="error-message"
                        style={{
                          backgroundColor: '#FEE2E2',
                          color: '#DC2626',
                          border: '1px solid #FECACA',
                          borderRadius: 'var(--radius-md)',
                          padding: '0.6rem 0.9rem',
                          marginBottom: '0.9rem',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        }}
                      >
                        <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                        {targetErrorMessage}
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <div className="form-group col-span-1">
                        <label className="form-label text-xs font-bold">
                          Kategori Sasaran <span className="text-red">*</span>
                        </label>
                        <input
                          type="text"
                          id="beneficiaryCategory"
                          name="category"
                          data-testid="input-beneficiary-category"
                          className="form-input text-sm"
                          placeholder="Contoh: Keluarga Nelayan Tradisional"
                          value={categoryInput}
                          onChange={(e) => {
                            setCategoryInput(e.target.value);
                            if (targetErrorMessage) setTargetErrorMessage('');
                          }}
                          required
                        />
                      </div>
                      <div className="form-group col-span-1">
                        <label className="form-label text-xs font-bold">
                          Jumlah Target Sasaran <span className="text-red">*</span>
                        </label>
                        <input
                          type="number"
                          id="beneficiaryTargetCount"
                          name="target_count"
                          data-testid="input-beneficiary-count"
                          min="1"
                          className="form-input text-sm"
                          placeholder="Contoh: 1200"
                          value={targetCountInput}
                          onChange={(e) => {
                            setTargetCountInput(e.target.value);
                            if (targetErrorMessage) setTargetErrorMessage('');
                          }}
                          required
                        />
                      </div>
                      <div className="form-group col-span-1">
                        <label className="form-label text-xs font-bold">
                          Satuan Sasaran <span className="text-red">*</span>
                        </label>
                        <input
                          type="text"
                          list="unitOptions"
                          id="beneficiaryUnit"
                          name="unit"
                          data-testid="input-beneficiary-unit"
                          className="form-input text-sm"
                          placeholder="Contoh: Orang, KK, Siswa"
                          value={unitInput}
                          onChange={(e) => {
                            setUnitInput(e.target.value);
                            if (targetErrorMessage) setTargetErrorMessage('');
                          }}
                          required
                        />
                        <datalist id="unitOptions">
                          <option value="Orang" />
                          <option value="KK" />
                          <option value="Keluarga" />
                          <option value="Jiwa" />
                          <option value="Siswa" />
                          <option value="Kelompok" />
                          <option value="Hektar" />
                        </datalist>
                      </div>
                      <div className="form-group col-span-3">
                        <label className="form-label text-xs font-bold">Uraian / Deskripsi Sasaran</label>
                        <input
                          type="text"
                          id="beneficiaryDescription"
                          name="description"
                          data-testid="input-beneficiary-description"
                          className="form-input text-sm"
                          placeholder="Contoh: Menerima paket bibit kepiting bakau ramah lingkungan dan pelatihan silvofishery"
                          value={descriptionInput}
                          onChange={(e) => setDescriptionInput(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={resetForm}
                        disabled={isSubmittingTarget}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        data-testid="btn-submit-beneficiary"
                        disabled={isSubmittingTarget}
                      >
                        {isSubmittingTarget ? (
                          <>
                            <i className="fa-solid fa-spinner fa-spin"></i> Menyimpan...
                          </>
                        ) : editingTargetId ? (
                          <>
                            <i className="fa-solid fa-floppy-disk"></i> Simpan Target
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-check"></i> Tambah Sasaran
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Tabel Daftar Penerima Manfaat */}
              {isLoadingTargets ? (
                <div className="text-center py-6 text-muted">
                  <i className="fa-solid fa-spinner fa-spin text-xl text-green mb-2"></i>
                  <p className="text-xs">Memuat data target penerima manfaat...</p>
                </div>
              ) : beneficiaries.length === 0 ? (
                <div
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px dashed var(--color-border-neutral)',
                    borderRadius: 'var(--radius-md)',
                    padding: '2.5rem 1rem',
                    textAlign: 'center',
                  }}
                >
                  <i className="fa-solid fa-users-slash text-2xl text-muted mb-2"></i>
                  <h5 className="font-bold text-sm">Belum ada target penerima manfaat</h5>
                  <p className="text-xs text-muted mb-3">
                    Mitra pelaksana belum menambahkan rincian sasaran kuantitatif pada program ini.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      resetForm();
                      setShowAddForm(true);
                    }}
                  >
                    <i className="fa-solid fa-plus"></i> Tambah Sasaran Pertama
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    border: '1px solid var(--color-border-neutral)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#354B36', textAlign: 'left' }}>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                          Kategori Sasaran
                        </th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                          Target
                        </th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                          Satuan
                        </th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#F4EFE3' }}>
                          Status Laporan
                        </th>
                        {canManageProgram && (
                          <th style={{ padding: '0.75rem 1rem', fontWeight: 700, textAlign: 'right', color: '#F4EFE3' }}>
                            Aksi
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {beneficiaries.map((b, idx) => (
                        <tr
                          key={b.id || idx}
                          style={{
                            borderTop: '1px solid var(--color-border-neutral)',
                            backgroundColor: idx % 2 === 0 ? 'var(--color-white)' : 'var(--bg-surface)',
                          }}
                        >
                          <td style={{ padding: '0.75rem 1rem' }}>
                            <strong className="text-charcoal block">{b.category}</strong>
                            {b.description && (
                              <span className="text-xs text-muted block mt-0.5">{b.description}</span>
                            )}
                          </td>
                          <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: 'var(--color-primary-green)' }}>
                            {Number(b.target_count).toLocaleString('id-ID')}
                          </td>
                          <td style={{ padding: '0.75rem 1rem' }}>
                            <span className="badge badge-sand text-xs">{b.unit}</span>
                          </td>
                          <td style={{ padding: '0.75rem 1rem' }}>
                            {b.is_reported ? (
                              <span
                                className="badge badge-green text-xs"
                                title="Sudah diverifikasi dalam laporan final. Data dilindungi dari penghapusan."
                              >
                                <i className="fa-solid fa-lock text-xs"></i> Sudah Dilaporkan
                              </span>
                            ) : (
                              <span className="badge badge-outline text-xs">
                                <i className="fa-regular fa-clock text-xs"></i> Belum Dilaporkan
                              </span>
                            )}
                          </td>
                          {canManageProgram && (
                            <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  data-testid={`btn-edit-beneficiary-${b.id}`}
                                  style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                                  onClick={() => startEdit(b)}
                                  title="Ubah jumlah atau kategori target (AC-3)"
                                >
                                  <i className="fa-solid fa-pen-to-square"></i>
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm text-red"
                                  data-testid={`btn-delete-beneficiary-${b.id}`}
                                  style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                                  onClick={() => handleDeleteBeneficiary(b)}
                                  title={
                                    b.is_reported
                                      ? 'Tidak dapat dihapus karena sudah dipakai dalam laporan final (AC-4)'
                                      : 'Hapus target penerima manfaat'
                                  }
                                >
                                  <i className="fa-solid fa-trash"></i>
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BUDGET & PROPOSAL */}
          {innerTab === 'budget' && (
            <div className="modal-subtab-pane active" id="modalTabBudget">
              <div
                className="dash-panel mb-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--color-border-neutral)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.25rem',
                }}
              >
                <span className="text-xs text-muted font-bold block">TOTAL ESTIMASI KEBUTUHAN ANGGARAN</span>
                <p className="text-3xl font-extrabold text-green mt-1">
                  {prog.budgetFormatted || `Rp ${prog.budget?.toLocaleString('id-ID')}`}
                </p>
                <div className="flex gap-2 mt-2">
                  <span className="badge badge-green text-xs">
                    <i className="fa-solid fa-coins"></i> Rencana Termin &amp; Verifikasi Transparan
                  </span>
                  <span className="badge badge-sand text-xs">
                    <i className="fa-solid fa-calendar"></i> {prog.timeline}
                  </span>
                </div>
              </div>

              {/* Proposal Document Card with Review & Download */}
              <div
                className="dash-panel mb-4"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <div className="flex justify-between items-center flex-wrap gap-3">
                  <div
                    className="flex items-center gap-3"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setIsReviewOpen(true)}
                    title="Klik untuk meninjau / review isi proposal"
                  >
                    <i className="fa-regular fa-file-pdf text-3xl text-red"></i>
                    <div>
                      <h5
                        className="font-bold text-sm"
                        style={{ color: 'var(--color-primary-green)' }}
                      >
                        {prog.proposalFile || prog.proposal_file || 'Proposal_Program.pdf'}
                      </h5>
                      <p className="text-xs text-muted">
                        Dokumen Proposal Lengkap • 4.2 MB • <span className="text-green font-bold">Siap Ditinjau</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      id="btnReviewProposal"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setIsReviewOpen(true)}
                      title="Lihat / Review dokumen proposal lengkap"
                    >
                      <i className="fa-solid fa-eye"></i> Review Dokumen
                    </button>
                    <button
                      type="button"
                      id="btnDownloadProposal"
                      className="btn btn-green btn-sm"
                      onClick={handleDownload}
                      title="Unduh dokumen proposal resmi ke komputer"
                    >
                      <i className="fa-solid fa-download"></i> Unduh Proposal
                    </button>
                  </div>
                </div>
              </div>

              {/* Pratinjau Alokasi & Validasi Proposal */}
              <div
                className="dash-panel mb-4"
                style={{ background: 'var(--bg-surface)', padding: '1.25rem' }}
              >
                <div className="flex justify-between items-center mb-3">
                  <h5 className="font-bold text-sm flex items-center gap-2">
                    <i className="fa-solid fa-file-lines text-green"></i> Rencana Anggaran Biaya (RAB) & Validasi Dokumen
                  </h5>
                  <button
                    type="button"
                    className="btn btn-link text-xs font-bold text-green p-0"
                    onClick={() => setIsReviewOpen(true)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Buka Lembar Lengkap <i className="fa-solid fa-arrow-up-right-from-square ml-1"></i>
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-xs text-muted font-bold block mb-1">OPERASIONAL LAPANGAN</span>
                    <span className="text-sm font-bold text-green">60%</span>
                    <span className="text-xs text-muted block mt-1">Pengadaan & Logistik</span>
                  </div>
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-xs text-muted font-bold block mb-1">PELATIHAN KOMUNITAS</span>
                    <span className="text-sm font-bold text-green">25%</span>
                    <span className="text-xs text-muted block mt-1">Workshop & Edukasi</span>
                  </div>
                  <div
                    style={{
                      background: 'var(--bg-card)',
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-xs text-muted font-bold block mb-1">MONITORING & ESG</span>
                    <span className="text-sm font-bold text-green">15%</span>
                    <span className="text-xs text-muted block mt-1">Audit & Laporan Dampak</span>
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <i className="fa-solid fa-circle-check text-green"></i>
                    <span>Telah diverifikasi oleh Direktorat Tata Kelola Governance Co-Care.</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm text-xs"
                    onClick={() => setIsReviewOpen(true)}
                  >
                    <i className="fa-solid fa-magnifying-glass"></i> Baca Dokumen Lengkap
                  </button>
                </div>
              </div>

              {/* Admin / Owner Quick Action Card */}
              {canManageProgram && (
                <div
                  style={{
                    backgroundColor: 'var(--color-pale-green)',
                    border: '1px solid var(--color-border-neutral)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.1rem',
                  }}
                >
                  <h5 className="font-bold text-sm mb-2 text-charcoal">
                    <i className="fa-solid fa-gear text-green"></i> Aksi Pengelolaan Program
                  </h5>
                  <p className="text-xs text-muted mb-3">
                    Organisasi mitra pemilik atau administrator dapat memperbarui metadata atau menonaktifkan program ini.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        closeModal();
                        openModal('editProgram', { program: prog });
                      }}
                    >
                      <i className="fa-solid fa-pen-to-square"></i> Edit Data Program &amp; Proposal
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm text-red"
                      onClick={handleDeleteProgram}
                    >
                      <i className="fa-solid fa-trash"></i> Hapus / Nonaktifkan Program
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="modal-footer flex justify-between items-center program-detail-footer">
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => toggleBookmark(prog.id)}
            >
              <i className={isSaved ? 'fa-solid fa-bookmark text-green' : 'fa-regular fa-bookmark'}></i>{' '}
              {isSaved ? 'Tersimpan di Shortlist' : 'Simpan ke Shortlist'}
            </button>
            {['Perusahaan', 'Mitra'].includes(currentRole) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm text-red"
                onClick={() => {
                  closeModal();
                  router.push(`/reports?targetType=PROGRAM&targetId=${prog.id}`);
                }}
              >
                <i className="fa-regular fa-flag"></i> Laporkan Program
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Tutup
            </button>
            <button
              type="button"
              id="btnOpenInterestModal"
              data-testid="btn-open-interest-modal"
              className="btn btn-green"
              onClick={() => {
                closeModal();
                openModal('interest', { programId: prog.id });
              }}
            >
              <i className="fa-solid fa-paper-plane"></i> Ajukan Ketertarikan (PBI-09)
            </button>
          </div>
        </div>
      </div>
    </div>

      {/* Review / Pratinjau Dokumen Modal (PBI-05) */}
      {isReviewOpen && (
        <div
          className="modal-backdrop open"
          id="proposalReviewModal"
          style={{ zIndex: 1100 }}
          onClick={(e) => {
            if (e.target.id === 'proposalReviewModal') setIsReviewOpen(false);
          }}
        >
          <div
            className="modal-dialog"
            style={{
              maxWidth: '860px',
              width: '95vw',
              maxHeight: '92vh',
              background: '#FAF7F0',
            }}
          >
            {/* Review Header Bar */}
            <div
              className="modal-header"
              style={{
                background: '#FFFFFF',
                borderBottom: '1px solid var(--border-color)',
                position: 'sticky',
                top: 0,
                zIndex: 10,
              }}
            >
              <div>
                <span className="badge badge-sand mb-1">
                  <span className="badge-pbi">PBI-05</span> Tinjauan Dokumen Proposal CSR
                </span>
                <h3 className="modal-title" style={{ fontSize: '1.15rem' }}>
                  {prog.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => viewProposalDocument(prog)}
                  title="Buka tampilan cetak resmi di jendela baru"
                >
                  <i className="fa-solid fa-print"></i> Format Cetak
                </button>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  onClick={handleDownload}
                  title="Unduh dokumen proposal resmi"
                >
                  <i className="fa-solid fa-download"></i> Unduh Berkas
                </button>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setIsReviewOpen(false)}
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Review Paper Content */}
            <div className="modal-body" style={{ padding: '1.5rem' }}>
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid #E5DFD3',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                  padding: '2.5rem',
                  color: '#1F2937',
                  fontFamily: 'inherit',
                }}
              >
                {/* Header Seal */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '3px double #1B382B',
                    paddingBottom: '1.25rem',
                    marginBottom: '1.5rem',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <h2
                      style={{
                        fontSize: '1.35rem',
                        fontWeight: 800,
                        color: '#1B382B',
                        margin: 0,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      CO-CARE COLLABORATION PLATFORM
                    </h2>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#64748B',
                        marginTop: '2px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        fontWeight: 600,
                      }}
                    >
                      Platform Tata Kelola Kemitraan CSR Terpadu & Berkelanjutan
                    </div>
                  </div>
                  <div
                    style={{
                      background: '#DCFCE7',
                      border: '1px solid #86EFAC',
                      color: '#166534',
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <i className="fa-solid fa-circle-check"></i> DOKUMEN RESMI TERVERIFIKASI
                  </div>
                </div>

                {/* Meta Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '0.75rem',
                    background: '#FAF7F0',
                    border: '1px solid #EBE4D6',
                    borderRadius: '8px',
                    padding: '1rem 1.25rem',
                    marginBottom: '1.75rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Nomor Dokumen:
                    </strong>
                    <span>
                      COC-PROP/{new Date().getFullYear()}/{String(prog.id || 1).padStart(4, '0')}
                    </span>
                  </div>
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Tanggal Terbit:
                    </strong>
                    <span>
                      {new Date().toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Mitra Pengusul:
                    </strong>
                    <span>{prog.partner}</span>
                  </div>
                  <div>
                    <strong style={{ color: '#1B382B', display: 'block', marginBottom: '2px' }}>
                      Status Legalitas:
                    </strong>
                    <span style={{ color: '#15803D', fontWeight: 700 }}>
                      Terverifikasi Resmi Governance
                    </span>
                  </div>
                </div>

                {/* Document Title */}
                <h1
                  style={{
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    color: '#1B382B',
                    lineHeight: 1.35,
                    margin: '0 0 1.25rem',
                  }}
                >
                  {prog.title}
                </h1>

                {/* Section 1: Ringkasan Eksekutif */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    1. Ringkasan Eksekutif Inisiatif
                  </h4>
                  <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#374151', margin: 0 }}>
                    {prog.desc}
                  </p>
                </div>

                {/* Section 2: Latar Belakang */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    2. Latar Belakang & Analisis Permasalahan Lapangan
                  </h4>
                  <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#374151', margin: 0 }}>
                    {prog.background}
                  </p>
                </div>

                {/* Section 3: SDGs */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    3. Kesesuaian Sasaran SDGs
                  </h4>
                  <div className="flex gap-2 flex-wrap" style={{ marginTop: '6px' }}>
                    {(prog.sdgs || []).map((s, idx) => (
                      <span
                        key={idx}
                        style={{
                          background: '#FAF7F0',
                          border: '1px solid #EBE4D6',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: '#1B382B',
                        }}
                      >
                        <i className="fa-solid fa-bullseye text-green"></i> {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Section 4: Tujuan Strategis & Target Dampak */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    4. Tujuan Strategis & Target Dampak
                  </h4>
                  <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#374151', margin: 0 }}>
                    {prog.objectives}
                  </p>
                </div>

                {/* Section 5: Rencana Anggaran Biaya (RAB) */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    5. Rencana Anggaran Biaya (RAB) & Alokasi Dana
                  </h4>
                  <div style={{ overflowX: 'auto' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '0.8rem',
                        marginTop: '8px',
                      }}
                    >
                      <thead>
                        <tr style={{ background: '#354B36', color: '#F4EFE3' }}>
                          <th style={{ padding: '8px 12px', border: '1px solid #2C402D', textAlign: 'left' }}>
                            Komponen Anggaran
                          </th>
                          <th style={{ padding: '8px 12px', border: '1px solid #2C402D', textAlign: 'left' }}>
                            Rincian Alokasi Kegiatan
                          </th>
                          <th style={{ padding: '8px 12px', border: '1px solid #2C402D', textAlign: 'center' }}>
                            Porsi
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', fontWeight: 600 }}>
                            Operasional & Implementasi Lapangan
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3' }}>
                            Pengadaan logistik, bibit/material, dan perlengkapan teknis lapangan
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center', fontWeight: 600 }}>
                            60%
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', fontWeight: 600 }}>
                            Pemberdayaan & Pelatihan Komunitas
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3' }}>
                            Workshop, modul edukasi, sertifikasi, dan pendampingan kader lokal
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center', fontWeight: 600 }}>
                            25%
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', fontWeight: 600 }}>
                            Monitoring, Evaluasi & Audit ESG
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3' }}>
                            Pelaporan berkala, dokumentasi dampak terukur, dan audit kepatuhan
                          </td>
                          <td style={{ padding: '8px 12px', border: '1px solid #E5DFD3', textAlign: 'center', fontWeight: 600 }}>
                            15%
                          </td>
                        </tr>
                        <tr style={{ background: '#FAF7F0', fontWeight: 700 }}>
                          <td colSpan={2} style={{ padding: '10px 12px', border: '1px solid #E5DFD3' }}>
                            TOTAL USULAN ESTIMASI ANGGARAN (IDR)
                          </td>
                          <td
                            style={{
                              padding: '10px 12px',
                              border: '1px solid #E5DFD3',
                              textAlign: 'center',
                              color: '#15803D',
                              fontSize: '0.9rem',
                              fontWeight: 800,
                            }}
                          >
                            {prog.budgetFormatted}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 6: Profil Wilayah & Penerima */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    6. Profil Wilayah & Sasaran Penerima Manfaat
                  </h4>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '1rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div
                      style={{
                        background: '#FAF7F0',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: '1px solid #EBE4D6',
                      }}
                    >
                      <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>
                        WILAYAH / LOKASI PELAKSANAAN
                      </span>
                      <strong style={{ color: '#1B382B', fontSize: '0.9rem' }}>{prog.location}</strong>
                    </div>
                    <div
                      style={{
                        background: '#FAF7F0',
                        padding: '10px 14px',
                        borderRadius: '6px',
                        border: '1px solid #EBE4D6',
                      }}
                    >
                      <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>
                        TARGET PENERIMA MANFAAT
                      </span>
                      <strong style={{ color: '#1B382B', fontSize: '0.9rem' }}>{prog.beneficiaries}</strong>
                    </div>
                  </div>
                </div>

                {/* Section 7: Timeline & KPI */}
                <div style={{ marginBottom: '1.75rem' }}>
                  <h4
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#1B382B',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      borderBottom: '1px solid #E5DFD3',
                      paddingBottom: '4px',
                      marginBottom: '8px',
                    }}
                  >
                    7. Timeline Pelaksanaan & Indikator Keberhasilan (KPI)
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: '#374151', margin: '0 0 6px' }}>
                    <strong>Timeline:</strong> {prog.timeline}
                  </p>
                  <p style={{ fontSize: '0.82rem', color: '#374151', margin: 0 }}>
                    <strong>Indikator Kunci (KPI):</strong> {prog.kpi}
                  </p>
                </div>

                {/* Section 8: Signatures */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '2rem',
                    paddingTop: '1.5rem',
                    borderTop: '1px solid #E5DFD3',
                    textAlign: 'center',
                    fontSize: '0.78rem',
                  }}
                >
                  <div>
                    <div style={{ color: '#64748B', marginBottom: '4px' }}>Diajukan Secara Resmi Oleh:</div>
                    <div style={{ fontWeight: 700, color: '#1B382B' }}>{prog.partner}</div>
                    <div
                      style={{
                        height: '50px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#059669',
                        fontStyle: 'italic',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                      }}
                    >
                      [Tanda Tangan Digital Terverifikasi]
                    </div>
                    <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: '4px', fontWeight: 600 }}>
                      Tim Manajemen Kemitraan Mitra
                    </div>
                  </div>

                  <div>
                    <div style={{ color: '#64748B', marginBottom: '4px' }}>Divalidasi & Diverifikasi Oleh:</div>
                    <div style={{ fontWeight: 700, color: '#1B382B' }}>Co-Care Platform Governance</div>
                    <div
                      style={{
                        height: '50px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#0284C7',
                        fontStyle: 'italic',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                      }}
                    >
                      [Verifikasi Dokumen Legal Aktif]
                    </div>
                    <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: '4px', fontWeight: 600 }}>
                      Direktorat Tata Kelola & ESG Co-Care
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Review Footer */}
            <div
              className="modal-footer"
              style={{
                background: '#FFFFFF',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <span className="text-xs text-muted">
                <i className="fa-solid fa-shield-halved text-green"></i> Dokumen resmi terdaftar di repositori kepatuhan CSR Co-Care.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsReviewOpen(false)}
                >
                  Tutup Pratinjau
                </button>
                <button
                  type="button"
                  className="btn btn-green"
                  onClick={handleDownload}
                >
                  <i className="fa-solid fa-download"></i> Unduh Dokumen ({prog.proposalFile || 'Proposal_Program.pdf'})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
