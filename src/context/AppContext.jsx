'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';

const API_BASE = '/api';

export const VIEW_TO_PATH = {
  landing: '/',
  explore: '/explore',
  mitra: '/mitra',
  saved: '/saved',
  'dash-company': '/dashboard',
  workspace: '/workspace',
  'dash-admin': '/admin',
  login: '/login',
  'login-admin': '/admin/login',
  register: '/register',
  'profile-csr': '/profile-csr', // PBI-03
  'partner-profile': '/partner-profile', // PBI-04
  reports: '/reports', // PBI-23
};

export const PATH_TO_VIEW = {
  '/': 'landing',
  '/explore': 'explore',
  '/mitra': 'mitra',
  '/saved': 'saved',
  '/dashboard': 'dash-company',
  '/workspace': 'workspace',
  '/admin': 'dash-admin',
  '/login': 'login',
  '/admin/login': 'login-admin',
  '/register': 'register',
  '/profile-csr': 'profile-csr', // PBI-03
  '/partner-profile': 'partner-profile', // PBI-04
  '/reports': 'reports', // PBI-23
};

// Aturan keamanan akses halaman berdasarkan Role akun yang sedang login
export const VIEW_ACCESS_RULES = {
  landing: null, // publik
  explore: null, // publik
  mitra: null, // publik
  login: null, // publik
  'login-admin': null, // publik
  register: null, // publik
  saved: ['Perusahaan', 'Admin'], // khusus Perusahaan dan Admin yang sudah login
  'dash-company': ['Perusahaan'], // khusus Perusahaan yang sudah login
  workspace: ['Perusahaan', 'Mitra'], // khusus Perusahaan & Mitra yang sudah login
  'dash-admin': ['Admin'], // khusus Super Admin yang sudah login
  'profile-csr': ['Perusahaan'], // PBI-03: khusus Perusahaan yang sudah login
  'partner-profile': ['Mitra', 'Admin'], // PBI-04 & PBI-01/02: khusus Mitra & Super Admin yang sudah login
  reports: ['Perusahaan', 'Mitra'], // PBI-23: laporan penyalahgunaan milik pengguna
};

export function checkViewPermission(viewName, user) {
  const allowedRoles = VIEW_ACCESS_RULES[viewName];
  if (!allowedRoles) {
    return { allowed: true };
  }

  // Belum login sama sekali (atau sudah logout)
  if (!user || !user.role || user.role === 'Pengunjung') {
    if (viewName === 'dash-admin') {
      return {
        allowed: false,
        redirectView: 'login-admin',
        redirectPath: '/admin/login',
        message: 'Akses ditolak: Silakan login sebagai Super Admin terlebih dahulu.',
      };
    }
    return {
      allowed: false,
      redirectView: 'login',
      redirectPath: '/login',
      message: 'Akses terkunci: Silakan login terlebih dahulu untuk membuka halaman ini.',
    };
  }

  // Sudah login, tapi role tidak sesuai dengan otorisasi halaman
  if (!allowedRoles.includes(user.role)) {
    const roleLabel = allowedRoles.join(' / ');
    let fallbackView = 'landing';
    let fallbackPath = '/';
    if (user.role === 'Admin') {
      fallbackView = 'dash-admin';
      fallbackPath = '/admin';
    } else if (user.role === 'Perusahaan') {
      fallbackView = 'dash-company';
      fallbackPath = '/dashboard';
    } else if (user.role === 'Mitra') {
      fallbackView = 'workspace';
      fallbackPath = '/workspace';
    }

    return {
      allowed: false,
      redirectView: fallbackView,
      redirectPath: fallbackPath,
      message: `Akses ditolak: Halaman ini khusus untuk role ${roleLabel} (Sesi Anda saat ini: ${user.role}).`,
    };
  }

  return { allowed: true };
}

const defaultPrograms = [
  {
    id: 1,
    title: "Restorasi Ekosistem Mangrove & Pesisir Demak",
    partner: "Yayasan Hutan Lestari Indonesia",
    partnerId: 1,
    category: "Lingkungan",
    location: "Demak, Jawa Tengah",
    sdgs: ["SDG 13 - Iklim", "SDG 14 - Ekosistem Laut"],
    beneficiaries: "1.200 KK Nelayan & Petani Tambak",
    beneficiariesCount: 1200,
    budget: 750000000,
    budgetFormatted: "Rp 750.000.000",
    status: "Sedang Berjalan",
    matchScore: 98,
    img: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80",
    desc: "Penanaman 15.000 bibit Rhizophora Mucronata untuk menahan abrasi pantai di pesisir Sayung Demak, dipadukan pelatihan budidaya kepiting bakau ramah lingkungan.",
    background: "Kenaikan permukaan air laut dan abrasi telah menenggelamkan lebih dari 200 hektar lahan produktif nelayan di pesisir Demak, mengancam mata pencaharian ratusan keluarga nelayan.",
    objectives: "Menyelamatkan 15 hektar garis pantai, memulihkan habitat biota laut, dan meningkatkan pendapatan 60 kelompok nelayan lokal melalui tambak silvofishery terpadu.",
    timeline: "Januari 2026 - Desember 2026 (12 Bulan)",
    kpi: "15.000 bibit mangrove tertanam dengan kelangsungan hidup >85%, kenaikan pendapatan kelompok nelayan 30%.",
    proposalFile: "Proposal_Restorasi_Mangrove_Demak_2026.pdf",
    verified: true
  },
  {
    id: 2,
    title: "Akses Air Bersih & Filtrasi Tenaga Surya Desa Kering",
    partner: "Yayasan Tirta Mandiri Nusantara",
    partnerId: 2,
    category: "Air Bersih",
    location: "Gunungkidul, DI Yogyakarta",
    sdgs: ["SDG 6 - Air Bersih & Sanitasi", "SDG 7 - Energi Bersih"],
    beneficiaries: "850 Keluarga di 3 Dusun",
    beneficiariesCount: 850,
    budget: 520000000,
    budgetFormatted: "Rp 520.000.000",
    status: "Membuka Mitra",
    matchScore: 95,
    img: "https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=800&q=80",
    desc: "Instalasi sumur bor dalam kedalaman 90m bertenaga solar cell dan jaringan pipa desentralisasi ke tandon air warga di kawasan karst rawan kekeringan.",
    background: "Warga desa karst terpaksa membeli air tangki seharga Rp 250.000 per minggu saat musim kemarau panjang, membebani lebih dari 40% pengeluaran bulanan mereka.",
    objectives: "Menyediakan debit air bersih 120 liter/menit sepanjang tahun tanpa biaya listrik PLN, dikelola oleh BUMDes berbasis digital flow meter.",
    timeline: "Maret 2026 - Agustus 2026 (6 Bulan)",
    kpi: "3 instalasi sumur bertenaga surya aktif, 850 keluarga terbebas dari krisis air bersih kemarau.",
    proposalFile: "Proposal_Air_Bersih_Gunungkidul_Tirta.pdf",
    verified: true
  },
  {
    id: 3,
    title: "Digitalisasi & Beasiswa Coding Pelajar Pelosok Kalimantan",
    partner: "Yayasan Generasi Maju Digital",
    partnerId: 3,
    category: "Pendidikan",
    location: "Kutai Kartanegara, Kalimantan Timur",
    sdgs: ["SDG 4 - Pendidikan Berkualitas", "SDG 10 - Berkurangnya Kesenjangan"],
    beneficiaries: "450 Siswa SMK & 25 Guru",
    beneficiariesCount: 450,
    budget: 680000000,
    budgetFormatted: "Rp 680.000.000",
    status: "Sedang Berjalan",
    matchScore: 92,
    img: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80",
    desc: "Pengadaan laboratorium komputer solar Starlink, kurikulum digital programming, dan beasiswa sertifikasi industri IT bagi siswa sekolah vokasi pelosok.",
    background: "Kesenjangan talenta digital di daerah penyangga IKN masih sangat lebar karena keterbatasan infrastruktur komputer dan minimnya pelatihan guru kejuruan.",
    objectives: "Mencetak 200 lulusan berkualifikasi junior web/data programmer yang siap diserap industri lokal maupun remote work nasional.",
    timeline: "Februari 2026 - November 2026 (10 Bulan)",
    kpi: "100% siswa lulus sertifikasi kompetensi BNSP, 3 laboratorium komputer mandiri beroperasi.",
    proposalFile: "Proposal_Coding_Pelajar_Kaltim.pdf",
    verified: true
  },
  {
    id: 4,
    title: "Pemberdayaan UMKM Olahan Sampah Plastik Circular Economy",
    partner: "Yayasan Kreasi Daur Hijau",
    partnerId: 4,
    category: "Pemberdayaan UMKM",
    location: "Badung & Gianyar, Bali",
    sdgs: ["SDG 8 - Pekerjaan Layak", "SDG 12 - Konsumsi Bertanggung Jawab"],
    beneficiaries: "80 Pengrajin & Pemulung Wanita",
    beneficiariesCount: 80,
    budget: 430000000,
    budgetFormatted: "Rp 430.000.000",
    status: "Membuka Mitra",
    matchScore: 89,
    img: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80",
    desc: "Pengadaan mesin pres plastik daur ulang dan workshop pembuatan furniture estetik bernilai jual ekspor untuk kelompok ibu rumah tangga pesisir.",
    background: "Sampah plastik kiriman di pantai Bali mencapai puluhan ton per minggu, sementara pemulung lokal hanya menjual mentah dengan harga sangat rendah.",
    objectives: "Mengonversi 15 ton plastik LDPE/HDPE per bulan menjadi 500 unit mebel artistik bernilai tambah tinggi dengan margin keuntungan 45%.",
    timeline: "April 2026 - Oktober 2026 (7 Bulan)",
    kpi: "15 ton plastik terdaur ulang per bulan, pendapatan pengrajin meningkat 2.5 kali lipat dari UMR.",
    proposalFile: "Proposal_Circular_Plastik_Bali.pdf",
    verified: true
  },
  {
    id: 5,
    title: "Desa Mandiri Energi Mikrohidro & Edukasi Agroforestri",
    partner: "Yayasan Sahabat Bumi Nusantara",
    partnerId: 5,
    category: "Energi Terbarukan",
    location: "Enrekang, Sulawesi Selatan",
    sdgs: ["SDG 7 - Energi Bersih", "SDG 15 - Ekosistem Daratan"],
    beneficiaries: "320 KK Petani Kopi",
    beneficiariesCount: 320,
    budget: 890000000,
    budgetFormatted: "Rp 890.000.000",
    status: "Membuka Mitra",
    matchScore: 91,
    img: "https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80",
    desc: "Pembangunan turbin mikrohidro 45 kW memanfaatkan aliran sungai pegunungan untuk mengaliri listrik 2 dusun serta menggerakkan mesin pulper kopi.",
    background: "Desa pegunungan belum teraliri listrik PLN secara stabil, menyebabkan proses pascapanen kopi memakan biaya solar generator yang sangat mahal.",
    objectives: "Swasembada energi bersih 24 jam untuk penerangan dan sentra pengolahan kopi arabika specialty Enrekang.",
    timeline: "Mei 2026 - Januari 2027 (9 Bulan)",
    kpi: "Turbin 45 kW beroperasi stabil, reduksi emisi 180 ton CO2 eq/tahun, efisiensi biaya panen kopi 60%.",
    proposalFile: "Proposal_Mikrohidro_Enrekang.pdf",
    verified: true
  },
  {
    id: 6,
    title: "Pencegahan Stunting Balita & Nutrisi Berbasis Pangan Lokal",
    partner: "Yayasan Sehat Anak Bangsa",
    partnerId: 6,
    category: "Kesehatan",
    location: "Timor Tengah Selatan, NTT",
    sdgs: ["SDG 2 - Tanpa Kelaparan", "SDG 3 - Kehidupan Sehat"],
    beneficiaries: "600 Ibu Hamil & Balita",
    beneficiariesCount: 600,
    budget: 470000000,
    budgetFormatted: "Rp 470.000.000",
    status: "Sedang Berjalan",
    matchScore: 96,
    img: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80",
    desc: "Program pendampingan gizi 1000 Hari Pertama Kehidupan (HPK) memanfaatkan tepung daun kelor, telur ayam petelur desa, dan pos gizi balita terpadu.",
    background: "Prevalensi stunting di wilayah TTS masih berada di atas 30%, akibat sanitasi yang buruk dan pemahaman nutrisi makanan pendamping ASI yang minim.",
    objectives: "Menurunkan angka stunting di 5 desa target hingga di bawah 14% dalam 12 bulan pendampingan intensif bersama bidan desa.",
    timeline: "Januari 2026 - Desember 2026 (12 Bulan)",
    kpi: "95% balita sasaran mengalami kenaikan berat badan standar KMS, zero case stunting baru pada bayi lahir 2026.",
    proposalFile: "Proposal_Gizi_Stunting_NTT.pdf",
    verified: true
  }
];

