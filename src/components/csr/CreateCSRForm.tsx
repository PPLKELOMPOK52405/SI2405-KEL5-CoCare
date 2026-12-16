'use client';

/**
 * PBI-03 — CreateCSRForm (Create + Edit)
 *
 * Mode dideteksi dari URL search param:
 *   /profile-csr          → mode "create" (POST ke API)
 *   /profile-csr?mode=edit → mode "edit"   (PUT ke API, pre-fill data)
 *
 * Styling 100% CSS Variables Co-Care Design System.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DeleteCSRConfirmDialog from './DeleteCSRConfirmDialog';
import type { CSRProfile } from './CSRProfileCard';
import { validateCsrProfile } from '../../../shared/csrProfileValidation.js';
import { CSR_SDG_OPTIONS } from '../../../shared/csrSdgs.js';

// ─── Types ─────────────────────────────────────────────────────────────────
type FormData = {
  fokusCsr: string;
  pilarSdgs: string;
  rentangAnggaran: string;
  wilayahPrioritas: string;
};

type SubmitStatus = 'idle' | 'loading' | 'success' | 'error';
type PageMode     = 'create' | 'edit';

// ─── 17 Sasaran SDGs Lengkap & Rekomendasi Autofill ────────────────────────
export const ALL_17_SDG_OPTIONS = [
  {
    value: '',
    label: '-- Pilih Target SDGs Utama --',
    shortName: 'Pilih Target SDGs',
    desc: 'Pilih salah satu sasaran SDGs untuk melihat deskripsi dan opsi autofill.',
    color: '#94A3B8',
    category: 'Semua',
    fokusSample: '',
    anggaranSample: '',
    wilayahSample: '',
  },
  {
    value: '1',
    label: 'SDG 1 — Tanpa Kemiskinan',
    shortName: 'Tanpa Kemiskinan',
    desc: 'Pengentasan segala bentuk kemiskinan dan perlindungan sosial bagi kelompok rentan.',
    color: '#E5243B',
    category: 'Sosial',
    fokusSample: 'Pemberdayaan Ekonomi Keluarga Rentan & Bantuan Modal Usaha Mikro',
    anggaranSample: 'Rp 50 jt - Rp 250 jt',
    wilayahSample: 'Gunungkidul, DI Yogyakarta',
  },
  {
    value: '2',
    label: 'SDG 2 — Tanpa Kelaparan',
    shortName: 'Tanpa Kelaparan',
    desc: 'Menghilangkan kelaparan, ketahanan pangan keluarga, dan perbaikan gizi komunitas.',
    color: '#DDA63A',
    category: 'Sosial',
    fokusSample: 'Ketahanan Pangan Komunitas, Pertanian Organik & Nutrisi Anak Balita',
    anggaranSample: 'Rp 75 jt - Rp 300 jt',
    wilayahSample: 'Timor Tengah Selatan, NTT',
  },
  {
    value: '3',
    label: 'SDG 3 — Kehidupan Sehat & Sejahtera',
    shortName: 'Kesehatan & Kesejahteraan',
    desc: 'Menjamin kehidupan sehat, layanan sanitasi dasar, dan kesejahteraan lintas generasi.',
    color: '#4C9F38',
    category: 'Sosial',
    fokusSample: 'Pencegahan Stunting, Layanan Posyandu Mandiri & Sanitasi Lingkungan Sehat',
    anggaranSample: 'Rp 100 jt - Rp 400 jt',
    wilayahSample: 'Sukabumi, Jawa Barat',
  },
  {
    value: '4',
    label: 'SDG 4 — Pendidikan Bermutu',
    shortName: 'Pendidikan Berkualitas',
    desc: 'Menjamin pendidikan inklusif, literasi digital siswa, dan pelatihan keterampilan pemuda.',
    color: '#C5192D',
    category: 'Sosial',
    fokusSample: 'Pelatihan Literasi Digital Pelajar & Beasiswa Keterampilan Vokasi',
    anggaranSample: 'Rp 50 jt - Rp 200 jt',
    wilayahSample: 'Banyumas, Jawa Tengah',
  },
  {
    value: '5',
    label: 'SDG 5 — Kesetaraan Gender',
    shortName: 'Kesetaraan Gender',
    desc: 'Mencapai kesetaraan gender, kepemimpinan perempuan, dan kemandirian usaha mikro ibu.',
    color: '#FF3A21',
    category: 'Sosial',
    fokusSample: 'Pemberdayaan Kelompok Usaha Perempuan & Sentra Kriya Rumah Tangga',
    anggaranSample: 'Rp 40 jt - Rp 150 jt',
    wilayahSample: 'Sleman, DI Yogyakarta',
  },
  {
    value: '6',
    label: 'SDG 6 — Air Bersih & Sanitasi Layak',
    shortName: 'Air Bersih & Sanitasi',
    desc: 'Menjamin ketersediaan, pipanisasi air bersih, dan fasilitas sanitasi warga pedesaan.',
    color: '#26BDE2',
    category: 'Lingkungan',
    fokusSample: 'Pipanisasi Air Bersih Desa Kekeringan & Sumur Resapan Komunal',
    anggaranSample: 'Rp 100 jt - Rp 500 jt',
    wilayahSample: 'Gunungkidul, DI Yogyakarta',
  },
  {
    value: '7',
    label: 'SDG 7 — Energi Bersih & Terjangkau',
    shortName: 'Energi Bersih Terbarukan',
    desc: 'Penyediaan energi terbarukan, solar cell desa, dan teknologi tepat guna ramah lingkungan.',
    color: '#FCC30B',
    category: 'Lingkungan',
    fokusSample: 'Elektrifikasi Pembangkit Surya Nelayan & Lampu Tenaga Surya Komunal',
    anggaranSample: 'Rp 150 jt - Rp 600 jt',
    wilayahSample: 'Enrekang, Sulawesi Selatan',
  },
  {
    value: '8',
    label: 'SDG 8 — Pekerjaan Layak & Pertumbuhan Ekonomi',
    shortName: 'Pekerjaan Layak & UMKM',
    desc: 'Mendorong penciptaan lapangan kerja produktif, inkubasi wirausaha, dan digitalisasi UMKM.',
    color: '#A21942',
    category: 'Ekonomi',
    fokusSample: 'Inkubasi Wirausaha Hijau & Digitalisasi Produk Kerajinan Lokal',
    anggaranSample: 'Rp 80 jt - Rp 350 jt',
    wilayahSample: 'Malang, Jawa Timur',
  },
  {
    value: '9',
    label: 'SDG 9 — Industri, Inovasi & Infrastruktur',
    shortName: 'Inovasi & Infrastruktur',
    desc: 'Pembangunan infrastruktur ramah lingkungan, sentra produksi tani, dan inovasi desa.',
    color: '#FD6925',
    category: 'Ekonomi',
    fokusSample: 'Pengembangan Sentra Pengolahan Komoditas Tani Berkelanjutan',
    anggaranSample: 'Rp 200 jt - Rp 800 jt',
    wilayahSample: 'Garut, Jawa Barat',
  },
  {
    value: '10',
    label: 'SDG 10 — Berkurangnya Kesenjangan',
    shortName: 'Kurangi Kesenjangan',
    desc: 'Mengurangi kesenjangan sosial, akses inklusif disabilitas, dan pembinaan daerah 3T.',
    color: '#DD1367',
    category: 'Sosial',
    fokusSample: 'Sentra Pelatihan Kerja Inklusif Disabilitas & Aksesibilitas Publik',
    anggaranSample: 'Rp 60 jt - Rp 250 jt',
    wilayahSample: 'Solo, Jawa Tengah',
  },
  {
    value: '11',
    label: 'SDG 11 — Kota & Pemukiman Berkelanjutan',
    shortName: 'Kota & Komunitas Berkelanjutan',
    desc: 'Mewujudkan lingkungan pemukiman tangguh bencana, ruang terbuka hijau, dan bank sampah.',
    color: '#FD9D24',
    category: 'Lingkungan',
    fokusSample: 'Revitalisasi Ruang Terbuka Hijau Kampung & Pengelolaan Bank Sampah Warga',
    anggaranSample: 'Rp 100 jt - Rp 400 jt',
    wilayahSample: 'Semarang, Jawa Tengah',
  },
  {
    value: '12',
    label: 'SDG 12 — Konsumsi & Produksi Bertanggung Jawab',
    shortName: 'Konsumsi & Sirkularitas',
    desc: 'Penerapan ekonomi sirkular, pengelolaan daur ulang limbah industri, dan pengurangan sampah plastik.',
    color: '#BF8B2E',
    category: 'Lingkungan',
    fokusSample: 'Inisiatif Sirkular Daur Ulang Sampah Plastik & Kompos Organik Terpadu',
    anggaranSample: 'Rp 70 jt - Rp 300 jt',
    wilayahSample: 'Denpasar, Bali',
  },
  {
    value: '13',
    label: 'SDG 13 — Penanganan Perubahan Iklim',
    shortName: 'Aksi Perubahan Iklim',
    desc: 'Aksi adaptasi dan mitigasi iklim, penanaman pohon pelindung, dan edukasi karbon netral.',
    color: '#3F7E44',
    category: 'Lingkungan',
    fokusSample: 'Restorasi Mangrove Pesisir & Pengurangan Emisi Berbasis Komunitas',
    anggaranSample: 'Rp 150 jt - Rp 750 jt',
    wilayahSample: 'Demak, Jawa Tengah',
  },
  {
    value: '14',
    label: 'SDG 14 — Ekosistem Lautan',
    shortName: 'Ekosistem Laut & Pesisir',
    desc: 'Pelestarian terumbu karang, konservasi pesisir pantai, dan perlindungan keanekaragaman hayati laut.',
    color: '#0A97D9',
    category: 'Lingkungan',
    fokusSample: 'Transplantasi Terumbu Karang & Kawasan Konservasi Laut Nelayan Tradisional',
    anggaranSample: 'Rp 120 jt - Rp 500 jt',
    wilayahSample: 'Kepulauan Seribu, DKI Jakarta',
  },
  {
    value: '15',
    label: 'SDG 15 — Ekosistem Daratan',
    shortName: 'Ekosistem Daratan & Hutan',
    desc: 'Rehabilitasi hutan kritis, konservasi flora fauna endemik, dan pencegahan erosi tanah.',
    color: '#56C02B',
    category: 'Lingkungan',
    fokusSample: 'Rehabilitasi DAS Hulu Sungai & Agroforestri Bersama Petani Hutan',
    anggaranSample: 'Rp 100 jt - Rp 450 jt',
    wilayahSample: 'Bogor, Jawa Barat',
  },
  {
    value: '16',
    label: 'SDG 16 — Perdamaian, Keadilan & Kelembagaan',
    shortName: 'Perdamaian & Keadilan',
    desc: 'Pemberdayaan lembaga adat/komunitas, literasi hukum masyarakat, dan transparansi publik.',
    color: '#00689D',
    category: 'Sosial',
    fokusSample: 'Pemberdayaan Kelembagaan Adat Desa & Advokasi Hak Lingkungan',
    anggaranSample: 'Rp 50 jt - Rp 200 jt',
    wilayahSample: 'Lombok Utara, NTB',
  },
  {
    value: '17',
    label: 'SDG 17 — Kemitraan untuk Mencapai Tujuan',
    shortName: 'Kemitraan Multipihak',
    desc: 'Penguatan kolaborasi multi-pihak antara swasta, pemerintah daerah, kampus, dan lembaga swadaya.',
    color: '#19486A',
    category: 'Ekonomi',
    fokusSample: 'Konsorsium Multi-Pihak untuk Pemberdayaan Kawasan Pedesaan Terpadu',
    anggaranSample: 'Rp 100 jt - Rp 500 jt',
    wilayahSample: 'Yogyakarta, DI Yogyakarta',
  },
];

const SDG_OPTIONS = ALL_17_SDG_OPTIONS;

const EMPTY_FORM: FormData = {
  fokusCsr: '', pilarSdgs: '', rentangAnggaran: '', wilayahPrioritas: '',
};

// ─── Shared styles ─────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  backgroundColor: 'var(--bg-surface)',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--border-color)',
  borderRadius: 'var(--radius-md)',
  padding: '0.85rem 1rem',
  fontSize: '0.92rem',
  color: 'var(--text-primary)',
  outline: 'none',
  transition: 'border-color 0.18s, box-shadow 0.18s, background-color 0.18s',
  fontFamily: 'var(--font-main)',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 600,
  color: 'var(--text-primary)',
  marginBottom: '0.45rem',
  letterSpacing: '-0.01em',
};

const requiredMark = (
  <span style={{ color: 'var(--accent-red)', marginLeft: '0.2rem' }}>*</span>
);

// ─── Komponen utama ────────────────────────────────────────────────────────
export default function CreateCSRForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const mode: PageMode = searchParams.get('mode') === 'edit' ? 'edit' : 'create';

  const [formData,     setFormData]     = useState<FormData>(EMPTY_FORM);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataLoadError, setDataLoadError] = useState('');
  const [profileForDelete, setProfileForDelete] = useState<CSRProfile | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  // ── Sinkronkan mode URL dengan profil yang tersimpan ───────────────────
  const loadProfile = useCallback(async () => {
    setIsLoadingData(true);
    setDataLoadError('');
    let isRedirecting = false;

    try {
      const res = await fetch('/api/csr-profile', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message ?? 'Gagal memuat data profil.');
      }

      if (json.data) {
        if (mode === 'create') {
          isRedirecting = true;
          router.replace('/profile-csr?mode=edit');
          return;
        }

        setFormData({
          fokusCsr: json.data.fokusCsr ?? json.data.fokusCSR ?? '',
          pilarSdgs: json.data.pilarSdgs ?? json.data.temaSDGs ?? '',
          rentangAnggaran: json.data.rentangAnggaran ?? '',
          wilayahPrioritas: json.data.wilayahPrioritas ?? '',
        });
        setProfileForDelete(json.data);
        return;
      }

      setProfileForDelete(null);
      setFormData(EMPTY_FORM);
      if (mode === 'edit') {
        isRedirecting = true;
        router.replace('/profile-csr');
      }
    } catch (error) {
      setDataLoadError(error instanceof Error
        ? error.message
        : 'Gagal memuat data profil. Silakan kembali dan coba lagi.');
    } finally {
      if (!isRedirecting) setIsLoadingData(false);
    }
  }, [mode, router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Autofill cerdas saat memilih Pilar SDGs
    if (name === 'pilarSdgs') {
      const selectedOption = ALL_17_SDG_OPTIONS.find((opt) => opt.value === value);
      if (selectedOption && value !== '') {
        setFormData((prev) => ({
          ...prev,
          pilarSdgs: value,
          // Autofill jika field masih kosong atau saat pengguna berpindah pilihan SDGs
          fokusCsr: prev.fokusCsr && prev.fokusCsr !== prevSDGFokus ? prev.fokusCsr : selectedOption.fokusSample,
          rentangAnggaran: prev.rentangAnggaran && prev.rentangAnggaran !== prevSDGAnggaran ? prev.rentangAnggaran : selectedOption.anggaranSample,
          wilayahPrioritas: prev.wilayahPrioritas && prev.wilayahPrioritas !== prevSDGWilayah ? prev.wilayahPrioritas : selectedOption.wilayahSample,
        }));
        setPrevSDGFokus(selectedOption.fokusSample);
        setPrevSDGAnggaran(selectedOption.anggaranSample);
        setPrevSDGWilayah(selectedOption.wilayahSample);
      } else {
        setFormData((prev) => ({ ...prev, pilarSdgs: value }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    if (submitStatus !== 'idle') {
      setSubmitStatus('idle');
      setStatusMessage('');
    }
  };

  const [prevSDGFokus, setPrevSDGFokus] = useState('');
  const [prevSDGAnggaran, setPrevSDGAnggaran] = useState('');
  const [prevSDGWilayah, setPrevSDGWilayah] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateCsrProfile(formData);
    if (!validation.valid) {
      setSubmitStatus('error');
      setStatusMessage(validation.errors.join(' '));
      return;
    }

    setSubmitStatus('loading');
    setStatusMessage('');

    const method   = mode === 'edit' ? 'PUT' : 'POST';
    const endpoint = '/api/csr-profile';

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        const successMsg = mode === 'edit'
          ? (result.message ?? 'Profil CSR berhasil diperbarui.')
          : (result.message ?? 'Profil CSR berhasil disimpan.');

        setSubmitStatus('success');
        setStatusMessage(successMsg);
        setTimeout(() => router.push('/dashboard'), 1600);
      } else {
        // Tangani 409 (profil sudah ada di mode create) → redirect ke edit
        if (response.status === 409 && mode === 'create') {
          setSubmitStatus('error');
          setStatusMessage('Profil CSR sudah ada. Halaman akan beralih ke mode Edit...');
          setTimeout(() => router.push('/profile-csr?mode=edit'), 1800);
          return;
        }
        setSubmitStatus('error');
        setStatusMessage(result.message ?? 'Gagal menyimpan. Coba lagi.');
      }
    } catch {
      setSubmitStatus('error');
      setStatusMessage('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    }
  };

  // ── Derived ──────────────────────────────────────────────────────────────
  const getFocusStyle = (field: string): React.CSSProperties =>
    focusedField === field
    ? { borderColor: 'var(--color-primary-green)', boxShadow: 'var(--shadow-card)', backgroundColor: 'var(--bg-card)' }
      : {};

  const isSubmitting = submitStatus === 'loading';
  const isDisabled   = isSubmitting || submitStatus === 'success' || isLoadingData;

  const headerTitle = mode === 'edit' ? 'Edit Prioritas CSR' : 'Prioritas CSR Perusahaan';
  const headerKicker = mode === 'edit' ? 'Perbarui Profil CSR' : 'Pengaturan Profil CSR';
  const submitLabel = isSubmitting
    ? (mode === 'edit' ? 'Memperbarui...' : 'Menyimpan...')
    : submitStatus === 'success'
    ? 'Tersimpan — Kembali ke Dashboard...'
    : (mode === 'edit' ? 'Perbarui Profil CSR' : 'Simpan Preferensi CSR');

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{
      backgroundColor: 'var(--bg-primary)',
      minHeight: '100vh',
      padding: '3.5rem 1.5rem',
      fontFamily: 'var(--font-main)',
    }}>
      <div style={{
        maxWidth: '720px',
        margin: '0 auto',
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-xl)',
        padding: 'clamp(1.4rem, 3.5vw, 2.75rem)',
        boxShadow: 'var(--shadow-subtle)',
        border: '1px solid var(--border-color)',
      }}>

        <div className="app-hero csr-hero-band">
          {/* ── Mode badge ── */}
          {mode === 'edit' && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              backgroundColor: 'var(--color-soft-green)',
              color: 'var(--color-deep-green)',
              border: '1px solid var(--color-primary-green)',
              borderRadius: 'var(--radius-pill)',
              padding: '0.3rem 0.8rem',
              fontSize: '0.75rem', fontWeight: 700,
            }}>
              <i className="fa-solid fa-pen-to-square" style={{ fontSize: '0.68rem' }} />
              Mode Edit
            </div>
          )}

          {/* ── Header form ── */}
          <div style={{ width: '100%' }}>
            <span style={{
              display: 'block', fontSize: '0.75rem', fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.06em',
              color: '#cfe0c7', marginBottom: '0.5rem',
            }}>
              {headerKicker}
            </span>
            <h2 style={{
              margin: 0,
              fontSize: 'clamp(1.4rem, 2.4vw, 1.8rem)',
              fontWeight: 700, letterSpacing: '-0.03em',
              color: '#fbf7ee',
            }}>
              {headerTitle}
            </h2>
            <p style={{ marginTop: '0.5rem', fontSize: '0.88rem', color: 'rgba(246, 241, 230, 0.78)', lineHeight: 1.6 }}>
              {mode === 'edit'
                ? 'Perbarui fokus dan preferensi CSR. Perubahan akan langsung diterapkan ke rekomendasi program.'
                : 'Tentukan fokus dan preferensi CSR agar platform menampilkan program yang paling relevan.'}
            </p>
          </div>
        </div>

        {/* ── Loading skeleton saat pre-fill data ── */}
        {isLoadingData ? (
          <div>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ marginBottom: '1.5rem' }}>
                <div style={skeletonBar('30%', '0.75rem', '0.45rem')} />
                <div style={skeletonBar('100%', '2.85rem')} />
              </div>
            ))}
          </div>
        ) : dataLoadError ? (
          <div role="alert" data-testid="error-message" style={{
            padding: '1rem',
            border: '1px solid var(--accent-red)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--accent-red)',
            backgroundColor: 'var(--bg-surface)',
          }}>
            <p style={{ margin: '0 0 0.85rem' }}>{dataLoadError}</p>
            <button type="button" className="btn btn-secondary" onClick={loadProfile}>
              Coba Lagi
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>

            {/* Fokus CSR */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label htmlFor="fokus-csr" style={labelStyle}>
                Fokus CSR {requiredMark}
              </label>
              <input
                id="fokus-csr" data-testid="input-fokus-csr" type="text" name="fokusCsr"
                value={formData.fokusCsr}
                placeholder="Contoh: Pemberdayaan UMKM, Lingkungan, Pendidikan..."
                onChange={handleChange}
                onFocus={() => setFocusedField('fokusCsr')}
                onBlur={() => setFocusedField(null)}
                required disabled={isDisabled} maxLength={200}
                style={{ ...inputStyle, ...getFocusStyle('fokusCsr') }}
              />
            </div>

            {/* Pilar SDGs */}
            <div style={{ marginBottom: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <label htmlFor="pilar-sdgs" style={{ ...labelStyle, marginBottom: 0 }}>
                  Pilar SDGs Utama {requiredMark}
                </label>
                <span style={{ fontSize: '0.72rem', color: 'var(--color-primary-green)', fontWeight: 600 }}>
                  <i className="fa-solid fa-wand-magic-sparkles mr-1"></i> Auto-fill Cerdas Aktif
                </span>
              </div>

              {/* Native select untuk kompatibilitas testcase & form submission */}
              <select
                id="pilar-sdgs" data-testid="select-pilar-sdgs" name="pilarSdgs"
                value={formData.pilarSdgs}
                onChange={handleChange}
                onFocus={() => setFocusedField('pilarSdgs')}
                onBlur={() => setFocusedField(null)}
                required disabled={isDisabled}
                style={{
                  ...inputStyle,
                  ...getFocusStyle('pilarSdgs'),
                  appearance: 'auto',
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  fontWeight: formData.pilarSdgs ? 600 : 400,
                  color: formData.pilarSdgs ? 'var(--color-deep-green)' : 'var(--text-secondary)',
                  backgroundColor: formData.pilarSdgs ? '#F8FAF7' : 'var(--bg-surface)',
                  marginBottom: '0.75rem',
                }}
              >
                <option value="">-- Pilih Target SDGs Utama --</option>
                {CSR_SDG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              {/* Kartu Visual / Grid Interaktif 17 SDGs yang Rapi, Bersih & Nyaman Dilihat */}
              <div style={{ marginTop: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted-gray)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Atau Klik Kartu Sasaran SDGs:
                  </span>
                  {formData.pilarSdgs && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--color-deep-green)', fontWeight: 700 }}>
                      Terpilih: SDG {formData.pilarSdgs}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
                    gap: '0.5rem',
                    maxHeight: '230px',
                    overflowY: 'auto',
                    padding: '0.65rem',
                    background: 'var(--color-pale-green)',
                    border: '1px solid var(--color-border-neutral)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  {ALL_17_SDG_OPTIONS.filter((s) => s.value !== '').map((s) => {
                    const isSelected = formData.pilarSdgs === s.value;
                    return (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => {
                          if (isDisabled) return;
                          handleChange({
                            target: { name: 'pilarSdgs', value: s.value },
                          } as React.ChangeEvent<HTMLSelectElement>);
                        }}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          textAlign: 'left',
                          padding: '0.6rem 0.7rem',
                          borderRadius: '8px',
                          border: isSelected
                            ? '1.5px solid var(--color-primary-green)'
                            : '1px solid var(--color-border-neutral)',
                          background: isSelected ? 'var(--color-soft-green)' : '#FFFFFF',
                          boxShadow: isSelected
                            ? '0 2px 8px rgba(83, 111, 80, 0.18)'
                            : '0 1px 2px rgba(0,0,0,0.02)',
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                          transition: 'all 0.15s ease',
                          minHeight: '70px',
                        }}
                        title={`${s.label}: ${s.desc}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '4px' }}>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              color: isSelected ? 'var(--color-deep-green)' : 'var(--color-muted-gray)',
                              background: isSelected ? '#FFFFFF' : 'var(--color-pale-green)',
                              border: `1px solid ${isSelected ? 'var(--color-primary-green)' : 'var(--color-border-neutral)'}`,
                              padding: '0.12rem 0.45rem',
                              borderRadius: '4px',
                              letterSpacing: '0.02em',
                            }}
                          >
                            SDG {s.value}
                          </span>
                          {isSelected && (
                            <i className="fa-solid fa-circle-check" style={{ color: 'var(--color-primary-green)', fontSize: '0.85rem' }}></i>
                          )}
                        </div>
                        <span style={{ fontSize: '0.74rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--color-deep-green)' : 'var(--color-charcoal)', lineHeight: 1.3 }}>
                          {s.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Box deskripsi singkat SDG yang dipilih & status autofill */}
              {formData.pilarSdgs && (
                <div
                  style={{
                    marginTop: '0.85rem',
                    padding: '0.85rem 1.1rem',
                    background: 'var(--color-pale-green)',
                    border: '1px solid var(--color-soft-green)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: 'var(--color-primary-green)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '0.85rem',
                      fontWeight: 800,
                      marginTop: '2px',
                    }}
                  >
                    {formData.pilarSdgs}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--color-deep-green)' }}>
                        {ALL_17_SDG_OPTIONS.find((s) => s.value === formData.pilarSdgs)?.label}
                      </strong>
                      <span style={{ fontSize: '0.68rem', background: 'var(--color-soft-green)', color: 'var(--color-deep-green)', border: '1px solid var(--color-primary-green)', padding: '0.12rem 0.45rem', borderRadius: '4px', fontWeight: 700 }}>
                        <i className="fa-solid fa-check mr-1"></i> Rekomendasi Terisi Otomatis
                      </span>
                    </div>
                    <p style={{ margin: '0.3rem 0 0', fontSize: '0.78rem', color: 'var(--color-charcoal)', lineHeight: 1.5 }}>
                      {ALL_17_SDG_OPTIONS.find((s) => s.value === formData.pilarSdgs)?.desc}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Grid 2-kolom: Anggaran + Wilayah */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr',
              gap: '1.5rem', marginBottom: '2.25rem',
            }}>
              <div>
                <label htmlFor="rentang-anggaran" style={labelStyle}>
                  Rentang Anggaran {requiredMark}
                </label>
                <input
                  id="rentang-anggaran" data-testid="input-rentang-anggaran" type="text" name="rentangAnggaran"
                  value={formData.rentangAnggaran}
                  placeholder="Contoh: Rp 10 jt – Rp 100 jt"
                  onChange={handleChange}
                  onFocus={() => setFocusedField('rentangAnggaran')}
                  onBlur={() => setFocusedField(null)}
                  required disabled={isDisabled} maxLength={100}
                  style={{ ...inputStyle, ...getFocusStyle('rentangAnggaran') }}
                />
              </div>
              <div>
                <label htmlFor="wilayah-prioritas" style={labelStyle}>
                  Wilayah Prioritas {requiredMark}
                </label>
                <input
                  id="wilayah-prioritas" data-testid="input-wilayah-prioritas" type="text" name="wilayahPrioritas"
                  value={formData.wilayahPrioritas}
                  placeholder="Contoh: Demak, Jawa Tengah"
                  onChange={handleChange}
                  onFocus={() => setFocusedField('wilayahPrioritas')}
                  onBlur={() => setFocusedField(null)}
                  required disabled={isDisabled} maxLength={150}
                  style={{ ...inputStyle, ...getFocusStyle('wilayahPrioritas') }}
                />
              </div>
            </div>

            {/* Status feedback */}
            {submitStatus !== 'idle' && (
              <div
                role="alert" aria-live="polite"
                data-testid={submitStatus === 'success' ? 'success-message' : submitStatus === 'error' ? 'error-message' : undefined}
                style={{
                  marginBottom: '1.5rem',
                  padding: '0.85rem 1.1rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.86rem', fontWeight: 500, lineHeight: 1.5,
                  ...(submitStatus === 'success'
                    ? { backgroundColor: 'var(--color-soft-green)', color: 'var(--color-deep-green)', border: '1px solid var(--color-primary-green)' }
                    : submitStatus === 'error'
                    ? { backgroundColor: 'var(--bg-surface)', color: 'var(--accent-red)', border: '1px solid var(--accent-red)' }
                    : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
                  ),
                }}
              >
                {isSubmitting
                  ? (mode === 'edit' ? 'Memperbarui profil CSR...' : 'Menyimpan preferensi CSR...')
                  : statusMessage}
              </div>
            )}

            {/* Tombol aksi */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                type="button"
                id="btn-batal-csr"
                data-testid="btn-batal-csr"
                className="btn btn-secondary"
                onClick={() => router.push('/dashboard')}
                disabled={isDisabled}
                style={{ padding: '0.85rem 1.4rem' }}
              >
                Batal
              </button>

              {/* Hanya tampilkan tombol Hapus di mode edit */}
              {mode === 'edit' && (
                <button
                  type="button"
                  id="btn-hapus-csr"
                  data-testid="btn-hapus-csr"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    setSubmitStatus('idle');
                    setStatusMessage('');
                    setShowDelete(true);
                  }}
                  disabled={isDisabled || !profileForDelete}
                  style={{ padding: '0.85rem 1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  title="Hapus profil prioritas CSR"
                >
                  <i className="fa-solid fa-trash-can" />
                  Hapus Prioritas CSR
                </button>
              )}

              <button
                type="submit"
                id="btn-simpan-csr"
                data-testid="btn-simpan-csr"
                className="btn btn-primary"
                disabled={isDisabled}
                style={{
                  flex: 1, justifyContent: 'center',
                  padding: '0.85rem 1.4rem',
                  opacity: isDisabled ? 0.7 : 1,
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  transition: 'opacity 0.18s',
                }}
              >
                {submitLabel}
              </button>
            </div>

          </form>
        )}
      </div>

      {showDelete && profileForDelete && (
        <DeleteCSRConfirmDialog
          profile={profileForDelete}
          onCancel={() => setShowDelete(false)}
          onDeleted={() => router.push('/dashboard')}
        />
      )}

      {/* Responsive: stack grid 2-col ke 1-col di mobile */}
      <style>{`
        @media (max-width: 540px) {
          div[style*="gridTemplateColumns: '1fr 1fr'"] {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function skeletonBar(width: string, height = '1rem', marginBottom = '0'): React.CSSProperties {
  return {
    width, height, marginBottom,
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-secondary)',
    animation: 'pulse 1.5s ease-in-out infinite',
  };
}
