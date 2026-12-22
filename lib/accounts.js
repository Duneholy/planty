const fs = require('fs');
const path = require('path');
const PROFILE_LIMIT = 3;

const DATA_DIR = process.env.PLANT_DATA_DIR
  ? path.resolve(process.env.PLANT_DATA_DIR)
  : path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

const live = new Map();

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function loadUsers() {
  const { users } = readJson(USERS_FILE, { users: [] });
  if (users.some((user) => 'hash' in user || 'salt' in user)) {
    for (const user of users) {
      delete user.hash;
      delete user.salt;
    }
    saveUsers(users);
  }
  return users;
}

function saveUsers(users) {
  writeJson(USERS_FILE, { users });
}

function loadSessions() {
  const raw = readJson(SESSIONS_FILE, { sessions: {} });
  const now = Date.now();
  const sessions = {};
  for (const [token, session] of Object.entries(raw.sessions || {})) {
    if (session && session.exp > now && session.userId) sessions[token] = session;
  }
  return sessions;
}

function saveSessions(sessions) {
  writeJson(SESSIONS_FILE, { sessions });
}

function userDataFile(id) {
  return path.join(DATA_DIR, 'users', id, 'data.json');
}

function loadUserRecord(id, migrate) {
  if (live.has(id)) return live.get(id);
  const file = userDataFile(id);
  const original = JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = JSON.stringify(original);
  const data = migrate(original);
  if (JSON.stringify(data) !== before) writeJson(file, data);
  live.set(id, data);
  return data;
}

function writeUser(id) {
  writeJson(userDataFile(id), live.get(id));
}

function createUserFiles(id, data) {
  writeJson(userDataFile(id), data);
  live.set(id, data);
}

function serverTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch (_) {
    return 'UTC';
  }
}

module.exports = {
  loadUsers, saveUsers, loadSessions, saveSessions,
  PROFILE_LIMIT, loadUserRecord, writeUser, createUserFiles,
  serverTimeZone
};
