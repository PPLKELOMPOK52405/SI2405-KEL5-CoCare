/* ==========================================================================
   CO-CARE - CSR COLLABORATION PLATFORM
   Interactive Frontend Logic (Vanilla JS)
   Covers all 28 PBIs, Structured UX Workflows & Local Storage
   ========================================================================== */

// --- Initial Mock Data Store ---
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
    reputationScore: 98,
    userId: 2,
    ownerName: "Siti Rahmawati, S.Hut",
    ownerEmail: "siti@hutanlestari.org",
    contactPhone: "+62 812-3456-7890",
    status: "active",
    createdAt: "2026-01-10T09:00:00.000Z"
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
    reputationScore: 96,
    userId: 10,
    ownerName: "Budi Santoso",
    ownerEmail: "budi@tirtamandiri.org",
    contactPhone: "+62 813-9876-5432",
    status: "active",
    createdAt: "2026-01-12T10:30:00.000Z"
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
    reputationScore: 92,
    userId: 11,
    ownerName: "Rian Hidayat",
    ownerEmail: "rian@generasimaju.id",
    contactPhone: "+62 821-4567-8901",
    status: "active",
    createdAt: "2026-02-01T14:00:00.000Z"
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
    reputationScore: 90,
    userId: 12,
    ownerName: "Ni Wayan Eka",
    ownerEmail: "eka@kreasidaurhijau.org",
    contactPhone: "+62 819-2345-6789",
    status: "active",
    createdAt: "2026-02-10T11:20:00.000Z"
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
    reputationScore: 94,
    userId: 13,
    ownerName: "Andi Mallarangeng",
    ownerEmail: "andi@sahabatbumi.org",
    contactPhone: "+62 852-3456-7890",
    status: "active",
    createdAt: "2026-02-15T09:45:00.000Z"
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
    reputationScore: 97,
    userId: 14,
    ownerName: "Maria Fransiska",
    ownerEmail: "maria@sehatanakbangsa.org",
    contactPhone: "+62 878-1234-5678",
    status: "active",
    createdAt: "2026-02-20T16:15:00.000Z"
  },
  {
    id: 7,
    name: "Yayasan Bina Swadaya Mandiri",
    focus: "Pemberdayaan Masyarakat Desa & UMKM",
    location: "Sleman, DI Yogyakarta",
    experienceYears: 3,
    programsCount: 0,
    verifiedBadge: "Silver Verified",
    legalStatus: "Terverifikasi Kemenkumham",
    logo: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80",
    desc: "Lembaga pendampingan kewirausahaan sosial dan inkubasi usaha mikro masyarakat perdesaan.",
    npwp: "03.119.821.5-541.000",
    kemenkumham: "AHU-0062114.AH.01.04.Tahun 2023",
    reputationScore: 88,
    userId: 2,
    ownerName: "Siti Rahmawati, S.Hut",
    ownerEmail: "siti@hutanlestari.org",
    contactPhone: "+62 812-3456-7890",
    status: "active",
    createdAt: "2026-03-01T10:00:00.000Z"
  }
];

// Utility: Escape HTML to prevent XSS
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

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
  { id: 10, name: "Hendra Wijaya", email: "pending@mitra.org", role: "Mitra", org: "Yayasan Samudera Biru", status: "Menunggu Review" }
];

// App State Store with LocalStorage fallback
const AppState = {
  currentView: 'landing', // 'landing' | 'explore' | 'mitra' | 'saved' | 'dash-company' | 'workspace' | 'dash-admin'
  savedSubTab: 'saved',   // 'saved' | 'interests' | 'mutual' | 'collabs'
  currentRole: 'Pengunjung', // 'Pengunjung' | 'Perusahaan' | 'Mitra' | 'Admin'
  currentUser: {
    id: 0,
    name: 'Pengunjung Publik',
    email: '',
    role: 'Pengunjung',
    org: ''
  },
  partnerFilterTab: 'all', // 'all' | 'my' | 'active' | 'inactive'
  partnerSearchQuery: '',
  editingPartnerId: null,
  deletingPartnerId: null,
  users: JSON.parse(localStorage.getItem('cocare_users')) || defaultUsers,
  programs: JSON.parse(localStorage.getItem('cocare_programs')) || defaultPrograms,
  partners: JSON.parse(localStorage.getItem('cocare_partners')) || defaultPartners,
  savedProgramIds: JSON.parse(localStorage.getItem('cocare_saved')) || [1, 2, 4],
  interests: JSON.parse(localStorage.getItem('cocare_interests')) || [
    { id: 101, programId: 1, companyName: "PT Pertiwi Nusantara", date: "10 Okt 2026", status: "Mutual Match", note: "Tertarik mendanai 10.000 bibit mangrove dan pengembangan sentra silvofishery." },
    { id: 102, programId: 2, companyName: "PT Pertiwi Nusantara", date: "11 Okt 2026", status: "Menunggu Respon Mitra", note: "Tertarik dengan penyediaan filter air bersih energi surya 3 dusun." }
  ],
  workspaceData: JSON.parse(localStorage.getItem('cocare_workspace')) || {
    projectName: "Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon",
    company: "PT Pertiwi Nusantara",
    partner: "Yayasan Hutan Lestari Indonesia",
    progressPercent: 68,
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
      { id: 1, text: "Penanaman 5.000 bibit mangrove kloter pertama", completed: true, milestone: "Tahap 1 - Penanaman Awal" },
      { id: 2, text: "Pemasangan pemecah ombak bambu sepanjang 400 meter", completed: true, milestone: "Tahap 1 - Proteksi Fisik" },
      { id: 3, text: "Pelatihan pengolahan kepiting silvofishery kelompok nelayan", completed: true, milestone: "Tahap 2 - Pemberdayaan" },
      { id: 4, text: "Penanaman 10.000 bibit mangrove kloter kedua", completed: false, milestone: "Tahap 2 - Penanaman Lanjutan" },
      { id: 5, text: "Audit kelangsungan hidup bibit (survival rate audit) ke-3", completed: false, milestone: "Tahap 3 - Evaluasi Akhir" }
    ],
    budgetItems: [
      { pos: "Pengadaan Bibit Rhizophora (15.000 pohon)", plan: 300000000, realized: 300000000, status: "Selesai 100%" },
      { pos: "Pemecah Ombak Bambu & Logistik Lapangan", plan: 200000000, realized: 200000000, status: "Selesai 100%" },
      { pos: "Pelatihan Nelayan & Bibit Kepiting Bakau", plan: 150000000, realized: 75000000, status: "Berjalan 50%" },
      { pos: "Monitoring Ilmiah & Laporan ESG", plan: 100000000, realized: 25000000, status: "Berjalan 25%" }
    ],
    disbursements: [
      { termin: "Termin 1 (Uang Muka 40%)", amount: "Rp 300.000.000", date: "20 Jan 2026", status: "Dicairkan", proof: "Bukti_Transfer_Termin1.pdf" },
      { termin: "Termin 2 (Progress 50% - 40%)", amount: "Rp 300.000.000", date: "15 Apr 2026", status: "Dicairkan", proof: "Bukti_Transfer_Termin2.pdf" },
      { termin: "Termin 3 (Pelunasan Akhir 20%)", amount: "Rp 150.000.000", date: "Menunggu Laporan Akhir", status: "Menunggu Verifikasi", proof: "-" }
    ],
    proofs: [
      { id: 1, title: "Nota Pembelian Bibit Mangrove CV Tani Bahari", amount: "Rp 180.000.000", date: "22 Jan 2026", file: "Invoice_Bibit_1.pdf" },
      { id: 2, title: "Kwitansi Upah Tenaga Kerja Tanam Warga Sayung", amount: "Rp 65.000.000", date: "10 Feb 2026", file: "Kwitansi_Padat_Karya.pdf" },
      { id: 3, title: "Nota Bambu Pemecah Ombak & Pasak", amount: "Rp 95.000.000", date: "28 Feb 2026", file: "Nota_Bambu_Pemecah.pdf" }
    ],
    progressReports: [
      { id: 1, title: "Laporan Kemajuan Triwulan I (Jan - Mar 2026)", submitDate: "05 Apr 2026", status: "Disetujui Perusahaan", doc: "Laporan_Triwulan_1_Mangrove.pdf", notes: "Target penanaman kloter 1 terpenuhi dengan baik." },
      { id: 2, title: "Laporan Kemajuan Triwulan II (Apr - Jun 2026)", submitDate: "10 Jul 2026", status: "Disetujui Perusahaan", doc: "Laporan_Triwulan_2_Mangrove.pdf", notes: "Pelatihan silvofishery berjalan sesuai jadwal." }
    ],
    impactMetrics: [
      { metric: "Bibit Mangrove Tertanam", val: "10.000 dari 15.000 Pohon", status: "66.7% Tercapai" },
      { metric: "Estimasi Penyerapan Karbon", val: "128 Ton CO2 eq / tahun", status: "On-Track" },
      { metric: "Kelompok Nelayan Terbina", val: "4 Kelompok (60 Nelayan)", status: "100% Tercapai" },
      { metric: "Panjang Pantai Terlindungi", val: "400 Meter Garis Pantai", status: "100% Tercapai" }
    ]
  },
  adminData: JSON.parse(localStorage.getItem('cocare_admin')) || {
    verifications: [
      { id: 1, orgName: "Yayasan Sahabat Samudera Biru", type: "Mitra Pelaksana", date: "10 Okt 2026", docs: "NPWP, NIB, Akta Kemenkumham", status: "Menunggu Verifikasi" },
      { id: 2, orgName: "PT Energi Nusantara Hijau", type: "Perusahaan CSR", date: "09 Okt 2026", docs: "NIB, NPWP Perusahaan", status: "Menunggu Verifikasi" }
    ],
    abuseReports: [
      { id: 1, reportedName: "Program Bantuan Ternak Fiktif", reporter: "PT Mitra Sejati", reason: "Indikasi proposal duplikasi dari platform lain", date: "08 Okt 2026", status: "Penyelidikan", action: "Menunggu Tindak Lanjut" }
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
  }
};

// --- Storage Persistence Helper ---
function persistData() {
  localStorage.setItem('cocare_programs', JSON.stringify(AppState.programs));
  localStorage.setItem('cocare_partners', JSON.stringify(AppState.partners));
  localStorage.setItem('cocare_saved', JSON.stringify(AppState.savedProgramIds));
  localStorage.setItem('cocare_interests', JSON.stringify(AppState.interests));
  localStorage.setItem('cocare_workspace', JSON.stringify(AppState.workspaceData));
  localStorage.setItem('cocare_admin', JSON.stringify(AppState.adminData));
  localStorage.setItem('cocare_users', JSON.stringify(AppState.users));
  scheduleServerSync();
}

// --- Backend Sync (Express API, same origin) ---
const API_BASE = '/api';
const SYNCED_KEYS = ['programs', 'partners', 'savedProgramIds', 'interests', 'workspaceData', 'adminData', 'users'];
let serverSyncTimer = null;

