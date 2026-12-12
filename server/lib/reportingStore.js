import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const libDir = path.dirname(fileURLToPath(import.meta.url));
const rootDataDir = path.join(libDir, '..', '..', 'data');

const isTestEnv =
  process.env.NODE_ENV === 'test' ||
  process.argv.some((arg) => arg.includes('--test') || arg.includes('test/') || arg.includes('test\\'));

function resolveReportsFile() {
  if (process.env.PROGRESS_REPORTS_FILE) {
    return process.env.PROGRESS_REPORTS_FILE;
  }
  return path.join(rootDataDir, isTestEnv ? 'test-progress-reports.json' : 'progress-reports.json');
}

function resolveImpactMetricsFile() {
  if (process.env.IMPACT_METRICS_FILE) {
    return process.env.IMPACT_METRICS_FILE;
  }
  return path.join(rootDataDir, isTestEnv ? 'test-impact-metrics.json' : 'impact-metrics.json');
}

const DEFAULT_DEV_REPORTS = [
  {
    id: 1,
    workspaceId: 1,
    programId: 1,
    period: 'Triwulan I (Jan - Mar 2026)',
    achievements: 'Penanaman 10.000 bibit mangrove kloter 1 di pesisir Demak selesai 100% bersama kelompok nelayan.',
    challenges: 'Pasang surut air laut yang tinggi pada minggu ke-3 Februari memperlambat mobilisasi perahu bibit.',
    evidence: 'https://drive.google.com/file/d/cocare-laporan-tw1-2026',
    actualNote: '10.000 bibit mangrove tertanam sesuai KAK kloter 1.',
    status: 'Disetujui',
    version: 1,
    reviewNote: 'Target penanaman kloter 1 tercapai sesuai KAK.',
    history: [
      {
        version: 1,
        status: 'Terkirim',
        updatedBy: 'siti@hutanlestari.org',
        role: 'Mitra',
        note: 'Laporan progres Triwulan I dikirim ke perusahaan.',
        timestamp: '2026-04-05T09:00:00.000Z',
      },
      {
        version: 1,
        status: 'Disetujui',
        updatedBy: 'bambang@pertiwi.co.id',
        role: 'Perusahaan',
        note: 'Target penanaman kloter 1 tercapai sesuai KAK.',
        timestamp: '2026-04-07T14:30:00.000Z',
      },
    ],
    createdBy: 'siti@hutanlestari.org',
    createdAt: '2026-04-05T09:00:00.000Z',
    updatedAt: '2026-04-07T14:30:00.000Z',
  },
  {
    id: 2,
    workspaceId: 1,
    programId: 1,
    period: 'Triwulan II (Apr - Jun 2026)',
    achievements: 'Pelatihan silvofishery dan pembentukan 4 kelompok usaha ibu pesisir telah terlaksana.',
    challenges: 'Ketersediaan alat ukur salinitas tambak sempat tertunda 5 hari pengiriman.',
    evidence: 'https://drive.google.com/file/d/cocare-laporan-tw2-2026',
    actualNote: '60 nelayan dan 4 kelompok usaha mengikuti pendampingan penuh.',
    status: 'Disetujui',
    version: 1,
    reviewNote: 'Pelatihan silvofishery terlaksana dengan baik.',
    history: [
      {
        version: 1,
        status: 'Terkirim',
        updatedBy: 'siti@hutanlestari.org',
        role: 'Mitra',
        note: 'Laporan progres Triwulan II dikirim ke perusahaan.',
        timestamp: '2026-07-10T10:15:00.000Z',
      },
      {
        version: 1,
        status: 'Disetujui',
        updatedBy: 'bambang@pertiwi.co.id',
        role: 'Perusahaan',
        note: 'Pelatihan silvofishery terlaksana dengan baik.',
        timestamp: '2026-07-12T11:00:00.000Z',
      },
    ],
    createdBy: 'siti@hutanlestari.org',
    createdAt: '2026-07-10T10:15:00.000Z',
    updatedAt: '2026-07-12T11:00:00.000Z',
  },
];

function writeAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  try {
    fs.renameSync(tmp, filePath);
  } catch {
    try {
      fs.copyFileSync(tmp, filePath);
      try {
        fs.unlinkSync(tmp);
      } catch {}
    } catch {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
      try {
        fs.unlinkSync(tmp);
      } catch {}
    }
  }
}