const defaultPartners = [
  {
    id: 1,
    name: "Yayasan Hutan Lestari Indonesia",
    focus: "Konservasi Hutan & Pesisir",
    location: "Semarang & Demak, Jawa Tengah",
    experienceYears: 8,
    programsCount: 24,
    verifiedBadge: "Gold Verified",
    legalStatus: "Terverifikasi Kemenkumham & NIB Lengkap",
    logo: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80",
    desc: "Organisasi nirlaba yang berfokus pada restorasi bentang alam, rehabilitasi ekosistem mangrove di pesisir utara Jawa, serta pemberdayaan masyarakat tambak ramah lingkungan.",
    npwp: "02.891.432.1-511.000",
    kemenkumham: "AHU-0014298.AH.01.04.Tahun 2018",
    reputationScore: 98
  },
  {
    id: 2,
    name: "Yayasan Tirta Mandiri Nusantara",
    focus: "Air Bersih, Sanitasi & Energi Surya",
    location: "Yogyakarta & Gunungkidul",
    experienceYears: 6,
    programsCount: 18,
    verifiedBadge: "Gold Verified",
    legalStatus: "Terverifikasi Kemenkumham & NIB Lengkap",
    logo: "https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=150&q=80",
    desc: "Pelopor solusi teknologi tepat guna air bersih desa kering berbasis solar pumping system di kawasan karst dan kepulauan terpencil Indonesia.",
    npwp: "31.420.912.4-542.000",
    kemenkumham: "AHU-0038102.AH.01.04.Tahun 2020",
    reputationScore: 96
  },
  {
    id: 3,
    name: "Yayasan Generasi Maju Digital",
    focus: "Literasi Digital & Pendidikan Vokasi",
    location: "Balikpapan & Samarinda, Kaltim",
    experienceYears: 5,
    programsCount: 15,
    verifiedBadge: "Silver Verified",
    legalStatus: "Terverifikasi Kemenkumham",
    logo: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=150&q=80",
    desc: "Mitra pelaksana CSR pendidikan teknologi yang telah menghubungkan 50+ SMK pelosok dengan industri teknologi nasional.",
    npwp: "71.902.113.8-721.000",
    kemenkumham: "AHU-0049201.AH.01.04.Tahun 2021",
    reputationScore: 92
  },
  {
    id: 4,
    name: "Yayasan Kreasi Daur Hijau",
    focus: "Pengelolaan Sampah & UMKM Sirkular",
    location: "Denpasar & Gianyar, Bali",
    experienceYears: 4,
    programsCount: 12,
    verifiedBadge: "Silver Verified",
    legalStatus: "Terverifikasi Kemenkumham",
    logo: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=150&q=80",
    desc: "Mendorong transformasi limbah laut menjadi produk kerajinan bernilai tambah bagi ibu rumah tangga dan nelayan pulau.",
    npwp: "82.102.990.1-901.000",
    kemenkumham: "AHU-0051120.AH.01.04.Tahun 2022",
    reputationScore: 90
  },
  {
    id: 5,
    name: "Yayasan Sahabat Bumi Nusantara",
    focus: "Energi Terbarukan & Konservasi Hutan",
    location: "Makassar & Enrekang, Sulsel",
    experienceYears: 7,
    programsCount: 20,
    verifiedBadge: "Gold Verified",
    legalStatus: "Terverifikasi Kemenkumham & NIB Lengkap",
    logo: "https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=150&q=80",
    desc: "Spesialis implementasi energi mikrohidro dan agroforestri kopi di wilayah perbukitan Sulawesi dan Maluku.",
    npwp: "04.551.982.3-801.000",
    kemenkumham: "AHU-0022981.AH.01.04.Tahun 2019",
    reputationScore: 94
  },
  {
    id: 6,
    name: "Yayasan Sehat Anak Bangsa",
    focus: "Kesehatan Ibu-Anak & Nutrisi Balita",
    location: "Kupang & TTS, Nusa Tenggara Timur",
    experienceYears: 9,
    programsCount: 31,
    verifiedBadge: "Gold Verified",
    legalStatus: "Terverifikasi Kemenkumham & NIB Lengkap",
    logo: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=150&q=80",
    desc: "Fokus pada intervensi stunting dan ketahanan gizi keluarga rentan melalui bahan pangan lokal dan pos edukasi mandiri.",
    npwp: "01.229.817.4-922.000",
    kemenkumham: "AHU-0010923.AH.01.04.Tahun 2017",
    reputationScore: 97
  }
];

const defaultUsers = [
  { id: 1, name: "Bambang Sudiro", email: "bambang@pertiwi.co.id", role: "Perusahaan", org: "PT Pertiwi Nusantara", status: "Aktif" },
  { id: 2, name: "Siti Rahmawati, S.Hut", email: "siti@hutanlestari.org", role: "Mitra", org: "Yayasan Hutan Lestari", status: "Aktif" },
  { id: 3, name: "Arif Wicaksono", email: "arif.mne@gmail.com", role: "Mitra", org: "Independen Konsultan", status: "Aktif" },
  { id: 4, name: "Dewi Lestari", email: "dewi.fin@pertiwi.co.id", role: "Perusahaan", org: "PT Pertiwi Nusantara", status: "Aktif" },
  { id: 5, name: "Rian Pratama", email: "pertiwi@csr.co.id", role: "Perusahaan", org: "PT Pertiwi Nusantara", status: "Aktif" },
  { id: 6, name: "Budi Santoso", email: "hutanlestari@org.id", role: "Mitra", org: "Yayasan Hutan Lestari", status: "Aktif" },
  { id: 7, name: "Dr. Tirta Wijaya", email: "tirta@mandiri.org", role: "Mitra", org: "Yayasan Tirta Mandiri Nusantara", status: "Aktif" },
  { id: 8, name: "Nadia Eka Putri, S.T.", email: "nadia.esg@pertiwi.co.id", role: "Perusahaan", org: "PT Pertiwi Nusantara", status: "Aktif" },
  { id: 9, name: "Ahmad Fauzi, S.Si", email: "ahmad.fauzi@hutanlestari.org", role: "Mitra", org: "Yayasan Hutan Lestari", status: "Aktif" },
  { id: 10, name: "Hendra Wijaya", email: "pending@mitra.org", role: "Mitra", org: "Yayasan Samudera Biru", status: "Aktif" },
  { id: 13, name: "PT Sejahtera Pending", email: "pending@perusahaan.co.id", role: "Perusahaan", org: "PT Sejahtera Nusantara", status: "Menunggu Review" }
];

const defaultMatchingCriteria = [
  {
    id: 1,
    companyName: "PT Pertiwi Nusantara",
    userId: 1,
    userEmail: "bambang@pertiwi.co.id",
    title: "Prioritas CSR Lingkungan & Air Bersih 2026",
    sdgs: [
      "SDG 13 - Iklim",
      "SDG 6 - Air Bersih & Sanitasi"
    ],
    locations: [
      "Jawa Tengah",
      "DI Yogyakarta"
    ],
    location: "Jawa Tengah & DI Yogyakarta",
    budgetMin: 200000000,
    budgetMax: 800000000,
    budgetFormatted: "Rp 200.000.000 - Rp 800.000.000",
    category: "Lingkungan",
    notes: "Fokus pada mitigasi abrasi pantai dan penyediaan air bersih desa karst.",
    createdAt: "2026-01-15T08:00:00.000Z"
  }
];

const defaultInterests = [
  {
    id: 101,
    programId: 1,
    companyId: 1,
    companyName: "PT Pertiwi Nusantara",
    partnerId: 1,
    date: "10 Okt 2026",
    status: "ACCEPTED",
    reason: "Program selaras dengan visi konservasi kami. Kami menerima kolaborasi ini.",
    note: "Tertarik mendanai 10.000 bibit mangrove dan pengembangan sentra silvofishery.",
    createdAt: "2026-10-10T08:00:00.000Z",
    updatedAt: "2026-10-10T14:00:00.000Z"
  },
  {
    id: 102,
    programId: 2,
    companyId: 1,
    companyName: "PT Pertiwi Nusantara",
    partnerId: 2,
    date: "11 Okt 2026",
    status: "PENDING",
    reason: "",
    note: "Tertarik dengan penyediaan filter air bersih energi surya 3 dusun.",
    createdAt: "2026-10-11T09:00:00.000Z",
    updatedAt: "2026-10-11T09:00:00.000Z"
  }
];

