import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const seedFile = path.join(serverDir, 'data', 'seed.json');
const isTestEnv =
  process.env.NODE_ENV === 'test' ||
  process.argv.some((arg) => arg.includes('--test') || arg.includes('test/') || arg.includes('test\\'));
// Kept outside server/ so `node --watch-path=server` doesn't restart on every write.
const dbFile =
  process.env.DB_FILE ||
  (isTestEnv
    ? path.join(serverDir, '..', 'data', 'test-db.json')
    : path.join(serverDir, '..', 'data', 'db.json'));

export const STATE_KEYS = [
  'programs',
  'partners',
  'savedProgramIds',
  'interests',
  'workspaces',
  'workspaceData',
  'adminData',
  'users',
  'matchingCriteria',
  'shortlists',
  'csrProfile',
  'partnerProfiles',
  'programBeneficiaries',
  'esgReports',
];

let cache = null;

function readSeed() {
  return JSON.parse(fs.readFileSync(seedFile, 'utf8'));
}

function migrateTrustSafetyState(data) {
  let dirty = false;
  const legacyReports = Array.isArray(data.adminData?.abuseReports)
    ? data.adminData.abuseReports
    : [];

  if (!Array.isArray(data.trustSafetyReports)) {
    data.trustSafetyReports = legacyReports.map((legacy, index) => {
      const id = Number(legacy.id) || index + 1;
      const createdAt = '2026-10-08T08:00:00.000Z';
      return {
        id,
        reportNumber: `RPT-2026-${String(id).padStart(4, '0')}`,
        reporterId: null,
        reporterSnapshot: {
          name: legacy.reporter || 'Pelapor Legacy',
          email: '',
          role: 'Legacy',
          organization: legacy.reporter || '',
        },
        targetType: 'PROGRAM',
        targetId: null,
        targetLabelSnapshot: legacy.reportedName || 'Objek laporan legacy',
        category: String(legacy.reason || '').toLowerCase().includes('duplikasi')
          ? 'DUPLICATE_CONTENT'
          : 'OTHER',
        description: legacy.reason || 'Laporan yang dimigrasikan dari format lama.',
        status: legacy.status === 'Penyelidikan' ? 'IN_REVIEW' : 'SUBMITTED',
        evidence: [],
        additions: [],
        moderationCaseId: legacy.status === 'Penyelidikan' ? id : null,
        withdrawalReason: '',
        history: [
          {
            id: `legacy-report-${id}`,
            action: 'LEGACY_REPORT_IMPORTED',
            actor: {
              id: null,
              name: 'Migrasi Sistem Co-Care',
              email: '',
              role: 'System',
            },
            details: {
              previousStatus: legacy.status || '',
              previousAction: legacy.action || '',
            },
            visibility: 'REPORTER',
            createdAt,
          },
        ],
        createdAt,
        updatedAt: createdAt,
        legacyImported: true,
      };
    });
    dirty = true;
  }

  if (!Array.isArray(data.moderationCases)) {
    data.moderationCases = data.trustSafetyReports
      .filter((report) => report.moderationCaseId)
      .map((report) => ({
        id: report.moderationCaseId,
        caseNumber: `MOD-2026-${String(report.moderationCaseId).padStart(4, '0')}`,
        reportIds: [report.id],
        status: 'IN_REVIEW',
        priority: 'MEDIUM',
        assignedAdminId: 11,
        followUps: [],
        decision: '',
        decisionReason: '',
        resolutionType: '',
        mergedIntoCaseId: null,
        history: [
          {
            id: `legacy-case-${report.moderationCaseId}`,
            action: 'LEGACY_CASE_IMPORTED',
            actor: {
              id: null,
              name: 'Migrasi Sistem Co-Care',
              email: '',
              role: 'System',
            },
            details: { reportId: report.id },
            visibility: 'REPORTER',
            createdAt: report.createdAt,
          },
        ],
        createdBy: {
          id: null,
          name: 'Migrasi Sistem Co-Care',
          email: '',
          role: 'System',
        },
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        closedAt: null,
        legacyImported: true,
      }));
    dirty = true;
  }

  if (!Array.isArray(data.authSessions)) {
    data.authSessions = [];
    dirty = true;
  }

  if (data.adminData?.abuseReports !== undefined) {
    delete data.adminData.abuseReports;
    dirty = true;
  }

  if (data.schemaVersion !== 2) {
    data.schemaVersion = 2;
    dirty = true;
  }

  return dirty;
}

