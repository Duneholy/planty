const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createInterface } = require('node:readline');

async function startServer(t, dir) {
  const child = spawn(process.execPath, [require.resolve('../server')], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', PLANT_DATA_DIR: dir, OPEN_BROWSER: '0' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  async function stop() {
    if (child.exitCode != null || child.signalCode) return;
    child.kill();
    await once(child, 'exit');
  }
  t.after(stop);
  const lines = createInterface({ input: child.stdout });
  const first = await lines[Symbol.asyncIterator]().next();
  const address = first.value?.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(address, 'Planty should start on a free local port');

  let cookie = '';
  async function request(url, body, expected = 200) {
    const response = await fetch(address + '/api' + url, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify(body)
    });
    assert.equal(response.status, expected, url);
    const session = response.headers.get('set-cookie');
    if (session) cookie = session.split(';')[0];
    if (response.headers.get('content-type')?.includes('application/json')) return response.json();
  }
  return { request, stop };
}

function dataDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planty-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('create, log out, switch profiles and enforce the three-profile limit', async (t) => {
  const dir = dataDir(t);
  const { request } = await startServer(t, dir);
  assert.deepEqual(await request('/auth/profiles'), { profiles: [], limit: 3 });
  await request('/auth/register', { nick: '   ' }, 400);
  await request('/auth/register', { nick: 'a'.repeat(33) }, 400);
  const { user } = await request('/auth/register', { nick: '  Мой дом  ', language: 'ru' });
  assert.equal(user.nick, 'Мой дом');
  const plant = await request('/plants', { artId: 'aloe', acquiredAt: '2021-06-01' }, 201);
  await request('/auth/logout', {});
  await request('/plants', undefined, 401);
  assert.deepEqual(await request('/auth/profiles'), { profiles: [user], limit: 3 });
  await request('/auth/login', { id: 'missing' }, 404);
  await request('/auth/register', { nick: 'мой ДОМ' }, 409);
  await request('/auth/register', { nick: 'A', language: 'en' });
  const second = await request('/plants');
  assert.equal(second.settings.language, 'en');
  assert.deepEqual(second.plants, []);
  await request('/auth/register', { nick: 'Office' });
  await request('/auth/register', { nick: 'Fourth' }, 409);
  assert.equal((await request('/auth/profiles')).profiles.length, 3);
  await request('/auth/login', { id: user.id });
  const first = await request('/plants');
  assert.equal(first.plants[0].id, plant.id);
  assert.equal(first.settings.language, 'ru');
});

test('legacy accounts keep plants, notes, watering history and settings across restarts', async (t) => {
  const dir = dataDir(t);
  const profile = { id: 'original', nick: 'Home' };
  const index = path.join(dir, 'users.json');
  const file = path.join(dir, 'users', profile.id, 'data.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(index, JSON.stringify({ users: [{ ...profile, hash: 'old', salt: 'old' }] }));
  const plant = {
    id: 'my-fern', artId: 'fern-boston', name: 'Fern', waterings: ['2021-06-01'],
    notes: [{ text: 'Repotted' }], intervalMode: 'manual', manualInterval: 8
  };
  fs.writeFileSync(file, JSON.stringify({
    noAutoSeed: true, plants: [plant], pets: [{ id: 'legacy' }], deletedPetIds: [],
    settings: { language: 'en', ai: { openrouterKey: 'private-test-key' } }
  }));
  for (let i = 0; i < 2; i++) {
    const { request, stop } = await startServer(t, dir);
    assert.deepEqual((await request('/auth/profiles')).profiles, [profile]);
    await request('/auth/login', { id: profile.id });
    const data = await request('/plants');
    assert.equal(data.plants.length, 1);
    assert.deepEqual(data.plants[0].waterings, plant.waterings);
    assert.deepEqual(data.plants[0].notes, plant.notes);
    assert.equal(data.plants[0].computed.activeInterval, 8);
    assert.equal(data.settings.ai.hasOpenrouterKey, true);
    assert.ok(!JSON.stringify(data).includes('private-test-key'));
    assert.ok(!('pets' in data) && !('petSpecies' in data.catalog));
    await request('/pets', {}, 404);
    await request('/ai/openrouter-key', undefined, 404);
    await stop();
  }
  assert.deepEqual(JSON.parse(fs.readFileSync(index)).users, [profile]);
  const migrated = JSON.parse(fs.readFileSync(file));
  assert.ok(!('pets' in migrated) && !('deletedPetIds' in migrated));
});
