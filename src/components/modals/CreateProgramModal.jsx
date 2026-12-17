'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

const SDG_OPTIONS = [
  'SDG 1 - Tanpa Kemiskinan',
  'SDG 2 - Tanpa Kelaparan',
  'SDG 3 - Kehidupan Sehat & Sejahtera',
  'SDG 4 - Pendidikan Berkualitas',
  'SDG 6 - Air Bersih & Sanitasi',
  'SDG 7 - Energi Bersih & Terjangkau',
  'SDG 8 - Pekerjaan Layak & Pertumbuhan Ekonomi',
  'SDG 11 - Kota & Komunitas Berkelanjutan',
  'SDG 13 - Penanganan Perubahan Iklim',
  'SDG 14 - Ekosistem Lautan',
  'SDG 15 - Ekosistem Daratan',
];

export default function CreateProgramModal() {
  const { activeModal, closeModal, createProgram, updateProgram, showToast, partners, currentUser, currentRole } = useApp();

  const isEditMode = activeModal?.type === 'editProgram';
  const isOpen = activeModal?.type === 'createProgram' || isEditMode;
  const initialData = activeModal?.payload?.program || null;

  const myPartner = React.useMemo(() => {
    const org = (currentUser?.org || '').trim().toLowerCase();
    if (!org) return null;
    return (
      (partners || []).find((pt) => {
        const pName = (pt.name || '').trim().toLowerCase();
        return pName === org || pName.startsWith(`${org} `) || org.startsWith(`${pName} `);
      }) || null
    );
  }, [partners, currentUser?.org]);

  const mitraOwnPartnerId = myPartner?.id
    ? myPartner.id
    : currentUser?.id
    ? 1000 + Number(currentUser.id)
    : 999;
  const mitraOwnPartnerName = myPartner?.name || currentUser?.org || 'Organisasi Mitra';

  const [partnerId, setPartnerId] = useState(1);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Lingkungan');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState('');
  const [status, setStatus] = useState('Membuka Mitra');
  const [objectives, setObjectives] = useState('');
  const [background, setBackground] = useState('');
  const [kpi, setKpi] = useState('');
  const [selectedSdgs, setSelectedSdgs] = useState(['SDG 13 - Penanganan Perubahan Iklim']);
  const [proposalFile, setProposalFile] = useState('');
  const [img, setImg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setErrorMessage('');
    if (isEditMode && initialData) {
      setPartnerId(initialData.partner_id || initialData.partnerId || 1);
      setTitle(initialData.title || '');
      setCategory(initialData.category || 'Lingkungan');
      setLocation(initialData.location || '');
      setBudget(initialData.budget ? String(initialData.budget) : '');
      setTimeline(initialData.timeline || 'Januari 2026 - Desember 2026 (12 Bulan)');
      setStatus(initialData.status || 'Membuka Mitra');
      setObjectives(initialData.objectives || initialData.desc || '');
      setBackground(initialData.background || '');
      setKpi(initialData.kpi || '');
      setSelectedSdgs(Array.isArray(initialData.sdgs) ? initialData.sdgs : []);
      setProposalFile(initialData.proposal_file || initialData.proposalFile || 'Proposal_Program_CSR_2026.pdf');
      setImg(initialData.img || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80');
    } else {
      // Reset form default
      setPartnerId(currentRole === 'Mitra' ? mitraOwnPartnerId : 1);
      setTitle('');
      setCategory('Lingkungan');
      setLocation('');
      setBudget('');
      setTimeline('Januari 2026 - Desember 2026 (12 Bulan)');
      setStatus('Membuka Mitra');
      setObjectives('');
      setBackground('');
      setKpi('');
      setSelectedSdgs(['SDG 13 - Penanganan Perubahan Iklim']);
      setProposalFile('Proposal_Program_CSR_2026.pdf');
      setImg('https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80');
    }
    }, [isEditMode, initialData, isOpen, currentRole, mitraOwnPartnerId]);

  if (!isOpen) return null;

  const toggleSdg = (sdgName) => {
    setSelectedSdgs((prev) =>
      prev.includes(sdgName) ? prev.filter((s) => s !== sdgName) : [...prev, sdgName]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!title.trim() || !location.trim() || !budget || !timeline.trim() || !objectives.trim()) {
      const msg = 'Harap lengkapi semua field wajib bertanda bintang (*)!';
      setErrorMessage(msg);
      showToast(msg, 'fa-circle-exclamation');
      return;
    }

    const budgetNum = Number(budget);
    if (isNaN(budgetNum) || budgetNum <= 0) {
      const msg = 'Kebutuhan anggaran (budget) harus berupa angka lebih dari 0!';
      setErrorMessage(msg);
      showToast(msg, 'fa-circle-exclamation');
      return;
    }

    setIsSubmitting(true);

    const selectedPartnerObj = (partners || []).find((pt) => String(pt.id) === String(partnerId));
    const resolvedPartnerId = currentRole === 'Mitra' ? Number(mitraOwnPartnerId) : Number(partnerId);
    const resolvedPartnerName =
      currentRole === 'Mitra'
        ? mitraOwnPartnerName
        : selectedPartnerObj?.name || initialData?.partner || 'Yayasan Mitra Kolaborasi';

    const payload = {
      partner_id: resolvedPartnerId,
      partner: resolvedPartnerName,
      partner_name: resolvedPartnerName,
      title: title.trim(),
      category,
      location: location.trim(),
      budget: budgetNum,
      timeline: timeline.trim(),
      status,
      objectives: objectives.trim(),
      desc: objectives.trim(),
      background: background.trim(),
      kpi: kpi.trim(),
      sdgs: selectedSdgs,
      proposal_file: proposalFile.trim() || 'Proposal_Program_CSR_2026.pdf',
      img: img.trim() || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
    };

    try {
      let res;
      if (isEditMode && initialData?.id) {
        res = await updateProgram(initialData.id, payload);
      } else {
        res = await createProgram(payload);
      }
      if (!res.success && res.error) {
        setErrorMessage(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="createProgramModal"
      onClick={(e) => {
        if (e.target.id === 'createProgramModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '780px' }}>
        <div className="modal-header">
          <div>
            <span className="badge badge-sand mb-1">
              <span className="badge-pbi">PBI-05</span> Manajemen Program CSR &amp; Proposal
            </span>
            <h3 className="modal-title">
              {isEditMode ? 'Perbarui Program CSR & Proposal' : 'Tambah & Usulkan Program CSR Baru'}
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: '0.75rem' }}>
            {/* Error Message Alert */}
            {errorMessage && (
              <div
                role="alert"
                data-testid="error-message"
                style={{
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  border: '1px solid #FECACA',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                <i className="fa-solid fa-triangle-exclamation mr-1.5"></i>
                {errorMessage}
              </div>
            )}

            {/* Header Hint Box */}
            <div
              style={{
                backgroundColor: 'var(--color-pale-green)',
                border: '1px solid var(--color-border-neutral)',
                borderRadius: 'var(--radius-md)',
                padding: '0.9rem 1.1rem',
                marginBottom: '1.25rem',
                fontSize: '0.85rem',
                color: 'var(--color-charcoal)',
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'center',
              }}
            >
              <i className="fa-solid fa-shield-halved text-green" style={{ fontSize: '1.25rem' }}></i>
              <div>
                <strong>Ketentuan Verifikasi (AC-5):</strong> Program dengan status <em>Membuka Mitra</em> atau <em>Sedang Berjalan</em> hanya dapat dipublikasikan oleh Organisasi Mitra yang telah berstatus <strong>Verified</strong>.
              </div>
            </div>

            {/* Form Fields Grid */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="form-group col-span-2">
                <label className="form-label font-bold text-sm">
                  Judul Program CSR <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="programTitle"
                  name="title"
                  data-testid="input-program-title"
                  className="form-input"
                  placeholder="Contoh: Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">
                  Organisasi Mitra Pelaksana <span className="text-red">*</span>
                </label>
                {currentRole === 'Mitra' ? (
                  <input
                    type="text"
                    className="form-input"
                    id="programPartner"
                    value={mitraOwnPartnerName}
                    readOnly
                    style={{ backgroundColor: 'var(--bg-surface)', fontWeight: 600 }}
                  />
                ) : (
                  <select
                    className="form-select"
                    id="programPartner"
                    name="partner_id"
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                  >
                    {partners && partners.length > 0 ? (
                      partners.map((pt) => (
                        <option key={pt.id} value={pt.id}>
                          {pt.name} {pt.verified ? '✓ (Verified)' : '(Pending)'}
                        </option>
                      ))
                    ) : (
                      <option value={1}>Yayasan Hutan Lestari Indonesia (Verified)</option>
                    )}
                  </select>
                )}
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">
                  Fokus Kategori CSR <span className="text-red">*</span>
                </label>
                <select
                  className="form-select"
                  id="programCategory"
                  name="category"
                  data-testid="input-program-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Lingkungan">Lingkungan</option>
                  <option value="Air Bersih">Air Bersih</option>
                  <option value="Pendidikan">Pendidikan</option>
                  <option value="Pemberdayaan UMKM">Pemberdayaan UMKM</option>
                  <option value="Energi Terbarukan">Energi Terbarukan</option>
                  <option value="Kesehatan">Kesehatan</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">
                  Lokasi Pelaksanaan <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="programLocation"
                  name="location"
                  data-testid="input-program-location"
                  className="form-input"
                  placeholder="Contoh: Sayung, Demak, Jawa Tengah"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">
                  Kebutuhan Anggaran (Rupiah) <span className="text-red">*</span>
                </label>
                <input
                  type="number"
                  id="programBudget"
                  name="budget"
                  data-testid="input-program-budget"
                  className="form-input"
                  placeholder="Contoh: 750000000"
                  value={budget}
                  onChange={(e) => {
                    setBudget(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  required
                />
                {budget && Number(budget) > 0 && (
                  <span className="text-xs text-muted mt-1 block">
                    Format: Rp {Number(budget).toLocaleString('id-ID')}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">
                  Timeline Pelaksanaan <span className="text-red">*</span>
                </label>
                <input
                  type="text"
                  id="programTimeline"
                  name="timeline"
                  data-testid="input-program-timeline"
                  className="form-input"
                  placeholder="Contoh: Januari 2026 - Desember 2026 (12 Bulan)"
                  value={timeline}
                  onChange={(e) => {
                    setTimeline(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">
                  Status Publikasi Program <span className="text-red">*</span>
                </label>
                <select
                  className="form-select"
                  id="programStatus"
                  name="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Membuka Mitra">Membuka Mitra (Katalog Publik)</option>
                  <option value="Draft">Draft (Hanya Pemilik)</option>
                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              <div className="form-group col-span-2">
                <label className="form-label font-bold text-sm">
                  Tujuan Program CSR (Objectives) <span className="text-red">*</span>
                </label>
                <textarea
                  className="form-textarea"
                  id="programObjectives"
                  name="objectives"
                  data-testid="input-program-objectives"
                  rows={3}
                  placeholder="Jelaskan tujuan terukur, dampak yang diharapkan, dan sasaran program..."
                  value={objectives}
                  onChange={(e) => {
                    setObjectives(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  required
                ></textarea>
              </div>

              <div className="form-group col-span-2">
                <label className="form-label font-bold text-sm">Latar Belakang Permasalahan</label>
                <textarea
                  className="form-textarea"
                  id="programBackground"
                  name="background"
                  rows={2}
                  placeholder="Jelaskan urgensi masalah sosial/lingkungan di wilayah target..."
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                ></textarea>
              </div>

              <div className="form-group col-span-2">
                <label className="form-label font-bold text-sm">Indikator Capaian Utama (KPI)</label>
                <input
                  type="text"
                  id="programKpi"
                  name="kpi"
                  className="form-input"
                  placeholder="Contoh: 15.000 bibit mangrove tertanam hidup >85%, kenaikan pendapatan nelayan 30%"
                  value={kpi}
                  onChange={(e) => setKpi(e.target.value)}
                />
              </div>

              {/* SDGs Selector Chips */}
              <div className="form-group col-span-2">
                <label className="form-label font-bold text-sm mb-2 block">
                  SDGs Terkait (Pilih yang relevan)
                </label>
                <input type="hidden" name="sdgs" data-testid="input-program-sdgs" value={JSON.stringify(selectedSdgs)} />
                <div className="flex flex-wrap gap-2">
                  {SDG_OPTIONS.map((sdg) => {
                    const isSelected = selectedSdgs.includes(sdg);
                    return (
                      <button
                        type="button"
                        key={sdg}
                        className={`chip-pill ${isSelected ? 'active' : ''}`}
                        onClick={() => toggleSdg(sdg)}
                        style={{
                          padding: '0.4rem 0.85rem',
                          fontSize: '0.78rem',
                          borderRadius: 'var(--radius-pill)',
                          border: isSelected ? '1px solid var(--color-primary-green)' : '1px solid var(--color-border-neutral)',
                          backgroundColor: isSelected ? 'var(--color-soft-green)' : 'var(--color-white)',
                          color: isSelected ? 'var(--color-deep-green)' : 'var(--color-charcoal)',
                          cursor: 'pointer',
                          fontWeight: isSelected ? 600 : 400,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {sdg}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">Dokumen Proposal (PDF)</label>
                <input
                  type="text"
                  id="programProposal"
                  name="proposal"
                  data-testid="input-program-proposal"
                  className="form-input"
                  placeholder="Contoh: Proposal_Restorasi_Demak_2026.pdf"
                  value={proposalFile}
                  onChange={(e) => setProposalFile(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-sm">URL Gambar Cover</label>
                <input
                  type="text"
                  id="programImg"
                  name="img"
                  className="form-input"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={img}
                  onChange={(e) => setImg(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer flex justify-between items-center">
            <span className="text-xs text-muted">
              Data tersimpan langsung ke backend MySQL &amp; State Monolit Co-Care.
            </span>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={isSubmitting}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary" data-testid="btn-submit-program" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Menyimpan...
                  </>
                ) : isEditMode ? (
                  <>
                    <i className="fa-solid fa-floppy-disk"></i> Simpan Perubahan
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-paper-plane"></i> Terbitkan Program
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
