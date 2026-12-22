// Одноразовый перенос старого data/data.json в профиль.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { PROFILE_LIMIT, loadUsers, saveUsers } = require('../lib/accounts');

const nick = 'mikhno';
const dataDir = process.env.PLANT_DATA_DIR || path.join(__dirname, '..', 'data');
const legacy = path.join(dataDir, 'data.json');

const users = loadUsers();
if (users.some((u) => u.nick.toLowerCase() === nick)) {
  console.log('Пользователь mikhno уже есть, данные не трогаю');
  process.exit(0);
}
if (users.length >= PROFILE_LIMIT) {
  console.error('Можно создать не более 3 профилей');
  process.exit(1);
}
if (!fs.existsSync(legacy)) {
  console.error('Нет data/data.json — нечего переносить');
  process.exit(1);
}

const id = crypto.randomUUID();
const dir = path.join(dataDir, 'users', id);
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(legacy, path.join(dir, 'data.json'));
users.push({ id, nick, createdAt: new Date().toISOString() });
saveUsers(users);
console.log('Профиль mikhno создан, текущая база скопирована');