function load() {
  if (cache) return cache;
  if (!fs.existsSync(dbFile)) {
    cache = readSeed();
    // Pastikan field csrProfile ada sejak awal
    if (cache.csrProfile === undefined) cache.csrProfile = null;
    if (!Array.isArray(cache.partnerProfiles)) cache.partnerProfiles = [];
    migrateTrustSafetyState(cache);
    save();
  } else {
    try {
      cache = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    } catch {
      cache = readSeed();
    }
    let dirty = false;
    if (!cache.users) {
      cache.users = readSeed().users || [];
      dirty = true;
    }
    if (!cache.matchingCriteria) {
      cache.matchingCriteria = readSeed().matchingCriteria || [];
      dirty = true;
    }
    if (!cache.shortlists) {
      cache.shortlists = readSeed().shortlists || [];
      dirty = true;
    }
    // Migrasi: tambahkan field csrProfile jika belum ada di db yang sudah ada
    if (cache.csrProfile === undefined) {
      cache.csrProfile = null;
      dirty = true;
    }
    if (!Array.isArray(cache.partnerProfiles)) {
      cache.partnerProfiles = [];
      dirty = true;
    }
    if (!Array.isArray(cache.workspaces)) {
      cache.workspaces = readSeed().workspaces || [];
      dirty = true;
    }
    if (!Array.isArray(cache.shortlists)) {
      cache.shortlists = readSeed().shortlists || [];
      dirty = true;
    }
    if (!Array.isArray(cache.programBeneficiaries)) {
      cache.programBeneficiaries = readSeed().programBeneficiaries || [
        { id: 1, program_id: 1, category: 'Keluarga Nelayan & Petani Tambak', target_count: 1200, unit: 'KK', description: 'Mendapat manfaat langsung restorasi tambak dan pelatihan kepiting bakau', is_reported: true },
        { id: 2, program_id: 1, category: 'Kelompok Usaha Ibu Pesisir', target_count: 60, unit: 'Kelompok', description: 'Pelatihan pengolahan produk mangrove bernilai tambah', is_reported: false },
        { id: 3, program_id: 2, category: 'Keluarga Desa Rawan Kekeringan', target_count: 850, unit: 'Keluarga', description: 'Menerima sambungan pipa air bersih langsung ke tandon rumah tangga', is_reported: false },
        { id: 4, program_id: 3, category: 'Siswa Sekolah Dasar Pesisir', target_count: 320, unit: 'Siswa', description: 'Menerima modul edukasi ekologi mangrove dan beasiswa perlengkapan sekolah', is_reported: false },
      ];
      dirty = true;
    }
    if (migrateTrustSafetyState(cache)) dirty = true;
    if (cache.workspaceData && !Array.isArray(cache.workspaceData.reportReviews)) {
      cache.workspaceData.reportReviews = readSeed().workspaceData?.reportReviews || [];
      dirty = true;
    }
    if (cache.workspaceData && Array.isArray(cache.workspaceData.progressReports)) {
      const seedReports = readSeed().workspaceData?.progressReports || [];
      for (const rep of cache.workspaceData.progressReports) {
        const seedMatch = seedReports.find((sr) => sr.id === rep.id);
        if (seedMatch) {
          if (!rep.period) { rep.period = seedMatch.period; dirty = true; }
          if (!rep.summary) { rep.summary = seedMatch.summary; dirty = true; }
          if (!rep.submittedBy) { rep.submittedBy = seedMatch.submittedBy; dirty = true; }
          if (!Array.isArray(rep.evidence)) { rep.evidence = seedMatch.evidence; dirty = true; }
          if (!Array.isArray(rep.decisionHistory)) { rep.decisionHistory = seedMatch.decisionHistory || []; dirty = true; }
          if (rep.status === 'Disetujui Perusahaan') { rep.status = seedMatch.status; dirty = true; }
        }
      }
    }
    if (!Array.isArray(cache.esgReports)) {
      cache.esgReports = readSeed().esgReports || [];
      dirty = true;
    }
    if (dirty) save();
  }
  return cache;
}

// Write safely; on Windows renameSync can hit EPERM if file handle is momentarily held
function save() {
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  const tmp = `${dbFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
  try {
    fs.renameSync(tmp, dbFile);
  } catch {
    // Windows renameSync can fail with EPERM/EBUSY if file handle is briefly held
    try {
      fs.copyFileSync(tmp, dbFile);
      try { fs.unlinkSync(tmp); } catch { }
    } catch {
      fs.writeFileSync(dbFile, JSON.stringify(cache, null, 2));
      try { fs.unlinkSync(tmp); } catch { }
    }
  }
}

export const db = {
  get data() {
    return load();
  },

  /** Run a mutation against the data and persist it. Returns whatever fn returns. */
  update(fn) {
    const result = fn(load());
    save();
    return result;
  },

  reset() {
    cache = readSeed();
    migrateTrustSafetyState(cache);
    save();
    return cache;
  },
};

export function nextId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}