const defaultWorkspaces = [
  {
    id: 1,
    matchId: 101,
    companyId: 1,
    partnerId: 1,
    name: "Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon",
    description: "Kolaborasi penanaman mangrove dan pemberdayaan silvofishery pesisir Demak.",
    status: "ACTIVE",
    startDate: "2026-01-15",
    endDate: "2026-12-31",
    hasDocuments: true,
    hasBudgets: true,
    hasReports: true,
    createdAt: "2026-01-15T08:00:00.000Z",
    updatedAt: "2026-01-15T08:00:00.000Z"
  },
  {
    id: 2,
    matchId: 102,
    companyId: 1,
    partnerId: 2,
    name: "Akses Air Bersih & Filtrasi Tenaga Surya Desa Kering",
    description: "Tertarik dengan penyediaan filter air bersih energi surya 3 dusun.",
    status: "ACTIVE",
    startDate: "2026-11-16",
    endDate: "",
    hasDocuments: false,
    hasBudgets: false,
    hasReports: false,
    createdAt: "2026-11-16T02:39:15.242Z",
    updatedAt: "2026-11-16T02:39:15.242Z"
  }
];

const defaultWorkspaceData = {
  projectName: "Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon",
  company: "PT Pertiwi Nusantara",
  partner: "Yayasan Hutan Lestari Indonesia",
  progressPercent: 60,
  status: "Sedang Berjalan",
  currentTab: 'ws-ringkasan',
  members: [
    { id: 1, name: "Bambang Sudiro", role: "Project Sponsor", org: "PT Pertiwi Nusantara", email: "bambang@pertiwi.co.id" },
    { id: 2, name: "Siti Rahmawati, S.Hut", role: "Field Project Lead", org: "Yayasan Hutan Lestari", email: "siti@hutanlestari.org" },
    { id: 3, name: "Arif Wicaksono", role: "M&E Specialist", org: "Independen Konsultan", email: "arif.mne@gmail.com" },
    { id: 4, name: "Dewi Lestari", role: "CSR Finance PIC", org: "PT Pertiwi Nusantara", email: "dewi.fin@pertiwi.co.id" }
  ],
  documents: [
    { id: 1, name: "Perjanjian_Kerjasama_MoU_CoCare_2026.pdf", type: "MoU Bersama", date: "15 Jan 2026", status: "Ditandatangani Digital (E-Signed)" },
    { id: 2, name: "Surat_Perintah_Kerja_SPK_Termin1.pdf", type: "SPK Legal", date: "20 Jan 2026", status: "Terverifikasi" },
    { id: 3, name: "Kerangka_Acuan_Kerja_KAK_Teknis_Mangrove.pdf", type: "KAK Lapangan", date: "10 Jan 2026", status: "Disetujui" }
  ],
  meetings: [
    { id: 1, title: "Kick-off Meeting Koordinasi Lapangan Tahap II", date: "18 Okt 2026, 14:00 WIB", host: "Siti Rahmawati", link: "meet.google.com/cocare-csr-demak" },
    { id: 2, title: "Review Progres Triwulan II & Audit Anggaran", date: "25 Okt 2026, 10:00 WIB", host: "Bambang Sudiro", link: "meet.google.com/cocare-csr-review" }
  ],
  messages: [
    { id: 1, sender: "Siti Rahmawati", time: "09:30 WIB", text: "Selamat pagi tim PT Pertiwi Nusantara, bibit kloter 2 sebanyak 5.000 pohon sudah tiba di posko Sayung.", mine: false },
    { id: 2, sender: "Bambang Sudiro", time: "09:45 WIB", text: "Terima kasih infonya Bu Siti. Mohon dokumentasi serah terima dan foto penanaman dilampirkan ya.", mine: true },
    { id: 3, sender: "Siti Rahmawati", time: "10:15 WIB", text: "Siap Pak Bambang, form laporan termin ke-2 sudah kami unggah di tab Laporan Progres beserta bukti nota.", mine: false }
  ],
  tasks: [
    { id: 1, type: "task", title: "Penanaman 5.000 bibit mangrove kloter pertama", text: "Penanaman 5.000 bibit mangrove kloter pertama", milestone: "Tahap 1 - Penanaman Awal", description: "Penanaman bibit Rhizophora Mucronata di zona pesisir Sayung sektor utara.", dueDate: "2026-03-31", status: "Selesai", completed: true, picId: 2, picName: "Siti Rahmawati, S.Hut", picEmail: "siti@hutanlestari.org", archived: false },
    { id: 2, type: "milestone", title: "Pemasangan pemecah ombak bambu sepanjang 400 meter", text: "Pemasangan pemecah ombak bambu sepanjang 400 meter", milestone: "Tahap 1 - Proteksi Fisik", description: "Konstruksi APO bambu penahan abrasi sebelum gelombang pasang.", dueDate: "2026-03-15", status: "Selesai", completed: true, picId: 2, picName: "Siti Rahmawati, S.Hut", picEmail: "siti@hutanlestari.org", archived: false },
    { id: 3, type: "task", title: "Pelatihan pengolahan kepiting silvofishery kelompok nelayan", text: "Pelatihan pengolahan kepiting silvofishery kelompok nelayan", milestone: "Tahap 2 - Pemberdayaan", description: "Pendampingan 4 kelompok nelayan binaan untuk budidaya kepiting bakau.", dueDate: "2026-06-30", status: "Selesai", completed: true, picId: 3, picName: "Arif Wicaksono", picEmail: "arif.mne@gmail.com", archived: false },
    { id: 4, type: "milestone", title: "Penanaman 10.000 bibit mangrove kloter kedua", text: "Penanaman 10.000 bibit mangrove kloter kedua", milestone: "Tahap 2 - Penanaman Lanjutan", description: "Penanaman lanjutan di sektor tengah dan selatan bersama relawan desa.", dueDate: "2026-10-30", status: "Sedang Berjalan", completed: false, picId: 2, picName: "Siti Rahmawati, S.Hut", picEmail: "siti@hutanlestari.org", archived: false },
    { id: 5, type: "task", title: "Audit kelangsungan hidup bibit (survival rate audit) ke-3", text: "Audit kelangsungan hidup bibit (survival rate audit) ke-3", milestone: "Tahap 3 - Evaluasi Akhir", description: "Pengukuran tingkat kelangsungan hidup bibit dan penyusunan laporan ESG akhir.", dueDate: "2026-12-15", status: "Belum Dimulai", completed: false, picId: 3, picName: "Arif Wicaksono", picEmail: "arif.mne@gmail.com", archived: false }
  ],
  budgetItems: [
    { id: 1, pos: "Pengadaan Bibit Rhizophora (15.000 pohon)", category: "Pembibitan & Penanaman", period: "Jan - Jun 2026", plan: 300000000, realized: 300000000, status: "Selesai 100%", approvalStatus: "Disetujui", history: [] },
    { id: 2, pos: "Pemecah Ombak Bambu & Logistik Lapangan", category: "Proteksi Fisik & Logistik", period: "Jan - Apr 2026", plan: 200000000, realized: 200000000, status: "Selesai 100%", approvalStatus: "Disetujui", history: [] },
    { id: 3, pos: "Pelatihan Nelayan & Bibit Kepiting Bakau", category: "Pemberdayaan Masyarakat", period: "Apr - Okt 2026", plan: 150000000, realized: 75000000, status: "Berjalan 50%", approvalStatus: "Disetujui", history: [] },
    { id: 4, pos: "Monitoring Ilmiah & Laporan ESG", category: "Monitoring & Pelaporan ESG", period: "Jul - Des 2026", plan: 100000000, realized: 25000000, status: "Berjalan 25%", approvalStatus: "Disetujui", history: [] }
  ],
  disbursements: [
    { id: 1, termin: "Termin 1 (Uang Muka 40%)", amount: "Rp 300.000.000", date: "20 Jan 2026", status: "Dicairkan", proof: "Bukti_Transfer_Termin1.pdf" },
    { id: 2, termin: "Termin 2 (Progress 50% - 40%)", amount: "Rp 300.000.000", date: "15 Apr 2026", status: "Dicairkan", proof: "Bukti_Transfer_Termin2.pdf" },
    { id: 3, termin: "Termin 3 (Pelunasan Akhir 20%)", amount: "Rp 150.000.000", date: "Menunggu Laporan Akhir", status: "Menunggu Verifikasi", proof: "-" }
  ],
  proofs: [
    { id: 1, title: "Nota Pembelian Bibit Mangrove CV Tani Bahari", amount: "Rp 180.000.000", date: "22 Jan 2026", file: "Invoice_Bibit_1.pdf", budgetItemId: 1 },
    { id: 2, title: "Kwitansi Upah Tenaga Kerja Tanam Warga Sayung", amount: "Rp 65.000.000", date: "10 Feb 2026", file: "Kwitansi_Padat_Karya.pdf", budgetItemId: 1 },
    { id: 3, title: "Nota Bambu Pemecah Ombak & Pasak", amount: "Rp 95.000.000", date: "28 Feb 2026", file: "Nota_Bambu_Pemecah.pdf", budgetItemId: 2 }
  ],
  progressReports: [
    { id: 1, title: "Laporan Kemajuan Triwulan I (Jan - Mar 2026)", period: "Triwulan I (Jan - Mar 2026)", submitDate: "05 Apr 2026", submittedBy: "Siti Rahmawati, S.Hut (Yayasan Hutan Lestari)", status: "Disetujui", doc: "Laporan_Triwulan_1_Mangrove.pdf", summary: "Penanaman 5.000 bibit mangrove kloter 1 dan pemasangan pemecah ombak bambu 400m telah selesai 100%.", evidence: ["Foto_Penanaman_Kloter1.jpg", "Berita_Acara_Serah_Terima_Triwulan1.pdf"], notes: "Target penanaman kloter 1 terpenuhi dengan baik sesuai KAK.", referencedTaskIds: [1, 2], decisionHistory: [] },
    { id: 2, title: "Laporan Kemajuan Triwulan II (Apr - Jun 2026)", period: "Triwulan II (Apr - Jun 2026)", submitDate: "10 Jul 2026", submittedBy: "Siti Rahmawati, S.Hut (Yayasan Hutan Lestari)", status: "Menunggu Review", doc: "Laporan_Triwulan_2_Mangrove.pdf", summary: "Pelatihan silvofishery 4 kelompok nelayan (60 orang) dan persiapan penanaman kloter 2.", evidence: ["Dokumentasi_Pelatihan_Silvofishery.jpg", "Nota_Pembelian_Bibit_Kloter2.pdf"], notes: "Menunggu verifikasi dan persetujuan tim CSR Perusahaan.", referencedTaskIds: [3], decisionHistory: [] }
  ],
  reportReviews: [],
  impactMetrics: [
    { metric: "Bibit Mangrove Tertanam", val: "10.000 dari 15.000 Pohon", status: "66.7% Tercapai" },
    { metric: "Estimasi Penyerapan Karbon", val: "128 Ton CO2 eq / tahun", status: "On-Track" },
    { metric: "Kelompok Nelayan Terbina", val: "4 Kelompok (60 Nelayan)", status: "100% Tercapai" },
    { metric: "Panjang Pantai Terlindungi", val: "400 Meter Garis Pantai", status: "100% Tercapai" }
  ]
};