// Batches rapid edits (e.g. ticking several tasks) into one PUT.
function scheduleServerSync() {
  clearTimeout(serverSyncTimer);
  serverSyncTimer = setTimeout(async () => {
    const payload = Object.fromEntries(SYNCED_KEYS.map(k => [k, AppState[k]]));
    try {
      const res = await fetch(`${API_BASE}/state`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      console.warn('[Co-Care] Gagal sinkron ke server, data tetap tersimpan lokal.', err);
    }
  }, 400);
}

async function hydrateFromServer() {
  try {
    const res = await fetch(`${API_BASE}/state`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    SYNCED_KEYS.forEach(k => { if (data[k] !== undefined) AppState[k] = data[k]; });
    // Workspace tab is UI-only; keep the default if the server copy lacks it.
    if (!AppState.workspaceData.currentTab) AppState.workspaceData.currentTab = 'ws-ringkasan';
  } catch (err) {
    console.warn('[Co-Care] Server tidak tersedia, memakai data lokal.', err);
  }
}

// --- Navigation & Context Breadcrumb Switching ---
function switchView(viewName) {
  if (AppState.currentRole === 'Pengunjung' && viewName === 'saved') {
    viewName = 'landing';
  }

  AppState.currentView = viewName;
  
  // Hide all views
  document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
  
  // Show target view
  const target = document.getElementById(`view-${viewName}`);
  if (target) {
    target.classList.add('active');
  }

  // Re-render nav for current role (keeps active state in sync)
  renderNavForRole();

  // Update Breadcrumb context
  updateBreadcrumb(viewName);

  // Re-render components based on current view
  if (viewName === 'landing') {
    renderLandingView();
  } else if (viewName === 'explore') {
    renderExploreView();
  } else if (viewName === 'mitra') {
    renderPartnersView();
  } else if (viewName === 'saved') {
    renderSavedDarkView();
  } else if (viewName === 'dash-company') {
    renderCompanyDashboard();
  } else if (viewName === 'workspace') {
    renderWorkspace();
  } else if (viewName === 'dash-admin') {
    renderAdminDashboard();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateBreadcrumb(viewName) {
  const bar = document.querySelector('.context-breadcrumb-bar');
  if (bar) {
    bar.style.display = (viewName === 'landing') ? 'none' : 'block';
  }

  const trail = document.getElementById('breadcrumbTrail');
  if (!trail) return;

  const labels = {
    'landing':      'Beranda',
    'explore':      'Jelajahi Program CSR',
    'mitra':        'Direktori Mitra Pelaksana',
    'saved':        'Program Pilihanmu (Shortlist)',
    'dash-company': 'Dashboard Perusahaan CSR',
    'workspace':    'Ruang Kolaborasi Proyek',
    'dash-admin':   'Portal Super Admin & Tata Kelola'
  };

  trail.innerHTML = `
    <a href="javascript:void(0)" onclick="switchView('landing')">Co-Care</a>
    <i class="fa-solid fa-chevron-right text-xs text-muted" style="font-size: 0.65rem;"></i>
    <span class="font-semibold text-primary">${labels[viewName] || viewName}</span>
  `;
}

// ==========================================================================
// ROLE-BASED NAVIGATION RENDERER
// Rebuilds the nav hub based on AppState.currentRole
// ==========================================================================
function renderNavForRole() {
  const nav = document.getElementById('mainNavHub');
  if (!nav) return;

  const role = AppState.currentRole;
  const currentView = AppState.currentView;

  // Helper: build a nav cluster HTML string
  const cluster = (links) => `
    <div class="nav-cluster">
      ${links.map(l => `
        <a href="javascript:void(0)"
           class="nav-link ${currentView === l.view ? 'active' : ''}"
           data-view="${l.view}"
           onclick="switchView('${l.view}')">
          ${l.symbol ? `<svg class="line-icon" aria-hidden="true"><use href="#icon-${l.symbol}"></use></svg>` : ''}
          ${l.icon ? `<i class="${l.icon}"></i>` : ''}
          ${l.label}
          ${l.badge ? `<span class="badge-counter" id="savedNavBadge">${AppState.savedProgramIds.length}</span>` : ''}
        </a>
      `).join('')}
    </div>
  `;

  if (role === 'Pengunjung') {
    nav.innerHTML = cluster([
      { view: 'landing', label: 'Beranda' },
      { view: 'explore', label: 'Jelajahi program' },
      { view: 'mitra', label: 'Mitra pelaksana' }
    ]);

  // ── PERUSAHAAN ─────────────────────────────────────────────────────────
  } else if (role === 'Perusahaan') {
    nav.innerHTML =
      cluster([
        { view: 'landing',  label: 'Beranda' },
        { view: 'explore',  label: 'Jelajahi Program' },
        { view: 'mitra',    label: 'Mitra CSR' },
      ]) +
      cluster([
        { view: 'saved',     label: 'Shortlist', badge: true },
        { view: 'workspace', label: 'Ruang Kolaborasi', icon: 'fa-solid fa-handshake' },
      ]) +
      cluster([
        { view: 'dash-company', label: 'Dashboard Saya', icon: 'fa-solid fa-chart-pie' },
      ]);

  // ── MITRA PELAKSANA ────────────────────────────────────────────────────
  } else if (role === 'Mitra') {
    nav.innerHTML =
      cluster([
        { view: 'landing',  label: 'Beranda' },
        { view: 'mitra',    label: 'Profil & Direktori', icon: 'fa-solid fa-id-card' },
      ]) +
      cluster([
        { view: 'workspace', label: 'Ruang Kolaborasi', icon: 'fa-solid fa-handshake' },
      ]);

  // ── SUPER ADMIN ────────────────────────────────────────────────────────
  } else if (role === 'Admin') {
    nav.innerHTML =
      cluster([
        { view: 'landing', label: 'Beranda' },
      ]) +
      cluster([
        { view: 'dash-admin', label: 'Portal Admin', icon: 'fa-solid fa-user-shield' },
      ]);
  }
}


// --- Toast Notification ---
function showToast(message, icon = "fa-check-circle") {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i class="fa-solid ${icon} text-green"></i> <span>${message}</span>`;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(15px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// --- Bookmark / Save Toggle (Synced with Ref Image 3) ---
function toggleBookmark(programId, event) {
  if (event) event.stopPropagation();
  
  const id = Number(programId);
  const index = AppState.savedProgramIds.indexOf(id);
  
  if (index > -1) {
    AppState.savedProgramIds.splice(index, 1);
    showToast("Program dihapus dari daftar shortlist.", "fa-bookmark");
  } else {
    AppState.savedProgramIds.push(id);
    showToast("Program berhasil disimpan ke shortlist!", "fa-bookmark");
  }
  
  persistData();
  updateSavedBadgeCount();
  
  // Re-render active view
  if (AppState.currentView === 'explore') {
    filterAndRenderPrograms();
  } else if (AppState.currentView === 'landing') {
    renderLandingPopularCarousel();
  } else if (AppState.currentView === 'saved') {
    renderSavedItems();
  }
}

function updateSavedBadgeCount() {
  const count = AppState.savedProgramIds.length;
  const badge = document.getElementById('savedNavBadge');
  if (badge) badge.textContent = count;
  
  const darkMenuCount = document.getElementById('darkSavedCounter');
  if (darkMenuCount) darkMenuCount.textContent = count;
}

// ==========================================================================
// RENDER: LANDING PAGE (Ref Image 1 & 2)
// ==========================================================================
function renderLandingView() {
  renderLandingPopularCarousel();
  renderLandingMetrics();
  updateSavedBadgeCount();
}

function renderLandingMetrics() {
  const beneficiaries = AppState.programs.reduce(
    (total, program) => total + (Number(program.beneficiariesCount) || 0),
    0
  );
  const metrics = {
    landingMetricPrograms: `${AppState.programs.length}`,
    landingMetricCategories: `${new Set(AppState.programs.map(program => program.category)).size}`,
    landingMetricPartners: `${AppState.partners.length}`,
    landingMetricBeneficiaries: new Intl.NumberFormat('id-ID').format(beneficiaries)
  };

  Object.entries(metrics).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });
}

function renderLandingPopularCarousel() {
  const container = document.getElementById('landingPopularCarousel');
  if (!container) return;
  
  container.innerHTML = AppState.programs.slice(0, 5).map(prog => {
    const isSaved = AppState.savedProgramIds.includes(prog.id);
    return `
      <div class="popular-item-card" onclick="openProgramDetailModal(${prog.id})">
        <div class="popular-card-media">
          <img src="${prog.img}" alt="${prog.title}" loading="lazy">
          <button class="popular-bookmark-btn ${isSaved ? 'saved' : ''}" onclick="toggleBookmark(${prog.id}, event)" title="Simpan Program" aria-label="${isSaved ? 'Hapus dari' : 'Simpan ke'} shortlist">
            <svg class="line-icon"><use href="#icon-bookmark"></use></svg>
          </button>
        </div>
        <div class="popular-card-meta">
          <span class="popular-card-category">${prog.category}</span>
          <h4 class="popular-card-title">${prog.title}</h4>
          <p class="popular-card-sub">
            <span class="partner-name">${prog.partner}</span>
            <span class="meta-dot">•</span>
            <span class="location-name">${prog.location}</span>
          </p>
          <div class="popular-card-footer">
            <div class="budget-col">
              <span class="budget-label">Kebutuhan Anggaran</span>
              <span class="budget-val">${prog.budgetFormatted}</span>
            </div>
            <span class="match-score-badge">${prog.matchScore}% Match</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Landing search & category shortcut transitions (UX Enhancements)
function handleLandingSearch() {
  const input = document.getElementById('landingSearchInput');
  const query = input ? input.value.trim() : '';
  switchView('explore');
  const exploreInput = document.getElementById('exploreSearchInput');
  if (exploreInput) {
    exploreInput.value = query;
    filterAndRenderPrograms();
  }
}

function selectCategoryFromLanding(categoryName) {
  switchView('explore');
  const filterCat = document.getElementById('filterCategory');
  if (filterCat) {
    filterCat.value = categoryName;
    filterAndRenderPrograms();
  }
}

// ==========================================================================
// RENDER: EXPLORE / JELAJAHI PROGRAM (Structured Search & Filters)
// ==========================================================================
function renderExploreView() {
  renderExplorePopularCarousel();
  filterAndRenderPrograms();
}

function renderExplorePopularCarousel() {
  const container = document.getElementById('explorePopularCarousel');
  if (!container) return;
  
  container.innerHTML = AppState.programs.map(prog => {
    const isSaved = AppState.savedProgramIds.includes(prog.id);
    return `
      <div class="popular-item-card" onclick="openProgramDetailModal(${prog.id})">
        <div class="popular-card-media">
          <img src="${prog.img}" alt="${prog.title}" loading="lazy">
          <button class="popular-bookmark-btn ${isSaved ? 'saved' : ''}" onclick="toggleBookmark(${prog.id}, event)" title="Simpan Program">
            <i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark"></i>
          </button>
        </div>
        <div class="popular-card-meta">
          <h4 class="popular-card-title">${prog.title}</h4>
          <p class="popular-card-sub">${prog.location}</p>
          <p class="popular-card-budget">${prog.budgetFormatted}</p>
        </div>
      </div>
    `;
  }).join('');
}

function filterAndRenderPrograms() {
  const searchInput = document.getElementById('exploreSearchInput');
  const categoryFilter = document.getElementById('filterCategory');
  const locationFilter = document.getElementById('filterLocation');
  const statusFilter = document.getElementById('filterStatus');
  const sortSelect = document.getElementById('sortPrograms');
  
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const category = categoryFilter ? categoryFilter.value : 'all';
  const location = locationFilter ? locationFilter.value : 'all';
  const status = statusFilter ? statusFilter.value : 'all';
  const sortBy = sortSelect ? sortSelect.value : 'newest';

  // Render Active Filters Bar (UX Clarity)
  renderActiveFilterChips(query, category, location, status);

  let filtered = AppState.programs.filter(prog => {
    const matchQuery = prog.title.toLowerCase().includes(query) ||
                       prog.desc.toLowerCase().includes(query) ||
                       prog.partner.toLowerCase().includes(query) ||
                       prog.location.toLowerCase().includes(query);
    const matchCategory = category === 'all' || prog.category === category;
    const matchLocation = location === 'all' || prog.location.includes(location);
    const matchStatus = status === 'all' || prog.status === status;
    return matchQuery && matchCategory && matchLocation && matchStatus;
  });

  // Sorting
  if (sortBy === 'match') {
    filtered.sort((a, b) => b.matchScore - a.matchScore);
  } else if (sortBy === 'budget-low') {
    filtered.sort((a, b) => a.budget - b.budget);
  } else if (sortBy === 'budget-high') {
    filtered.sort((a, b) => b.budget - a.budget);
  } else {
    filtered.sort((a, b) => b.id - a.id);
  }

  const container = document.getElementById('exploreGridContainer');
  const countEl = document.getElementById('exploreResultCount');
  if (countEl) countEl.textContent = `Menampilkan ${filtered.length} dari ${AppState.programs.length} Program CSR`;

  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state-editorial w-full" style="grid-column: 1 / -1;">
        <div class="empty-state-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
        <h3>Tidak Ada Program yang Sesuai</h3>
        <p class="text-muted text-sm mt-1">Coba gunakan kata kunci pencarian lain atau bersihkan filter yang aktif.</p>
        <button class="btn btn-secondary btn-sm mt-4" onclick="resetExploreFilters()">
          <i class="fa-solid fa-rotate-left"></i> Reset Semua Filter
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(prog => {
    const isSaved = AppState.savedProgramIds.includes(prog.id);
    return `
      <div class="program-card">
        <div class="program-card-media">
          <img src="${prog.img}" alt="${prog.title}" loading="lazy">
          <span class="badge badge-sand card-badge-floating">${prog.category}</span>
          <button class="card-bookmark-btn ${isSaved ? 'saved' : ''}" onclick="toggleBookmark(${prog.id}, event)" title="Simpan Program">
            <i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark"></i>
          </button>
        </div>
        <div class="program-card-body">
          <div class="program-partner-name">
            <i class="fa-solid fa-shield-halved text-green"></i> ${prog.partner}
          </div>
          <h3 class="program-card-title">${prog.title}</h3>
          <p class="program-card-desc">${prog.desc}</p>
          
          <div class="program-meta-list">
            <div class="meta-info-item">
              <span class="meta-info-label">Penerima Manfaat</span>
              <span class="meta-info-val">${prog.beneficiaries}</span>
            </div>
            <div class="meta-info-item">
              <span class="meta-info-label">Anggaran CSR</span>
              <span class="meta-info-val text-green">${prog.budgetFormatted}</span>
            </div>
            <div class="meta-info-item">
              <span class="meta-info-label">Lokasi</span>
              <span class="meta-info-val">${prog.location}</span>
            </div>
            <div class="meta-info-item">
              <span class="meta-info-label">Match Score</span>
              <span class="meta-info-val text-green">${prog.matchScore}% Cocok</span>
            </div>
          </div>

          <div class="program-card-footer">
            <span class="badge ${prog.status === 'Sedang Berjalan' ? 'badge-green' : 'badge-sand'}">${prog.status}</span>
            <button class="btn btn-primary btn-sm" onclick="openProgramDetailModal(${prog.id})">
              Lihat Detail <i class="fa-solid fa-arrow-right text-xs"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderActiveFilterChips(query, category, location, status) {
  const container = document.getElementById('activeFilterChips');
  if (!container) return;

  const chips = [];
  if (query) chips.push({ label: `Pencarian: "${query}"`, clearFn: "document.getElementById('exploreSearchInput').value=''; filterAndRenderPrograms();" });
  if (category !== 'all') chips.push({ label: `Kategori: ${category}`, clearFn: "document.getElementById('filterCategory').value='all'; filterAndRenderPrograms();" });
  if (location !== 'all') chips.push({ label: `Lokasi: ${location}`, clearFn: "document.getElementById('filterLocation').value='all'; filterAndRenderPrograms();" });
  if (status !== 'all') chips.push({ label: `Status: ${status}`, clearFn: "document.getElementById('filterStatus').value='all'; filterAndRenderPrograms();" });

  if (chips.length === 0) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }

  container.classList.remove('hidden');
  container.innerHTML = `
    <span class="text-xs text-muted font-bold mr-1">Filter Aktif:</span>
    ${chips.map(c => `
      <span class="filter-chip-badge">
        ${c.label}
        <i class="fa-solid fa-xmark filter-chip-remove" onclick="${c.clearFn}"></i>
      </span>
    `).join('')}
    <button class="btn btn-secondary btn-sm" style="padding: 0.15rem 0.6rem; font-size: 0.72rem; margin-left: auto;" onclick="resetExploreFilters()">
      Reset Semua
    </button>
  `;
}

function resetExploreFilters() {
  const searchInput = document.getElementById('exploreSearchInput');
  const categoryFilter = document.getElementById('filterCategory');
  const locationFilter = document.getElementById('filterLocation');
  const statusFilter = document.getElementById('filterStatus');
  if (searchInput) searchInput.value = '';
  if (categoryFilter) categoryFilter.value = 'all';
  if (locationFilter) locationFilter.value = 'all';
  if (statusFilter) statusFilter.value = 'all';
  filterAndRenderPrograms();
  showToast("Filter pencarian direset.");
}

// ==========================================================================
// RENDER: SAVED / SHORTLIST (Ref Image 3 Dark Aesthetic)
// ==========================================================================
function renderSavedDarkView() {
  updateSavedBadgeCount();
  renderSavedItems();
}

function setSavedSubTab(tabName) {
  AppState.savedSubTab = tabName;
  
  document.querySelectorAll('.saved-tab-pill, .dark-menu-item').forEach(el => {
    el.classList.remove('active-pill');
    if (el.dataset.tab === tabName) {
      el.classList.add('active-pill');
    }
  });

  renderSavedItems();
}

function renderSavedItems() {
  const container = document.getElementById('savedResultsContainer');
  const titleEl = document.getElementById('savedSectionTitle');
  if (!container) return;

  if (AppState.savedSubTab === 'saved') {
    if (titleEl) titleEl.textContent = "Daftar Program Tersimpan (Shortlist)";
    const savedPrograms = AppState.programs.filter(p => AppState.savedProgramIds.includes(p.id));
    
    if (savedPrograms.length === 0) {
      container.innerHTML = `
        <div class="empty-state-editorial">
          <div class="empty-state-icon"><i class="fa-regular fa-bookmark text-muted"></i></div>
          <h3 style="color: #FFF;">Belum Ada Program yang Disimpan</h3>
          <p class="text-dark-secondary text-sm mt-1">Jelajahi program CSR di katalog dan klik ikon bookmark untuk memasukkannya ke shortlist.</p>
          <button class="btn btn-secondary btn-sm mt-4" onclick="switchView('explore')">Jelajahi Program Sekarang</button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="saved-items-grid">
        ${savedPrograms.map(prog => `
          <div class="dark-program-card">
            <div class="dark-card-media">
              <img src="${prog.img}" alt="${prog.title}">
              <span class="badge badge-sand card-badge-floating">${prog.category}</span>
            </div>
            <div class="dark-card-body">
              <h4 class="dark-card-title">${prog.title}</h4>
              <p class="dark-card-org">${prog.partner} • ${prog.location}</p>
              <p class="text-sm text-green font-semibold mb-2">${prog.budgetFormatted}</p>
              <div class="dark-card-actions">
                <button class="btn btn-danger btn-sm" onclick="toggleBookmark(${prog.id}, event)">
                  <i class="fa-solid fa-trash-can text-xs"></i> Hapus
                </button>
                <button class="btn btn-green btn-sm" onclick="openProgramDetailModal(${prog.id})">
                  Buka Detail & Ajukan
                </button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

  } else if (AppState.savedSubTab === 'interests') {
    if (titleEl) titleEl.textContent = "Pengajuan Ketertarikan yang Dikirim";
    container.innerHTML = `
      <div class="dash-panel" style="background: var(--bg-dark-surface); border-color: var(--border-dark);">
        <table class="editorial-table" style="color: #FFF;">
          <thead>
            <tr style="border-color: var(--border-dark);">
              <th>Program CSR</th>
              <th>Tanggal Pengajuan</th>
              <th>Status Respon</th>
              <th>Catatan Proposal</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${AppState.interests.map(item => {
              const prog = AppState.programs.find(p => p.id === item.programId) || AppState.programs[0];
              return `
                <tr>
                  <td><strong>${prog.title}</strong><br><span class="text-xs text-dark-secondary">${prog.partner}</span></td>
                  <td>${item.date}</td>
                  <td><span class="badge badge-green">${item.status}</span></td>
                  <td class="text-xs text-dark-secondary">${item.note}</td>
                  <td>
                    <button class="btn btn-secondary btn-sm" onclick="openProgramDetailModal(${prog.id})">Tinjau</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

  } else if (AppState.savedSubTab === 'mutual') {
    if (titleEl) titleEl.textContent = "Mutual Match (Saling Tertarik & Siap Kolaborasi)";
    container.innerHTML = `
      <div class="saved-items-grid">
        <div class="dark-program-card" style="border-color: var(--accent-green);">
          <div class="dark-card-media">
            <img src="${AppState.programs[0].img}" alt="Mutual Match">
            <span class="badge badge-green card-badge-floating"><i class="fa-solid fa-handshake"></i> Mutual Match 98%</span>
          </div>
          <div class="dark-card-body">
            <h4 class="dark-card-title">${AppState.programs[0].title}</h4>
            <p class="dark-card-org">${AppState.programs[0].partner}</p>
            <p class="text-sm text-dark-secondary mb-3">Kedua belah pihak telah menyetujui kriteria kolaborasi. Ruang kerja bersama siap digunakan.</p>
            <div class="dark-card-actions">
              <button class="btn btn-green w-full" onclick="switchView('workspace')">
                <i class="fa-solid fa-arrow-right-to-bracket"></i> Masuk Ruang Kolaborasi
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

  } else if (AppState.savedSubTab === 'collabs') {
    if (titleEl) titleEl.textContent = "Proyek Kolaborasi yang Sedang Berjalan";
    container.innerHTML = `
      <div class="dash-panel" style="background: var(--bg-dark-surface); border-color: var(--border-dark);">
        <div class="flex justify-between items-center mb-4">
          <div>
            <h4 style="color: #FFF;">${AppState.workspaceData.projectName}</h4>
            <p class="text-xs text-dark-secondary">Kemitraan: ${AppState.workspaceData.company} & ${AppState.workspaceData.partner}</p>
          </div>
          <span class="badge badge-green">Progress: ${AppState.workspaceData.progressPercent}% Selesai</span>
        </div>
        <button class="btn btn-green btn-sm" onclick="switchView('workspace')">
          <i class="fa-solid fa-arrow-right"></i> Buka Workspace Proyek
        </button>
      </div>
    `;
  }
}

// ==========================================================================
// PBI-01: CRUD PROFIL ORGANISASI & HAK AKSES
// ==========================================================================
function isPartnerOwner(partner) {
  if (!partner) return false;
  if (AppState.currentRole !== 'Mitra') return false;
  return (
    Number(partner.userId) === Number(AppState.currentUser.id) ||
    (partner.ownerEmail && partner.ownerEmail.toLowerCase() === (AppState.currentUser.email || '').toLowerCase()) ||
    partner.id === 1 // Yayasan Hutan Lestari Indonesia adalah akun organisasi default untuk role Mitra
  );
}

function isAdminRole() {
  return AppState.currentRole === 'Admin';
}

function canManagePartner(partner) {
  return isPartnerOwner(partner) || isAdminRole();
}

function getActiveRelationsForPartner(partner) {
  if (!partner) return { hasActiveRelations: false, activePrograms: [], hasActiveWorkspace: false };

  const activePrograms = (AppState.programs || []).filter(
    (p) => (p.partnerId === partner.id || p.partner === partner.name) && p.status !== 'Selesai'
  );

  const hasActiveWorkspace =
    AppState.workspaceData &&
    AppState.workspaceData.partner === partner.name &&
    AppState.workspaceData.status === 'Sedang Berjalan';

  const hasActiveRelations = activePrograms.length > 0 || hasActiveWorkspace;

  return {
    hasActiveRelations,
    activePrograms,
    hasActiveWorkspace,
    workspaceProject: hasActiveWorkspace ? AppState.workspaceData.projectName : null,
    reason: 'Organisasi masih memiliki program atau proyek kolaborasi yang sedang berjalan.'
  };
}

function filterPartnerTab(tabKey) {
  AppState.partnerFilterTab = tabKey;
  ['all', 'my', 'active', 'inactive'].forEach(k => {
    const btn = document.getElementById(`tabChip-${k}`);
    if (btn) btn.classList.toggle('active', k === tabKey);
  });
  renderPartnersView();
}

function handlePartnerSearch(val) {
  AppState.partnerSearchQuery = String(val || '').trim().toLowerCase();
  renderPartnersView();
}


function renderPartnersView() {
  const container = document.getElementById('partnersGridContainer');
  if (!container) return;

  // 1. Render Banner Hak Akses (Role Context)
  const bannerEl = document.getElementById('partnerRoleBanner');
  if (bannerEl) {
    if (AppState.currentRole === 'Mitra') {
      bannerEl.className = 'partner-role-banner banner-mitra mb-5';
      bannerEl.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="partner-badge-owner" style="font-size: 0.85rem; padding: 0.35rem 0.75rem;"><i class="fa-solid fa-building-user"></i> Mode Perwakilan Mitra</span>
          <div class="text-xs text-muted">
            Anda terautentikasi sebagai <strong>${AppState.currentUser.name}</strong> (${AppState.currentUser.org || 'Yayasan Hutan Lestari'}). Anda memiliki hak penuh untuk <strong>membuat</strong>, <strong>melihat</strong>, <strong>mengubah</strong>, dan <strong>menghapus/menonaktifkan</strong> profil organisasi yang Anda wakili.
          </div>
        </div>
        <button class="btn btn-green btn-sm flex-shrink-0" onclick="openCreatePartnerModal()">
          <i class="fa-solid fa-plus"></i> Tambah Profil Baru
        </button>
      `;
    } else if (AppState.currentRole === 'Admin') {
      bannerEl.className = 'partner-role-banner banner-admin mb-5';
      bannerEl.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="partner-badge-admin" style="font-size: 0.85rem; padding: 0.35rem 0.75rem;"><i class="fa-solid fa-user-shield"></i> Mode Super Admin Platform</span>
          <div class="text-xs text-muted">
            Anda memiliki wewenang administratif menyeluruh untuk mengelola seluruh profil organisasi, mengubah data legalitas, serta menonaktifkan atau menghapus profil (dengan perlindungan integritas relasi aktif).
          </div>
        </div>
        <button class="btn btn-green btn-sm flex-shrink-0" onclick="openCreatePartnerModal()">
          <i class="fa-solid fa-plus"></i> Tambah Profil Baru
        </button>
      `;
    } else if (AppState.currentRole === 'Perusahaan') {
      bannerEl.className = 'partner-role-banner mb-5';
      bannerEl.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="badge badge-sand" style="font-size: 0.82rem;"><i class="fa-solid fa-building"></i> Mode Perusahaan CSR</span>
          <div class="text-xs text-muted">
            Anda masuk sebagai sponsor CSR (<strong>PT Pertiwi Nusantara Tbk</strong>). Anda dapat melihat profil legalitas dan portofolio mitra CSR untuk keperluan seleksi dan kerjasama program.
          </div>
        </div>
        <button class="btn btn-secondary btn-sm flex-shrink-0" onclick="switchView('explore')">
          <i class="fa-solid fa-compass"></i> Jelajahi Program
        </button>
      `;
    } else {
      bannerEl.className = 'partner-role-banner mb-5';
      bannerEl.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="badge badge-outline" style="font-size: 0.82rem;"><i class="fa-solid fa-globe"></i> Mode Pengunjung Publik</span>
          <div class="text-xs text-muted">
            Jelajahi profil mitra pelaksana terverifikasi. Untuk mengelola atau mendaftarkan profil organisasi, silakan gunakan akun perwakilan mitra atau super admin.
          </div>
        </div>
        <button class="btn btn-secondary btn-sm flex-shrink-0" onclick="toggleRoleModal()">
          <i class="fa-solid fa-user-gear"></i> Ganti Role
        </button>
      `;
    }
  }

  // 2. Update Tab Counts
  const totalAll = AppState.partners.length;
  const totalMy = AppState.partners.filter(p => isPartnerOwner(p)).length;
  const totalActive = AppState.partners.filter(p => p.status !== 'inactive').length;
  const totalInactive = AppState.partners.filter(p => p.status === 'inactive').length;

  const countAllEl = document.getElementById('partnerCountAll');
  if (countAllEl) countAllEl.textContent = totalAll;
  const countMyEl = document.getElementById('partnerCountMy');
  if (countMyEl) countMyEl.textContent = totalMy;
  const countActiveEl = document.getElementById('partnerCountActive');
  if (countActiveEl) countActiveEl.textContent = totalActive;
  const countInactiveEl = document.getElementById('partnerCountInactive');
  if (countInactiveEl) countInactiveEl.textContent = totalInactive;

  // 3. Filter Partners List
  let list = AppState.partners;

  if (AppState.partnerFilterTab === 'my') {
    list = list.filter(p => isPartnerOwner(p));
  } else if (AppState.partnerFilterTab === 'active') {
    list = list.filter(p => p.status !== 'inactive');
  } else if (AppState.partnerFilterTab === 'inactive') {
    list = list.filter(p => p.status === 'inactive');
  }

  if (AppState.partnerSearchQuery) {
    const q = AppState.partnerSearchQuery;
    list = list.filter(p =>
      [p.name, p.focus, p.location, p.desc, p.ownerName, p.ownerEmail].some(f =>
        String(f || '').toLowerCase().includes(q)
      )
    );
  }

  if (list.length === 0) {
    container.innerHTML = `
      <div class="col-span-full p-8 text-center" style="background: var(--bg-card); border-radius: var(--radius-lg); border: 1px dashed var(--border-color); grid-column: 1 / -1;">
        <i class="fa-solid fa-building-circle-exclamation text-3xl text-muted mb-2"></i>
        <h4 class="font-bold text-base">Tidak ada profil organisasi yang sesuai</h4>
        <p class="text-xs text-muted mt-1">Coba sesuaikan kata kunci pencarian atau tab filter yang aktif.</p>
        <button class="btn btn-secondary btn-sm mt-4" onclick="filterPartnerTab('all'); document.getElementById('partnerSearchInput').value=''; handlePartnerSearch('');">
          Reset Filter
        </button>
      </div>
    `;
    return;
  }

  // 4. Render Partner Cards
  container.innerHTML = list.map(partner => {
    const isOwner = isPartnerOwner(partner);
    const isAdmin = isAdminRole();
    const canManage = isOwner || isAdmin;
    const rel = getActiveRelationsForPartner(partner);
    const isInactive = partner.status === 'inactive';

    return `
      <div class="partner-card ${isInactive ? 'opacity-75' : ''}" style="${isOwner ? 'border-color: #B8D6B2; background: #FCFDFB;' : ''}">
        <div class="partner-card-head">
          <img src="${partner.logo || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80'}" alt="${partner.name}" class="partner-logo-box">
          <div style="flex: 1; min-width: 0;">
            <div class="flex items-center gap-1.5 flex-wrap mb-1">
              ${isInactive ? '<span class="partner-badge-status-inactive"><i class="fa-solid fa-ban"></i> Nonaktif</span>' : '<span class="partner-badge-status-active"><i class="fa-solid fa-circle-check"></i> Aktif</span>'}
              <span class="partner-focus-badge"><i class="fa-solid fa-certificate"></i> ${partner.verifiedBadge || 'Terverifikasi'}</span>
              ${isOwner ? '<span class="partner-badge-owner"><i class="fa-solid fa-star"></i> Organisasi Anda</span>' : ''}
              ${isAdmin ? '<span class="partner-badge-admin"><i class="fa-solid fa-shield-halved"></i> Kontrol Admin</span>' : ''}
            </div>
            <h3 class="partner-name" style="font-size: 1.15rem; font-weight: 800; line-height: 1.3;">${partner.name}</h3>
            <p class="text-xs text-muted mt-0.5"><i class="fa-solid fa-location-dot"></i> ${partner.location}</p>
          </div>
        </div>
        
        <p class="partner-desc">${partner.desc}</p>
        
        <div class="p-2 mb-3" style="background: var(--bg-surface); border-radius: 8px; font-size: 0.76rem; border: 1px solid rgba(0,0,0,0.04);">
          <div class="text-muted"><i class="fa-solid fa-user-tie text-green"></i> PIC Perwakilan: <strong class="text-dark">${partner.ownerName || 'Siti Rahmawati, S.Hut'}</strong></div>
          <div class="text-muted mt-0.5"><i class="fa-regular fa-envelope"></i> ${partner.ownerEmail || 'siti@hutanlestari.org'}</div>
          ${partner.contactPhone ? `<div class="text-muted mt-0.5"><i class="fa-solid fa-phone"></i> ${partner.contactPhone}</div>` : ''}
        </div>

        <div class="partner-stats-row">
          <div>
            <span class="text-xs text-muted">Pengalaman</span>
            <p class="font-bold text-sm">${partner.experienceYears || 0} Tahun</p>
          </div>
          <div>
            <span class="text-xs text-muted">Program</span>
            <p class="font-bold text-sm">${partner.programsCount || 0} Proyek</p>
          </div>
          <div>
            <span class="text-xs text-muted">Kredibilitas</span>
            <p class="font-bold text-sm text-green">${partner.reputationScore || 90}/100</p>
          </div>
        </div>

        ${rel.hasActiveRelations ? `
          <div class="mb-3 px-2 py-1.5" style="background: #F0FDF4; border-radius: 6px; font-size: 0.72rem; color: #166534; display: flex; align-items: center; gap: 0.4rem;">
            <i class="fa-solid fa-diagram-project"></i>
            <span>Menjalankan <strong>${rel.activePrograms.length} program aktif</strong> &amp; proyek kolaborasi.</span>
          </div>
        ` : ''}

        <div class="flex items-center justify-between gap-2 mt-3 pt-2" style="border-top: 1px solid var(--border-color); flex-wrap: wrap;">
          <button class="btn btn-secondary btn-sm" onclick="openPartnerDetailModal(${partner.id})" title="Lihat profil lengkap dan dokumen legalitas">
            <i class="fa-solid fa-eye"></i> Detail
          </button>
          
          <div class="flex items-center gap-1.5">
            ${canManage ? `
              <button class="btn btn-secondary btn-sm" onclick="openEditPartnerModal(${partner.id})" title="Ubah profil organisasi (Khusus Pemilik &amp; Admin)">
                <i class="fa-solid fa-pen-to-square"></i> Ubah
              </button>
              <button class="btn btn-secondary btn-sm text-red-500" onclick="openDeletePartnerModal(${partner.id})" title="Kelola status atau hapus profil">
                <i class="fa-solid ${isInactive ? 'fa-rotate-left' : 'fa-trash'}"></i> ${isInactive ? 'Kelola' : 'Hapus'}
              </button>
            ` : `
              <button class="btn btn-sm partner-action-btn-disabled" onclick="showToast('Hanya perwakilan resmi atau admin yang berhak mengelola profil ini.', 'fa-lock')" title="Hanya perwakilan resmi (${partner.ownerName || 'Pemilik'}) atau admin yang dapat mengelola profil ini">
                <i class="fa-solid fa-lock text-xs"></i> Kelola
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ==========================================================================
// RENDER: DASHBOARD PERUSAHAAN (PBI-03, PBI-08, PBI-13, PBI-22)
// ==========================================================================
function renderCompanyDashboard() {
  const totalBudget = AppState.programs.reduce((acc, curr) => acc + curr.budget, 0);
  const totalBeneficiaries = AppState.programs.reduce((acc, curr) => acc + curr.beneficiariesCount, 0);

  const budgetEl = document.getElementById('dashTotalBudgetVal');
  if (budgetEl) budgetEl.textContent = `Rp ${(totalBudget / 1000000000).toFixed(1)} Miliar`;

  const benEl = document.getElementById('dashTotalBeneficiariesVal');
  if (benEl) benEl.textContent = `${totalBeneficiaries.toLocaleString('id-ID')}+ Jiwa`;
}

// ==========================================================================
// RENDER: RUANG KOLABORASI (3 Structured Modules, 11 Tabs)
// ==========================================================================
function switchWorkspaceTab(tabId) {
  AppState.workspaceData.currentTab = tabId;
  
  document.querySelectorAll('.ws-tab-btn').forEach(b => {
    b.classList.remove('active');
    if (b.dataset.tab === tabId) b.classList.add('active');
  });

  document.querySelectorAll('.ws-tab-content').forEach(c => c.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
}

function renderWorkspace() {
  renderWorkspaceMembers();
  renderWorkspaceTasks();
  renderWorkspaceDisbursements();
  renderWorkspaceMessages();
}

function renderWorkspaceMembers() {
  const container = document.getElementById('wsMembersList');
  if (!container) return;

  const members = AppState.workspaceData.members || [];
  if (members.length === 0) {
    container.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted" style="padding: 2.5rem 1rem;">
          <i class="fa-solid fa-users text-muted mb-2" style="font-size: 1.5rem; display: block;"></i>
          Belum ada anggota tim terdaftar dalam workspace proyek ini.
        </td>
      </tr>
    `;
    return;
  }

  container.innerHTML = members.map(m => {
    let badgeClass = 'badge-sand';
    if (m.role === 'Project Sponsor' || m.role === 'Field Project Lead') {
      badgeClass = 'badge-green';
    } else if (m.role === 'CSR Finance PIC') {
      badgeClass = 'badge-sand';
    } else if (m.role === 'ESG Reporting Specialist') {
      badgeClass = 'badge-green';
    }

    return `
      <tr>
        <td><strong>${escapeHtml(m.name)}</strong></td>
        <td><span class="badge ${badgeClass}">${escapeHtml(m.role)}</span></td>
        <td>${escapeHtml(m.org || '-')}</td>
        <td>${escapeHtml(m.email)}</td>
      </tr>
    `;
  }).join('');
}

function renderWorkspaceTasks() {
  const container = document.getElementById('wsTasksList');
  if (!container) return;

  const total = AppState.workspaceData.tasks.length;
  const done = AppState.workspaceData.tasks.filter(t => t.completed).length;

  container.innerHTML = `
    <div class="flex justify-between items-center mb-3 text-xs text-muted font-bold">
      <span>DAFTAR TUGAS PROYEK</span>
      <span>${done} dari ${total} Selesai</span>
    </div>
    ${AppState.workspaceData.tasks.map(t => `
      <div class="task-item-row ${t.completed ? 'completed' : ''}">
        <div class="flex items-center gap-3">
          <div class="custom-checkbox ${t.completed ? 'checked' : ''}" onclick="toggleTaskStatus(${t.id})">
            ${t.completed ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
          </div>
          <div>
            <p class="task-text text-sm font-semibold">${t.text}</p>
            <span class="text-xs text-muted">${t.milestone}</span>
          </div>
        </div>
        <span class="badge ${t.completed ? 'badge-green' : 'badge-sand'} text-xs">
          ${t.completed ? 'Selesai' : 'Belum Selesai'}
        </span>
      </div>
    `).join('')}
  `;
}

function toggleTaskStatus(taskId) {
  const task = AppState.workspaceData.tasks.find(t => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    
    // Recalculate workspace progress
    const doneCount = AppState.workspaceData.tasks.filter(t => t.completed).length;
    AppState.workspaceData.progressPercent = Math.round((doneCount / AppState.workspaceData.tasks.length) * 100);
    
    persistData();
    renderWorkspaceTasks();
    
    // Update progress bar
    const bar = document.getElementById('wsProgressBar');
    const text = document.getElementById('wsProgressText');
    if (bar) bar.style.width = `${AppState.workspaceData.progressPercent}%`;
    if (text) text.textContent = `${AppState.workspaceData.progressPercent}% Selesai`;

    showToast(`Status tugas diperbarui: ${task.completed ? 'Selesai' : 'Belum selesai'}`);
  }
}

function renderWorkspaceDisbursements() {
  const container = document.getElementById('wsDisbursementList');
  if (!container) return;

  container.innerHTML = AppState.workspaceData.disbursements.map(d => `
    <tr>
      <td><strong>${d.termin}</strong></td>
      <td class="font-bold text-green">${d.amount}</td>
      <td>${d.date}</td>
      <td>
        <span class="badge ${d.status === 'Dicairkan' ? 'badge-green' : 'badge-sand'}">${d.status}</span>
      </td>
      <td>
        ${d.proof !== '-' ? `<button class="btn btn-secondary btn-sm" onclick="showToast('Mengunduh ${d.proof}...')"><i class="fa-solid fa-download"></i> Bukti</button>` : '<span class="text-muted text-xs">Belum ada</span>'}
      </td>
    </tr>
  `).join('');
}

function renderWorkspaceMessages() {
  const container = document.getElementById('wsChatMessages');
  if (!container) return;

  container.innerHTML = AppState.workspaceData.messages.map(m => `
    <div class="chat-bubble ${m.mine ? 'mine' : 'theirs'}">
      <div class="chat-sender-name">${m.sender} • <span class="font-normal">${m.time}</span></div>
      <div>${m.text}</div>
    </div>
  `).join('');
  container.scrollTop = container.scrollHeight;
}

function sendWorkspaceMessage() {
  const input = document.getElementById('wsChatInput');
  if (!input || !input.value.trim()) return;

  const newMsg = {
    id: Date.now(),
    sender: AppState.currentRole === 'Perusahaan' ? "PT Pertiwi Nusantara" : "Yayasan Mitra",
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + " WIB",
    text: input.value.trim(),
    mine: true
  };

  AppState.workspaceData.messages.push(newMsg);
  input.value = '';
  persistData();
  renderWorkspaceMessages();
  showToast("Pesan terkirim ke ruang kolaborasi!");
}

// ==========================================================================
// RENDER: DASHBOARD ADMINISTRATOR (PBI-21 to PBI-28)
// ==========================================================================
function switchAdminTab(tabId) {
  document.querySelectorAll('.admin-tab-btn').forEach(b => {
    b.classList.remove('active');
    if (b.dataset.tab === tabId) b.classList.add('active');
  });

  document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
}

function renderAdminDashboard() {
  renderAdminVerifications();
  renderAdminAbuseReports();
  renderAdminAuditLogs();
}

function renderAdminVerifications() {
  const container = document.getElementById('adminVerificationTableBody');
  if (!container) return;

  container.innerHTML = AppState.adminData.verifications.map(item => `
    <tr>
      <td><strong>${item.orgName}</strong></td>
      <td><span class="badge badge-sand">${item.type}</span></td>
      <td>${item.date}</td>
      <td class="text-xs">${item.docs}</td>
      <td><span class="badge ${item.status === 'Terverifikasi' ? 'badge-green' : 'badge-sand'}">${item.status}</span></td>
      <td>
        ${item.status === 'Menunggu Verifikasi' ? `
          <button class="btn btn-green btn-sm" onclick="approveVerification(${item.id})">Setujui</button>
          <button class="btn btn-danger btn-sm" onclick="rejectVerification(${item.id})">Tolak</button>
        ` : '<span class="text-xs text-muted">Selesai</span>'}
      </td>
    </tr>
  `).join('');
}

function approveVerification(id) {
  const item = AppState.adminData.verifications.find(v => v.id === id);
  if (item) {
    item.status = 'Terverifikasi';
    persistData();
    renderAdminVerifications();
    showToast(`Organisasi ${item.orgName} berhasil diverifikasi!`);
  }
}

function rejectVerification(id) {
  const item = AppState.adminData.verifications.find(v => v.id === id);
  if (item) {
    item.status = 'Ditolak';
    persistData();
    renderAdminVerifications();
    showToast(`Permohonan ${item.orgName} telah ditolak.`);
  }
}

function renderAdminAbuseReports() {
  const container = document.getElementById('adminAbuseTableBody');
  if (!container) return;

  container.innerHTML = AppState.adminData.abuseReports.map(rep => `
    <tr>
      <td><strong>${rep.reportedName}</strong></td>
      <td>${rep.reporter}</td>
      <td class="text-xs">${rep.reason}</td>
      <td>${rep.date}</td>
      <td><span class="badge badge-sand">${rep.status}</span></td>
      <td>
        <button class="btn btn-primary btn-sm" onclick="takeModerationAction(${rep.id})">Tindak Lanjut</button>
      </td>
    </tr>
  `).join('');
}

function takeModerationAction(repId) {
  showToast("Tindakan moderasi: Peringatan resmi dikirimkan kepada pihak terlapor.");
}

function renderAdminAuditLogs() {
  const container = document.getElementById('adminAuditLogsBody');
  if (!container) return;

  container.innerHTML = AppState.adminData.auditLogs.map(log => `
    <tr>
      <td class="text-xs font-semibold">${log.time}</td>
      <td><strong>${log.user}</strong></td>
      <td>${log.action}</td>
      <td class="text-xs text-muted">${log.ip}</td>
    </tr>
  `).join('');
}

function exportAdminBackupJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(AppState, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `Backup_CoCare_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast("Data cadangan Co-Care berhasil diunduh!", "fa-file-export");
}

// ==========================================================================
// MODAL CONTROLLERS WITH INNER STRUCTURED TABS (UX Enhancement)
// ==========================================================================
let activeModalProgram = null;

function openProgramDetailModal(programId) {
  const prog = AppState.programs.find(p => p.id === Number(programId));
  if (!prog) return;

  activeModalProgram = prog;
  const isSaved = AppState.savedProgramIds.includes(prog.id);

  // Set Modal Header
  const titleEl = document.getElementById('modalProgramHeaderTitle');
  if (titleEl) titleEl.textContent = prog.title;

  // Render Inner Tab 1: Ikhtisar & Latar Belakang
  document.getElementById('modalTabOverview').innerHTML = `
    <div style="height: 240px; border-radius: var(--radius-lg); overflow: hidden; position: relative; margin-bottom: 1.25rem;">
      <img src="${prog.img}" alt="${prog.title}" style="width: 100%; height: 100%; object-fit: cover;">
      <span class="badge badge-sand" style="position: absolute; top: 1rem; left: 1rem;">${prog.category}</span>
    </div>

    <div class="mb-4">
      <h4 class="font-bold text-sm mb-1">Deskripsi Inisiatif</h4>
      <p class="text-sm text-muted">${prog.desc}</p>
    </div>

    <div class="mb-4">
      <h4 class="font-bold text-sm mb-1">Latar Belakang & Permasalahan Lapangan</h4>
      <p class="text-sm text-muted">${prog.background}</p>
    </div>

    <div>
      <h4 class="font-bold text-sm mb-2">Kesesuaian Sasaran SDGs</h4>
      <div class="flex gap-2 flex-wrap">
        ${prog.sdgs.map(s => `<span class="badge badge-sand text-xs"><i class="fa-solid fa-bullseye text-green"></i> ${s}</span>`).join('')}
      </div>
    </div>
  `;

  // Render Inner Tab 2: Penerima Manfaat & KPI
  document.getElementById('modalTabBeneficiaries').innerHTML = `
    <div class="dash-panel mb-4" style="background: var(--bg-surface); padding: 1.25rem;">
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
        <div>
          <span class="text-xs text-muted font-bold">PENERIMA MANFAAT</span>
          <p class="text-base font-bold">${prog.beneficiaries}</p>
        </div>
        <div>
          <span class="text-xs text-muted font-bold">LOKASI PELAKSANAAN</span>
          <p class="text-base font-bold">${prog.location}</p>
        </div>
        <div>
          <span class="text-xs text-muted font-bold">AI MATCH SCORE</span>
          <p class="text-base font-bold text-green">${prog.matchScore}% Kesesuaian</p>
        </div>
      </div>
    </div>

    <div class="mb-4">
      <h4 class="font-bold text-sm mb-1">Tujuan & Target Dampak</h4>
      <p class="text-sm text-muted">${prog.objectives}</p>
    </div>

    <div class="mb-4">
      <h4 class="font-bold text-sm mb-1">Timeline Pelaksanaan</h4>
      <p class="text-sm text-muted"><i class="fa-regular fa-calendar-check text-green"></i> ${prog.timeline}</p>
    </div>

    <div>
      <h4 class="font-bold text-sm mb-1">Indikator Keberhasilan (KPI)</h4>
      <p class="text-sm text-muted"><i class="fa-solid fa-chart-line text-green"></i> ${prog.kpi}</p>
    </div>
  `;

  // Render Inner Tab 3: Anggaran & Proposal
  document.getElementById('modalTabBudget').innerHTML = `
    <div class="dash-panel mb-4" style="background: var(--bg-surface); padding: 1.25rem;">
      <span class="text-xs text-muted font-bold">ESTIMASI TOTAL ANGGARAN</span>
      <p class="text-2xl font-bold text-green mt-1">${prog.budgetFormatted}</p>
      <span class="badge badge-green text-xs mt-2">Dukungan Termin & Pelaporan ESG Lengkap</span>
    </div>

    <div class="dash-panel mb-4" style="background: var(--bg-surface); padding: 1.25rem;">
      <div class="flex justify-between items-center flex-wrap gap-3">
        <div class="flex items-center gap-3" style="cursor: pointer;" onclick="openProposalReviewModal(${prog.id})" title="Klik untuk meninjau / review dokumen proposal">
          <i class="fa-regular fa-file-pdf text-3xl text-red"></i>
          <div>
            <h5 class="font-bold text-sm" style="color: var(--color-primary-green);">${prog.proposalFile || 'Proposal_Program.pdf'}</h5>
            <p class="text-xs text-muted">Dokumen Proposal Lengkap • 4.2 MB • <span class="text-green font-bold">Siap Ditinjau</span></p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-secondary btn-sm" onclick="openProposalReviewModal(${prog.id})">
            <i class="fa-solid fa-eye"></i> Review Dokumen
          </button>
          <button type="button" class="btn btn-green btn-sm" onclick="downloadProposal(${prog.id})">
            <i class="fa-solid fa-download"></i> Unduh Proposal
          </button>
        </div>
      </div>
    </div>
  `;

  // Reset tab to overview
  switchModalInnerTab('modalTabOverview');

  // Update save toggle button state
  const saveBtn = document.getElementById('modalDetailSaveBtn');
  if (saveBtn) {
    saveBtn.innerHTML = `<i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark"></i> ${isSaved ? 'Tersimpan di Shortlist' : 'Simpan ke Shortlist'}`;
  }

  document.getElementById('programDetailModal').classList.add('open');
}

function switchModalInnerTab(targetTabId) {
  document.querySelectorAll('.modal-tab-pill').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.target === targetTabId) btn.classList.add('active');
  });

  document.querySelectorAll('.modal-subtab-pane').forEach(pane => {
    pane.classList.remove('active');
    if (pane.id === targetTabId) pane.classList.add('active');
  });
}

function toggleModalProgramSave() {
  if (activeModalProgram) {
    toggleBookmark(activeModalProgram.id);
    const isSaved = AppState.savedProgramIds.includes(activeModalProgram.id);
    const saveBtn = document.getElementById('modalDetailSaveBtn');
    if (saveBtn) {
      saveBtn.innerHTML = `<i class="fa-${isSaved ? 'solid' : 'regular'} fa-bookmark"></i> ${isSaved ? 'Tersimpan di Shortlist' : 'Simpan ke Shortlist'}`;
    }
  }
}

function closeProgramDetailModal() {
  document.getElementById('programDetailModal').classList.remove('open');
}

function downloadProposal(progId) {
  const prog = (AppState.programs || []).find(p => p.id === Number(progId)) || activeModalProgram;
  if (!prog) return;
  const fileName = prog.proposalFile || `Proposal_${prog.id || 1}_${(prog.title || 'Program').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const docNumber = `COC-PROP/${new Date().getFullYear()}/${String(prog.id || 1).padStart(4, '0')}`;
  const totalBudget = prog.budgetFormatted || ('Rp ' + Number(prog.budget || 0).toLocaleString('id-ID'));

  const fileContent = `================================================================================
                    CO-CARE CSR COLLABORATION PLATFORM
              Sistem Repositori Dokumen Proposal Program CSR (PBI-05)
================================================================================

Nama Dokumen       : ${fileName}
Nomor Surat/Reg    : ${docNumber}
Tanggal Terbit     : ${dateStr}
Judul Inisiatif    : ${prog.title || '-'}
Organisasi Mitra   : ${prog.partner || 'Mitra Pelaksana Program'}
Kategori Program   : ${prog.category || 'Lingkungan & Sosial'}
Estimasi Anggaran  : ${totalBudget}
Wilayah Sasaran    : ${prog.location || '-'}
Penerima Manfaat   : ${prog.beneficiaries || '-'}
Timeline Kerja     : ${prog.timeline || '-'}
Status Verifikasi  : Terverifikasi Resmi Tata Kelola Governance Co-Care (E-Signed)

--------------------------------------------------------------------------------
1. RINGKASAN EKSEKUTIF INISIATIF
--------------------------------------------------------------------------------
${prog.desc || 'Inisiatif kolaborasi CSR berkelanjutan yang berfokus pada pemberdayaan masyarakat dan pelestarian lingkungan hidup.'}

--------------------------------------------------------------------------------
2. LATAR BELAKANG & ANALISIS PERMASALAHAN LAPANGAN
--------------------------------------------------------------------------------
${prog.background || 'Program ini diinisiasi berdasarkan asesmen mendalam kebutuhan riil masyarakat di wilayah sasaran yang menghadapi tantangan pembangunan berkelanjutan.'}

--------------------------------------------------------------------------------
3. KESESUAIAN SASARAN SDGS (SUSTAINABLE DEVELOPMENT GOALS)
--------------------------------------------------------------------------------
${(prog.sdgs || []).map((s, idx) => `[${idx + 1}] ${s}`).join('\n') || '- SDG 13: Penanganan Perubahan Iklim\n- SDG 17: Kemitraan untuk Mencapai Tujuan'}

--------------------------------------------------------------------------------
4. TUJUAN STRATEGIS & TARGET DAMPAK
--------------------------------------------------------------------------------
${prog.objectives || 'Mewujudkan perbaikan taraf hidup masyarakat dan capaian indikator ESG terukur melalui kolaborasi strategis.'}

--------------------------------------------------------------------------------
5. RENCANA ANGGARAN BIAYA (RAB) & ALOKASI DANA
--------------------------------------------------------------------------------
- Operasional & Implementasi Lapangan : 60%
- Pelatihan & Pemberdayaan Komunitas  : 25%
- Monitoring, Evaluasi & Audit ESG   : 15%
TOTAL ESTIMASI ANGGARAN: ${totalBudget}

--------------------------------------------------------------------------------
6. PROFIL WILAYAH & SASARAN PENERIMA MANFAAT
--------------------------------------------------------------------------------
Wilayah Pelaksanaan : ${prog.location || '-'}
Sasaran Penerima    : ${prog.beneficiaries || 'Masyarakat wilayah sasaran'}

--------------------------------------------------------------------------------
7. RENCANA KERJA (TIMELINE) & INDIKATOR KEBERHASILAN (KPI)
--------------------------------------------------------------------------------
Timeline Pelaksanaan: ${prog.timeline || 'Januari 2026 - Desember 2026'}
Indikator Kunci KPI : ${prog.kpi || 'Tercapainya target sasaran pendampingan secara terverifikasi dengan tingkat kelangsungan manfaat >85%.'}

--------------------------------------------------------------------------------
8. PENGESAHAN & TANDA TANGAN DIGITAL RESMI
--------------------------------------------------------------------------------
Diajukan Oleh:
${prog.partner || 'Mitra Pelaksana'}
[Tanda Tangan Digital Terverifikasi - Kemitraan CSR]

Divalidasi & Diverifikasi Oleh:
Co-Care Platform Governance & Compliance Directorate
[Sertifikat Validasi Dokumen Legal Aktif: VALID/2026/CSR]

================================================================================
KETERANGAN KEABSAHAN:
Dokumen proposal ini diunduh secara resmi melalui platform Co-Care CSR Collaboration
Platform dan dilindungi hak tata kelola serta transparansi kemitraan CSR.
================================================================================
`;

  const blob = new Blob([fileContent], { type: 'application/pdf;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);

  if (typeof showToast === 'function') {
    showToast(`Dokumen "${fileName}" berhasil diunduh ke komputer Anda.`, 'fa-circle-check');
  }
}

function openProposalReviewModal(progId) {
  const prog = (AppState.programs || []).find(p => p.id === Number(progId)) || activeModalProgram;
  if (!prog) return;

  let modal = document.getElementById('proposalReviewModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.id = 'proposalReviewModal';
    modal.style.zIndex = '1150';
    document.body.appendChild(modal);
  }

  const docNumber = `COC-PROP/${new Date().getFullYear()}/${String(prog.id || 1).padStart(4, '0')}`;
  const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  modal.innerHTML = `
    <div class="modal-dialog" style="max-width: 860px; width: 95vw; max-height: 92vh; background: #FAF7F0;">
      <div class="modal-header" style="background: #FFFFFF; border-bottom: 1px solid var(--border-color); position: sticky; top: 0; z-index: 10;">
        <div>
          <span class="badge badge-sand mb-1"><span class="badge-pbi">PBI-05</span> Tinjauan Dokumen Proposal CSR</span>
          <h3 class="modal-title" style="font-size: 1.15rem;">${prog.title}</h3>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-green btn-sm" onclick="downloadProposal(${prog.id})">
            <i class="fa-solid fa-download"></i> Unduh Berkas
          </button>
          <button type="button" class="modal-close-btn" onclick="closeProposalReviewModal()">&times;</button>
        </div>
      </div>
      <div class="modal-body" style="padding: 1.5rem;">
        <div style="background: #FFFFFF; border-radius: var(--radius-lg); border: 1px solid #E5DFD3; box-shadow: 0 4px 20px rgba(0,0,0,0.06); padding: 2.5rem; color: #1F2937;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 3px double #1B382B; padding-bottom: 1.25rem; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
            <div>
              <h2 style="font-size: 1.35rem; font-weight: 800; color: #1B382B; margin: 0;">CO-CARE COLLABORATION PLATFORM</h2>
              <div style="font-size: 0.75rem; color: #64748B; margin-top: 2px; text-transform: uppercase; font-weight: 600;">Platform Tata Kelola Kemitraan CSR Terpadu & Berkelanjutan</div>
            </div>
            <div style="background: #DCFCE7; border: 1px solid #86EFAC; color: #166534; padding: 6px 14px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; display: inline-flex; align-items: center; gap: 6px;">
              <i class="fa-solid fa-circle-check"></i> DOKUMEN RESMI TERVERIFIKASI
            </div>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; background: #FAF7F0; border: 1px solid #EBE4D6; border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.75rem; font-size: 0.8rem;">
            <div><strong>Nomor Dokumen:</strong> <div>${docNumber}</div></div>
            <div><strong>Tanggal Terbit:</strong> <div>${dateStr}</div></div>
            <div><strong>Mitra Pengusul:</strong> <div>${prog.partner}</div></div>
            <div><strong>Status Legalitas:</strong> <div style="color: #15803D; font-weight: 700;">Terverifikasi Resmi Governance</div></div>
          </div>
          <h1 style="font-size: 1.35rem; font-weight: 800; color: #1B382B; line-height: 1.35; margin: 0 0 1.25rem;">${prog.title}</h1>
          <div style="margin-bottom: 1.5rem;">
            <h4 style="font-size: 0.88rem; font-weight: 800; color: #1B382B; text-transform: uppercase; border-bottom: 1px solid #E5DFD3; padding-bottom: 4px; margin-bottom: 8px;">1. Ringkasan Eksekutif Inisiatif</h4>
            <p style="font-size: 0.85rem; line-height: 1.6; color: #374151; margin: 0;">${prog.desc}</p>
          </div>
          <div style="margin-bottom: 1.5rem;">
            <h4 style="font-size: 0.88rem; font-weight: 800; color: #1B382B; text-transform: uppercase; border-bottom: 1px solid #E5DFD3; padding-bottom: 4px; margin-bottom: 8px;">2. Latar Belakang & Analisis Masalah</h4>
            <p style="font-size: 0.85rem; line-height: 1.6; color: #374151; margin: 0;">${prog.background}</p>
          </div>
          <div style="margin-bottom: 1.5rem;">
            <h4 style="font-size: 0.88rem; font-weight: 800; color: #1B382B; text-transform: uppercase; border-bottom: 1px solid #E5DFD3; padding-bottom: 4px; margin-bottom: 8px;">3. Rencana Anggaran Biaya (RAB)</h4>
            <div style="background: #FAF7F0; padding: 10px 14px; border-radius: 6px; border: 1px solid #EBE4D6; font-size: 0.82rem;">
              <div>Operasional & Lapangan: <strong>60%</strong></div>
              <div>Pelatihan Komunitas: <strong>25%</strong></div>
              <div>Monitoring & Audit ESG: <strong>15%</strong></div>
              <div style="margin-top: 6px; font-weight: 700; color: #15803D;">TOTAL USULAN: ${prog.budgetFormatted}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer" style="background: #FFFFFF; border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
        <span class="text-xs text-muted"><i class="fa-solid fa-shield-halved text-green"></i> Dokumen resmi diverifikasi oleh Co-Care.</span>
        <button type="button" class="btn btn-secondary" onclick="closeProposalReviewModal()">Tutup Pratinjau</button>
      </div>
    </div>
  `;

  modal.classList.add('open');
  modal.onclick = (e) => {
    if (e.target.id === 'proposalReviewModal') closeProposalReviewModal();
  };
}

function closeProposalReviewModal() {
  const modal = document.getElementById('proposalReviewModal');
  if (modal) modal.classList.remove('open');
}

function triggerInterestSubmission() {
  if (!activeModalProgram) return;
  closeProgramDetailModal();
  
  const modal = document.getElementById('interestModal');
  const progTitle = document.getElementById('interestProgramTitle');
  if (progTitle) progTitle.textContent = activeModalProgram.title;
  if (modal) modal.classList.add('open');
}

function submitInterestForm() {
  const noteInput = document.getElementById('interestNote');
  const note = noteInput ? noteInput.value.trim() : 'Tertarik berkolaborasi';
  
  if (activeModalProgram) {
    const newInterest = {
      id: Date.now(),
      programId: activeModalProgram.id,
      companyName: "PT Pertiwi Nusantara",
      date: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: "Menunggu Respon Mitra",
      note: note
    };
    AppState.interests.unshift(newInterest);
    persistData();
    
    closeInterestModal();
    showToast(`Pengajuan ketertarikan untuk "${activeModalProgram.title}" berhasil dikirim!`, "fa-paper-plane");
  }
}

function closeInterestModal() {
  document.getElementById('interestModal').classList.remove('open');
}

function openPartnerDetailModal(partnerId) {
  const partner = AppState.partners.find(p => p.id === Number(partnerId));
  if (!partner) return;

  const isOwner = isPartnerOwner(partner);
  const isAdmin = isAdminRole();
  const canManage = isOwner || isAdmin;
  const rel = getActiveRelationsForPartner(partner);

  const headerBadge = document.getElementById('partnerDetailHeaderBadge');
  if (headerBadge) {
    if (isOwner) {
      headerBadge.innerHTML = '<span class="partner-badge-owner"><i class="fa-solid fa-star"></i> Anda Pemilik Profil Ini</span>';
    } else if (isAdmin) {
      headerBadge.innerHTML = '<span class="partner-badge-admin"><i class="fa-solid fa-shield-halved"></i> Super Admin Akses</span>';
    } else {
      headerBadge.innerHTML = '<span class="badge badge-outline text-xs"><i class="fa-solid fa-eye"></i> Hak Akses: Lihat Publik</span>';
    }
  }

  const modalBody = document.getElementById('partnerDetailModalBody');
  modalBody.innerHTML = `
    <!-- Header Organisasi -->
    <div class="flex items-start gap-4 mb-4 pb-4" style="border-bottom: 1px solid var(--border-color);">
      <img src="${partner.logo || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80'}" alt="${partner.name}" class="partner-logo-box" style="width: 76px; height: 76px;">
      <div style="flex: 1;">
        <div class="flex items-center gap-2 flex-wrap mb-1">
          <h3 style="font-size: 1.4rem; font-weight: 800; line-height: 1.2;">${partner.name}</h3>
          ${partner.status === 'inactive' ? '<span class="partner-badge-status-inactive">Nonaktif</span>' : '<span class="partner-badge-status-active">Aktif</span>'}
        </div>
        <p class="text-sm text-green font-semibold mt-1"><i class="fa-solid fa-certificate"></i> ${partner.verifiedBadge || 'Gold Verified'}</p>
        <p class="text-xs text-muted mt-1"><i class="fa-solid fa-location-dot"></i> ${partner.location} • Fokus: <strong>${partner.focus}</strong></p>
      </div>
    </div>

    <!-- Banner Status Akses Pengguna -->
    <div class="mb-4 p-3" style="background: ${isOwner ? '#EAF3E8' : (isAdmin ? '#FEE2E2' : 'var(--bg-surface)')}; border-radius: 8px; font-size: 0.8rem; border: 1px solid ${isOwner ? '#C4DEC0' : (isAdmin ? '#FCA5A5' : 'var(--border-color)')};">
      <div class="font-bold flex items-center gap-2 text-dark">
        <i class="fa-solid ${isOwner ? 'fa-user-check text-green' : (isAdmin ? 'fa-shield-halved text-red-500' : 'fa-circle-info')}"></i>
        <span>${isOwner ? 'Hak Akses Anda: Pemilik Organisasi (Wewenang Penuh)' : (isAdmin ? 'Hak Akses Anda: Super Admin (Wewenang Penuh)' : 'Hak Akses Anda: Peninjau Publik (Hanya Lihat)')}</span>
      </div>
      <p class="text-xs text-muted mt-1">
        ${isOwner ? 'Anda merupakan akun perwakilan resmi yang terdaftar untuk organisasi ini. Anda dapat memperbarui profil atau menonaktifkan organisasi kapan saja.' : (isAdmin ? 'Sebagai super admin, Anda dapat meninjau, mengubah, memverifikasi legalitas, atau menonaktifkan profil ini.' : 'Anda hanya memiliki hak untuk membaca profil dan portofolio mitra pelaksana ini.')}
      </p>
    </div>

    <!-- Deskripsi & Visi -->
    <div class="mb-4">
      <h4 class="font-bold text-sm mb-1 text-dark">Profil &amp; Visi Misi Organisasi</h4>
      <p class="text-sm text-muted leading-relaxed">${partner.desc}</p>
    </div>

    <!-- Data Akun Perwakilan Terhubung (PBI-01 Acceptance Criterion 5) -->
    <div class="dash-panel mb-4" style="background: var(--bg-surface); padding: 1.25rem;">
      <h4 class="font-bold text-sm mb-2 text-dark"><i class="fa-solid fa-id-badge text-green"></i> Akun Pengguna Perwakilan Terhubung (Acceptance Criterion 5)</h4>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.85rem; font-size: 0.82rem;">
        <div><strong>Nama PIC Resmi:</strong><br><span class="text-muted">${partner.ownerName || 'Siti Rahmawati, S.Hut'}</span></div>
        <div><strong>Email Akun:</strong><br><span class="text-muted">${partner.ownerEmail || 'siti@hutanlestari.org'}</span></div>
        <div><strong>Nomor Kontak / WA:</strong><br><span class="text-muted">${partner.contactPhone || '+62 812-3456-7890'}</span></div>
        <div><strong>Status Akun:</strong><br><span class="badge badge-green text-xs">Terhubung &amp; Terverifikasi</span></div>
      </div>
    </div>

    <!-- Dokumen Legalitas (PBI-02) -->
    <div class="dash-panel mb-4" style="background: var(--bg-surface); padding: 1.25rem;">
      <h4 class="font-bold text-sm mb-2 text-dark"><i class="fa-solid fa-stamp text-green"></i> Dokumen Legalitas Resmi Organisasi (PBI-02)</h4>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.85rem; font-size: 0.82rem;">
        <div><strong>Nomor Pokok Wajib Pajak (NPWP):</strong><br><span class="text-muted">${partner.npwp || 'Belum diisi'}</span></div>
        <div><strong>SK Kemenkumham / Legalitas:</strong><br><span class="text-muted">${partner.kemenkumham || 'Belum diisi'}</span></div>
        <div><strong>Status Legalitas:</strong><br><span class="badge badge-outline text-xs">${partner.legalStatus || 'Terdaftar'}</span></div>
      </div>
    </div>

    <!-- Jejak Rekam & Reputasi -->
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1.5rem;">
      <div class="dash-panel text-center" style="padding: 1rem;">
        <span class="text-xs text-muted">Jejak Rekam</span>
        <p class="font-bold text-lg">${partner.experienceYears || 0} Tahun</p>
      </div>
      <div class="dash-panel text-center" style="padding: 1rem;">
        <span class="text-xs text-muted">Program Dijalankan</span>
        <p class="font-bold text-lg">${partner.programsCount || 0} Proyek</p>
      </div>
      <div class="dash-panel text-center" style="padding: 1rem;">
        <span class="text-xs text-muted">Reputasi Kemitraan</span>
        <p class="font-bold text-lg text-green">${partner.reputationScore || 95}%</p>
      </div>
    </div>

    <!-- Relasi Program CSR Terkait -->
    <div class="mb-2">
      <h4 class="font-bold text-sm mb-2 text-dark"><i class="fa-solid fa-diagram-project text-green"></i> Program CSR Terhubung (${rel.activePrograms.length} Aktif)</h4>
      ${rel.activePrograms.length > 0 ? `
        <div class="flex flex-col gap-2">
          ${rel.activePrograms.map(p => `
            <div class="relation-item-card">
              <div>
                <strong class="text-dark">${p.title}</strong>
                <p class="text-xs text-muted">${p.category} • ${p.location}</p>
              </div>
              <span class="badge badge-green text-xs">${p.status}</span>
            </div>
          `).join('')}
        </div>
      ` : `
        <p class="text-xs text-muted">Belum ada program aktif yang terhubung dengan organisasi ini.</p>
      `}
    </div>
  `;

  // Dynamic Footer Buttons based on rights
  const footerEl = document.getElementById('partnerDetailModalFooter');
  if (footerEl) {
    footerEl.innerHTML = `
      <div class="flex justify-between items-center w-full flex-wrap gap-2">
        <div>
          ${canManage ? `
            <button class="btn btn-secondary btn-sm text-red-500" onclick="closePartnerDetailModal(); openDeletePartnerModal(${partner.id});">
              <i class="fa-solid fa-trash"></i> Hapus / Nonaktifkan
            </button>
          ` : ''}
        </div>
        <div class="flex items-center gap-2">
          <button class="btn btn-secondary" onclick="closePartnerDetailModal()">Tutup</button>
          ${canManage ? `
            <button class="btn btn-green" onclick="closePartnerDetailModal(); openEditPartnerModal(${partner.id});">
              <i class="fa-solid fa-pen-to-square"></i> Ubah Data Profil
            </button>
          ` : `
            <button class="btn btn-primary" onclick="closePartnerDetailModal(); switchView('explore');">
              Lihat Program yang Dijalankan
            </button>
          `}
        </div>
      </div>
    `;
  }

  document.getElementById('partnerDetailModal').classList.add('open');
}

function closePartnerDetailModal() {
  document.getElementById('partnerDetailModal').classList.remove('open');
}

// ==========================================================================
// ==========================================================================
// PBI-02: LOGIKA & MODAL DOKUMEN LEGALITAS ORGANISASI (CRUD)
// ==========================================================================

const MANDATORY_DOC_TYPES = ['akta', 'kemenkumham', 'npwp', 'nib'];
const DOC_TYPE_LABELS = {
  akta: 'Akta Pendirian Organisasi / Yayasan',
  kemenkumham: 'SK Pengesahan Kemenkumham',
  npwp: 'Nomor Pokok Wajib Pajak (NPWP)',
  nib: 'Nomor Induk Berusaha (NIB)',
  domisili: 'Surat Keterangan Domisili Organisasi',
  rekening: 'Buku Rekening Bank Resmi Lembaga',
  laporan_keuangan: 'Laporan Keuangan Audit Terakhir',
  lainnya: 'Dokumen Legalitas Pendukung Lainnya'
};

let activeLegalDocPartnerId = null;
let pendingReplaceDoc = null;
let pendingDeleteDoc = null;

function renderLegalVerificationSummaryBadge(partner) {
  const docs = partner.legalDocuments || [];
  const uploadedTypes = new Set(docs.map(d => d.type));
  const verifiedTypes = new Set(docs.filter(d => d.status === 'verified').map(d => d.type));

  const missing = MANDATORY_DOC_TYPES.filter(t => !uploadedTypes.has(t));
  const unverified = MANDATORY_DOC_TYPES.filter(t => !verifiedTypes.has(t));

  if (missing.length === 0 && unverified.length === 0) {
    return `
      <div class="legaldoc-compliance-banner ready">
        <div class="flex items-center gap-2">
          <i class="fa-solid fa-circle-check text-lg"></i>
          <div>
            <strong class="text-sm">Dokumen Wajib Lengkap &amp; Terverifikasi</strong>
            <p class="text-xs" style="margin: 0; opacity: 0.9;">Memenuhi ketentuan verifikasi PBI-26. Organisasi diakui sebagai Mitra Terpercaya (Gold Verified).</p>
          </div>
        </div>
        <span class="badge badge-green text-xs font-bold">4/4 Wajib Sah</span>
      </div>
    `;
  } else if (missing.length === 0) {
    return `
      <div class="legaldoc-compliance-banner pending-review">
        <div class="flex items-center gap-2">
          <i class="fa-solid fa-clock-rotate-left text-lg"></i>
          <div>
            <strong class="text-sm">Dokumen Wajib Lengkap (Menunggu Verifikasi Final Admin)</strong>
            <p class="text-xs" style="margin: 0; opacity: 0.9;">Seluruh dokumen wajib telah diunggah. Menunggu peninjauan final dari Admin Verifikator.</p>
          </div>
        </div>
        <span class="badge badge-sand text-xs font-bold">Sedang Ditinjau</span>
      </div>
    `;
  } else {
    return `
      <div class="legaldoc-compliance-banner incomplete">
        <div class="flex items-center gap-2">
          <i class="fa-solid fa-triangle-exclamation text-lg"></i>
          <div>
            <strong class="text-sm">Dokumen Wajib Belum Lengkap (${4 - missing.length}/4 Terunggah)</strong>
            <p class="text-xs" style="margin: 0; opacity: 0.9;">Kurang: <strong>${missing.map(m => DOC_TYPE_LABELS[m] || m).join(', ')}</strong>. Organisasi belum dapat dinyatakan Verified sampai semua dokumen wajib terpenuhi.</p>
          </div>
        </div>
        <span class="badge badge-outline text-xs text-amber-700 font-bold">Belum Lengkap</span>
      </div>
    `;
  }
}

// 1. OPEN LEGAL DOCS MODAL (READ / LIST)
function openLegalDocsModal(partnerId) {
  activeLegalDocPartnerId = Number(partnerId);
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;

  const isOwner = isPartnerOwner(partner);
  const isAdmin = isAdminRole();
  const canManage = isOwner || isAdmin;

  // Header badge
  const headerBadge = document.getElementById('legalDocsModalHeaderBadge');
  if (headerBadge) {
    headerBadge.innerHTML = isOwner
      ? '<span class="partner-badge-owner"><i class="fa-solid fa-user-shield"></i> Anda Pemilik</span>'
      : (isAdmin ? '<span class="partner-badge-admin"><i class="fa-solid fa-shield-halved"></i> Super Admin Verifikator</span>' : '<span class="badge badge-outline text-xs">Akses Baca</span>');
  }

  renderLegalDocsModalContent(partner);
  document.getElementById('legalDocsModal').classList.add('open');
}

function closeLegalDocsModal() {
  document.getElementById('legalDocsModal').classList.remove('open');
}

function renderLegalDocsModalContent(partner) {
  const modalBody = document.getElementById('legalDocsModalBody');
  if (!modalBody) return;

  const isOwner = isPartnerOwner(partner);
  const isAdmin = isAdminRole();
  const canManage = isOwner || isAdmin;
  const docs = partner.legalDocuments || [];

  const uploadedTypes = new Set(docs.map(d => d.type));
  const missingMandatory = MANDATORY_DOC_TYPES.filter(t => !uploadedTypes.has(t));

  modalBody.innerHTML = `
    <!-- Info Header -->
    <div class="flex items-center justify-between flex-wrap gap-2 mb-3 pb-3" style="border-bottom: 1px solid var(--border-color);">
      <div>
        <h3 class="font-bold text-base text-dark">${escapeHtml(partner.name)}</h3>
        <p class="text-xs text-muted">Manajemen Berkas Legalitas Resmi Organisasi (PBI-02)</p>
      </div>
      ${canManage ? `
        <button class="btn btn-green btn-sm" onclick="openUploadLegalDocModal()">
          <i class="fa-solid fa-cloud-arrow-up"></i> Unggah Dokumen Baru
        </button>
      ` : ''}
    </div>

    <!-- Banner Kelayakan Verifikasi (Acceptance Criterion 5: Dasar Penilaian PBI-26) -->
    ${renderLegalVerificationSummaryBadge(partner)}

    <!-- Daftar Dokumen Terunggah -->
    <h4 class="font-bold text-sm text-dark mb-2 flex items-center justify-between">
      <span>Daftar Berkas Dokumen Terdaftar (${docs.length})</span>
      <span class="text-xs text-muted font-normal">Format: PDF, JPG, PNG &le; 5MB</span>
    </h4>

    ${docs.length === 0 ? `
      <div class="text-center p-6" style="background: var(--bg-surface); border-radius: 8px;">
        <i class="fa-solid fa-folder-open text-4xl text-muted mb-2"></i>
        <p class="text-sm font-semibold text-dark">Belum ada dokumen legalitas yang diunggah.</p>
        <p class="text-xs text-muted mb-3">Lengkapi Akta, Kemenkumham, NPWP, dan NIB agar profil organisasi Anda siap diverifikasi.</p>
        ${canManage ? `
          <button class="btn btn-green btn-sm" onclick="openUploadLegalDocModal()">
            <i class="fa-solid fa-plus"></i> Unggah Dokumen Sekarang
          </button>
        ` : ''}
      </div>
    ` : `
      <div class="flex flex-col gap-2 mb-4">
        ${docs.map(doc => renderSingleLegalDocCard(doc, partner, canManage, isAdmin)).join('')}
      </div>
    `}

    <!-- Dokumen Wajib yang Masih Belum Diunggah -->
    ${missingMandatory.length > 0 ? `
      <div class="p-3 mb-2" style="background: #FFFDF7; border: 1px dashed #EAB308; border-radius: 8px;">
        <strong class="text-xs text-amber-800 flex items-center gap-1.5 mb-1.5">
          <i class="fa-solid fa-circle-exclamation"></i> Dokumen Wajib yang Belum Diunggah (${missingMandatory.length}):
        </strong>
        <div class="flex flex-wrap gap-2">
          ${missingMandatory.map(m => `
            <span class="legaldoc-badge-missing">
              ${DOC_TYPE_LABELS[m] || m}
              ${canManage ? `<a href="javascript:void(0)" onclick="openUploadLegalDocModal('${m}')" style="margin-left: 4px; font-weight: 700; color: var(--accent-green); text-decoration: underline;">+ Unggah</a>` : ''}
            </span>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

function renderSingleLegalDocCard(doc, partner, canManage, isAdmin) {
  const isVerified = doc.status === 'verified';
  const isInReview = doc.status === 'in_review';
  const isRejected = doc.status === 'rejected';

  let statusBadge = '';
  if (isVerified) {
    statusBadge = '<span class="legaldoc-badge-verified"><i class="fa-solid fa-check"></i> Terverifikasi Final</span>';
  } else if (isInReview) {
    statusBadge = '<span class="legaldoc-badge-review"><i class="fa-solid fa-clock"></i> Menunggu Verifikasi</span>';
  } else {
    statusBadge = '<span class="legaldoc-badge-rejected"><i class="fa-solid fa-xmark"></i> Ditolak</span>';
  }

  const isMandatory = MANDATORY_DOC_TYPES.includes(doc.type);
  const sizeKb = Math.round((doc.fileSize || 1024 * 1024) / 1024);
  const sizeText = sizeKb > 1024 ? (sizeKb / 1024).toFixed(2) + ' MB' : sizeKb + ' KB';
  const dateStr = doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Jan 2026';

  return `
    <div class="legaldoc-card ${isMandatory ? 'is-mandatory' : ''} ${isRejected ? 'is-rejected' : ''}">
      <div class="flex items-start gap-3" style="flex: 1;">
        <div class="legaldoc-icon-box">
          <i class="fa-solid ${doc.fileName?.endsWith('.pdf') ? 'fa-file-pdf' : 'fa-file-image'}"></i>
        </div>
        <div style="flex: 1;">
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <strong class="text-sm text-dark">${escapeHtml(doc.title || doc.typeName)}</strong>
            <span class="legaldoc-badge-version">v${doc.version || 1}</span>
            ${statusBadge}
            ${isMandatory ? '<span class="badge badge-outline text-xs">Field Wajib</span>' : ''}
          </div>

          <p class="text-xs text-muted mb-1">
            Jenis: <strong>${doc.typeName || doc.type}</strong>
            ${doc.docNumber ? ` • No: <span class="font-mono">${escapeHtml(doc.docNumber)}</span>` : ''}
            ${doc.expiryDate ? ` • Berlaku s.d: <strong>${escapeHtml(doc.expiryDate)}</strong>` : ''}
          </p>

          <p class="text-xs text-muted">
            <i class="fa-solid fa-paperclip"></i> ${escapeHtml(doc.fileName)} (${sizeText}) • Diunggah: ${dateStr} oleh <strong>${escapeHtml(doc.uploadedBy || 'Perwakilan')}</strong>
          </p>

          ${doc.adminNotes ? `
            <div class="mt-1 text-xs" style="color: ${isRejected ? '#B91C1C' : '#15803D'}; background: ${isRejected ? '#FEE2E2' : '#F0FDF4'}; padding: 4px 8px; border-radius: 4px; display: inline-block;">
              <i class="fa-solid fa-message"></i> Catatan Admin: ${escapeHtml(doc.adminNotes)}
            </div>
          ` : ''}

          <!-- Riwayat Pembaruan / Versi (Acceptance Criterion 3) -->
          ${(doc.history && doc.history.length > 0) ? `
            <div class="legaldoc-history-timeline">
              <strong><i class="fa-solid fa-history"></i> Riwayat Versi &amp; Perubahan (${doc.history.length} revisi tercatat):</strong>
              ${doc.history.map(h => `
                <div class="legaldoc-history-item">
                  <span>Versi ${h.version} (${escapeHtml(h.fileName)}) - <em>${escapeHtml(h.changeReason || 'Pembaruan berkas')}</em></span>
                  <span class="text-muted">${h.archivedAt ? new Date(h.archivedAt).toLocaleDateString('id-ID') : ''}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Action buttons -->
      <div class="flex flex-col items-end gap-1.5 flex-shrink-0">
        <a href="${doc.fileUrl || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" title="Lihat / Unduh Dokumen">
          <i class="fa-solid fa-arrow-up-right-from-square"></i> Lihat / Unduh
        </a>

        ${canManage ? `
          <button class="btn btn-secondary btn-sm" onclick="openReplaceLegalDocModal(${doc.id})" title="Ganti berkas atau perbarui versi dokumen legalitas">
            <i class="fa-solid fa-arrows-rotate"></i> Ganti
          </button>

          <button class="btn btn-secondary btn-sm text-red-500" onclick="openDeleteLegalDocModal(${doc.id})" title="Hapus dokumen legalitas">
            <i class="fa-solid fa-trash"></i> Hapus
          </button>
        ` : ''}

        <!-- Admin Verifier Action Buttons (Acceptance Criterion 5: Dasar Penilaian PBI-26) -->
        ${isAdmin ? `
          <div class="flex items-center gap-1 mt-1">
            ${!isVerified ? `
              <button class="btn btn-green btn-sm" style="padding: 0.2rem 0.5rem; font-size: 0.72rem;" onclick="adminVerifyLegalDoc(${doc.id}, 'verified')" title="Setujui dokumen ini">
                <i class="fa-solid fa-check"></i> Setujui
              </button>
            ` : ''}
            ${!isRejected ? `
              <button class="btn btn-danger btn-sm" style="padding: 0.2rem 0.5rem; font-size: 0.72rem;" onclick="adminVerifyLegalDoc(${doc.id}, 'rejected')" title="Tolak dokumen ini">
                <i class="fa-solid fa-xmark"></i> Tolak
              </button>
            ` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

// 2. MODAL UNGGAH DOKUMEN BARU (CREATE)
function openUploadLegalDocModal(prefillType = null) {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;

  const select = document.getElementById('newDocType');
  if (select) {
    select.value = prefillType || '';
    if (prefillType && DOC_TYPE_LABELS[prefillType]) {
      document.getElementById('newDocTitle').value = `${DOC_TYPE_LABELS[prefillType]} ${partner.name}`;
    } else {
      document.getElementById('newDocTitle').value = '';
    }
  }

  document.getElementById('newDocNumber').value = '';
  document.getElementById('newDocExpiryDate').value = '';
  document.getElementById('newDocNotes').value = '';
  document.getElementById('newDocFileInput').value = '';
  document.getElementById('newDocFileInfo').textContent = 'Format yang didukung: PDF, JPG, PNG. Maksimal 5 MB per berkas.';

  document.querySelectorAll('#uploadLegalDocModal .field-error-msg').forEach(el => el.classList.remove('visible'));
  document.getElementById('uploadLegalDocModal').classList.add('open');
}

function closeUploadLegalDocModal() {
  document.getElementById('uploadLegalDocModal').classList.remove('open');
}

function handleLegalFileSelected(inputEl, infoId) {
  const file = inputEl.files?.[0];
  const infoEl = document.getElementById(infoId);
  if (!file || !infoEl) return;

  const sizeKb = Math.round(file.size / 1024);
  const sizeText = sizeKb > 1024 ? (sizeKb / 1024).toFixed(2) + ' MB' : sizeKb + ' KB';
  const ext = file.name.split('.').pop().toLowerCase();
  const isValid = ['pdf', 'jpg', 'jpeg', 'png'].includes(ext) && file.size <= 5 * 1024 * 1024;

  if (isValid) {
    infoEl.innerHTML = `<span style="color: #16A34A; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> ${escapeHtml(file.name)} (${sizeText}) - Format &amp; Ukuran Valid</span>`;
  } else {
    infoEl.innerHTML = `<span style="color: #DC2626; font-weight: 600;"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(file.name)} (${sizeText}) - Tidak memenuhi syarat (Maks 5MB, PDF/JPG/PNG)</span>`;
  }
}

async function submitUploadLegalDoc() {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;

  const type = document.getElementById('newDocType').value;
  const title = document.getElementById('newDocTitle').value.trim();
  const docNumber = document.getElementById('newDocNumber').value.trim();
  const expiryDate = document.getElementById('newDocExpiryDate').value;
  const notes = document.getElementById('newDocNotes').value.trim();
  const fileInput = document.getElementById('newDocFileInput');
  const file = fileInput.files?.[0];

  let isValid = true;
  function markError(id, show) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('visible', show);
    if (show) isValid = false;
  }

  markError('err-newDocType', !type);
  markError('err-newDocTitle', title.length < 3);

  // File validation
  let hasValidFile = false;
  let fileName = '';
  let fileSize = 1024 * 1024;
  let fileType = 'application/pdf';

  if (!file) {
    // Demo fallback if no real local file chosen: create a virtual file based on type
    fileName = `Dokumen_${type.toUpperCase()}_${partner.name.replace(/\s+/g, '_')}.pdf`;
    hasValidFile = true;
  } else {
    const ext = file.name.split('.').pop().toLowerCase();
    const isExtValid = ['pdf', 'jpg', 'jpeg', 'png'].includes(ext);
    const isSizeValid = file.size <= 5 * 1024 * 1024;
    hasValidFile = isExtValid && isSizeValid;
    fileName = file.name;
    fileSize = file.size;
    fileType = file.type || 'application/pdf';
  }

  markError('err-newDocFile', !hasValidFile);
  if (!isValid) return;

  const payload = {
    type,
    title,
    fileName,
    fileSize,
    fileType,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    docNumber,
    expiryDate,
    notes
  };

  try {
    const res = await fetch(`/api/partners/${partner.id}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mengunggah dokumen legalitas.');
    }

    if (!Array.isArray(partner.legalDocuments)) partner.legalDocuments = [];
    partner.legalDocuments.push(data);

    persistData();
    closeUploadLegalDocModal();
    renderLegalDocsModalContent(partner);
    renderPartnersView();
    showToast(`Dokumen "${data.title}" berhasil diunggah dan siap ditinjau verifikator!`);
  } catch (err) {
    showToast(err.message, 'fa-circle-exclamation');
  }
}

// 3. MODAL GANTI DOKUMEN (UPDATE / REPLACE - Criterion 3)
function openReplaceLegalDocModal(docId) {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;
  const doc = (partner.legalDocuments || []).find(d => d.id === Number(docId));
  if (!doc) return;

  pendingReplaceDoc = doc;
  document.getElementById('replaceDocId').value = doc.id;
  document.getElementById('replaceDocTitle').value = doc.title || '';
  document.getElementById('replaceDocNumber').value = doc.docNumber || '';
  document.getElementById('replaceDocExpiryDate').value = doc.expiryDate || '';
  document.getElementById('replaceDocReason').value = '';
  document.getElementById('replaceDocFileInput').value = '';
  document.getElementById('replaceDocFileInfo').textContent = 'Biarkan kosong jika hanya memperbarui data teks/nomor.';

  document.querySelectorAll('#replaceLegalDocModal .field-error-msg').forEach(el => el.classList.remove('visible'));
  document.getElementById('replaceLegalDocModal').classList.add('open');
}

function closeReplaceLegalDocModal() {
  document.getElementById('replaceLegalDocModal').classList.remove('open');
}

async function submitReplaceLegalDoc() {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner || !pendingReplaceDoc) return;

  const docId = pendingReplaceDoc.id;
  const title = document.getElementById('replaceDocTitle').value.trim();
  const docNumber = document.getElementById('replaceDocNumber').value.trim();
  const expiryDate = document.getElementById('replaceDocExpiryDate').value;
  const reason = document.getElementById('replaceDocReason').value.trim();
  const fileInput = document.getElementById('replaceDocFileInput');
  const file = fileInput.files?.[0];

  if (!reason || reason.length < 3) {
    document.getElementById('err-replaceDocReason').classList.add('visible');
    return;
  } else {
    document.getElementById('err-replaceDocReason').classList.remove('visible');
  }

  const payload = {
    title: title || pendingReplaceDoc.title,
    docNumber,
    expiryDate,
    changeReason: reason
  };

  if (file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext) || file.size > 5 * 1024 * 1024) {
      document.getElementById('err-replaceDocFile').classList.add('visible');
      return;
    }
    payload.fileName = file.name;
    payload.fileSize = file.size;
    payload.fileType = file.type;
  }

  try {
    const res = await fetch(`/api/partners/${partner.id}/documents/${docId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal memperbarui dokumen.');
    }

    const idx = partner.legalDocuments.findIndex(d => d.id === docId);
    if (idx !== -1) {
      partner.legalDocuments[idx] = data;
    }

    persistData();
    closeReplaceLegalDocModal();
    renderLegalDocsModalContent(partner);
    renderPartnersView();
    showToast(`Dokumen "${data.title}" berhasil diperbarui ke Versi ${data.version}!`);
  } catch (err) {
    showToast(err.message, 'fa-circle-exclamation');
  }
}

// 4. MODAL HAPUS DOKUMEN (DELETE - Criterion 4)
function openDeleteLegalDocModal(docId) {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;
  const doc = (partner.legalDocuments || []).find(d => d.id === Number(docId));
  if (!doc) return;

  pendingDeleteDoc = doc;
  const isVerified = doc.status === 'verified';
  const isInReview = doc.status === 'in_review';
  const isAdmin = isAdminRole();

  const modalBody = document.getElementById('deleteLegalDocModalBody');
  const modalFooter = document.getElementById('deleteLegalDocModalFooter');

  if (isVerified && !isAdmin) {
    // Ditolak: Telah menjadi bukti verifikasi final
    modalBody.innerHTML = `
      <div class="relation-warning-box">
        <div class="flex items-start gap-3">
          <i class="fa-solid fa-triangle-exclamation text-2xl" style="color: #DC2626;"></i>
          <div>
            <h4 class="font-bold text-sm" style="color: #991B1B;">Penghapusan Ditolak: Dokumen Verifikasi Final</h4>
            <p class="text-xs text-muted mt-1 leading-relaxed">
              Dokumen <strong>"${escapeHtml(doc.title)}"</strong> telah berstatus <strong>Final Verified</strong> sebagai bukti kelayakan resmi organisasi (Acceptance Criterion 4 &amp; 5).
            </p>
          </div>
        </div>
      </div>
      <p class="text-xs text-muted">
        Dokumen final tidak dapat dihapus sembarangan untuk mencegah hilangnya jejak integritas legalitas. Jika dokumen sudah tidak berlaku, gunakan fitur <strong>Ganti Dokumen</strong> untuk memperbarui versinya atau hubungi Super Admin.
      </p>
    `;

    modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="closeDeleteLegalDocModal()">Tutup</button>
      <button class="btn btn-green" onclick="closeDeleteLegalDocModal(); openReplaceLegalDocModal(${doc.id});">
        <i class="fa-solid fa-arrows-rotate"></i> Ganti Versi Dokumen
      </button>
    `;
  } else if (isInReview) {
    // Sedang ditinjau: Dibatasi & memerlukan konfirmasi eksplisit (Criterion 4)
    modalBody.innerHTML = `
      <div class="relation-warning-box warning-yellow">
        <div class="flex items-start gap-3">
          <i class="fa-solid fa-clock-rotate-left text-2xl text-amber-600"></i>
          <div>
            <h4 class="font-bold text-sm text-amber-800">Dokumen Sedang Dalam Proses Peninjauan</h4>
            <p class="text-xs text-muted mt-1 leading-relaxed">
              Dokumen <strong>"${escapeHtml(doc.title)}"</strong> saat ini berada di antrean verifikasi aktif Admin.
            </p>
          </div>
        </div>
      </div>
      <p class="text-xs text-muted mb-2">
        Menghapus dokumen yang sedang ditinjau akan membatalkan proses verifikasi untuk dokumen ini. Apakah Anda yakin ingin menghapus berkas ini?
      </p>
    `;

    modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="closeDeleteLegalDocModal()">Batal</button>
      <button class="btn btn-danger" onclick="confirmDeleteLegalDoc(${doc.id}, true)">
        <i class="fa-solid fa-trash"></i> Ya, Tetap Hapus Dokumen
      </button>
    `;
  } else {
    // Draft / Rejected / Normal delete
    modalBody.innerHTML = `
      <p class="text-sm text-dark mb-2">
        Apakah Anda yakin ingin menghapus dokumen <strong>"${escapeHtml(doc.title)}"</strong>?
      </p>
      <p class="text-xs text-muted">
        Berkas akan dihapus dari arsip legalitas organisasi. Aksi ini tidak dapat dibatalkan.
      </p>
    `;

    modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="closeDeleteLegalDocModal()">Batal</button>
      <button class="btn btn-danger" onclick="confirmDeleteLegalDoc(${doc.id}, false)">
        <i class="fa-solid fa-trash"></i> Hapus Permanen
      </button>
    `;
  }

  document.getElementById('deleteLegalDocModal').classList.add('open');
}

function closeDeleteLegalDocModal() {
  document.getElementById('deleteLegalDocModal').classList.remove('open');
}

async function confirmDeleteLegalDoc(docId, isConfirmed = false) {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;

  try {
    const url = `/api/partners/${partner.id}/documents/${docId}${isConfirmed ? '?confirmed=true' : ''}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: {
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      }
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Penghapusan dokumen ditolak.');
    }

    partner.legalDocuments = (partner.legalDocuments || []).filter(d => d.id !== docId);
    persistData();
    closeDeleteLegalDocModal();
    renderLegalDocsModalContent(partner);
    renderPartnersView();
    showToast(data.message || 'Dokumen berhasil dihapus.');
  } catch (err) {
    showToast(err.message, 'fa-circle-exclamation');
  }
}

// 5. ADMIN VERIFIKATOR ACTION (Criterion 5: PBI-26 Foundation)
async function adminVerifyLegalDoc(docId, newStatus) {
  const partner = AppState.partners.find(p => p.id === activeLegalDocPartnerId);
  if (!partner) return;

  const promptMsg = newStatus === 'rejected'
    ? 'Masukkan alasan penolakan dokumen legalitas ini:'
    : 'Catatan verifikasi resmi (opsional):';
  const notes = prompt(promptMsg, newStatus === 'rejected' ? 'Nomor SK belum sesuai database resmi' : 'Dokumen absah dan terdaftar resmi.');

  if (newStatus === 'rejected' && notes === null) return; // user cancelled prompt

  try {
    const res = await fetch(`/api/partners/${partner.id}/documents/${docId}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 999),
        'x-user-email': AppState.currentUser.email || 'admin@co-care.id'
      },
      body: JSON.stringify({
        status: newStatus,
        notes: notes || ''
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal memverifikasi dokumen.');

    const docIndex = partner.legalDocuments.findIndex(d => d.id === docId);
    if (docIndex !== -1) {
      partner.legalDocuments[docIndex] = data.doc;
    }

    if (data.partnerCompliance?.canBeVerified) {
      partner.verifiedBadge = 'Gold Verified';
      partner.legalStatus = 'Terverifikasi Kemenkumham & NIB Lengkap';
    }

    persistData();
    renderLegalDocsModalContent(partner);
    renderPartnersView();
    showToast(`Dokumen berhasil ${newStatus === 'verified' ? 'Disetujui (Terverifikasi)' : 'Ditolak'}.`, newStatus === 'verified' ? 'fa-check-circle' : 'fa-ban');
  } catch (err) {
    showToast(err.message, 'fa-circle-exclamation');
  }
}

// MODAL HANDLERS: TAMBAH PROFIL ORGANISASI (PBI-01)
// ===================================================================
function openCreatePartnerModal() {
  if (AppState.currentRole !== 'Mitra' && AppState.currentRole !== 'Admin') {
    showToast('Pendaftaran profil organisasi memerlukan wewenang peran Mitra atau Admin. Mengalihkan ke role Mitra...', 'fa-circle-info');
    selectRole('Mitra');
  }

  // Clear inputs & errors
  document.getElementById('newPartnerName').value = '';
  document.getElementById('newPartnerFocus').value = '';
  document.getElementById('newPartnerLocation').value = '';
  document.getElementById('newPartnerDesc').value = '';
  document.getElementById('newPartnerNpwp').value = '';
  document.getElementById('newPartnerKemenkumham').value = '';
  document.getElementById('newPartnerOwnerName').value = AppState.currentUser.name || 'Siti Rahmawati, S.Hut';
  document.getElementById('newPartnerOwnerEmail').value = AppState.currentUser.email || 'siti@hutanlestari.org';
  document.getElementById('newPartnerContactPhone').value = '+62 812-3456-7890';
  document.getElementById('newPartnerExperienceYears').value = '3';
  document.getElementById('newPartnerLogo').value = '';

  document.querySelectorAll('#createPartnerModal .field-error-msg').forEach(el => el.classList.remove('visible'));
  document.querySelectorAll('#createPartnerModal .form-input, #createPartnerModal .form-select, #createPartnerModal .form-textarea').forEach(el => el.classList.remove('is-invalid'));

  document.getElementById('createPartnerModal').classList.add('open');
}

function closeCreatePartnerModal() {
  document.getElementById('createPartnerModal').classList.remove('open');
}

async function submitCreatePartnerForm() {
  const name = document.getElementById('newPartnerName').value.trim();
  const focus = document.getElementById('newPartnerFocus').value.trim();
  const location = document.getElementById('newPartnerLocation').value.trim();
  const desc = document.getElementById('newPartnerDesc').value.trim();
  const npwp = document.getElementById('newPartnerNpwp').value.trim();
  const kemenkumham = document.getElementById('newPartnerKemenkumham').value.trim();
  const ownerName = document.getElementById('newPartnerOwnerName').value.trim();
  const ownerEmail = document.getElementById('newPartnerOwnerEmail').value.trim();
  const contactPhone = document.getElementById('newPartnerContactPhone').value.trim();
  const experienceYears = Number(document.getElementById('newPartnerExperienceYears').value) || 0;
  const logo = document.getElementById('newPartnerLogo').value.trim();

  // Validate mandatory fields
  let isValid = true;
  function validateField(id, valid) {
    const errEl = document.getElementById(`err-${id}`);
    const inputEl = document.getElementById(id);
    if (!valid) {
      if (errEl) errEl.classList.add('visible');
      if (inputEl) inputEl.classList.add('is-invalid');
      isValid = false;
    } else {
      if (errEl) errEl.classList.remove('visible');
      if (inputEl) inputEl.classList.remove('is-invalid');
    }
  }

  validateField('newPartnerName', name.length >= 3);
  validateField('newPartnerFocus', focus.length > 0);
  validateField('newPartnerLocation', location.length > 0);
  validateField('newPartnerDesc', desc.length >= 10);
  validateField('newPartnerNpwp', npwp.length >= 5);
  validateField('newPartnerKemenkumham', kemenkumham.length >= 5);
  validateField('newPartnerOwnerName', ownerName.length >= 2);
  validateField('newPartnerOwnerEmail', /^\S+@\S+\.\S+$/.test(ownerEmail));
  validateField('newPartnerContactPhone', contactPhone.length >= 6);
  validateField('newPartnerExperienceYears', experienceYears >= 0);

  if (!isValid) {
    showToast('Harap lengkapi semua field wajib profil organisasi!', 'fa-circle-exclamation');
    return;
  }

  const newPartner = {
    id: Date.now(),
    name,
    focus,
    location,
    experienceYears,
    programsCount: 0,
    verifiedBadge: isAdminRole() ? 'Gold Verified' : 'Pending Verification',
    legalStatus: isAdminRole() ? 'Terverifikasi Kemenkumham & NIB Lengkap' : 'Menunggu Verifikasi Kemenkumham',
    logo: logo || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=150&q=80',
    desc,
    npwp,
    kemenkumham,
    reputationScore: 85,
    userId: AppState.currentUser.id || 2,
    ownerName,
    ownerEmail,
    contactPhone,
    status: 'active',
    createdAt: new Date().toISOString()
  };

  AppState.partners.unshift(newPartner);
  persistData();

  // Server sync
  try {
    fetch('/api/partners', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      },
      body: JSON.stringify(newPartner)
    }).catch(err => console.warn('Partner sync error:', err));
  } catch (err) {}

  closeCreatePartnerModal();
  showToast(`Profil organisasi "${name}" berhasil didaftarkan!`, 'fa-circle-check');
  renderPartnersView();
}

// ==========================================================================
// MODAL HANDLERS: UBAH PROFIL ORGANISASI (PBI-01)
// ==========================================================================
function openEditPartnerModal(partnerId) {
  const partner = AppState.partners.find(p => p.id === Number(partnerId));
  if (!partner) return;

  if (!canManagePartner(partner)) {
    showToast('Akses ditolak: Anda hanya berwenang mengubah profil organisasi milik Anda sendiri.', 'fa-lock');
    return;
  }

  AppState.editingPartnerId = partner.id;

  const modalBody = document.getElementById('editPartnerModalBody');
  modalBody.innerHTML = `
    <div class="form-group mb-3">
      <label class="form-label font-bold text-xs">Nama Organisasi / Yayasan <span class="text-red-500">*</span></label>
      <input type="text" id="editPartnerName" class="form-input" value="${escapeHtml(partner.name)}">
      <div class="field-error-msg" id="err-editPartnerName">Nama organisasi wajib diisi minimal 3 karakter.</div>
    </div>

    <div class="grid grid-cols-2 gap-3 mb-3">
      <div class="form-group">
        <label class="form-label font-bold text-xs">Bidang Fokus Utama CSR <span class="text-red-500">*</span></label>
        <input type="text" id="editPartnerFocus" class="form-input" value="${escapeHtml(partner.focus)}">
        <div class="field-error-msg" id="err-editPartnerFocus">Bidang fokus wajib diisi.</div>
      </div>
      <div class="form-group">
        <label class="form-label font-bold text-xs">Kota / Wilayah Domisili <span class="text-red-500">*</span></label>
        <input type="text" id="editPartnerLocation" class="form-input" value="${escapeHtml(partner.location)}">
        <div class="field-error-msg" id="err-editPartnerLocation">Wilayah operasional wajib diisi.</div>
      </div>
    </div>

    <div class="form-group mb-3">
      <label class="form-label font-bold text-xs">Deskripsi &amp; Visi Organisasi <span class="text-red-500">*</span></label>
      <textarea id="editPartnerDesc" class="form-textarea" rows="3">${escapeHtml(partner.desc)}</textarea>
      <div class="field-error-msg" id="err-editPartnerDesc">Deskripsi wajib diisi minimal 10 karakter.</div>
    </div>

    <div class="grid grid-cols-2 gap-3 mb-3">
      <div class="form-group">
        <label class="form-label font-bold text-xs">Nomor Pokok Wajib Pajak (NPWP) <span class="text-red-500">*</span></label>
        <input type="text" id="editPartnerNpwp" class="form-input" value="${escapeHtml(partner.npwp || '')}">
        <div class="field-error-msg" id="err-editPartnerNpwp">NPWP wajib diisi valid.</div>
      </div>
      <div class="form-group">
        <label class="form-label font-bold text-xs">SK Kemenkumham / Legalitas NIB <span class="text-red-500">*</span></label>
        <input type="text" id="editPartnerKemenkumham" class="form-input" value="${escapeHtml(partner.kemenkumham || '')}">
        <div class="field-error-msg" id="err-editPartnerKemenkumham">Legalitas wajib diisi.</div>
      </div>
    </div>

    <div class="dash-panel p-3 mb-3" style="background: var(--bg-surface);">
      <h4 class="font-bold text-xs mb-2 text-dark"><i class="fa-solid fa-user-tie text-green"></i> Akun Pengguna Perwakilan Resmi (PIC)</h4>
      <div class="grid grid-cols-2 gap-3 mb-2">
        <div class="form-group">
          <label class="form-label font-bold text-xs">Nama Lengkap PIC <span class="text-red-500">*</span></label>
          <input type="text" id="editPartnerOwnerName" class="form-input" value="${escapeHtml(partner.ownerName || '')}">
          <div class="field-error-msg" id="err-editPartnerOwnerName">Nama perwakilan wajib diisi.</div>
        </div>
        <div class="form-group">
          <label class="form-label font-bold text-xs">Email Resmi Perwakilan <span class="text-red-500">*</span></label>
          <input type="email" id="editPartnerOwnerEmail" class="form-input" value="${escapeHtml(partner.ownerEmail || '')}">
          <div class="field-error-msg" id="err-editPartnerOwnerEmail">Format email tidak valid.</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="form-group">
          <label class="form-label font-bold text-xs">Nomor Telepon / WhatsApp <span class="text-red-500">*</span></label>
          <input type="text" id="editPartnerContactPhone" class="form-input" value="${escapeHtml(partner.contactPhone || '+62 812-3456-7890')}">
          <div class="field-error-msg" id="err-editPartnerContactPhone">Nomor telepon wajib diisi.</div>
        </div>
        <div class="form-group">
          <label class="form-label font-bold text-xs">Lama Pengalaman (Tahun)</label>
          <input type="number" id="editPartnerExperienceYears" class="form-input" min="0" value="${partner.experienceYears || 0}">
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 mb-2">
      <div class="form-group">
        <label class="form-label font-bold text-xs">Status Profil Operasional</label>
        <select id="editPartnerStatus" class="form-select">
          <option value="active" ${partner.status !== 'inactive' ? 'selected' : ''}>Aktif (Bisa Mengajukan &amp; Menjalankan Program)</option>
          <option value="inactive" ${partner.status === 'inactive' ? 'selected' : ''}>Nonaktif (Dibekukan Sementara)</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label font-bold text-xs">URL Logo Organisasi</label>
        <input type="url" id="editPartnerLogo" class="form-input" value="${escapeHtml(partner.logo || '')}">
      </div>
    </div>
  `;

  document.getElementById('editPartnerModal').classList.add('open');
}

function closeEditPartnerModal() {
  document.getElementById('editPartnerModal').classList.remove('open');
  AppState.editingPartnerId = null;
}

async function submitEditPartnerForm() {
  const partnerId = AppState.editingPartnerId;
  const partner = AppState.partners.find(p => p.id === Number(partnerId));
  if (!partner) return;

  const name = document.getElementById('editPartnerName').value.trim();
  const focus = document.getElementById('editPartnerFocus').value.trim();
  const location = document.getElementById('editPartnerLocation').value.trim();
  const desc = document.getElementById('editPartnerDesc').value.trim();
  const npwp = document.getElementById('editPartnerNpwp').value.trim();
  const kemenkumham = document.getElementById('editPartnerKemenkumham').value.trim();
  const ownerName = document.getElementById('editPartnerOwnerName').value.trim();
  const ownerEmail = document.getElementById('editPartnerOwnerEmail').value.trim();
  const contactPhone = document.getElementById('editPartnerContactPhone').value.trim();
  const experienceYears = Number(document.getElementById('editPartnerExperienceYears').value) || 0;
  const status = document.getElementById('editPartnerStatus').value;
  const logo = document.getElementById('editPartnerLogo').value.trim();

  let isValid = true;
  function validateField(id, valid) {
    const errEl = document.getElementById(`err-${id}`);
    const inputEl = document.getElementById(id);
    if (!valid) {
      if (errEl) errEl.classList.add('visible');
      if (inputEl) inputEl.classList.add('is-invalid');
      isValid = false;
    } else {
      if (errEl) errEl.classList.remove('visible');
      if (inputEl) inputEl.classList.remove('is-invalid');
    }
  }

  validateField('editPartnerName', name.length >= 3);
  validateField('editPartnerFocus', focus.length > 0);
  validateField('editPartnerLocation', location.length > 0);
  validateField('editPartnerDesc', desc.length >= 10);
  validateField('editPartnerNpwp', npwp.length >= 5);
  validateField('editPartnerKemenkumham', kemenkumham.length >= 5);
  validateField('editPartnerOwnerName', ownerName.length >= 2);
  validateField('editPartnerOwnerEmail', /^\S+@\S+\.\S+$/.test(ownerEmail));
  validateField('editPartnerContactPhone', contactPhone.length >= 6);

  if (!isValid) {
    showToast('Harap periksa kembali field wajib yang belum valid!', 'fa-circle-exclamation');
    return;
  }

  const oldName = partner.name;
  partner.name = name;
  partner.focus = focus;
  partner.location = location;
  partner.desc = desc;
  partner.npwp = npwp;
  partner.kemenkumham = kemenkumham;
  partner.ownerName = ownerName;
  partner.ownerEmail = ownerEmail;
  partner.contactPhone = contactPhone;
  partner.experienceYears = experienceYears;
  partner.status = status;
  if (logo) partner.logo = logo;

  // Keep references in sync
  if (oldName !== name) {
    (AppState.programs || []).forEach(prog => {
      if (prog.partnerId === partner.id || prog.partner === oldName) {
        prog.partner = name;
      }
    });
    if (AppState.workspaceData && AppState.workspaceData.partner === oldName) {
      AppState.workspaceData.partner = name;
    }
  }

  persistData();

  // Sync to server via PUT /api/partners/:id
  try {
    fetch(`/api/partners/${partner.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      },
      body: JSON.stringify(partner)
    }).catch(err => console.warn('Partner edit sync error:', err));
  } catch (err) {}

  closeEditPartnerModal();
  showToast(`Perubahan profil "${name}" berhasil disimpan!`, 'fa-circle-check');
  renderPartnersView();
}

// ==========================================================================
// MODAL HANDLERS: KONFIRMASI / PENOLAKAN HAPUS ORGANISASI (PBI-01)
// ==========================================================================
function openDeletePartnerModal(partnerId) {
  const partner = AppState.partners.find(p => p.id === Number(partnerId));
  if (!partner) return;

  if (!canManagePartner(partner)) {
    showToast('Akses ditolak: Anda hanya berwenang mengelola profil organisasi milik Anda sendiri.', 'fa-lock');
    return;
  }

  AppState.deletingPartnerId = partner.id;
  const rel = getActiveRelationsForPartner(partner);

  const titleEl = document.getElementById('deletePartnerModalTitle');
  const bodyEl = document.getElementById('deletePartnerModalBody');
  const footerEl = document.getElementById('deletePartnerModalFooter');

  if (rel.hasActiveRelations) {
    // REJECTION STATE: Active projects / transactions exist!
    if (titleEl) titleEl.innerHTML = '<span class="text-red-600"><i class="fa-solid fa-ban"></i> Penghapusan Profil Ditolak</span>';
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="relation-warning-box">
          <div class="flex items-start gap-3">
            <i class="fa-solid fa-triangle-exclamation text-2xl text-red-600 flex-shrink-0 mt-0.5"></i>
            <div>
              <h4 class="font-bold text-sm text-red-900 mb-1">Penghapusan Profil Organisasi Tidak Diizinkan!</h4>
              <p class="text-xs text-red-700 leading-relaxed">
                Profil organisasi <strong>${escapeHtml(partner.name)}</strong> tidak dapat dihapus karena saat ini masih terikat dengan transaksi dan program CSR aktif di platform Co-Care.
              </p>
            </div>
          </div>
        </div>

        <div class="mb-4">
          <h5 class="font-bold text-xs text-dark mb-2"><i class="fa-solid fa-link text-red-500"></i> Relasi Aktif yang Terikat (Acceptance Criterion 4):</h5>
          <div class="flex flex-col gap-2">
            ${rel.activePrograms.map(p => `
              <div class="relation-item-card" style="border-left: 3px solid #EF4444;">
                <div>
                  <strong class="text-dark text-xs">${escapeHtml(p.title)}</strong>
                  <p class="text-xs text-muted">ID: #${p.id} • Status: <span class="badge badge-green text-xs" style="padding: 0.1rem 0.4rem;">${p.status}</span></p>
                </div>
                <span class="text-xs text-red-600 font-semibold">Proyek Aktif</span>
              </div>
            `).join('')}
            ${rel.hasActiveWorkspace ? `
              <div class="relation-item-card" style="border-left: 3px solid #EF4444;">
                <div>
                  <strong class="text-dark text-xs">Ruang Kolaborasi Bersama: ${escapeHtml(rel.workspaceProject || 'Restorasi Mangrove')}</strong>
                  <p class="text-xs text-muted">Terdapat MoU legal, 4 termin pencairan dana, dan laporan triwulan aktif.</p>
                </div>
                <span class="text-xs text-red-600 font-semibold">Workspace Aktif</span>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="p-3 mb-2" style="background: #F8FAFC; border-radius: 8px; font-size: 0.78rem; border: 1px solid #E2E8F0;">
          <div class="font-bold text-dark mb-1"><i class="fa-solid fa-shield-heart text-green"></i> Mengapa Ditolak? (Integritas Transaksi CSR)</div>
          <p class="text-xs text-muted leading-relaxed">
            Menghapus organisasi yang sedang menjalankan program akan merusak keabsahan dokumen MoU legal, riwayat audit termin anggaran, dan pelaporan akuntabilitas kepada sponsor CSR.
          </p>
          <div class="mt-2 text-xs font-semibold text-green">
            💡 Solusi Aman: Gunakan opsi <strong>Nonaktifkan Profil Organisasi</strong>. Status nonaktif mencegah pengajuan program baru, namun seluruh arsip transaksi dan akuntabilitas tetap tersimpan aman.
          </div>
        </div>
      `;
    }

    if (footerEl) {
      footerEl.innerHTML = `
        <button class="btn btn-secondary" onclick="closeDeletePartnerModal()">Tutup</button>
        <button class="btn btn-primary" onclick="togglePartnerStatus(${partner.id})">
          <i class="fa-solid fa-ban"></i> ${partner.status === 'inactive' ? 'Aktifkan Kembali' : 'Nonaktifkan Profil Organisasi'}
        </button>
      `;
    }
  } else {
    // CONFIRMATION STATE: Clean, no active projects -> Safe to delete
    if (titleEl) titleEl.innerHTML = '<span class="text-yellow-600"><i class="fa-solid fa-triangle-exclamation"></i> Konfirmasi Penghapusan Profil</span>';
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="relation-warning-box warning-yellow">
          <div class="flex items-start gap-3">
            <i class="fa-solid fa-triangle-exclamation text-2xl text-yellow-600 flex-shrink-0 mt-0.5"></i>
            <div>
              <h4 class="font-bold text-sm text-yellow-900 mb-1">Konfirmasi Penghapusan Permanen</h4>
              <p class="text-xs text-yellow-800 leading-relaxed">
                Apakah Anda yakin ingin menghapus profil organisasi <strong>${escapeHtml(partner.name)}</strong> secara permanen?
              </p>
            </div>
          </div>
        </div>

        <div class="p-3 mb-3" style="background: #F0FDF4; border-radius: 8px; font-size: 0.78rem; border: 1px solid #DCFCE7;">
          <div class="font-bold text-green mb-1"><i class="fa-solid fa-circle-check"></i> Integritas Data Aman (Acceptance Criterion 4)</div>
          <p class="text-xs text-muted">
            Organisasi ini tidak memiliki proyek atau program aktif yang sedang berjalan, sehingga aman untuk dihapus dari platform Co-Care.
          </p>
        </div>

        <p class="text-xs text-muted">
          Aksi ini tidak dapat dibatalkan. Seluruh identitas dasar organisasi akan dihapus dari direktori.
        </p>
      `;
    }

    if (footerEl) {
      footerEl.innerHTML = `
        <button class="btn btn-secondary" onclick="closeDeletePartnerModal()">Batal</button>
        <button class="btn btn-danger" style="background: #DC2626; color: white; border: none; padding: 0.5rem 1rem; border-radius: var(--radius-md);" onclick="confirmDeletePartner(${partner.id})">
          <i class="fa-solid fa-trash"></i> Ya, Hapus Profil Permanen
        </button>
      `;
    }
  }

  document.getElementById('deletePartnerModal').classList.add('open');
}

function closeDeletePartnerModal() {
  document.getElementById('deletePartnerModal').classList.remove('open');
  AppState.deletingPartnerId = null;
}

async function confirmDeletePartner(partnerId) {
  const partner = AppState.partners.find(p => p.id === Number(partnerId));
  if (!partner) return;

  const rel = getActiveRelationsForPartner(partner);
  if (rel.hasActiveRelations) {
    showToast('Penghapusan ditolak: Organisasi masih memiliki relasi transaksi/proyek aktif!', 'fa-circle-xmark');
    closeDeletePartnerModal();
    return;
  }

  // Remove from frontend state
  const name = partner.name;
  AppState.partners = AppState.partners.filter(p => p.id !== partner.id);
  persistData();

  // Call DELETE /api/partners/:id
  try {
    fetch(`/api/partners/${partnerId}`, {
      method: 'DELETE',
      headers: {
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      }
    }).catch(err => console.warn('Partner delete sync error:', err));
  } catch (err) {}

  closeDeletePartnerModal();
  showToast(`Profil organisasi "${name}" berhasil dihapus secara permanen.`, 'fa-circle-check');
  renderPartnersView();
}

async function togglePartnerStatus(partnerId) {
  const partner = AppState.partners.find(p => p.id === Number(partnerId));
  if (!partner) return;

  const newStatus = partner.status === 'inactive' ? 'active' : 'inactive';
  partner.status = newStatus;
  persistData();

  // Call POST /api/partners/:id/toggle-status
  try {
    fetch(`/api/partners/${partnerId}/toggle-status`, {
      method: 'POST',
      headers: {
        'x-user-role': AppState.currentRole,
        'x-user-id': String(AppState.currentUser.id || 2),
        'x-user-email': AppState.currentUser.email || ''
      }
    }).catch(err => console.warn('Toggle status sync error:', err));
  } catch (err) {}

  closeDeletePartnerModal();
  showToast(`Status profil "${partner.name}" berhasil diubah ke: ${newStatus === 'inactive' ? 'Nonaktif' : 'Aktif'}`, newStatus === 'inactive' ? 'fa-ban' : 'fa-circle-check');
  renderPartnersView();
}

// MODAL: TAMBAH ANGGOTA PROYEK (PBI-11)
// ==========================================================================
function openAddMemberModal() {
  if (AppState.currentRole === 'Pengunjung') {
    showToast("Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat menambahkan anggota.", "fa-circle-exclamation");
    return;
  }

  const selectEl = document.getElementById('newMemberUserSelect');
  if (selectEl) {
    const existingEmails = new Set((AppState.workspaceData.members || []).map(m => (m.email || '').toLowerCase()));
    const registeredUsers = AppState.users || defaultUsers;

    selectEl.innerHTML = `
      <option value="">-- Pilih dari akun pengguna terdaftar --</option>
      ${registeredUsers.map(u => {
        const isMember = existingEmails.has(u.email.toLowerCase());
        const isInactive = u.status !== 'Aktif';
        let badgeInfo = '';
        if (isMember) badgeInfo = ' (Sudah Anggota)';
        else if (isInactive) badgeInfo = ` (${u.status})`;

        return `<option value="${escapeHtml(u.email)}" ${isMember ? 'disabled' : ''}>
          ${escapeHtml(u.name)} &lt;${escapeHtml(u.email)}&gt; — ${escapeHtml(u.org)}${badgeInfo}
        </option>`;
      }).join('')}
    `;
  }

  const emailInput = document.getElementById('newMemberEmail');
  const nameInput = document.getElementById('newMemberName');
  const orgInput = document.getElementById('newMemberOrg');
  const roleSelect = document.getElementById('newMemberRole');
  const hintEl = document.getElementById('newMemberEmailHint');

  if (emailInput) emailInput.value = '';
  if (nameInput) nameInput.value = '';
  if (orgInput) orgInput.value = '';
  if (roleSelect) roleSelect.value = '';
  if (hintEl) {
    hintEl.className = 'member-verify-hint-bar';
    hintEl.innerHTML = '<i class="fa-solid fa-circle-info text-xs"></i> <span>Hanya akun terdaftar dan berstatus aktif yang dapat ditambahkan.</span>';
  }

  document.body.classList.add('modal-open');
  document.getElementById('addMemberModal')?.classList.add('open');
}

function closeAddMemberModal() {
  document.body.classList.remove('modal-open');
  document.getElementById('addMemberModal')?.classList.remove('open');
}

function handleSelectRegisteredUser(email) {
  if (!email) return;
  const user = (AppState.users || defaultUsers).find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return;

  const emailInput = document.getElementById('newMemberEmail');
  const nameInput = document.getElementById('newMemberName');
  const orgInput = document.getElementById('newMemberOrg');
  const hintEl = document.getElementById('newMemberEmailHint');

  if (emailInput) emailInput.value = user.email;
  if (nameInput) nameInput.value = user.name;
  if (orgInput) orgInput.value = user.org;

  if (hintEl) {
    if (user.status === 'Aktif') {
      hintEl.className = 'member-verify-hint-bar verified';
      hintEl.innerHTML = `<i class="fa-solid fa-circle-check text-xs"></i> <span>Akun terverifikasi (${escapeHtml(user.role)} • ${escapeHtml(user.status)})</span>`;
    } else {
      hintEl.className = 'member-verify-hint-bar error';
      hintEl.innerHTML = `<i class="fa-solid fa-circle-xmark text-xs"></i> <span>Status akun: ${escapeHtml(user.status)}. Tidak dapat ditambahkan sampai status aktif.</span>`;
    }
  }
}

function handleMemberEmailInput(email) {
  const query = (email || '').trim().toLowerCase();
  const hintEl = document.getElementById('newMemberEmailHint');
  const nameInput = document.getElementById('newMemberName');
  const orgInput = document.getElementById('newMemberOrg');
  if (!hintEl) return;

  if (!query) {
    hintEl.className = 'member-verify-hint-bar';
    hintEl.innerHTML = '<i class="fa-solid fa-circle-info text-xs"></i> <span>Hanya akun terdaftar dan berstatus aktif yang dapat ditambahkan.</span>';
    return;
  }

  const user = (AppState.users || defaultUsers).find(u => u.email.toLowerCase() === query);
  const isAlreadyMember = (AppState.workspaceData.members || []).some(m => (m.email || '').toLowerCase() === query);

  if (isAlreadyMember) {
    hintEl.className = 'member-verify-hint-bar warning';
    hintEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-xs"></i> <span>Pengguna ini sudah menjadi anggota dalam proyek ini.</span>';
  } else if (user) {
    if (user.status === 'Aktif') {
      hintEl.className = 'member-verify-hint-bar verified';
      hintEl.innerHTML = `<i class="fa-solid fa-circle-check text-xs"></i> <span>Akun terdaftar: ${escapeHtml(user.name)} (${escapeHtml(user.org)})</span>`;
      if (nameInput && !nameInput.value) nameInput.value = user.name;
      if (orgInput && !orgInput.value) orgInput.value = user.org;
    } else {
      hintEl.className = 'member-verify-hint-bar error';
      hintEl.innerHTML = `<i class="fa-solid fa-circle-xmark text-xs"></i> <span>Akun ditemukan tapi status: ${escapeHtml(user.status)}.</span>`;
    }
  } else {
    hintEl.className = 'member-verify-hint-bar';
    hintEl.innerHTML = '<i class="fa-solid fa-circle-info text-xs"></i> <span>Email belum cocok dengan akun terdaftar di sistem.</span>';
  }
}

async function submitAddMember() {
  if (AppState.currentRole === 'Pengunjung') {
    showToast("Akses ditolak: Hanya pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat menambahkan anggota.", "fa-circle-exclamation");
    return;
  }

  const email = (document.getElementById('newMemberEmail')?.value || '').trim();
  const name = (document.getElementById('newMemberName')?.value || '').trim();
  const org = (document.getElementById('newMemberOrg')?.value || '').trim();
  const role = (document.getElementById('newMemberRole')?.value || '').trim();

  if (!email || !role) {
    showToast("Harap lengkapi email pengguna dan peran proyek!", "fa-circle-exclamation");
    return;
  }

  const user = (AppState.users || defaultUsers).find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    showToast(`Pengguna dengan email "${email}" tidak terdaftar di sistem Co-Care!`, "fa-circle-exclamation");
    return;
  }

  if (user.status !== 'Aktif') {
    showToast(`Akun pengguna ${user.name} belum aktif (status: ${user.status})!`, "fa-circle-exclamation");
    return;
  }

  const isDuplicate = (AppState.workspaceData.members || []).some(
    m => (m.email || '').toLowerCase() === email.toLowerCase()
  );
  if (isDuplicate) {
    showToast(`Pengguna "${user.name}" sudah menjadi anggota dalam workspace proyek ini!`, "fa-circle-exclamation");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/workspace/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': AppState.currentRole
      },
      body: JSON.stringify({
        email: user.email,
        name: name || user.name,
        org: org || user.org,
        role: role,
        requesterRole: AppState.currentRole
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menambahkan anggota.');
    }

    if (!AppState.workspaceData.members.some(m => m.id === data.id)) {
      AppState.workspaceData.members.push(data);
    }

    persistData();
    renderWorkspaceMembers();
    closeAddMemberModal();
    showToast(`Anggota "${data.name}" (${data.role}) berhasil ditambahkan ke tim proyek!`);
  } catch (err) {
    showToast(err.message, "fa-circle-exclamation");
  }

}

// Modal Create Program (PBI-05 & PBI-06)
function openCreateProgramModal() {
  document.getElementById('createProgramModal').classList.add('open');
}

function closeCreateProgramModal() {
  document.getElementById('createProgramModal').classList.remove('open');
}

function submitNewProgramForm() {
  const title = document.getElementById('newProgTitle').value.trim();
  const category = document.getElementById('newProgCategory').value;
  const location = document.getElementById('newProgLocation').value.trim();
  const budget = Number(document.getElementById('newProgBudget').value);
  const beneficiaries = document.getElementById('newProgBeneficiaries').value.trim();
  const desc = document.getElementById('newProgDesc').value.trim();

  if (!title || !budget) {
    showToast("Harap isi judul dan anggaran program!", "fa-circle-exclamation");
    return;
  }

  const newProg = {
    id: Date.now(),
    title: title,
    partner: "Yayasan Inisiatif Berdaya (Mitra Baru)",
    partnerId: 99,
    category: category,
    location: location || "Indonesia",
    sdgs: ["SDG 1 - Tanpa Kemiskinan", "SDG 17 - Kemitraan"],
    beneficiaries: beneficiaries || "500 Penerima Manfaat",
    beneficiariesCount: 500,
    budget: budget,
    budgetFormatted: `Rp ${budget.toLocaleString('id-ID')}`,
    status: "Membuka Mitra",
    matchScore: 90,
    img: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
    desc: desc || "Program kolaborasi sosial dan pemberdayaan masyarakat.",
    background: "Inisiatif baru yang dirancang untuk mengatasi permasalahan mendesak di komunitas.",
    objectives: "Menciptakan dampak sosial dan lingkungan yang terukur.",
    timeline: "6 - 12 Bulan Pelaksanaan",
    kpi: "100% target penerima manfaat tercapai sesuai sasaran.",
    proposalFile: "Proposal_Program_Baru.pdf",
    verified: true
  };

  AppState.programs.unshift(newProg);
  persistData();
  closeCreateProgramModal();
  showToast("Program CSR baru berhasil diterbitkan!");

  if (AppState.currentView === 'explore') {
    filterAndRenderPrograms();
  }
}

// Role Switcher Modal
function toggleRoleModal() {
  const modal = document.getElementById('roleModal');
  if (!modal) return;

  const isOpening = !modal.classList.contains('open');

  if (isOpening) {
    // Sync card highlights to current role BEFORE opening modal
    const roles = ['Pengunjung', 'Perusahaan', 'Mitra', 'Admin'];
    roles.forEach(r => {
      const card = document.getElementById(`roleCard-${r}`);
      if (!card) return;
      card.classList.remove('active-role', 'active-role-admin');
      if (r === AppState.currentRole) {
        card.classList.add(r === 'Admin' ? 'active-role-admin' : 'active-role');
      }
    });
  }

  modal.classList.toggle('open');
}

function applyUserRoleState(roleName) {
  AppState.currentRole = roleName;
  if (roleName === 'Mitra') {
    AppState.currentUser = {
      id: 2,
      name: 'Siti Rahmawati, S.Hut',
      email: 'siti@hutanlestari.org',
      role: 'Mitra',
      org: 'Yayasan Hutan Lestari Indonesia'
    };
  } else if (roleName === 'Admin') {
    AppState.currentUser = {
      id: 999,
      name: 'Super Admin',
      email: 'admin@co-care.id',
      role: 'Admin',
      org: 'Platform Co-Care'
    };
  } else if (roleName === 'Perusahaan') {
    AppState.currentUser = {
      id: 1,
      name: 'Bambang Sudiro',
      email: 'bambang@pertiwi.co.id',
      role: 'Perusahaan',
      org: 'PT Pertiwi Nusantara'
    };
  } else {
    AppState.currentUser = {
      id: 0,
      name: 'Pengunjung Publik',
      email: '',
      role: 'Pengunjung',
      org: ''
    };
  }
}

function selectRole(roleName) {
  applyUserRoleState(roleName);

  // === 1. Update header badge text only ===
  const badgeText = document.getElementById('currentRoleText');
  const badge = document.querySelector('.role-badge-selector');
  const badgeIcon = document.getElementById('currentRoleIcon');

  if (badgeText) {
    if (roleName === 'Pengunjung') badgeText.textContent = 'Pengunjung';
    else if (roleName === 'Perusahaan') badgeText.textContent = 'Perusahaan (PT Pertiwi)';
    else if (roleName === 'Mitra')     badgeText.textContent = 'Mitra (Yayasan Hutan Lestari)';
    else if (roleName === 'Admin')     badgeText.textContent = 'Super Admin Platform';
  }

  document.body.classList.toggle('visitor-mode', roleName === 'Pengunjung');

  // === 2. Toggle Super Admin active style ONLY on the role badge (not the whole nav) ===
  if (badge) {
    if (roleName === 'Admin') {
      badge.classList.add('role-admin-active');
      if (badgeIcon) badgeIcon.innerHTML = '<use href="#icon-shield"></use>';
    } else {
      badge.classList.remove('role-admin-active');
      if (badgeIcon) badgeIcon.innerHTML = '<use href="#icon-user"></use>';
    }
  }

  // === 3. Sync role card highlight + checkmark in the modal ===
  const roles = ['Pengunjung', 'Perusahaan', 'Mitra', 'Admin'];
  roles.forEach(r => {
    const card  = document.getElementById(`roleCard-${r}`);
    const check = document.getElementById(`roleCheck-${r}`);
    if (!card) return;

    // Reset all first
    card.classList.remove('active-role', 'active-role-admin');

    if (r === roleName) {
      if (r === 'Admin') {
        card.classList.add('active-role-admin');
      } else {
        card.classList.add('active-role');
      }
    }
  });

  // === 4. Rebuild nav for the new role ===
  renderNavForRole();
  if (roleName === 'Pengunjung' && AppState.currentView === 'saved') {
    switchView('landing');
  }

  // Re-render partners view if active to update permissions immediately
  if (AppState.currentView === 'mitra') {
    renderPartnersView();
  }


  toggleRoleModal();
  showToast(`Mode akses beralih ke: ${roleName}${roleName === 'Admin' ? ' 🔐' : ''}`, roleName === 'Admin' ? 'fa-user-shield' : 'fa-check-circle');
}

// Categorized PBI Drawer Guide (Structured UX)
function togglePbiDrawer() {
  const drawer = document.getElementById('pbiDrawer');
  if (drawer) drawer.classList.toggle('open');
}

function filterPbiDrawerList() {
  const query = document.getElementById('pbiDrawerSearchInput').value.toLowerCase().trim();
  document.querySelectorAll('.pbi-row-item').forEach(item => {
    const text = item.textContent.toLowerCase();
    item.style.display = text.includes(query) ? 'flex' : 'none';
  });
}

function navigateToPbi(viewTarget, workspaceTab = null) {
  switchView(viewTarget);
  togglePbiDrawer();
  
  if (workspaceTab && viewTarget === 'workspace') {
    setTimeout(() => {
      switchWorkspaceTab(workspaceTab);
    }, 200);
  }
}

// Fullscreen Dark Navigation Menu (Ref Image 3)
function toggleDarkMenu() {
  switchView('saved');
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
  await hydrateFromServer();
  applyUserRoleState(AppState.currentRole);

  document.body.classList.toggle('visitor-mode', AppState.currentRole === 'Pengunjung');
  renderNavForRole();       // Build nav for default role (Pengunjung)
  renderLandingView();
  updateSavedBadgeCount();
  updateBreadcrumb('landing');
});
