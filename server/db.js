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
  'shortlists',
  'csrProfile',
  'partnerProfiles',
];

let cache = null;

function readSeed() {
  return JSON.parse(fs.readFileSync(seedFile, 'utf8'));
}

function load() {
  if (cache) return cache;
  if (!fs.existsSync(dbFile)) {
    cache = readSeed();
    // Pastikan field csrProfile ada sejak awal
    if (cache.csrProfile === undefined) cache.csrProfile = null;
    if (!Array.isArray(cache.partnerProfiles)) cache.partnerProfiles = [];
    save();
  } else {
    cache = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    let dirty = false;
    if (!cache.users) {
      cache.users = readSeed().users || [];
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
    if (dirty) save();
  }
  return cache;
}

// Write to a temp file then rename, so a crash mid-write never leaves a half-written db.json.
function save() {
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  const tmp = `${dbFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
  try {
    fs.renameSync(tmp, dbFile);
  } catch (err) {
    // Windows renameSync can fail with EPERM/EBUSY if file handle is briefly held
    try {
      fs.copyFileSync(tmp, dbFile);
      try { fs.unlinkSync(tmp); } catch {}
    } catch {
      fs.writeFileSync(dbFile, JSON.stringify(cache, null, 2));
      try { fs.unlinkSync(tmp); } catch {}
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
    save();
    return cache;
  },
};

export function nextId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}