export function readProgressReports() {
  const filePath = resolveReportsFile();
  if (!fs.existsSync(filePath)) {
    const initial = isTestEnv ? [] : DEFAULT_DEV_REPORTS;
    writeAtomic(filePath, initial);
    return structuredClone(initial);
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeProgressReports(reports) {
  const filePath = resolveReportsFile();
  writeAtomic(filePath, reports);
  return reports;
}

export function resetProgressReports(initial = []) {
  const filePath = resolveReportsFile();
  writeAtomic(filePath, initial);
  return initial;
}

export function nextReportId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

const DEFAULT_DEV_IMPACT_METRICS = [
  {
    id: 1,
    workspaceId: 1,
    programId: 1,
    type: 'Output',
    name: 'Bibit Mangrove Tertanam',
    definition: 'Jumlah total bibit mangrove Rhizophora yang ditanam di zona rehabilitasi pesisir Demak dan lolos pemeriksaan tanam awal.',
    unit: 'Pohon',
    targetValue: 15000,
    actualValue: 10000,
    period: 'Triwulan I - II 2026',
    sdgGoal: 'SDG 13 - Penanganan Perubahan Iklim',
    dataSource: 'Berita Acara Tanam Kloter 1 & Laporan Survei Lapangan Juli 2026',
    status: 'Dilaporkan',
    history: [
      {
        action: 'Dibuat (Draft)',
        previousTarget: null,
        newTarget: 15000,
        previousActual: null,
        newActual: null,
        dataSource: null,
        reason: 'Penetapan target awal indikator output program.',
        updatedBy: 'siti@hutanlestari.org',
        timestamp: '2026-01-15T08:00:00.000Z',
      },
      {
        action: 'Pelaporan Capaian',
        previousTarget: 15000,
        newTarget: 15000,
        previousActual: null,
        newActual: 10000,
        dataSource: 'Berita Acara Tanam Kloter 1 & Laporan Survei Lapangan Juli 2026',
        reason: 'Realisasi penanaman kloter 1 tercapai dengan survival rate 89%.',
        updatedBy: 'siti@hutanlestari.org',
        timestamp: '2026-07-10T10:30:00.000Z',
      },
    ],
    createdBy: 'siti@hutanlestari.org',
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-07-10T10:30:00.000Z',
  },
  {
    id: 2,
    workspaceId: 1,
    programId: 1,
    type: 'Outcome',
    name: 'Estimasi Penyerapan Karbon Tahunan',
    definition: 'Estimasi serapan emisi karbon tahunan dari biomassa mangrove yang berhasil tumbuh menggunakan metodologi standar IPCC.',
    unit: 'Ton CO2 eq',
    targetValue: 150,
    actualValue: 128,
    period: 'Triwulan II 2026',
    sdgGoal: 'SDG 13 - Penanganan Perubahan Iklim',
    dataSource: 'Laporan Perhitungan Karbon Biru Tim M&E Ekologi',
    status: 'Dilaporkan',
    history: [
      {
        action: 'Dibuat & Dilaporkan',
        previousTarget: null,
        newTarget: 150,
        previousActual: null,
        newActual: 128,
        dataSource: 'Laporan Perhitungan Karbon Biru Tim M&E Ekologi',
        reason: 'Pengukuran baseline dan serapan karbon semester 1.',
        updatedBy: 'siti@hutanlestari.org',
        timestamp: '2026-07-11T09:15:00.000Z',
      },
    ],
    createdBy: 'siti@hutanlestari.org',
    createdAt: '2026-07-11T09:15:00.000Z',
    updatedAt: '2026-07-11T09:15:00.000Z',
  },
  {
    id: 3,
    workspaceId: 1,
    programId: 1,
    type: 'Outcome',
    name: 'Kenaikan Pendapatan Kelompok Nelayan Silvofishery',
    definition: 'Persentase peningkatan rata-rata pendapatan bulanan kelompok usaha nelayan dan ibu pesisir setelah pendampingan silvofishery.',
    unit: '%',
    targetValue: 35,
    actualValue: null,
    period: 'Triwulan III 2026',
    sdgGoal: 'SDG 8 - Pekerjaan Layak dan Pertumbuhan Ekonomi',
    dataSource: '',
    status: 'Draft',
    history: [
      {
        action: 'Dibuat (Draft)',
        previousTarget: null,
        newTarget: 35,
        previousActual: null,
        newActual: null,
        dataSource: null,
        reason: 'Target outcome ekonomi periode Triwulan III.',
        updatedBy: 'siti@hutanlestari.org',
        timestamp: '2026-07-15T11:00:00.000Z',
      },
    ],
    createdBy: 'siti@hutanlestari.org',
    createdAt: '2026-07-15T11:00:00.000Z',
    updatedAt: '2026-07-15T11:00:00.000Z',
  },
];

export function readImpactMetrics() {
  const filePath = resolveImpactMetricsFile();
  if (!fs.existsSync(filePath)) {
    const initial = isTestEnv ? [] : DEFAULT_DEV_IMPACT_METRICS;
    writeAtomic(filePath, initial);
    return structuredClone(initial);
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeImpactMetrics(metrics) {
  const filePath = resolveImpactMetricsFile();
  writeAtomic(filePath, metrics);
  return metrics;
}

export function resetImpactMetrics(initial = []) {
  const filePath = resolveImpactMetricsFile();
  writeAtomic(filePath, initial);
  return initial;
}
