import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const seedFile = path.join(serverDir, 'data', 'seed.json');
// Kept outside server/ so `node --watch-path=server` doesn't restart on every write.
const dbFile = process.env.DB_FILE || path.join(serverDir, '..', 'data', 'db.json');

export const STATE_KEYS = [
  'programs',
  'partners',
  'savedProgramIds',
  'interests',
  'workspaceData',
  'adminData',
  'users',
  'programBeneficiaries',
];

let cache = null;

function readSeed() {
  return JSON.parse(fs.readFileSync(seedFile, 'utf8'));
}

function load() {
  if (cache) return cache;
  if (!fs.existsSync(dbFile)) {
    cache = readSeed();
    save();
  } else {
    cache = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    if (!cache.users) {
      cache.users = readSeed().users || [];
      save();
    }
    if (!cache.programBeneficiaries) {
      cache.programBeneficiaries = readSeed().programBeneficiaries || [];
      save();
    }
  }
  return cache;
}

// Write safely; on Windows renameSync can hit EPERM if file handle is momentarily held
function save() {
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  try {
    const tmp = `${dbFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
    fs.renameSync(tmp, dbFile);
  } catch {
    fs.writeFileSync(dbFile, JSON.stringify(cache, null, 2));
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