const defaultAdminData = {
  verifications: [
    { id: 1, orgName: "Yayasan Sahabat Samudera Biru", type: "Mitra Pelaksana", date: "10 Okt 2026", docs: "NPWP, NIB, Akta Kemenkumham", status: "Menunggu Verifikasi" },
    { id: 2, orgName: "PT Energi Nusantara Hijau", type: "Perusahaan CSR", date: "09 Okt 2026", docs: "NIB, NPWP Perusahaan", status: "Menunggu Verifikasi" }
  ],
  auditLogs: [
    { id: 1, user: "admin@co-care.id", action: "Verifikasi Organisasi Yayasan Hutan Lestari disetujui", time: "11 Okt 2026 10:12 WIB", ip: "103.24.12.5" },
    { id: 2, user: "pertiwi@csr.co.id", action: "Mengajukan Ketertarikan ke Program Restorasi Mangrove", time: "11 Okt 2026 09:40 WIB", ip: "182.1.20.88" },
    { id: 3, user: "hutanlestari@org.id", action: "Mengunggah Laporan Kemajuan Triwulan II", time: "10 Okt 2026 16:20 WIB", ip: "114.122.9.14" }
  ],
  systemConfig: {
    maintenanceMode: false,
    maxUploadMb: 25,
    autoMatchingThreshold: 85,
    backupLastRun: "11 Okt 2026, 04:00 WIB"
  }
};

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [currentView, setCurrentView] = useState(() => PATH_TO_VIEW[pathname] || 'landing');
  const [currentRole, setCurrentRole] = useState('Pengunjung');
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [savedSubTab, setSavedSubTab] = useState('saved');
  const [workspaceTab, setWorkspaceTab] = useState('ws-ringkasan');
  const [adminTab, setAdminTab] = useState('adm-verifikasi');
  const [isPbiDrawerOpen, setIsPbiDrawerOpen] = useState(false);
  const lastGuardToastRef = useRef({ path: '', time: 0 });
  const pendingAuthRedirectRef = useRef('');

  // Restore and verify the server-side authentication session before route checks.
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      if (typeof window === 'undefined') return;
      const savedUserStr = localStorage.getItem('cocare_user');
      const token = localStorage.getItem('cocare_token');
      if (savedUserStr && token) {
        try {
          JSON.parse(savedUserStr);
          const response = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          });
          if (!response.ok) throw new Error('Sesi tidak valid.');
          const data = await response.json();
          if (!cancelled && data.user && data.user.role !== 'Pengunjung') {
            setCurrentUser(data.user);
            setCurrentRole(data.user.role);
            localStorage.setItem('cocare_user', JSON.stringify(data.user));
          } else if (!data.user || data.user.role === 'Pengunjung') {
            throw new Error('Sesi pengguna tidak tersedia.');
          }
        } catch {
          localStorage.removeItem('cocare_user');
          localStorage.removeItem('cocare_token');
        }
      } else if (savedUserStr || token) {
        localStorage.removeItem('cocare_user');
        localStorage.removeItem('cocare_token');
      }
      if (!cancelled) setIsAuthChecked(true);
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const togglePbiDrawer = useCallback(() => {
    setIsPbiDrawerOpen((prev) => !prev);
  }, []);

  const [programs, setPrograms] = useState(defaultPrograms);
  const [partners, setPartners] = useState(defaultPartners);
  const [savedProgramIds, setSavedProgramIds] = useState([1, 2, 4]);
  const [shortlists, setShortlists] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [isShortlistLoading, setIsShortlistLoading] = useState(false);
  const [interests, setInterests] = useState(defaultInterests);
  const [workspaces, setWorkspaces] = useState(defaultWorkspaces);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(1);
  const [workspaceData, setWorkspaceData] = useState(defaultWorkspaceData);
  const [adminData, setAdminData] = useState(defaultAdminData);
  const [users, setUsers] = useState(defaultUsers);
  const [matchingCriteria, setMatchingCriteria] = useState(defaultMatchingCriteria);

  // Modals & UI States
  const [activeModal, setActiveModal] = useState(null); // 'role' | 'addMember' | 'programDetail' | 'createProgram' | 'partnerDetail' | 'interest' | 'pbiDrawer'
  const [selectedProgramId, setSelectedProgramId] = useState(1);
  const [selectedPartnerId, setSelectedPartnerId] = useState(1);
  const [toasts, setToasts] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchKeyword, setSearchKeyword] = useState('');

  // Hydrate from server on mount
  useEffect(() => {
    async function hydrate() {
      try {
        const token =
          typeof window !== 'undefined' ? localStorage.getItem('cocare_token') : null;
        const res = await fetch(`${API_BASE}/state`, {
          cache: 'no-store',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.programs) setPrograms(data.programs);
        if (data.partners) setPartners(data.partners);
        if (data.savedProgramIds) setSavedProgramIds(data.savedProgramIds);
        if (data.interests) setInterests(data.interests);
        if (data.workspaces) setWorkspaces(data.workspaces);
        if (data.workspaceData) setWorkspaceData(data.workspaceData);
        if (data.adminData) setAdminData(data.adminData);
        if (data.users) setUsers(data.users);
        if (data.matchingCriteria) setMatchingCriteria(data.matchingCriteria);
        if (data.shortlists) setShortlists(data.shortlists);
      } catch (err) {
        console.warn('[Co-Care] Hydration fallback ke local state:', err);
      }
    }
    hydrate();
  }, []);

  // Refresh partners & adminData from server
  const refreshPartners = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/partners`, { cache: 'no-store' });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) setPartners(list);
      }
    } catch (err) {
      console.warn('[Co-Care] Gagal memuat ulang data mitra:', err);
    }
  }, []);

  // Sync to backend batch timer
  const syncTimerRef = useRef(null);
  const syncToServer = useCallback((patch) => {
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      try {
        await fetch(`${API_BASE}/state`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch)
        });
      } catch (err) {
        console.warn('[Co-Care] Gagal sinkron ke server:', err);
      }
    }, 400);
  }, []);

  // Toast Helper
  const showToast = useCallback((message, icon = "fa-check-circle", variant = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, icon, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  // Route & Role Security Guard: blocks unauthorized URL access & back-button navigation after logout
  useEffect(() => {
    if (!isAuthChecked) return;
    if (pendingAuthRedirectRef.current) {
      if (pathname === pendingAuthRedirectRef.current) {
        pendingAuthRedirectRef.current = '';
      } else {
        return;
      }
    }
    const mappedView = PATH_TO_VIEW[pathname] || 'landing';
    const permission = checkViewPermission(mappedView, currentUser);

    if (!permission.allowed) {
      const now = Date.now();
      if (
        lastGuardToastRef.current.path !== pathname ||
        now - lastGuardToastRef.current.time > 1500
      ) {
        lastGuardToastRef.current = { path: pathname, time: now };
        showToast(permission.message, 'fa-lock');
      }
      setCurrentView(permission.redirectView);
      router.replace(permission.redirectPath);
    } else {
      setCurrentView(mappedView);
    }
  }, [pathname, currentUser, isAuthChecked, router, showToast]);

  // View Switcher (syncs with Next.js App Router URL & enforces security guard)
  const switchView = useCallback((viewName) => {
    const permission = checkViewPermission(viewName, currentUser);
    if (!permission.allowed) {
      showToast(permission.message, 'fa-lock');
      setCurrentView(permission.redirectView);
      if (pathname !== permission.redirectPath) {
        router.replace(permission.redirectPath);
      }
      return;
    }

    setCurrentView(viewName);
    const targetPath = VIEW_TO_PATH[viewName] || '/';
    if (pathname !== targetPath) {
      router.push(targetPath);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentUser, pathname, router, showToast]);

  // Role Switcher (Requires re-authentication if switching to another role)
  const selectRole = useCallback((roleName) => {
    setActiveModal(null);
    document.body.classList.remove('modal-open');

    if (currentUser && currentUser.role === roleName) {
      return;
    }

    // Exiting current role account locks old pages and directs to the target role's login page
    setCurrentUser(null);
    setCurrentRole('Pengunjung');
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cocare_user');
      localStorage.removeItem('cocare_token');
    }

    if (roleName === 'Admin') {
      setCurrentView('login-admin');
      router.replace('/admin/login');
      showToast('Silakan login sebagai Super Admin untuk mengakses Portal Admin.', 'fa-user-shield');
    } else {
      setCurrentView('login');
      router.replace('/login');
      showToast(`Silakan login menggunakan akun ${roleName} untuk melanjutkan.`, 'fa-lock');
    }
  }, [currentUser, router, showToast]);

  // Modal Controls with Body Scroll Locking
  const openModal = useCallback((modalName, payload = null) => {
    if (payload?.programId) setSelectedProgramId(payload.programId);
    if (payload?.partnerId) setSelectedPartnerId(payload.partnerId);
    const modalObj = typeof modalName === 'string' ? { type: modalName, payload } : modalName;
    setActiveModal(modalObj);
    document.body.classList.add('modal-open');
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
    document.body.classList.remove('modal-open');
  }, []);

  // Login System
  const loginUser = useCallback(
    async ({ email, password, role }) => {
      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Login gagal.');
        }

        setCurrentUser(data.user);
        setCurrentRole(data.user.role);
        if (typeof window !== 'undefined') {
          localStorage.setItem('cocare_user', JSON.stringify(data.user));
          localStorage.setItem('cocare_token', data.token);
        }

        closeModal();
        showToast(data.message || `Selamat datang kembali, ${data.user.name}!`);

        // Smart navigation based on logged in role with dedicated URL
        if (data.user.role === 'Perusahaan') {
          setCurrentView('dash-company');
          router.push('/dashboard');
        } else if (data.user.role === 'Mitra') {
          setCurrentView('workspace');
          router.push('/workspace');
        } else if (data.user.role === 'Admin') {
          setCurrentView('dash-admin');
          router.push('/admin');
        } else {
          setCurrentView('landing');
          router.push('/');
        }

        return { success: true, user: data.user };
      } catch (err) {
        showToast(err.message, 'fa-circle-exclamation');
        return { success: false, error: err.message };
      }
    },
    [closeModal, router, showToast]
  );

  // Register System
  const registerUser = useCallback(
    async ({ name, email, password, role, org, phone }) => {
      try {
        const res = await fetch(`${API_BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, role, org, phone }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Pendaftaran gagal.');
        }

        // Auto-login registered user
        setCurrentUser(data.user);
        setCurrentRole(data.user.role);
        setUsers((prev) => [...prev, data.user]);
        if (typeof window !== 'undefined') {
          localStorage.setItem('cocare_user', JSON.stringify(data.user));
          localStorage.setItem('cocare_token', data.token);
        }

        closeModal();
        showToast(data.message || `Akun berhasil didaftarkan! Selamat datang, ${data.user.name}.`);

        // Smart redirect to workspace/dashboard
        if (data.user.role === 'Perusahaan') {
          setCurrentView('dash-company');
          router.push('/dashboard');
        } else if (data.user.role === 'Mitra') {
          setCurrentView('workspace');
          router.push('/workspace');
        } else {
          setCurrentView('landing');
          router.push('/');
        }

        return { success: true, user: data.user };
      } catch (err) {
        showToast(err.message, 'fa-circle-exclamation');
        return { success: false, error: err.message };
      }
    },
    [closeModal, router, showToast]
  );

  // Logout System
  const logoutUser = useCallback(async (customRedirectView = null) => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('cocare_token') : null;
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {}

    setCurrentUser(null);
    setCurrentRole('Pengunjung');
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cocare_user');
      localStorage.removeItem('cocare_token');
    }

    const targetView =
      typeof customRedirectView === 'string' && VIEW_TO_PATH[customRedirectView]
        ? customRedirectView
        : 'landing';
    const targetPath = VIEW_TO_PATH[targetView] || '/';

    pendingAuthRedirectRef.current = targetPath;
    setCurrentView(targetView);
    router.replace(targetPath);
    showToast('Anda telah keluar dari akun. Akses ke halaman role telah dikunci kembali.', 'fa-lock');
  }, [router, showToast]);

  // Auth headers generator helper
  const getAuthHeaders = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('cocare_token') : null;
    const headers = {
      'Content-Type': 'application/json',
      'x-user-role': currentRole,
    };
    if (currentUser?.email) headers['x-user-email'] = currentUser.email;
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  }, [currentRole, currentUser]);

  // PBI-08: Shortlist & Partner Recommendation operations
  const fetchShortlist = useCallback(async () => {
    if (currentRole !== 'Perusahaan' && currentRole !== 'Admin') {
      return [];
    }
    try {
      setIsShortlistLoading(true);
      const res = await fetch(`${API_BASE}/shortlist`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal memuat shortlist.');
      }
      const data = await res.json();
      setShortlists(data);
      const ids = data.map((item) => item.programId);
      setSavedProgramIds(ids);
      return data;
    } catch (err) {
      console.warn('[Shortlist] fetch error:', err.message);
      return [];
    } finally {
      setIsShortlistLoading(false);
    }
  }, [currentRole, getAuthHeaders]);

  const fetchRecommendations = useCallback(async () => {
    if (currentRole !== 'Perusahaan' && currentRole !== 'Admin') {
      return [];
    }
    try {
      const res = await fetch(`${API_BASE}/shortlist/recommendations`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal memuat rekomendasi mitra.');
      }
      const data = await res.json();
      setRecommendations(data);
      return data;
    } catch (err) {
      console.warn('[Recommendations] fetch error:', err.message);
      return [];
    }
  }, [currentRole, getAuthHeaders]);

  const addToShortlist = useCallback(async ({ programId, notes, order }) => {
    if (currentRole !== 'Perusahaan' && currentRole !== 'Admin') {
      showToast("Akses ditolak: Hanya akun Perusahaan yang berwenang menambahkan kandidat ke Shortlist!", "fa-circle-exclamation");
      return { success: false };
    }
    try {
      const res = await fetch(`${API_BASE}/shortlist`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ programId, notes, order }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan program ke Shortlist.');

      setShortlists((prev) => [...prev, data]);
      setSavedProgramIds((prev) => (prev.includes(programId) ? prev : [...prev, programId]));
      showToast(`Program "${data.title || 'Kandidat'}" berhasil ditambahkan ke Shortlist!`, 'fa-bookmark');
      fetchRecommendations();
      return { success: true, item: data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [currentRole, getAuthHeaders, showToast, fetchRecommendations]);

  const updateShortlist = useCallback(async (idOrProgramId, { notes, order }) => {
    try {
      const res = await fetch(`${API_BASE}/shortlist/${idOrProgramId}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ notes, order }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui catatan shortlist.');

      setShortlists((prev) =>
        prev.map((item) => (item.id === data.id || item.programId === data.programId ? { ...item, ...data } : item))
      );
      showToast('Catatan & prioritas kandidat berhasil diperbarui!', 'fa-check');
      return { success: true, item: data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, showToast]);

  const removeFromShortlist = useCallback(async (idOrProgramId) => {
    try {
      const res = await fetch(`${API_BASE}/shortlist/${idOrProgramId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus kandidat dari Shortlist.');

      setShortlists((prev) => prev.filter((item) => item.id !== idOrProgramId && item.programId !== idOrProgramId));
      setSavedProgramIds((prev) => prev.filter((id) => id !== data.programId && id !== idOrProgramId));
      showToast('Kandidat berhasil dihapus dari Shortlist.', 'fa-trash-can');
      fetchRecommendations();
      return { success: true };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, showToast, fetchRecommendations]);

  const reorderShortlist = useCallback(async (orderedIds) => {
    try {
      const res = await fetch(`${API_BASE}/shortlist/reorder`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ orderedIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui urutan shortlist.');
      showToast('Urutan prioritas kandidat berhasil disimpan.', 'fa-arrow-down-short-wide');
      fetchShortlist();
      return { success: true };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, showToast, fetchShortlist]);

  const compareCandidates = useCallback(async (ids) => {
    if (!Array.isArray(ids) || ids.length < 2) {
      showToast('Pilih minimal 2 kandidat program untuk dibandingkan.', 'fa-circle-exclamation');
      return null;
    }
    try {
      const res = await fetch(`${API_BASE}/shortlist/compare?ids=${ids.join(',')}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat perbandingan kandidat.');
      return data;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [getAuthHeaders, showToast]);

  // Bookmark / Shortlist Program Toggle (synced with PBI-08)
  const toggleBookmark = useCallback((programId, e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (currentRole !== 'Perusahaan' && currentRole !== 'Admin') {
      showToast("Silakan ganti peran ke 'Perusahaan' untuk menyimpan program ke Shortlist!", "fa-circle-exclamation");
      return;
    }
    const isSaved = savedProgramIds.includes(programId);
    if (isSaved) {
      removeFromShortlist(programId);
    } else {
      addToShortlist({ programId });
    }
  }, [currentRole, savedProgramIds, addToShortlist, removeFromShortlist, showToast]);

  // Auto-fetch shortlist and recommendations when entering company/admin view
  useEffect(() => {
    if (currentRole === 'Perusahaan' || currentRole === 'Admin') {
      fetchShortlist();
      fetchRecommendations();
    }
  }, [currentRole, currentUser, fetchShortlist, fetchRecommendations]);
  // Workspace Operations (PBI-11: Members & Roles)
  const [isMembersLoading, setIsMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState(null);

  const fetchWorkspaceMembers = useCallback(async () => {
    setIsMembersLoading(true);
    setMembersError(null);
    try {
      const res = await fetch(`${API_BASE}/workspace/members`, {
        headers: {
          'x-user-role': currentRole,
        },
        cache: 'no-store'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar anggota.');

      setWorkspaceData((prev) => ({
        ...prev,
        members: data
      }));
      return data;
    } catch (err) {
      setMembersError(err.message);
      return null;
    } finally {
      setIsMembersLoading(false);
    }
  }, [currentRole]);

  // Workspace Operations (PBI-11: Add Member)
  const addWorkspaceMember = useCallback(async ({ email, name, org, role }) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat menambahkan anggota.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ email, name, org, role, requesterRole: currentRole })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan anggota.');

      setWorkspaceData((prev) => {
        const updated = {
          ...prev,
          members: [...(prev.members || []), data]
        };
        syncToServer({ workspaceData: updated });
        return updated;
      });

      closeModal();
      showToast(`Anggota "${data.name}" (${data.role}) berhasil ditambahkan ke tim proyek!`);
      return { success: true, member: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, showToast, closeModal, syncToServer]);

  // PBI-15: Tasks & Milestones Operations
  // PBI-15 helper: Tasks & Milestones Progress
  const computeProgressPercent = useCallback((tasksList) => {
    const active = (tasksList || []).filter(
      (t) => !t.archived && t.status !== 'Diarsipkan' && t.status !== 'Dibatalkan'
    );
    if (active.length === 0) return 0;
    const done = active.filter((t) => t.status === 'Selesai' || t.completed).length;
    return Math.round((done / active.length) * 100);
  }, []);

  // Workspace Operations (PBI-11 AC-3: Update Member Role)
  const updateWorkspaceMemberRole = useCallback(async (memberId, newRole) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya anggota berwenang (Perusahaan/Mitra) atau Admin yang dapat membuat milestone atau tugas.";
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengubah peran anggota.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ ...payload, requesterRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat milestone/tugas.');

      setWorkspaceData((prev) => {
        const nextTasks = [...(prev.tasks || []), data];
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent: computeProgressPercent(nextTasks),
        };
      });

      closeModal();
      showToast(`${data.type === 'milestone' ? 'Milestone' : 'Tugas'} "${data.title}" berhasil dibuat!`);
      return { success: true, task: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, closeModal, showToast]);

  const updateWorkspaceTask = useCallback(async (taskId, payload, { closeOnSuccess = false } = {}) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengubah tugas.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ ...payload, requesterRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui tugas/milestone.');

      setWorkspaceData((prev) => {
        const nextTasks = (prev.tasks || []).map((t) => (t.id === taskId ? data : t));
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent: computeProgressPercent(nextTasks),
        };
      });

      if (closeOnSuccess) closeModal();
      showToast(`"${data.title || data.text}" berhasil diperbarui.`);
      return { success: true, task: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, closeModal, showToast]);

  const cancelWorkspaceTask = useCallback(async (taskId) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pihak berwenang yang dapat membatalkan tugas/milestone.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks/${taskId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ requesterRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membatalkan tugas/milestone.');

      setWorkspaceData((prev) => {
        const nextTasks = (prev.tasks || []).map((t) => (t.id === taskId ? data : t));
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent: computeProgressPercent(nextTasks),
        };
      });

      showToast(`"${data.title || data.text}" telah dibatalkan.`);
      return { success: true, task: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, showToast]);

  const deleteOrArchiveWorkspaceTask = useCallback(async (taskId) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pihak berwenang yang dapat menghapus atau mengarsipkan item.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'x-user-role': currentRole,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus/mengarsipkan item.');

      setWorkspaceData((prev) => {
        let nextTasks;
        if (data.action === 'archived' && data.item) {
          nextTasks = (prev.tasks || []).map((t) => (t.id === taskId ? data.item : t));
        } else {
          nextTasks = (prev.tasks || []).filter((t) => t.id !== taskId);
        }
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent:
            typeof data.progressPercent === 'number'
              ? data.progressPercent
              : computeProgressPercent(nextTasks),
        };
      });

      showToast(data.message || 'Item berhasil diproses.');
      return { success: true, ...data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, showToast]);

  // Workspace Operations (PBI-11 AC-3: Update Member Role)
  const updateWorkspaceMemberRole = useCallback(async (memberId, newRole) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengubah peran anggota.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/members/${memberId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ role: newRole, requesterRole: currentRole })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah peran anggota.');

      setWorkspaceData((prev) => {
        const updatedMembers = (prev.members || []).map((m) =>
          String(m.id) === String(memberId) ? { ...m, role: data.role } : m
        );
        const updated = { ...prev, members: updatedMembers };
        syncToServer({ workspaceData: updated });
        return updated;
      });

      showToast(`Peran anggota "${data.name}" berhasil diubah menjadi "${data.role}".`);
      return { success: true, member: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, showToast, syncToServer]);

  // Workspace Operations (PBI-11 AC-4: Remove Member)
  const removeWorkspaceMember = useCallback(async (memberId, memberName) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengeluarkan anggota.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/members/${memberId}`, {
        method: 'DELETE',
        headers: {
          'x-user-role': currentRole,
        },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengeluarkan anggota.');

      setWorkspaceData((prev) => {
        const updatedMembers = (prev.members || []).filter((m) => String(m.id) !== String(memberId));
        const updated = { ...prev, members: updatedMembers };
        syncToServer({ workspaceData: updated });
        return updated;
      });

      showToast(`Anggota "${memberName || 'terpilih'}" berhasil dikeluarkan dari proyek.`);
      return { success: true };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, showToast, syncToServer]);

  // Workspace Documents (PBI-12)
  const addWorkspaceDocument = useCallback(async (docData) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya anggota proyek berwenang yang dapat mengunggah dokumen.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          ...docData,
          requesterRole: currentRole,
          uploadedBy: currentUser?.name ? `${currentUser.name} (${currentUser.org || currentRole})` : docData.uploadedBy,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah dokumen.');

      setWorkspaceData((prev) => {
        const updatedDocs = [...(prev.documents || []), data];
        const updated = { ...prev, documents: updatedDocs };
        syncToServer({ workspaceData: updated });
        return updated;
      });

      showToast(`Dokumen "${data.name}" berhasil diunggah.`);
      return { success: true, doc: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, showToast, syncToServer]);

  const updateWorkspaceDocument = useCallback(async (docId, updates) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya anggota proyek berwenang yang dapat memperbarui dokumen.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/documents/${docId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          ...updates,
          requesterRole: currentRole,
          updatedBy: currentUser?.name ? `${currentUser.name} (${currentUser.org || currentRole})` : 'Pengelola Proyek',
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui dokumen.');

      setWorkspaceData((prev) => {
        const updatedDocs = (prev.documents || []).map((d) =>
          String(d.id) === String(docId) ? { ...d, ...data } : d
        );
        const updated = { ...prev, documents: updatedDocs };
        syncToServer({ workspaceData: updated });
        return updated;
      });

      showToast(`Versi dan metadata dokumen berhasil diperbarui ke ${data.version || 'terbaru'}.`);
      return { success: true, doc: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, showToast, syncToServer]);

  const removeWorkspaceDocument = useCallback(async (docId, reason, permanent = false) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pihak berwenang yang dapat menghapus/mencabut dokumen.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    if (!reason || !reason.trim()) {
      const msg = "Alasan pencabutan atau penandaan tidak berlaku wajib diisi.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/documents/${docId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          reason: reason.trim(),
          requesterRole: currentRole,
          revokedBy: currentUser?.name ? `${currentUser.name} (${currentUser.org || currentRole})` : currentRole,
          permanent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mencabut/menghapus dokumen.');
      }

      setWorkspaceData((prev) => {
        let updatedDocs;
        if (permanent) {
          updatedDocs = (prev.documents || []).filter((d) => String(d.id) !== String(docId));
        } else {
          updatedDocs = (prev.documents || []).map((d) =>
            String(d.id) === String(docId)
              ? {
                ...d,
                status: 'Tidak Berlaku (Dicabut)',
                revokedReason: reason.trim(),
                revokedAt: new Date().toISOString(),
                revokedBy: currentUser?.name || currentRole,
              }
              : d
          );
        }
        const updated = { ...prev, documents: updatedDocs };
        syncToServer({ workspaceData: updated });
        return updated;
      });

      showToast(
        permanent
          ? `Dokumen berhasil dihapus permanen dari ruang kerja.`
          : `Dokumen berhasil ditandai tidak berlaku dengan jejak audit resmi.`
      );
      return { success: true };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, showToast, syncToServer]);

  // Workspace Tasks & Milestones (PBI-15)
  const createWorkspaceTask = useCallback(async (payload) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat membuat tugas/milestone.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ ...payload, requesterRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat milestone/tugas.');

      setWorkspaceData((prev) => {
        const nextTasks = [...(prev.tasks || []), data];
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent: computeProgressPercent(nextTasks),
        };
      });

      closeModal();
      showToast(`${data.type === 'milestone' ? 'Milestone' : 'Tugas'} "${data.title}" berhasil dibuat!`);
      return { success: true, task: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, closeModal, showToast]);

  const updateWorkspaceTask = useCallback(async (taskId, payload, { closeOnSuccess = false } = {}) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat mengubah tugas.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks/${taskId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ ...payload, requesterRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui tugas/milestone.');

      setWorkspaceData((prev) => {
        const nextTasks = (prev.tasks || []).map((t) => (t.id === taskId ? data : t));
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent: computeProgressPercent(nextTasks),
        };
      });

      if (closeOnSuccess) closeModal();
      showToast(`"${data.title || data.text}" berhasil diperbarui.`);
      return { success: true, task: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, closeModal, showToast]);

  const cancelWorkspaceTask = useCallback(async (taskId) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pihak berwenang yang dapat membatalkan tugas/milestone.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks/${taskId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
        },
        body: JSON.stringify({ requesterRole: currentRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membatalkan tugas/milestone.');

      setWorkspaceData((prev) => {
        const nextTasks = (prev.tasks || []).map((t) => (t.id === taskId ? data : t));
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent: computeProgressPercent(nextTasks),
        };
      });

      showToast(`"${data.title || data.text}" telah dibatalkan.`);
      return { success: true, task: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, showToast, syncToServer]);
  }, [currentRole, computeProgressPercent, showToast]);

  const deleteOrArchiveWorkspaceTask = useCallback(async (taskId) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pihak berwenang yang dapat menghapus atau mengarsipkan item.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'x-user-role': currentRole,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus/mengarsipkan item.');

      setWorkspaceData((prev) => {
        let nextTasks;
        if (data.action === 'archived' && data.item) {
          nextTasks = (prev.tasks || []).map((t) => (t.id === taskId ? data.item : t));
        } else {
          nextTasks = (prev.tasks || []).filter((t) => t.id !== taskId);
        }
        return {
          ...prev,
          tasks: nextTasks,
          progressPercent:
            typeof data.progressPercent === 'number'
              ? data.progressPercent
              : computeProgressPercent(nextTasks),
        };
      });

      showToast(data.message || 'Item berhasil diproses.');
      return { success: true, ...data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, computeProgressPercent, showToast]);

  // PBI-21: Report Review Operations (Perusahaan & Mitra)
  const fetchReportReviews = useCallback(async ({ period = '', status = '' } = {}) => {
    try {
      const qs = new URLSearchParams();
      if (period && period !== 'Semua') qs.set('period', period);
      if (status && status !== 'Semua') qs.set('status', status);
      const queryStr = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE}/workspace/report-reviews/reports${queryStr}`, {
        headers: getAuthHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data review laporan.');
      return { success: true, reports: Array.isArray(data) ? data : [] };
    } catch (err) {
      return { success: false, error: err.message, reports: [] };
    }
  }, [getAuthHeaders]);

  const submitReportReview = useCallback(async ({ reportId, note, decision = 'Catatan', isDraft = false }) => {
    try {
      const res = await fetch(`${API_BASE}/workspace/report-reviews`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({ reportId, note, decision, isDraft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan catatan review.');

      if (data.report) {
        setWorkspaceData((prev) => ({
          ...prev,
          progressReports: (prev.progressReports || []).map((r) =>
            String(r.id) === String(data.report.id) ? data.report : r
          ),
        }));
      }

      if (isDraft) {
        showToast('Catatan review draft berhasil disimpan.');
      } else if (decision === 'Disetujui') {
        showToast('Laporan program berhasil ditetapkan: Disetujui.');
      } else if (decision === 'Perlu Revisi') {
        showToast('Laporan program ditetapkan: Perlu Revisi.');
      } else {
        showToast('Catatan review berhasil dipublikasikan.');
      }

      return { success: true, ...data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  const updateDraftReportReview = useCallback(async (reviewId, { note, decision, isDraft }) => {
    try {
      const res = await fetch(`${API_BASE}/workspace/report-reviews/${reviewId}`, {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({ note, decision, isDraft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui catatan review draft.');

      if (data.report) {
        setWorkspaceData((prev) => ({
          ...prev,
          progressReports: (prev.progressReports || []).map((r) =>
            String(r.id) === String(data.report.id) ? data.report : r
          ),
        }));
      }

      showToast(isDraft === false ? 'Catatan draft berhasil dipublikasikan.' : 'Catatan draft berhasil diperbarui.');
      return { success: true, ...data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  const deleteDraftReportReview = useCallback(async (reviewId) => {
    try {
      const res = await fetch(`${API_BASE}/workspace/report-reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus catatan review draft.');
      showToast('Catatan review draft berhasil dihapus.');
      return { success: true, ...data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  // ==================================================================  // PBI-22: Data Pelaporan dan Ringkasan CSR/ESG
  // ==================================================================  const fetchEsgReports = useCallback(async ({ period = 'Semua', status = 'Semua' } = {}) => {
    try {
      const params = new URLSearchParams();
      if (period && period !== 'Semua') params.set('period', period);
      if (status && status !== 'Semua') params.set('status', status);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE}/esg-reports${qs}`, {
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat laporan CSR/ESG.');
      return { success: true, data };
    } catch (err) {
      return { success: false, error: err.message, data: [] };
    }
  }, [getAuthHeaders, currentUser, currentRole]);

  const createEsgReport = useCallback(async ({ title, period, companyName, programIds, status = 'DRAFT', notes = '' }) => {
    try {
      const res = await fetch(`${API_BASE}/esg-reports`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({ title, period, companyName, programIds, status, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat snapshot laporan CSR/ESG.');
      showToast(status === 'FINAL' ? 'Laporan CSR/ESG berhasil difinalkan.' : 'Draft snapshot CSR/ESG berhasil dibuat.');
      return { success: true, data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  const updateEsgReport = useCallback(async (id, { title, period, programIds, status, notes, regenerate = true } = {}) => {
    try {
      const res = await fetch(`${API_BASE}/esg-reports/${id}`, {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({ title, period, programIds, status, notes, regenerate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui draft laporan CSR/ESG.');
      showToast(
        status === 'FINAL'
          ? 'Draft laporan berhasil difinalkan.'
          : regenerate
          ? `Draft berhasil diperbarui ke versi ${data.version || 'terbaru'}.`
          : 'Draft laporan CSR/ESG berhasil disimpan.'
      );
      return { success: true, data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  const createEsgCorrection = useCallback(async (id, { title, period, programIds, notes, regenerate = true } = {}) => {
    try {
      const res = await fetch(`${API_BASE}/esg-reports/${id}/correction`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({ title, period, programIds, notes, regenerate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat versi koreksi laporan CSR/ESG.');
      showToast(`Versi koreksi ${data.version || ''} berhasil dibuat sebagai DRAFT.`);
      return { success: true, data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  const deleteEsgReport = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/esg-reports/${id}`, {
        method: 'DELETE',
        headers: {
          ...getAuthHeaders(),
          'x-user-name': currentUser?.name || currentRole,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus draft laporan CSR/ESG.');
      showToast('Draft laporan CSR/ESG berhasil dihapus.');
      return { success: true, data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [getAuthHeaders, currentUser, currentRole, showToast]);

  // Task Toggle
  const toggleTaskStatus = useCallback(async (taskId) => {
    const existing = (workspaceData.tasks || []).find((t) => t.id === taskId);
    if (!existing) return;
    if (existing.archived || existing.status === 'Diarsipkan') {
      showToast('Item yang sudah diarsipkan tidak dapat diubah statusnya.', 'fa-circle-exclamation');
      return;
    }
    const nextStatus = existing.completed || existing.status === 'Selesai' ? 'Sedang Berjalan' : 'Selesai';
    await updateWorkspaceTask(taskId, { status: nextStatus });
  }, [workspaceData.tasks, updateWorkspaceTask, showToast]);

  // PBI-16: Budget Plan & Realization
  const createWorkspaceBudgetItem = useCallback(async (payload) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat menetapkan anggaran.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/budgetItems`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          ...payload,
          requesterRole: currentRole,
          requesterName: currentUser?.name || currentRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menetapkan pos anggaran.');

      setWorkspaceData((prev) => ({
        ...prev,
        budgetItems: [...(prev.budgetItems || []), data],
      }));

      closeModal();
      showToast(`Pos anggaran "${data.pos}" (${data.approvalStatus}) berhasil disimpan!`);
      return { success: true, item: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, closeModal, showToast]);

  const updateWorkspaceBudgetItem = useCallback(async (budgetId, payload, { closeOnSuccess = true } = {}) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek berwenang yang dapat mengubah anggaran/realisasi.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/budgetItems/${budgetId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          ...payload,
          requesterRole: currentRole,
          requesterName: currentUser?.name || currentRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui anggaran.');

      setWorkspaceData((prev) => ({
        ...prev,
        budgetItems: (prev.budgetItems || []).map((b) => (b.id === budgetId ? data : b)),
      }));

      if (closeOnSuccess) closeModal();
      showToast(`Anggaran "${data.pos}" berhasil diperbarui!`);
      return { success: true, item: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, closeModal, showToast]);

  const approveWorkspaceBudgetItem = useCallback(async (budgetId, reason = '') => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek berwenang yang dapat menyetujui anggaran.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/budgetItems/${budgetId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          reason,
          requesterRole: currentRole,
          requesterName: currentUser?.name || currentRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyetujui anggaran.');

      setWorkspaceData((prev) => ({
        ...prev,
        budgetItems: (prev.budgetItems || []).map((b) => (b.id === budgetId ? data : b)),
      }));

      showToast(`Pos anggaran "${data.pos}" telah disetujui!`);
      return { success: true, item: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, showToast]);

  const deleteOrReviseWorkspaceBudgetItem = useCallback(async (budgetId, reason = '') => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek berwenang yang dapat menghapus/merevisi anggaran.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/budgetItems/${budgetId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentRole,
          'x-user-name': currentUser?.name || currentRole,
        },
        body: JSON.stringify({
          reason,
          requesterRole: currentRole,
          requesterName: currentUser?.name || currentRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses anggaran.');

      setWorkspaceData((prev) => {
        const nextItems =
          data.action === 'deleted'
            ? (prev.budgetItems || []).filter((b) => b.id !== budgetId)
            : (prev.budgetItems || []).map((b) => (b.id === budgetId && data.item ? data.item : b));
        return {
          ...prev,
          budgetItems: nextItems,
        };
      });

      showToast(data.message || 'Anggaran berhasil diproses.');
      return { success: true, ...data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, showToast]);

  const updateWorkspaceDisbursement = useCallback(async (disbursementId, payload) => {
    if (currentRole === 'Pengunjung') {
      const msg = "Akses ditolak: Hanya pengelola proyek berwenang yang dapat mengubah termin.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const res = await fetch(`${API_BASE}/workspace/disbursements/${disbursementId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui termin.');

      setWorkspaceData((prev) => ({
        ...prev,
        disbursements: (prev.disbursements || []).map((d) => (d.id === disbursementId ? data : d)),
      }));
      showToast(`Termin "${data.termin}" berhasil diperbarui!`);
      return { success: true, disbursement: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, showToast]);

  // Message Send
  const sendWorkspaceMessage = useCallback((text) => {
    if (!text?.trim()) return;
    const newMsg = {
      id: Date.now(),
      sender: currentRole === 'Perusahaan' ? "PT Pertiwi Nusantara" : "Yayasan Mitra",
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + " WIB",
      text: text.trim(),
      mine: true
    };
    setWorkspaceData((prev) => {
      const updated = { ...prev, messages: [...prev.messages, newMsg] };
      syncToServer({ workspaceData: updated });
      return updated;
    });
    showToast("Pesan terkirim ke ruang kolaborasi!");
  }, [currentRole, showToast, syncToServer]);

  // PBI-05: Create Program (connected to Express.js / MySQL API)
  const createProgram = useCallback(async (prog) => {
    try {
      const res = await fetch(`${API_BASE}/programs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prog),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menerbitkan program CSR.');
      }

      // Refresh data program
      try {
        const refreshRes = await fetch(`${API_BASE}/programs`);
        if (refreshRes.ok) {
          const refreshed = await refreshRes.json();
          setPrograms(refreshed);
        }
      } catch {}

      closeModal();
      showToast(data.message || 'Program CSR baru berhasil diterbitkan!');
      return { success: true, programId: data.programId };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [closeModal, showToast]);

  // PBI-05: Update Program (connected to Express.js / MySQL API)
  const updateProgram = useCallback(async (id, prog) => {
    try {
      const res = await fetch(`${API_BASE}/programs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prog),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui program CSR.');
      }

      try {
        const refreshRes = await fetch(`${API_BASE}/programs`);
        if (refreshRes.ok) {
          const refreshed = await refreshRes.json();
          setPrograms(refreshed);
        }
      } catch {}

      closeModal();
      showToast(data.message || 'Program CSR berhasil diperbarui!');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [closeModal, showToast]);

  // PBI-05: Delete Program (connected to Express.js / MySQL API)
  const deleteProgram = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/programs/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus program CSR.');
      }

      setPrograms((prev) => prev.filter((p) => p.id !== Number(id)));
      showToast(data.message || 'Program CSR berhasil dihapus!');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [showToast]);

  // PBI-06: Beneficiary Targets API Operations
  const fetchBeneficiaries = useCallback(async (programId) => {
    try {
      const res = await fetch(`${API_BASE}/programs/${programId}/beneficiaries`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.targets || [];
    } catch (err) {
      console.error('fetchBeneficiaries error:', err);
      return [];
    }
  }, []);

  const addBeneficiary = useCallback(async (programId, targetData) => {
    try {
      const res = await fetch(`${API_BASE}/programs/${programId}/beneficiaries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(targetData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan target penerima manfaat.');
      showToast(data.message || 'Target penerima manfaat berhasil ditambahkan!');
      return { success: true, beneficiary: data.beneficiary || data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [showToast]);

  const updateBeneficiary = useCallback(async (id, targetData) => {
    try {
      const res = await fetch(`${API_BASE}/beneficiaries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(targetData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui target penerima manfaat.');
      showToast(data.message || 'Target penerima manfaat berhasil diperbarui!');
      return { success: true, beneficiary: data.beneficiary || data };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [showToast]);

  const deleteBeneficiary = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/beneficiaries/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus target penerima manfaat.');
      showToast(data.message || 'Target penerima manfaat berhasil dihapus!');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return { success: false, error: err.message };
    }
  }, [showToast]);

  // ==================== PBI-09: INTEREST & MUTUAL MATCH CRUD =============
  /**
   * Fetch interests from API with optional query filters.
   * @param {object} query - e.g. { companyId: 1 } or { partnerId: 2 } or { status: 'PENDING' }
   */
  const fetchInterests = useCallback(async (query = {}) => {
    try {
      const params = new URLSearchParams(
        Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''),
      );
      const qs = params.toString();
      const res = await fetch(`${API_BASE}/interests${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setInterests(data);
      return data;
    } catch (err) {
      console.warn('[Co-Care] Gagal memuat interests:', err);
      return [];
    }
  }, []);

  /**
   * Get a single interest by ID.
   */
  const getInterest = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/interests/${id}`, { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [showToast]);

  /**
   * Send a new interest (Create).
   * Calls POST /api/interests with duplicate-active validation on the backend.
   */
  const sendInterest = useCallback(async ({ programId, partnerId, note }) => {
    if (!currentUser || currentUser.role !== 'Perusahaan') {
      showToast('Hanya akun Perusahaan yang dapat mengajukan ketertarikan.', 'fa-circle-exclamation');
      return null;
    }
    try {
      const res = await fetch(`${API_BASE}/interests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: currentUser.id,
          companyName: currentUser.org || currentUser.name,
          partnerId,
          programId,
          note: note || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim ketertarikan.');
      setInterests((prev) => [data, ...prev]);
      closeModal();
      showToast('Sinyal ketertarikan resmi berhasil diajukan ke mitra pelaksana!');
      return data;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [currentUser, closeModal, showToast]);

  /**
   * Update an interest's status and/or reason (PATCH).
   * Used for: ACCEPT, REJECT, CANCEL actions.
   */
  const updateInterestStatus = useCallback(async (interestId, status, reason = '') => {
    try {
      const res = await fetch(`${API_BASE}/interests/${interestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status ketertarikan.');
      setInterests((prev) => prev.map((item) => (String(item.id) === String(interestId) ? data : item)));

      const labels = {
        ACCEPTED: 'Ketertarikan berhasil diterima! Mutual match terbentuk.',
        REJECTED: 'Ketertarikan telah ditolak.',
        CANCELLED: 'Pengajuan ketertarikan berhasil dibatalkan.',
      };
      showToast(labels[status] || 'Status ketertarikan diperbarui.');
      return data;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [showToast]);

  /**
   * Hard-delete an interest record (DELETE).
   */
  const deleteInterestData = useCallback(async (interestId) => {
    try {
      const res = await fetch(`${API_BASE}/interests/${interestId}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal menghapus data ketertarikan.');
      }
      setInterests((prev) => prev.filter((item) => String(item.id) !== String(interestId)));
      showToast('Riwayat ketertarikan berhasil dihapus.');
      return true;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return false;
    }
  }, [showToast]);

  // ==================== PBI: WORKSPACE (RUANG PROYEK) CRUD =============
  /**
   * Fetch workspaces from API with optional query filters.
   * @param {object} query - e.g. { companyId: 1 } or { partnerId: 2 } or { status: 'ACTIVE' }
   */
  const fetchWorkspaces = useCallback(async (query = {}) => {
    try {
      const params = new URLSearchParams(
        Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')
      );
      const qs = params.toString();
      const res = await fetch(`${API_BASE}/workspaces${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setWorkspaces(data);
      return data;
    } catch (err) {
      console.warn('[Co-Care] Gagal memuat workspaces:', err);
      return [];
    }
  }, []);

  /**
   * Get a single workspace by ID.
   */
  const getWorkspace = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/workspaces/${id}`, { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [showToast]);

  /**
   * Create a new workspace (only allowed from Mutual Match / ACCEPTED interests).
   */
  const createWorkspace = useCallback(async (payload) => {
    try {
      const res = await fetch(`${API_BASE}/workspaces`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat ruang proyek.');
      setWorkspaces((prev) => [data, ...prev]);
      setSelectedWorkspaceId(data.id);
      closeModal();
      showToast(`Ruang proyek "${data.name}" berhasil dibuat!`);
      return data;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [closeModal, showToast]);

  /**
   * Update workspace metadata.
   */
  const updateWorkspace = useCallback(async (id, payload) => {
    try {
      const res = await fetch(`${API_BASE}/workspaces/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui ruang proyek.');
      setWorkspaces((prev) => prev.map((w) => (String(w.id) === String(id) ? data : w)));
      setWorkspaceData((prev) => ({
        ...prev,
        projectName: data.name || prev.projectName,
      }));
      closeModal();
      showToast('Informasi ruang proyek berhasil diperbarui.');
      return data;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [closeModal, showToast]);

  /**
   * Archive a workspace (change status to ARCHIVED).
   */
  const archiveWorkspace = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/workspaces/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ARCHIVED' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengarsipkan ruang proyek.');
      setWorkspaces((prev) => prev.map((w) => (String(w.id) === String(id) ? data : w)));
      setWorkspaceData((prev) => ({ ...prev, status: 'Diarsipkan' }));
      showToast('Ruang proyek berhasil diarsipkan.');
      return data;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return null;
    }
  }, [showToast]);

  /**
   * Hard-delete a workspace (protected if it has documents, budgets, or reports).
   */
  const deleteWorkspace = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/workspaces/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal menghapus ruang proyek.');
      }
      setWorkspaces((prev) => prev.filter((w) => String(w.id) !== String(id)));
      showToast('Ruang proyek berhasil dihapus.');
      return true;
    } catch (err) {
      showToast(err.message, 'fa-circle-exclamation');
      return false;
    }
  }, [showToast]);

  // Legacy alias kept for backward compat (old submitInterest signature)
  const submitInterest = useCallback((noteOrProgramId, maybeNote) => {
    // Support both old call patterns:
    //   submitInterest(note)                     → old context signature
    //   submitInterest(programId, note)           → old InterestModal call
    const programId = typeof maybeNote === 'string' ? noteOrProgramId : selectedProgramId;
    const note = typeof maybeNote === 'string' ? maybeNote : noteOrProgramId;
    const prog = programs.find((p) => p.id === programId) || programs[0];
    if (!prog) return;
    sendInterest({ programId: prog.id, partnerId: prog.partnerId, note });
  }, [selectedProgramId, programs, sendInterest]);

  // PBI-07: Save Matching Criteria
  const saveMatchingCriteria = useCallback(async ({ title, sdgs, locations, budgetMin, budgetMax, category, notes }) => {
    if (currentRole !== 'Perusahaan' && currentRole !== 'Admin') {
      const msg = "Akses ditolak: Hanya pengguna dengan peran Perusahaan yang berwenang menetapkan kriteria matching.";
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    if (currentUser?.status && currentUser.status !== 'Aktif') {
      const msg = `Akses ditolak: Akun Anda saat ini berstatus '${currentUser.status}'. Hanya akun aktif yang dapat menyimpan kriteria matching.`;
      showToast(msg, "fa-circle-exclamation");
      return { success: false, error: msg };
    }

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('cocare_token') : null;
      const headers = {
        'Content-Type': 'application/json',
        'x-user-role': currentRole,
      };
      if (currentUser?.email) headers['x-user-email'] = currentUser.email;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/matching-criteria`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title,
          sdgs,
          locations,
          budgetMin,
          budgetMax,
          category,
          notes,
          userId: currentUser?.id,
          userEmail: currentUser?.email,
          companyName: currentUser?.org,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan kriteria matching.');

      setMatchingCriteria((prev) => [data, ...prev]);
      closeModal();
      showToast(`Kriteria matching CSR "${data.title || 'Baru'}" berhasil disimpan!`);
      return { success: true, criteria: data };
    } catch (err) {
      showToast(err.message, "fa-circle-exclamation");
      return { success: false, error: err.message };
    }
  }, [currentRole, currentUser, closeModal, showToast]);

  const value = {
    currentView,
    switchView,
    currentRole,
    selectRole,
    switchRole: selectRole,
    currentUser,
    isAuthChecked,
    checkViewPermission,
    loginUser,
    registerUser,
    logoutUser,
    isPbiDrawerOpen,
    togglePbiDrawer,
    savedSubTab,
    setSavedSubTab,
    workspaceTab,
    setWorkspaceTab,
    adminTab,
    setAdminTab,
    programs,
    partners,
    setPartners,
    refreshPartners,
    savedProgramIds,
    interests,
    workspaces,
    selectedWorkspaceId,
    setSelectedWorkspaceId,
    workspaceData,
    adminData,
    setAdminData,
    users,
    setUsers,
    getAuthHeaders,
    matchingCriteria,
    setMatchingCriteria,
    saveMatchingCriteria,
    activeModal,
    openModal,
    closeModal,
    selectedProgramId,
    selectedPartnerId,
    toasts,
    showToast,
    categoryFilter,
    setCategoryFilter,
    searchKeyword,
    setSearchKeyword,
    toggleBookmark,
    shortlists,
    setShortlists,
    recommendations,
    setRecommendations,
    isShortlistLoading,
    fetchShortlist,
    fetchRecommendations,
    addToShortlist,
    updateShortlist,
    removeFromShortlist,
    reorderShortlist,
    compareCandidates,
    activeModal,
    openModal,
    closeModal,
    selectedProgramId,
    selectedPartnerId,
    toasts,
    showToast,
    categoryFilter,
    setCategoryFilter,
    searchKeyword,
    setSearchKeyword,
    toggleBookmark,
    isMembersLoading,
    membersError,
    fetchWorkspaceMembers,
    addWorkspaceMember,
    createWorkspaceTask,
    updateWorkspaceTask,
    cancelWorkspaceTask,
    deleteOrArchiveWorkspaceTask,
    updateWorkspaceMemberRole,
    removeWorkspaceMember,
    addWorkspaceDocument,
    updateWorkspaceDocument,
    removeWorkspaceDocument,
    createWorkspaceTask,
    updateWorkspaceTask,
    cancelWorkspaceTask,
    deleteOrArchiveWorkspaceTask,
    fetchReportReviews,
    submitReportReview,
    updateDraftReportReview,
    deleteDraftReportReview,
    fetchEsgReports,
    createEsgReport,
    updateEsgReport,
    createEsgCorrection,
    deleteEsgReport,
    toggleTaskStatus,
    createWorkspaceBudgetItem,
    updateWorkspaceBudgetItem,
    approveWorkspaceBudgetItem,
    deleteOrReviseWorkspaceBudgetItem,
    updateWorkspaceDisbursement,
    sendWorkspaceMessage,
    createProgram,
    updateProgram,
    deleteProgram,
    fetchBeneficiaries,
    addBeneficiary,
    updateBeneficiary,
    deleteBeneficiary,
    submitInterest,
    fetchInterests,
    getInterest,
    sendInterest,
    updateInterestStatus,
    deleteInterestData,
    fetchWorkspaces,
    getWorkspace,
    createWorkspace,
    updateWorkspace,
    archiveWorkspace,
    deleteWorkspace,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within an AppProvider');
  return ctx;
}

