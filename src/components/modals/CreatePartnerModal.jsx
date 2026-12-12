'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function CreatePartnerModal() {
  const { activeModal, closeModal, createPartner, showToast, currentUser } = useApp();

  const [name, setName] = useState('');
  const [focus, setFocus] = useState('Konservasi Hutan & Pesisir');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');
  const [npwp, setNpwp] = useState('');
  const [kemenkumham, setKemenkumham] = useState('');
  const [ownerName, setOwnerName] = useState(currentUser?.name || 'Siti Rahmawati, S.Hut');
  const [ownerEmail, setOwnerEmail] = useState(currentUser?.email || 'siti@hutanlestari.org');
  const [contactPhone, setContactPhone] = useState('+62 812-3456-7890');
  const [experienceYears, setExperienceYears] = useState(3);
  const [logo, setLogo] = useState('');
  const [errors, setErrors] = useState({});

  if (activeModal?.type !== 'createPartner') return null;

  const validate = () => {
    const errs = {};
    if (!name.trim() || name.trim().length < 3) {
      errs.newPartnerName = 'Nama organisasi wajib diisi minimal 3 karakter.';
    }
    if (!focus.trim()) {
      errs.newPartnerFocus = 'Bidang fokus wajib dipilih.';
    }
    if (!location.trim()) {
      errs.newPartnerLocation = 'Wilayah operasional wajib diisi.';
    }
    if (!desc.trim() || desc.trim().length < 10) {
      errs.newPartnerDesc = 'Deskripsi wajib diisi minimal 10 karakter.';
    }
    if (!npwp.trim() || npwp.trim().length < 5) {
      errs.newPartnerNpwp = 'NPWP wajib diisi valid.';
    }
    if (!kemenkumham.trim() || kemenkumham.trim().length < 5) {
      errs.newPartnerKemenkumham = 'Nomor SK Kemenkumham/NIB wajib diisi.';
    }
    if (!ownerName.trim()) {
      errs.newPartnerOwnerName = 'Nama perwakilan wajib diisi.';
    }
    if (!ownerEmail.trim() || !/^\S+@\S+\.\S+$/.test(ownerEmail.trim())) {
      errs.newPartnerOwnerEmail = 'Format email tidak valid.';
    }
    if (!contactPhone.trim()) {
      errs.newPartnerContactPhone = 'Nomor telepon wajib diisi.';
    }
    if (experienceYears === '' || Number(experienceYears) < 0) {
      errs.newPartnerExperienceYears = 'Tahun pengalaman wajib diisi.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!validate()) {
      showToast('Harap lengkapi semua field wajib profil organisasi!', 'fa-circle-exclamation');
      return;
    }

    try {
      await createPartner({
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
        logo: logo.trim() || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80',
      });
    } catch {
      // toast already handled in createPartner
    }
  };

  return (
    <div
      className="modal-backdrop open"
      id="createPartnerModal"
      onClick={(e) => {
        if (e.target.id === 'createPartnerModal') closeModal();
      }}
    >
      <div className="modal-dialog" style={{ maxWidth: '680px' }}>
        <div className="modal-header">
          <div>
            <span className="badge badge-green mb-1">
              <span className="badge-pbi">PBI-01</span> Formulir Profil Organisasi
            </span>
            <h3 className="modal-title">Daftarkan Profil Organisasi CSR Baru</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <p className="text-xs text-muted mb-4">
              Lengkapi data identitas dan legalitas organisasi CSR Anda. Tanda bintang (
              <span className="text-red-500 font-bold">*</span>) wajib diisi valid.
            </p>

            <div className="form-group mb-3">
              <label className="form-label font-bold text-xs">
                Nama Organisasi / Yayasan <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="newPartnerName"
                className={`form-input ${errors.newPartnerName ? 'is-invalid' : ''}`}
                placeholder="Contoh: Yayasan Pelestari Bumi Nusantara"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.newPartnerName) setErrors((prev) => ({ ...prev, newPartnerName: undefined }));
                }}
              />
              <div
                className={`field-error-msg ${errors.newPartnerName ? 'visible' : ''}`}
                id="err-newPartnerName"
              >
                {errors.newPartnerName || 'Nama organisasi wajib diisi minimal 3 karakter.'}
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
                <select
                  id="newPartnerFocus"
                  className={`form-select ${errors.newPartnerFocus ? 'is-invalid' : ''}`}
                  value={focus}
                  onChange={(e) => {
                    setFocus(e.target.value);
                    if (errors.newPartnerFocus) setErrors((prev) => ({ ...prev, newPartnerFocus: undefined }));
                  }}
                >
                  <option value="">-- Pilih Bidang Fokus --</option>
                  <option value="Konservasi Hutan & Pesisir">Konservasi Hutan & Pesisir</option>
                  <option value="Air Bersih & Sanitasi">Air Bersih & Sanitasi</option>
                  <option value="Literasi Digital & Pendidikan Vokasi">Literasi Digital & Pendidikan Vokasi</option>
                  <option value="Pemberdayaan UMKM & Sirkular">Pemberdayaan UMKM & Sirkular</option>
                  <option value="Energi Terbarukan & Konservasi">Energi Terbarukan & Konservasi</option>
                  <option value="Kesehatan Ibu-Anak & Nutrisi">Kesehatan Ibu-Anak & Nutrisi</option>
                  <option value="Pemberdayaan Masyarakat Desa">Pemberdayaan Masyarakat Desa</option>
                </select>
                <div
                  className={`field-error-msg ${errors.newPartnerFocus ? 'visible' : ''}`}
                  id="err-newPartnerFocus"
                >
                  {errors.newPartnerFocus || 'Bidang fokus wajib dipilih.'}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-xs">
                  Kota / Wilayah Domisili <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="newPartnerLocation"
                  className={`form-input ${errors.newPartnerLocation ? 'is-invalid' : ''}`}
                  placeholder="Contoh: Semarang, Jawa Tengah"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (errors.newPartnerLocation) setErrors((prev) => ({ ...prev, newPartnerLocation: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.newPartnerLocation ? 'visible' : ''}`}
                  id="err-newPartnerLocation"
                >
                  {errors.newPartnerLocation || 'Lokasi operasional wajib diisi.'}
                </div>
              </div>
            </div>

            <div className="form-group mb-3">
              <label className="form-label font-bold text-xs">
                Deskripsi & Visi Organisasi <span className="text-red-500">*</span>
              </label>
              <textarea
                id="newPartnerDesc"
                className={`form-textarea ${errors.newPartnerDesc ? 'is-invalid' : ''}`}
                rows={3}
                placeholder="Jelaskan visi, misi, dan latar belakang pengalaman organisasi Anda..."
                value={desc}
                onChange={(e) => {
                  setDesc(e.target.value);
                  if (errors.newPartnerDesc) setErrors((prev) => ({ ...prev, newPartnerDesc: undefined }));
                }}
              />
              <div
                className={`field-error-msg ${errors.newPartnerDesc ? 'visible' : ''}`}
                id="err-newPartnerDesc"
              >
                {errors.newPartnerDesc || 'Deskripsi wajib diisi minimal 10 karakter.'}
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
                  id="newPartnerNpwp"
                  className={`form-input ${errors.newPartnerNpwp ? 'is-invalid' : ''}`}
                  placeholder="Contoh: 02.891.432.1-511.000"
                  value={npwp}
                  onChange={(e) => {
                    setNpwp(e.target.value);
                    if (errors.newPartnerNpwp) setErrors((prev) => ({ ...prev, newPartnerNpwp: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.newPartnerNpwp ? 'visible' : ''}`}
                  id="err-newPartnerNpwp"
                >
                  {errors.newPartnerNpwp || 'NPWP wajib diisi valid.'}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label font-bold text-xs">
                  SK Kemenkumham / Legalitas NIB <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="newPartnerKemenkumham"
                  className={`form-input ${errors.newPartnerKemenkumham ? 'is-invalid' : ''}`}
                  placeholder="Contoh: AHU-0014298.AH.01.04.Tahun 2020"
                  value={kemenkumham}
                  onChange={(e) => {
                    setKemenkumham(e.target.value);
                    if (errors.newPartnerKemenkumham) setErrors((prev) => ({ ...prev, newPartnerKemenkumham: undefined }));
                  }}
                />
                <div
                  className={`field-error-msg ${errors.newPartnerKemenkumham ? 'visible' : ''}`}
                  id="err-newPartnerKemenkumham"
                >
                  {errors.newPartnerKemenkumham || 'Nomor SK Kemenkumham/NIB wajib diisi.'}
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
                    id="newPartnerOwnerName"
                    className={`form-input ${errors.newPartnerOwnerName ? 'is-invalid' : ''}`}
                    placeholder="Nama perwakilan"
                    value={ownerName}
                    onChange={(e) => {
                      setOwnerName(e.target.value);
                      if (errors.newPartnerOwnerName) setErrors((prev) => ({ ...prev, newPartnerOwnerName: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.newPartnerOwnerName ? 'visible' : ''}`}
                    id="err-newPartnerOwnerName"
                  >
                    {errors.newPartnerOwnerName || 'Nama perwakilan wajib diisi.'}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label font-bold text-xs">
                    Email Resmi Perwakilan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    id="newPartnerOwnerEmail"
                    className={`form-input ${errors.newPartnerOwnerEmail ? 'is-invalid' : ''}`}
                    placeholder="email@organisasi.org"
                    value={ownerEmail}
                    onChange={(e) => {
                      setOwnerEmail(e.target.value);
                      if (errors.newPartnerOwnerEmail) setErrors((prev) => ({ ...prev, newPartnerOwnerEmail: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.newPartnerOwnerEmail ? 'visible' : ''}`}
                    id="err-newPartnerOwnerEmail"
                  >
                    {errors.newPartnerOwnerEmail || 'Format email tidak valid.'}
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
                    id="newPartnerContactPhone"
                    className={`form-input ${errors.newPartnerContactPhone ? 'is-invalid' : ''}`}
                    placeholder="+62 812-xxxx-xxxx"
                    value={contactPhone}
                    onChange={(e) => {
                      setContactPhone(e.target.value);
                      if (errors.newPartnerContactPhone) setErrors((prev) => ({ ...prev, newPartnerContactPhone: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.newPartnerContactPhone ? 'visible' : ''}`}
                    id="err-newPartnerContactPhone"
                  >
                    {errors.newPartnerContactPhone || 'Nomor kontak wajib diisi.'}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label font-bold text-xs">
                    Lama Pengalaman (Tahun) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="newPartnerExperienceYears"
                    className={`form-input ${errors.newPartnerExperienceYears ? 'is-invalid' : ''}`}
                    min={0}
                    value={experienceYears}
                    onChange={(e) => {
                      setExperienceYears(e.target.value);
                      if (errors.newPartnerExperienceYears) setErrors((prev) => ({ ...prev, newPartnerExperienceYears: undefined }));
                    }}
                  />
                  <div
                    className={`field-error-msg ${errors.newPartnerExperienceYears ? 'visible' : ''}`}
                    id="err-newPartnerExperienceYears"
                  >
                    {errors.newPartnerExperienceYears || 'Tahun pengalaman wajib diisi.'}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label font-bold text-xs">URL Logo Organisasi (Opsional)</label>
              <input
                type="url"
                id="newPartnerLogo"
                className="form-input"
                placeholder="https://... (opsional)"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              Batal
            </button>
            <button type="submit" className="btn btn-green" id="btnSubmitNewPartner">
              <i className="fa-solid fa-check"></i> Simpan Profil Organisasi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
