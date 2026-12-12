'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export default function EditPartnerModal() {
  const { activeModal, closeModal, partners, updatePartner, showToast } = useApp();

  const partnerId = activeModal?.type === 'editPartner' ? Number(activeModal.payload?.partnerId) : null;
  const partner = partners.find((p) => p.id === partnerId);

  const [name, setName] = useState('');
  const [focus, setFocus] = useState('');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');
  const [npwp, setNpwp] = useState('');
  const [kemenkumham, setKemenkumham] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [status, setStatus] = useState('active');
  const [logo, setLogo] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (partner) {
      setName(partner.name || '');
      setFocus(partner.focus || 'Konservasi Hutan & Pesisir');
      setLocation(partner.location || '');
      setDesc(partner.desc || '');
      setNpwp(partner.npwp || '');
      setKemenkumham(partner.kemenkumham || '');
      setOwnerName(partner.ownerName || '');
      setOwnerEmail(partner.ownerEmail || '');
      setContactPhone(partner.contactPhone || '');
      setExperienceYears(partner.experienceYears || 0);
      setStatus(partner.status || 'active');
      setLogo(partner.logo || '');
      setErrors({});
    }
  }, [partner]);

  if (activeModal?.type !== 'editPartner' || !partner) return null;

  const validate = () => {
    const errs = {};
    if (!name.trim() || name.trim().length < 3) {
      errs.editPartnerName = 'Nama organisasi wajib diisi minimal 3 karakter.';
    }
    if (!focus.trim()) {
      errs.editPartnerFocus = 'Bidang fokus wajib diisi.';
    }
    if (!location.trim()) {
      errs.editPartnerLocation = 'Wilayah operasional wajib diisi.';
    }
    if (!desc.trim() || desc.trim().length < 10) {
      errs.editPartnerDesc = 'Deskripsi wajib diisi minimal 10 karakter.';
    }
    if (!npwp.trim() || npwp.trim().length < 5) {
      errs.editPartnerNpwp = 'NPWP wajib diisi valid.';
    }
    if (!kemenkumham.trim() || kemenkumham.trim().length < 5) {
      errs.editPartnerKemenkumham = 'Legalitas wajib diisi.';
    }
    if (!ownerName.trim()) {
      errs.editPartnerOwnerName = 'Nama perwakilan wajib diisi.';
    }
    if (!ownerEmail.trim() || !/^\S+@\S+\.\S+$/.test(ownerEmail.trim())) {
      errs.editPartnerOwnerEmail = 'Format email tidak valid.';
    }
    if (!contactPhone.trim()) {
      errs.editPartnerContactPhone = 'Nomor telepon wajib diisi.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!validate()) {
      showToast('Harap periksa kembali input yang belum valid!', 'fa-circle-exclamation');
      return;
    }

    try {
      await updatePartner(partner.id, {
        name: name.trim(),
        focus: focus.trim(),
        location: location.trim(),
        desc: desc.trim(),
        npwp: npwp.trim(),
        kemenkumham: kemenkumham.trim(),
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim(),
        contactPhone: contactPhone.trim(),
        experienceYears: Number(experienceYears) || 0,
        status,
        logo: logo.trim(),
      });
    } catch {
      // toast already handled
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="editPartnerModal"
      onClick={(e) => {
        if (e.target.id === 'editPartnerModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '680px' }}>
        <div className="modal-header">
          <div>
            <span className="badge badge-green mb-1">
              <span className="badge-pbi">PBI-01</span> Perbarui Data Organisasi
            </span>
            <h3 className="modal-title" id="editPartnerModalTitle">
              Ubah Data Profil Organisasi
            </h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" id="editPartnerModalBody">
            <div className="form-group mb-3">
              <label className="form-label font-bold text-xs">
                Nama Organisasi / Yayasan <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="editPartnerName"
                className={`form-input ${errors.editPartnerName ? 'is-invalid' : ''}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.editPartnerName) setErrors((prev) => ({ ...prev, editPartnerName: undefined }));
                }}
              />
              <div
                className={`field-error-msg ${errors.editPartnerName ? 'visible' : ''}`}
                id="err-editPartnerName"
              >
                {errors.editPartnerName || 'Nama organisasi wajib diisi minimal 3 karakter.'}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                marginBottom: '0.75rem',
              }}
            >
              <div className="form-group">
                <label className="form-label font-bold text-xs">
                  Bidang Fokus Utama CSR <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="editPartnerFocus"
                  className={`form-input ${errors.editPartnerFocus ? 'is-invalid' : ''}`}
                  value={focus}
                  onChange={(e) => {
                    setFocus(e.target.value);
                    if (errors.editPartnerFocus) setErrors((prev) => ({ ...prev, editPartnerFocus: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.editPartnerFocus ? 'visible' : ''}`}
                  id="err-editPartnerFocus"
                >
                  {errors.editPartnerFocus || 'Bidang fokus wajib diisi.'}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-xs">
                  Kota / Wilayah Domisili <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="editPartnerLocation"
                  className={`form-input ${errors.editPartnerLocation ? 'is-invalid' : ''}`}
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (errors.editPartnerLocation) setErrors((prev) => ({ ...prev, editPartnerLocation: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.editPartnerLocation ? 'visible' : ''}`}
                  id="err-editPartnerLocation"
                >
                  {errors.editPartnerLocation || 'Wilayah operasional wajib diisi.'}
                </div>
              </div>
            </div>

            <div className="form-group mb-3">
              <label className="form-label font-bold text-xs">
                Deskripsi & Visi Organisasi <span className="text-red-500">*</span>
              </label>
              <textarea
                id="editPartnerDesc"
                className={`form-textarea ${errors.editPartnerDesc ? 'is-invalid' : ''}`}
                rows={3}
                value={desc}
                onChange={(e) => {
                  setDesc(e.target.value);
                  if (errors.editPartnerDesc) setErrors((prev) => ({ ...prev, editPartnerDesc: undefined }));
                }}
              />
              <div
                className={`field-error-msg ${errors.editPartnerDesc ? 'visible' : ''}`}
                id="err-editPartnerDesc"
              >
                {errors.editPartnerDesc || 'Deskripsi wajib diisi minimal 10 karakter.'}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                marginBottom: '0.75rem',
              }}
            >
              <div className="form-group">
                <label className="form-label font-bold text-xs">
                  Nomor Pokok Wajib Pajak (NPWP) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="editPartnerNpwp"
                  className={`form-input ${errors.editPartnerNpwp ? 'is-invalid' : ''}`}
                  value={npwp}
                  onChange={(e) => {
                    setNpwp(e.target.value);
                    if (errors.editPartnerNpwp) setErrors((prev) => ({ ...prev, editPartnerNpwp: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.editPartnerNpwp ? 'visible' : ''}`}
                  id="err-editPartnerNpwp"
                >
                  {errors.editPartnerNpwp || 'NPWP wajib diisi valid.'}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-xs">
                  SK Kemenkumham / Legalitas NIB <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="editPartnerKemenkumham"
                  className={`form-input ${errors.editPartnerKemenkumham ? 'is-invalid' : ''}`}
                  value={kemenkumham}
                  onChange={(e) => {
                    setKemenkumham(e.target.value);
                    if (errors.editPartnerKemenkumham) setErrors((prev) => ({ ...prev, editPartnerKemenkumham: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.editPartnerKemenkumham ? 'visible' : ''}`}
                  id="err-editPartnerKemenkumham"
                >
                  {errors.editPartnerKemenkumham || 'Legalitas wajib diisi.'}
                </div>
              </div>
            </div>

            <div className="dash-panel p-3 mb-3" style={{ background: 'var(--bg-surface)' }}>
              <h4 className="font-bold text-xs mb-2 text-dark">
                <i className="fa-solid fa-user-tie text-green"></i> Akun Pengguna Perwakilan Resmi (PIC)
              </h4>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                  marginBottom: '0.5rem',
                }}
              >
                <div className="form-group">
                  <label className="form-label font-bold text-xs">
                    Nama Lengkap PIC <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="editPartnerOwnerName"
                    className={`form-input ${errors.editPartnerOwnerName ? 'is-invalid' : ''}`}
                    value={ownerName}
                    onChange={(e) => {
                      setOwnerName(e.target.value);
                      if (errors.editPartnerOwnerName) setErrors((prev) => ({ ...prev, editPartnerOwnerName: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.editPartnerOwnerName ? 'visible' : ''}`}
                    id="err-editPartnerOwnerName"
                  >
                    {errors.editPartnerOwnerName || 'Nama perwakilan wajib diisi.'}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label font-bold text-xs">
                    Email Resmi Perwakilan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    id="editPartnerOwnerEmail"
                    className={`form-input ${errors.editPartnerOwnerEmail ? 'is-invalid' : ''}`}
                    value={ownerEmail}
                    onChange={(e) => {
                      setOwnerEmail(e.target.value);
                      if (errors.editPartnerOwnerEmail) setErrors((prev) => ({ ...prev, editPartnerOwnerEmail: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.editPartnerOwnerEmail ? 'visible' : ''}`}
                    id="err-editPartnerOwnerEmail"
                  >
                    {errors.editPartnerOwnerEmail || 'Format email tidak valid.'}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                }}
              >
                <div className="form-group">
                  <label className="form-label font-bold text-xs">
                    Nomor Telepon / WhatsApp <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="editPartnerContactPhone"
                    className={`form-input ${errors.editPartnerContactPhone ? 'is-invalid' : ''}`}
                    value={contactPhone}
                    onChange={(e) => {
                      setContactPhone(e.target.value);
                      if (errors.editPartnerContactPhone) setErrors((prev) => ({ ...prev, editPartnerContactPhone: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.editPartnerContactPhone ? 'visible' : ''}`}
                    id="err-editPartnerContactPhone"
                  >
                    {errors.editPartnerContactPhone || 'Nomor telepon wajib diisi.'}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label font-bold text-xs">Lama Pengalaman (Tahun)</label>
                  <input
                    type="number"
                    id="editPartnerExperienceYears"
                    className="form-input"
                    min={0}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                marginBottom: '0.5rem',
              }}
            >
              <div className="form-group">
                <label className="form-label font-bold text-xs">Status Profil Operasional</label>
                <select
                  id="editPartnerStatus"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="active">Aktif (Bisa Mengajukan & Menjalankan Program)</option>
                  <option value="inactive">Nonaktif (Dibekukan Sementara)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-xs">URL Logo Organisasi</label>
                <input
                  type="url"
                  id="editPartnerLogo"
                  className="form-input"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              Batal
            </button>
            <button type="submit" className="btn btn-green" id="btnSubmitEditPartner">
              <i className="fa-solid fa-floppy-disk"></i> Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
