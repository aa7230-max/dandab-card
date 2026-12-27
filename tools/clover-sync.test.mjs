// ☁️ clover-sync.js 단위 테스트
//   실행:  node --test tools/clover-sync.test.mjs
// 실제 열쇠(gk_...)는 쓰지 않아요 — 시험용 가짜 열쇠는 문자열을 붙여서 만듭니다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const CS = require('../clover-sync.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const FAKE_KEY = 'gk_' + '4b'.repeat(20);          // 시험용 가짜 gk_ 열쇠 (실제 아님)
const OTHER_KEY = 'gk_' + '7c'.repeat(20);
const FKEY = 'f' + 'test'.repeat(6);                // 시험용 가짜 글래스 열쇠 (gk_로 시작하지 않음 · 실제 아님)
const T0 = 1900000000000;                            // 2030-03-17 무렵 ms

/* ---------- 가짜 localStorage ---------- */
function makeStorage(init) {
  const m = new Map();
  Object.keys(init || {}).forEach((k) => m.set(k, String(init[k])));
  return {
    get length() { return m.size; },
    key(i) { return Array.from(m.keys())[i] ?? null; },
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(String(k), String(v)); },
    removeItem(k) { m.delete(String(k)); },
    dump() { return Object.fromEntries(m); }
  };
}

/* ---------- 가짜 clover 서버 (/v1/dandab/sync 계약 그대로) ---------- */
function jsonRes(status, body) {
  return { status, ok: status >= 200 && status < 300, text: async () => JSON.stringify(body) };
}
function makeServer(o = {}) {
  const s = {
    mode: 'ok',
    data: o.data ?? null,
    updatedAt: o.updatedAt ?? 0,
    version: o.version ?? 0,
    acceptedKey: o.acceptedKey || FAKE_KEY,
    now: o.now || (() => T0),
    requests: []
  };
  s.fetch = async (url, opt) => {
    const headers = opt.headers || {};
    const rec = { url, method: opt.method, headers, body: opt.body ? JSON.parse(opt.body) : undefined, raw: opt.body || '' };
    s.requests.push(rec);
    if (s.mode === 'down') throw new TypeError('network down');
    const auth = headers.Authorization || headers.authorization;
    if (s.mode === '401' || auth !== 'Bearer ' + s.acceptedKey) return jsonRes(401, { ok: false, error: 'unauthorized' });
    if (s.mode === '429') return jsonRes(429, { ok: false, error: 'rate_limited', retryAfter: 7 });
    if (s.mode === '500') return jsonRes(500, { ok: false, error: 'failed' });
    if (opt.method === 'GET') return jsonRes(200, { ok: true, updatedAt: s.updatedAt, version: s.version, data: s.data });
    if (opt.method === 'PUT') {
      const bytes = new TextEncoder().encode(opt.body || '').length;
      if (s.mode === '413' || bytes > 2097152) return jsonRes(413, { ok: false, error: 'payload_too_large', maxBytes: 2097152 });
      s.data = JSON.parse(opt.body).data;
      s.updatedAt = s.now();
      s.version += 1;
      return jsonRes(200, { ok: true, updatedAt: s.updatedAt, version: s.version });
    }
    return jsonRes(405, { ok: false, error: 'method_not_allowed' });
  };
  return s;
}

/* ---------- 가짜 DOM (cs-* 입력칸·버튼) ---------- */
function makeDoc() {
  const els = new Map();
  for (const id of ['cs-box', 'cs-st', 'cs-key', 'cs-url', 'cs-connect', 'cs-now', 'cs-off', 'cs-msg', 'cs-shadow-restore']) {
    els.set(id, {
      id, value: '', textContent: '', className: '', disabled: false, hidden: false,
      onclick: null, _ls: {},
      addEventListener(type, fn) { (this._ls[type] = this._ls[type] || []).push(fn); }
    });
  }
  const doc = {
    activeElement: null, hidden: false, _ls: {},
    getElementById(id) { return els.get(id) || null; },
    addEventListener(type, fn) { (doc._ls[type] = doc._ls[type] || []).push(fn); }
  };
  return { doc, els };
}
async function waitFor(cond, ms = 500) {
  const until = Date.now() + ms;
  while (Date.now() < until) { if (cond()) return true; await sleep(5); }
  return cond();
}

/* ---------- 가짜 환경 → 인스턴스 (테스트 끝나면 타이머 정리) ---------- */
function makeInst(o = {}, t) {
  const storage = o.storage || makeStorage();
  const server = o.server || makeServer();
  const clock = { t: o.t ?? T0 };
  const env = {
    storage, fetchFn: server.fetch, doc: o.doc || null, win: null,
    navigator: { onLine: true }, location: null, session: null,
    debounceMs: o.debounceMs ?? 5000, retryMs: o.retryMs ?? 600000, pullMinGapMs: 0,
    timeoutMs: 5000, heartbeatMs: 1e9, stalePullMs: 1e9, maxBodyBytes: CS.MAX_BODY_BYTES,
    now: () => clock.t,
    setT: (f, ms) => setTimeout(f, ms),
    clearT: (id) => clearTimeout(id)
  };
  const inst = CS.create(env);
  if (t && typeof t.after === 'function') t.after(() => inst.stop());
  return { inst, storage, server, env, clock };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function seedState(extra = {}) {
  return JSON.stringify(Object.assign({
    status: { c1: 'know', c2: 'dont' },
    user: {},
    edits: {},
    marks: { wrong: { c2: 1888888888888 }, later: {} },
    folders: [
      { id: 'f-elec', name: '전기', pet: 'cat', subs: ['elec'], photo: 'data:image/jpeg;base64,' + 'A'.repeat(4000) }
    ],
    prefs: { subject: 'elec', mode: 'card', scope: 'all', shuffle: true, sel: {} }
  }, extra));
}
const srvState = (extra) => CS.sanitizeDandab2(seedState(extra));   // 서버에 저장된 것과 같은(사진 뺀) dandab2
function emptySeedState() {
  return JSON.stringify({
    status: {}, user: {}, edits: {}, marks: { wrong: {}, later: {} },
    folders: [{ id: 'f-elec', name: '전기', pet: 'cat', subs: ['elec'] }],
    prefs: { subject: 'elec', mode: 'card', scope: 'all', shuffle: true, sel: {} }
  });
}

/* ============================================================
 * 1. 직렬화·역직렬화 (buildSnapshot / applySnapshot)
 * ============================================================ */
test('buildSnapshot: 허용된 학습 기록만 올리고, 사진·열쇠·설정·획·임시 상태는 뺀다', () => {
  const storage = makeStorage({
    'dandab2': seedState(),
    'dandab-worksheet-v1': JSON.stringify({ '2026-12-26': { done: 3 } }),
    'ek-my:q1': '내가 쓴 답',
    'ek-gex:q1': '해설 글',
    'study-done': JSON.stringify({ 'safe:0': true }),
    // 아래는 절대 올리면 안 되는 것들
    'dandab-grum-v1': JSON.stringify({ u: 'https://x', t: 'app-token-secret' }),
    'dandab-grum-v1-bak': JSON.stringify({ u: 'https://x', t: 'app-token-secret' }),
    'dandab-clover-sync-auth': JSON.stringify({ key: FAKE_KEY, url: CS.DEFAULT_URL }),
    'dandab-clover-sync-shadow': '{"data":{}}',
    'game-integrations-config-v1': JSON.stringify({ difyKey: 'secret' }),
    'dandab-ollama': '{"u":"http://127.0.0.1:11434"}',
    'ek-ink:q1': JSON.stringify([[1, 2], [3, 4]]),
    'ssib-memo': JSON.stringify({ q1: [{ c: '#000', p: [[1, 1]] }] }),
    'dandab-teach-quest-pack': '{"cards":[]}',
    'gasGameSnapshot': '{"queue":["c1"]}',
    'ssib-open': 'ex-2024-1',
    'some-unknown-key': 'hello'
  });
  const snap = CS.buildSnapshot(storage, { now: T0, deviceId: 'dv-test' });
  assert.equal(snap.tooLarge, false);
  const keys = Object.keys(snap.data.keys).sort();
  assert.deepEqual(keys, ['dandab-worksheet-v1', 'dandab2', 'ek-gex:q1', 'ek-my:q1', 'study-done']);
  assert.equal(snap.data.app, 'dandab');
  assert.equal(snap.data.schema, 'clover-sync-1');
  // dandab2 안의 폴더 표지 사진(data:image)은 지워지고 나머지는 그대로
  const s = JSON.parse(snap.data.keys.dandab2);
  assert.equal(s.folders[0].photo, undefined);
  assert.equal(s.folders[0].name, '전기');
  assert.deepEqual(s.status, { c1: 'know', c2: 'dont' });
  assert.equal(snap.data.keys.dandab2.includes('data:image'), false);
  // 올린 본문에 열쇠·다른 비밀이 없어야 해요
  const raw = JSON.stringify(snap.data);
  assert.equal(raw.includes(FAKE_KEY), false);
  assert.equal(raw.includes('app-token-secret'), false);
  assert.equal(raw.includes('secret'), false);
});

test('sanitizeDandab2: 기기 전용·매번 바뀌는 prefs(lastAff·lastPh·look·소리…)는 빼고 학습 기록(examBest 등)은 남긴다', () => {
  const raw = JSON.stringify({
    status: { c1: 'know' }, user: {}, edits: {}, marks: { wrong: {}, later: {} }, folders: [], session: { sid: 'elec' },
    prefs: {
      subject: 'elec', mode: 'card', scope: 'all', shuffle: true, sel: {}, examBest: 7,
      lastAff: 12, lastPh: 3, look: { bright: 110, theme: 'dark', accent: 2, size: 'l' }, mute: true,
      vol_music: 0.2, snd_fx: true, pad: true, padTab: 'a', autosay: true, groupYr: { elec: true }, folder: 'f-elec'
    }
  });
  const out = JSON.parse(CS.sanitizeDandab2(raw));
  assert.deepEqual(out.prefs, { subject: 'elec', mode: 'card', scope: 'all', shuffle: true, sel: {}, examBest: 7 });
  assert.deepEqual(out.status, { c1: 'know' });
  assert.deepEqual(out.session, { sid: 'elec' });
  // 화면을 열 때마다 무작위로 바뀌는 값(lastAff·lastPh) 때문에 헛 PUT이 생기지 않는다
  const a = CS.buildSnapshot(makeStorage({ 'dandab2': raw }), { now: T0 });
  const b = CS.buildSnapshot(makeStorage({ 'dandab2': raw.replace('"lastAff":12', '"lastAff":40').replace('"lastPh":3', '"lastPh":8') }), { now: T0 + 5 });
  assert.equal(a.contentHash, b.contentHash);
});

test('buildSnapshot: localStorage 넣는 순서가 달라도 contentHash가 같다', () => {
  const a = makeStorage({ 'dandab2': seedState(), 'study-done': '{"a":1}', 'ek-my:x': '답' });
  const b = makeStorage({ 'ek-my:x': '답', 'study-done': '{"a":1}', 'dandab2': seedState() });
  const sa = CS.buildSnapshot(a, { now: T0, deviceId: 'dv' });
  const sb = CS.buildSnapshot(b, { now: T0 + 99999, deviceId: 'dv2' });
  assert.equal(sa.contentHash, sb.contentHash);
  // 내용이 바뀌면 해시도 바뀐다
  const c = makeStorage({ 'dandab2': seedState(), 'study-done': '{"a":2}', 'ek-my:x': '답' });
  assert.notEqual(CS.buildSnapshot(c, { now: T0 }).contentHash, sa.contentHash);
});

test('buildSnapshot: 깨진 dandab2 JSON은 올리지 않는다', () => {
  const storage = makeStorage({ 'dandab2': '{broken', 'study-done': '{"a":1}' });
  const snap = CS.buildSnapshot(storage, { now: T0 });
  assert.deepEqual(Object.keys(snap.data.keys), ['study-done']);
});

test('applySnapshot: 허용 목록의 키만 쓰고, 모르는 키·비밀 키는 무시한다', () => {
  const storage = makeStorage();
  const data = {
    app: 'dandab', schema: 'clover-sync-1',
    keys: {
      'dandab2': seedState(),
      'ek-my:q1': '답',
      'dandab-grum-v1': '{"u":"https://evil","t":"x"}',
      'dandab-clover-sync-auth': '{"key":"steal"}',
      'evil-key': 'boom',
      'study-done': 12345
    }
  };
  const r = CS.applySnapshot(storage, data);
  assert.equal(r.applied, 2);
  assert.ok(r.blocked >= 4);
  assert.equal(storage.getItem('dandab-grum-v1'), null);
  assert.equal(storage.getItem('dandab-clover-sync-auth'), null);
  assert.equal(storage.getItem('evil-key'), null);
  assert.equal(storage.getItem('study-done'), null);
  assert.equal(storage.getItem('ek-my:q1'), '답');
  // 서버가 사진을 섞어 보내도 이 기기에는 사진 없이 써요
  assert.equal(storage.getItem('dandab2').includes('data:image'), false);
});

test('applySnapshot: app이 우리 것이 아니거나 깨진 dandab2는 쓰지 않는다', () => {
  const storage = makeStorage();
  assert.equal(CS.applySnapshot(storage, { app: 'other', keys: { 'ek-my:a': 'x' } }).applied, 0);
  assert.equal(CS.applySnapshot(storage, { app: 'dandab', keys: { 'dandab2': '{broken' } }).applied, 0);
  assert.equal(storage.length, 0);
});

test('hasLocalRecords: 새 설치(빈 기본 상태)는 "기록 없음", 진도가 있으면 "있음"', () => {
  assert.equal(CS.hasLocalRecords(makeStorage()), false);
  assert.equal(CS.hasLocalRecords(makeStorage({ 'dandab2': emptySeedState() })), false);
  assert.equal(CS.hasLocalRecords(makeStorage({ 'study-done': '{}' })), false);
  assert.equal(CS.hasLocalRecords(makeStorage({ 'dandab2': seedState() })), true);
  assert.equal(CS.hasLocalRecords(makeStorage({ 'study-done': '{"safe:0":true}' })), true);
  assert.equal(CS.hasLocalRecords(makeStorage({ 'ek-my:q1': '내 답' })), true);
  // 비밀·설정만 있는 건 기록이 아니다
  assert.equal(CS.hasLocalRecords(makeStorage({ 'dandab-grum-v1': '{"u":"x","t":"y"}' })), false);
});

/* ============================================================
 * 2. 2MiB 가드
 * ============================================================ */
test('2MiB 가드: 한도가 넘으면 tier 2(문제별 글) → tier 1 순으로 큰 것부터 빼고 올린다', () => {
  const big = (n) => '가'.repeat(Math.ceil(n / 3));   // 한글 3바이트
  const storage = makeStorage({
    'dandab2': seedState(),
    'ek-gex:big1': big(1.2 * 1024 * 1024),
    'ek-gex:big2': big(1.0 * 1024 * 1024),
    'ssib-sess': JSON.stringify({ k: big(0.4 * 1024 * 1024) })
  });
  const snap = CS.buildSnapshot(storage, { now: T0, deviceId: 'dv-test' });
  assert.equal(snap.tooLarge, false);
  assert.ok(snap.bytes <= CS.MAX_BODY_BYTES, '본문이 2MiB 이하여야 해요');
  assert.ok(snap.data);
  assert.ok(snap.data.keys['dandab2'], '핵심 진도는 남아야 해요');
  assert.ok(snap.omitted.length >= 1, '뺀 키가 기록돼야 해요');
  assert.equal(snap.data.keys['ek-gex:big1'], undefined);
  assert.deepEqual(snap.data.omitted.slice().sort(), snap.omitted.slice().sort());
  assert.ok(new TextEncoder().encode(JSON.stringify({ data: snap.data, clientUpdatedAt: T0, deviceId: 'dv-test' })).length <= CS.MAX_BODY_BYTES);
});

test('2MiB 가드: 핵심 기록 하나만으로 2MiB를 넘으면 올리지 않고 tooLarge', () => {
  const storage = makeStorage({ 'dandab2': seedState({ note: '나'.repeat(800000) }) });
  const snap = CS.buildSnapshot(storage, { now: T0 });
  assert.equal(snap.tooLarge, true);
  assert.equal(snap.data, null);
});

test('utf8Bytes: 한글 3바이트로 센다', () => {
  assert.equal(CS.utf8Bytes('한'), 3);
  assert.equal(CS.utf8Bytes('abc'), 3);
  assert.equal(CS.utf8Bytes('가나'), 6);
});

/* ============================================================
 * 3. 충돌·복원 판단 (decide)
 * ============================================================ */
test('decide: 서버 비었고 이 기기에 기록 있음 → push / 둘 다 빔 → none', () => {
  assert.equal(CS.decide({ server: { has: false, updatedAt: 0 }, local: { has: true } }).action, 'push');
  assert.equal(CS.decide({ server: { has: false, updatedAt: 0 }, local: { has: false } }).action, 'none');
});

test('decide: 이 기기가 비어 있으면(재설치) 무조건 서버 기록으로 복원', () => {
  const d = CS.decide({ server: { has: true, updatedAt: 1000 }, local: { has: false, dirty: false } });
  assert.equal(d.action, 'apply');
  assert.equal(d.shadow, false);
  assert.equal(d.reason, 'local-empty');
});

test('decide: 서버가 그대로면 — 바뀐 게 없을 때 none, 이 기기가 바뀌었으면 push', () => {
  const baseLocal = { has: true, hash: 'h1', lastHash: 'h1', dirty: false, localChangedAt: 0, baseUpdatedAt: 1000 };
  assert.equal(CS.decide({ server: { has: true, updatedAt: 1000 }, local: baseLocal }).action, 'none');
  assert.equal(CS.decide({ server: { has: true, updatedAt: 1000 }, local: Object.assign({}, baseLocal, { dirty: true, localChangedAt: 1200 }) }).action, 'push');
  // 다른 페이지가 바꿔 해시만 달라진 경우도 이 기기 변경
  assert.equal(CS.decide({ server: { has: true, updatedAt: 1000 }, local: Object.assign({}, baseLocal, { hash: 'h2' }) }).action, 'push');
});

test('decide: 처음 연결 — 서버가 더 새로우면 apply(그림자 보관), 이 기기가 더 새로우면 push', () => {
  const local = { has: true, hash: 'h1', lastHash: '', dirty: false, localChangedAt: 0, baseUpdatedAt: 0, activityAt: 1500 };
  const a = CS.decide({ server: { has: true, updatedAt: 2000 }, local });
  assert.equal(a.action, 'apply'); assert.equal(a.shadow, true);
  const p = CS.decide({ server: { has: true, updatedAt: 1000 }, local });
  assert.equal(p.action, 'push');
});

test('decide: 서버가 그동안 바뀌었을 때 — 이 기기가 깨끗하면 apply, 이 기기가 더 새로우면 push, 양쪽 다 바뀌었으면 최신 우선', () => {
  const clean = { has: true, hash: 'h1', lastHash: 'h1', dirty: false, localChangedAt: 0, baseUpdatedAt: 1000 };
  const a = CS.decide({ server: { has: true, updatedAt: 2000 }, local: clean });
  assert.equal(a.action, 'apply'); assert.equal(a.shadow, false);
  // 이 기기를 2500에 바꿨고 서버는 2000 → 이 기기가 최신 → push
  const p = CS.decide({ server: { has: true, updatedAt: 2000 }, local: Object.assign({}, clean, { dirty: true, hash: 'h2', localChangedAt: 2500 }) });
  assert.equal(p.action, 'push');
  // 이 기기를 1500에 바꿨고 서버는 2000 → 서버가 최신 → apply + 이 기기 기록 그림자 보관
  const s = CS.decide({ server: { has: true, updatedAt: 2000 }, local: Object.assign({}, clean, { dirty: true, hash: 'h2', localChangedAt: 1500 }) });
  assert.equal(s.action, 'apply'); assert.equal(s.shadow, true);
});

test('decide: 진도를 다 지워 이 기기가 비었는데 dirty면 서버를 비우는 push', () => {
  const d = CS.decide({ server: { has: true, updatedAt: 2000 }, local: { has: false, dirty: true, baseUpdatedAt: 1000 } });
  assert.equal(d.action, 'push');
  assert.equal(d.reason, 'local-cleared');
});

/* ============================================================
 * 4. 실제 흐름 (가짜 서버 왕복)
 * ============================================================ */
test('흐름: 새 기기(로컬 빔) + 서버 기록 있음 → 연결하면 서버 기록을 자동 복원', async (t) => {
  const remoteData = {
    app: 'dandab', schema: 'clover-sync-1',
    keys: { 'dandab2': srvState(), 'study-done': '{"safe:0":true}', 'ek-my:q1': '서버에 있던 답' }
  };
  const server = makeServer({ data: remoteData, updatedAt: 1800, version: 4 });
  const { inst, storage } = makeInst({ server }, t);
  const r = await inst.connect(FAKE_KEY, '');
  assert.equal(r.ok, true);
  assert.equal(r.action, 'applied');
  assert.equal(inst.getState(), 'synced');
  // 서버 기록이 localStorage로 들어옴
  assert.equal(JSON.parse(storage.getItem('dandab2')).status.c1, 'know');
  assert.equal(storage.getItem('study-done'), '{"safe:0":true}');
  assert.equal(storage.getItem('ek-my:q1'), '서버에 있던 답');
  // 요청 확인: GET 한 번, Authorization: Bearer gk_..., 주소는 기본 구름 서버
  const gets = server.requests.filter((q) => q.method === 'GET');
  assert.equal(gets.length, 1);
  assert.equal(gets[0].url, CS.DEFAULT_URL + '/v1/dandab/sync');
  assert.equal(gets[0].headers.Authorization, 'Bearer ' + FAKE_KEY);
  // 기준 updatedAt·해시 저장, 업로드는 안 함
  assert.equal(inst.getConfig().baseUpdatedAt, 1800);
  assert.equal(server.requests.filter((q) => q.method === 'PUT').length, 0);
  assert.match(inst.getMessage(), /불러왔어요/);
  // 다음 동기화는 할 일 없음
  const again = await inst.syncNow();
  assert.equal(again.action, 'none');
});

test('흐름: 이 기기에만 기록 + 서버 빔 → PUT으로 올리고, 다시 볼 때는 none', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState(), 'dandab-worksheet-v1': '{"d":1}', 'ek-my:q1': '답' });
  const server = makeServer({ now: () => T0 + 500 });
  const { inst } = makeInst({ storage, server, t: T0 }, t);
  const r = await inst.connect(FAKE_KEY, '');
  assert.equal(r.ok, true);
  assert.equal(r.action, 'pushed');
  assert.equal(inst.getState(), 'synced');
  const put = server.requests.find((q) => q.method === 'PUT');
  assert.ok(put, 'PUT 요청이 있어야 해요');
  assert.equal(put.headers['Content-Type'], 'application/json');
  assert.equal(put.headers.Authorization, 'Bearer ' + FAKE_KEY);
  assert.deepEqual(Object.keys(put.body.data.keys).sort(), ['dandab-worksheet-v1', 'dandab2', 'ek-my:q1']);
  assert.equal(typeof put.body.clientUpdatedAt, 'number');
  assert.ok(put.body.deviceId && put.body.deviceId.length <= 80);
  assert.equal(put.raw.includes(FAKE_KEY), false, '올린 본문에 열쇠가 있으면 안 돼요');
  // 서버에 그대로 저장됨
  assert.equal(server.data.keys['ek-my:q1'], '답');
  assert.equal(server.updatedAt, T0 + 500);
  assert.equal(inst.getConfig().baseUpdatedAt, T0 + 500);
  assert.equal(inst.getConfig().version, 1);
  // 상태 문구
  assert.match(inst.getStatus(), /^동기화됨 · /);
  // 다시 동기화 → PUT 없이 none
  const n = server.requests.length;
  const r2 = await inst.syncNow();
  assert.equal(r2.action, 'none');
  assert.equal(server.requests.slice(n).filter((q) => q.method === 'PUT').length, 0);
});

test('디바운스 기본값은 3초', () => {
  const src = readFileSync(path.join(ROOT, 'clover-sync.js'), 'utf8');
  assert.match(src, /var DEBOUNCE_MS = 3000;/);
  assert.equal(CS.create({ storage: null }).getStatus(), '열쇠 필요');
});

test('흐름: 기록 변경 → 디바운스 → 자동 PUT (짧은 디바운스로 시험)', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server, debounceMs: 40 }, t);
  await inst.connect(FAKE_KEY, '');
  const putsBefore = server.requests.filter((q) => q.method === 'PUT').length;
  assert.equal(putsBefore, 1);
  // 앱이 dandab2를 바꿨다고 알려옴
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c3: 'know' } }));
  inst.onLocalWrite('dandab2');
  assert.equal(inst.getState(), 'pending');
  await sleep(10);
  assert.equal(server.requests.filter((q) => q.method === 'PUT').length, 1, '디바운스 중에는 아직 안 올려요');
  await sleep(150);
  assert.equal(server.requests.filter((q) => q.method === 'PUT').length, 2, '디바운스 뒤 자동으로 올려요');
  assert.equal(inst.getState(), 'synced');
  assert.equal(JSON.parse(server.data.keys.dandab2).status.c3, 'know');
  // 관련 없는 키 변경은 동기화를 건드리지 않는다
  const n = server.requests.length;
  inst.onLocalWrite('dandab-grum-v1');
  await sleep(80);
  assert.equal(server.requests.length, n);
});

test('흐름: 오프라인·실패 → dirty만 남기고, 다시 연결되면 그때 올린다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst, env } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  // 1) 오프라인
  env.navigator.onLine = false;
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c9: 'know' } }));
  inst.onLocalWrite('dandab2');
  const r = await inst.syncNow();
  assert.equal(r.action, 'offline');
  assert.equal(inst.getState(), 'offline');
  assert.equal(inst.getStatus(), '오프라인 · 대기 중');
  assert.equal(inst.getConfig().dirty, true, 'dirty 표시가 남아야 해요');
  // 2) 인터넷 돌아옴
  env.navigator.onLine = true;
  const r2 = await inst.syncNow();
  assert.equal(r2.action, 'pushed');
  assert.equal(inst.getState(), 'synced');
  assert.equal(inst.getConfig().dirty, false);
  assert.equal(JSON.parse(server.data.keys.dandab2).status.c9, 'know');
});

test('흐름: 서버가 잠깐 죽어도(네트워크 실패) 기록은 남고 다시 시도하면 성공', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  server.mode = 'down';
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c7: 'know' } }));
  inst.onLocalWrite('dandab2');
  const r = await inst.syncNow();
  assert.equal(r.ok, false);
  assert.equal(inst.getState(), 'error');
  assert.equal(inst.getConfig().dirty, true);
  server.mode = 'ok';
  const r2 = await inst.syncNow();
  assert.equal(r2.action, 'pushed');
  assert.equal(inst.getState(), 'synced');
});

test('흐름: 401(열쇠 틀림) → 상태 "열쇠가 맞지 않아요", 메시지에 열쇠 원문 없음, 자동 재시도 안 함', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer({ acceptedKey: OTHER_KEY });
  const { inst } = makeInst({ storage, server, debounceMs: 20 }, t);
  const r = await inst.connect(FAKE_KEY, '');
  assert.equal(r.action, 'auth');
  // 연결 실패한 열쇠는 저장하지 않고 되돌려요 (맞지 않는다고 알려요)
  assert.equal(inst.getConfig().key, '');
  assert.equal(inst.getState(), 'auth');
  assert.equal(inst.getStatus(), '열쇠가 맞지 않아요');
  for (const s of [inst.getStatus(), inst.getMessage()]) assert.equal(s.includes(FAKE_KEY), false);
  assert.match(inst.getMessage(), /gk_/);
  // gk_로 시작하지 않아도(서버에 설정된 글래스 열쇠 등) 앱이 미리 막지 않고 서버에 물어봐요 → 서버가 401
  const n = server.requests.length;
  const bad = await inst.connect('APP_TOKEN_비밀번호', '');
  assert.equal(bad.action, 'auth');
  assert.equal(server.requests.length, n + 1, 'gk_ 접두사로 막지 않고 서버가 판정해요');
  assert.equal(inst.getConfig().key, '', '401이면 열쇠를 저장하지 않아요');
  // 빈 값은 요청하지 않음
  const n0 = server.requests.length;
  const empty = await inst.connect('   ', '');
  assert.equal(empty.action, 'need-key');
  assert.equal(server.requests.length, n0);
  // 이미 연결된 열쇠가 만료된 경우
  server.acceptedKey = FAKE_KEY;
  await inst.connect(FAKE_KEY, '');
  assert.equal(inst.getState(), 'synced');
  server.acceptedKey = OTHER_KEY;
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c5: 'know' } }));
  inst.onLocalWrite('dandab2');
  const a = await inst.syncNow();
  assert.equal(a.action, 'auth');
  assert.equal(inst.getState(), 'auth');
  assert.equal(inst.getConfig().authBad, true);
  const n2 = server.requests.length;
  inst.onLocalWrite('dandab2');
  await sleep(80);
  assert.equal(server.requests.length, n2, '열쇠가 틀린 동안은 자동 재시도하지 않아요');
  assert.equal(inst.getStatus().includes(FAKE_KEY), false);
});

test('흐름: gk_로 시작하지 않는 글래스 열쇠(f… 등)도 막지 않고 서버로 보내 200이면 연결·저장된다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer({ acceptedKey: FKEY });
  const { inst } = makeInst({ storage, server }, t);
  const r = await inst.connect(FKEY, '');
  assert.equal(r.ok, true);
  assert.equal(r.action, 'pushed');
  assert.equal(inst.getConfig().key, FKEY);
  assert.equal(inst.getState(), 'synced');
  assert.equal(server.requests.length, 2, 'GET 으로 확인하고 PUT으로 올려요');
  assert.equal(server.requests[0].headers.Authorization, 'Bearer ' + FKEY);
  assert.equal(JSON.parse(server.data.keys.dandab2).status.c1, 'know');
});

test('입력칸: 401이면 cfg.key는 저장하지 않되 입력칸에 넣은 값은 남는다', async (t) => {
  const { doc, els } = makeDoc();
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer({ acceptedKey: OTHER_KEY });
  const { inst } = makeInst({ storage, server, doc }, t);
  inst.init();
  els.get('cs-key').value = FKEY;
  els.get('cs-connect').onclick();   // [연결] 버튼 — 성공하든 실패하든 버튼만 누르고 결과를 안 기다려요
  assert.equal(await waitFor(() => inst.getState() === 'auth'), true);
  assert.equal(inst.getConfig().key, '', '틀린 열쇠는 설정에 저장하지 않아요');
  assert.equal(JSON.parse(storage.getItem(CS.CONFIG_KEY)).key, '');
  assert.equal(els.get('cs-key').value, FKEY, '입력칸 값은 지워지지 않아요');
  assert.equal(server.requests.length, 1);
  assert.equal(server.requests[0].headers.Authorization, 'Bearer ' + FKEY);
  assert.match(inst.getMessage(), /주소·열쇠 보기/);
  // 다시 refreshUI 가 돌아도 칸은 그대로
  inst.refreshUI();
  assert.equal(els.get('cs-key').value, FKEY);
});

test('입력칸: [지금 동기화]를 [연결] 없이 눌러도 입력칸 값이 사라지지 않는다', async (t) => {
  const { doc, els } = makeDoc();
  const storage = makeStorage();
  const server = makeServer();
  const { inst } = makeInst({ storage, server, doc }, t);
  inst.init();
  els.get('cs-key').value = FKEY;
  els.get('cs-now').onclick();
  assert.equal(inst.getConfig().key, '');
  assert.equal(els.get('cs-key').value, FKEY);
  assert.match(inst.getMessage(), /먼저 구름 열쇠를 넣고/);
  assert.equal(server.requests.length, 0);
});

test('입력칸: [해제]할 때만 입력칸을 비운다', async (t) => {
  const { doc, els } = makeDoc();
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server, doc }, t);
  inst.init();
  els.get('cs-key').value = FAKE_KEY;
  els.get('cs-connect').onclick();
  assert.equal(await waitFor(() => inst.getState() === 'synced'), true);
  assert.equal(els.get('cs-key').value, FAKE_KEY);
  inst.disconnect();
  assert.equal(inst.getState(), 'off');
  assert.equal(els.get('cs-key').value, '');
  inst.refreshUI();
  assert.equal(els.get('cs-key').value, '');
});

test('흐름: 413(2MiB 초과)·429(분당 한도)·500 처리', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  server.mode = '413';
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c4: 'know' } }));
  inst.onLocalWrite('dandab2');
  assert.equal((await inst.syncNow()).action, 'toolarge');
  assert.equal(inst.getState(), 'toolarge');

  server.mode = '429';
  const r429 = await inst.syncNow();
  assert.equal(r429.action, 'ratelimited');
  assert.equal(inst.getState(), 'error');
  assert.match(inst.getMessage(), /7초 뒤/);

  server.mode = '500';
  const r500 = await inst.syncNow();
  assert.equal(r500.action, 'error');
  assert.equal(inst.getState(), 'error');

  server.mode = 'ok';
  const ok = await inst.syncNow();
  assert.equal(ok.action, 'pushed');
  assert.equal(inst.getState(), 'synced');
});

test('흐름: 다른 기기가 올린 최신 기록 → 깨끗한 이 기기는 그대로 불러온다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst, clock } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  const base = server.updatedAt;
  // 다른 기기가 더 새로운 기록을 올림
  server.data = { app: 'dandab', schema: 'clover-sync-1', keys: { 'dandab2': srvState({ status: { c1: 'know', c2: 'dont', c8: 'know' } }) } };
  server.updatedAt = base + 100000;
  clock.t = base + 200000;
  const r = await inst.syncNow();
  assert.equal(r.action, 'applied');
  assert.equal(inst.getConfig().baseUpdatedAt, base + 100000);
  assert.equal(JSON.parse(storage.getItem('dandab2')).status.c8, 'know');
  assert.equal(inst.hasShadow(), false, '이 기기가 깨끗하면(잃을 기록 없음) 그림자 보관은 필요 없어요');
});

test('흐름: 양쪽 다 바뀐 충돌 — 서버가 더 새로우면 불러오고 이 기기 기록은 그림자로 보관 → 되살리기 가능', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer({ now: () => T0 });
  const { inst, clock } = makeInst({ storage, server, t: T0 }, t);
  await inst.connect(FAKE_KEY, '');
  const base = server.updatedAt;
  // 서버(다른 기기)가 base+1000에 새 기록을 올림
  server.data = { app: 'dandab', schema: 'clover-sync-1', keys: { 'dandab2': srvState({ status: { c1: 'know', c2: 'dont', c77: 'know' } }) } };
  server.updatedAt = base + 1000;
  // 이 기기는 base+500에 바꿈 (서버보다 이전)
  clock.t = base + 500;
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c55: 'know' } }));
  inst.onLocalWrite('dandab2');
  clock.t = base + 2000;
  const r = await inst.syncNow();
  assert.equal(r.action, 'applied');
  assert.equal(r.shadow, true);
  assert.equal(JSON.parse(storage.getItem('dandab2')).status.c77, 'know', '최신(서버) 기록을 불러와요');
  assert.equal(inst.hasShadow(), true, '덮어쓰기 전 이 기기 기록을 보관해요');
  const shadow = JSON.parse(storage.getItem(CS.SHADOW_KEY));
  assert.equal(JSON.parse(shadow.data.keys.dandab2).status.c55, 'know');
  assert.match(inst.getMessage(), /보관/);
  // 되살리기 → 이 기기 기록이 돌아오고 그림자는 사라짐
  const back = inst.restoreShadow();
  assert.equal(back.action, 'restored');
  assert.equal(JSON.parse(storage.getItem('dandab2')).status.c55, 'know');
  assert.equal(inst.hasShadow(), false);
});

test('흐름: 양쪽 다 바뀐 충돌 — 이 기기가 서버보다 새로우면 이 기기 기록으로 올린다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer({ now: () => T0 });
  const { inst, clock } = makeInst({ storage, server, t: T0 }, t);
  await inst.connect(FAKE_KEY, '');
  const base = server.updatedAt;
  server.data = { app: 'dandab', schema: 'clover-sync-1', keys: { 'dandab2': srvState({ status: { c1: 'know', c2: 'dont', c77: 'know' } }) } };
  server.updatedAt = base + 500;
  clock.t = base + 900;
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c88: 'know' } }));
  inst.onLocalWrite('dandab2');
  clock.t = base + 5000;
  const r = await inst.syncNow();
  assert.equal(r.action, 'pushed');
  assert.equal(JSON.parse(server.data.keys.dandab2).status.c88, 'know');
  assert.equal(inst.hasShadow(), false);
});

test('흐름: 처음 연결할 때 양쪽에 기록 — 서버가 이 기기의 마지막 활동보다 새로우면 서버 기록 + 그림자, 아니면 올리기', async (t) => {
  // 1) 서버가 더 새로움
  {
    const storage = makeStorage({ 'dandab2': seedState({ marks: { wrong: { c2: 1700000000000 }, later: {} } }) });
    const server = makeServer({ data: { app: 'dandab', schema: 'clover-sync-1', keys: { 'dandab2': srvState({ status: { c1: 'know', c2: 'dont', c9: 'know' } }) } }, updatedAt: 1800000000000 });
    const { inst } = makeInst({ storage, server, t: 1900000000000 }, t);
    const r = await inst.connect(FAKE_KEY, '');
    assert.equal(r.action, 'applied');
    assert.equal(r.shadow, true);
    assert.equal(JSON.parse(storage.getItem('dandab2')).status.c9, 'know');
  }
  // 2) 이 기기가 더 새로움 → 올리기
  {
    const storage = makeStorage({ 'dandab2': seedState({ marks: { wrong: { c2: 1850000000000 }, later: {} } }) });
    const server = makeServer({ data: { app: 'dandab', schema: 'clover-sync-1', keys: { 'dandab2': srvState({ status: { c1: 'know', c2: 'dont', c9: 'know' } }) } }, updatedAt: 1800000000000 });
    const { inst } = makeInst({ storage, server, t: 1900000000000 }, t);
    const r = await inst.connect(FAKE_KEY, '');
    assert.equal(r.action, 'pushed');
    assert.equal(JSON.parse(server.data.keys.dandab2).status.c9, undefined);
    assert.equal(JSON.parse(server.data.keys.dandab2).marks.wrong.c2, 1850000000000);
  }
});

test('흐름: 해제하면 열쇠·기준을 지우고 기록은 이 기기에 그대로 둔다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  inst.disconnect();
  assert.equal(inst.getState(), 'off');
  assert.equal(inst.getStatus(), '열쇠 필요');
  assert.equal(inst.getConfig().key, '');
  assert.equal(inst.getConfig().baseUpdatedAt, 0);
  assert.ok(storage.getItem('dandab2'));
  const savedCfg = storage.getItem(CS.CONFIG_KEY);
  assert.equal(savedCfg.includes(FAKE_KEY), false);
});

test('흐름: 연결 뒤 앱이 기록을 다 지워도(진도 초기화) 서버도 그 상태로 비운다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  storage.setItem('dandab2', emptySeedState());
  inst.onLocalWrite('dandab2');
  const r = await inst.syncNow();
  assert.equal(r.action, 'pushed');
  assert.equal(JSON.parse(server.data.keys.dandab2).status.c1, undefined);
});

test('흐름: 되살리기 뒤에는 서버보다 이 기기 기록을 새 것으로 보고 올린다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer({ now: () => T0 });
  const { inst, clock } = makeInst({ storage, server, t: T0 }, t);
  await inst.connect(FAKE_KEY, '');
  const base = server.updatedAt;
  // 그림자 보관을 만든다(충돌)
  server.data = { app: 'dandab', schema: 'clover-sync-1', keys: { 'dandab2': srvState({ status: { c1: 'know', c2: 'dont', c77: 'know' } }) } };
  server.updatedAt = base + 1000;
  clock.t = base + 400;
  storage.setItem('dandab2', seedState({ status: { c1: 'know', c2: 'dont', c55: 'know' } }));
  inst.onLocalWrite('dandab2');
  clock.t = base + 2000;
  await inst.syncNow();
  assert.equal(inst.hasShadow(), true);
  // 되살리기 → 이 기기 기록이 dirty 로 표시됨
  clock.t = base + 3000;
  inst.restoreShadow();
  assert.equal(inst.getConfig().dirty, true);
  // 다음 동기화에서 서버 기록(더 오래됨)이 아니라 이 기기 기록을 올려요
  clock.t = base + 4000;
  const r = await inst.syncNow();
  assert.equal(r.action, 'pushed');
  assert.equal(JSON.parse(server.data.keys.dandab2).status.c55, 'know');
});

/* ============================================================
 * 5. 보안
 * ============================================================ */
test('보안: 열쇠는 이 기기 localStorage 설정에만 있고, 상태·메시지·로그·올린 본문에 없다', async (t) => {
  const storage = makeStorage({ 'dandab2': seedState() });
  const server = makeServer();
  const { inst } = makeInst({ storage, server }, t);
  await inst.connect(FAKE_KEY, '');
  inst.onLocalWrite('dandab2');
  await inst.syncNow();
  assert.match(storage.getItem(CS.CONFIG_KEY), /"key"/);
  for (const q of server.requests) {
    assert.equal(q.url.includes(FAKE_KEY), false, 'URL에 열쇠가 있으면 안 돼요');
    if (q.method === 'PUT') assert.equal(q.raw.includes(FAKE_KEY), false);
  }
  for (const s of [inst.getStatus(), inst.getMessage()]) assert.equal(s.includes(FAKE_KEY), false);
  const src = readFileSync(path.join(ROOT, 'clover-sync.js'), 'utf8');
  assert.equal(/console\.(log|info|warn|error|debug)/.test(src), false, '콘솔 출력이 없어야 해요');
  assert.equal(src.includes(FAKE_KEY), false);
});

test('보안: 설정 키 이름이 Android 자동 백업 제외(SKIP_RE)에 걸린다', () => {
  // android/app/src/main/java/com/seacat/dandab/MainActivity.java 의 SKIP_RE 와 같은 식
  const SKIP_RE = '^(dandab-grum-v1(-bak)?|dandab-ollama)$|token|secret|passw|auth';
  const re = new RegExp(SKIP_RE, 'i');
  assert.equal(re.test(CS.CONFIG_KEY), true, '열쇠 설정은 dandab-backup.json에 빠져야 해요');
  assert.equal(re.test('dandab2'), false);
  assert.equal(re.test(CS.SHADOW_KEY), false);
});

test('보안: 공개 저장소에 실제 gk_ 열쇠처럼 보이는 값이 없다', () => {
  const files = ['clover-sync.js', 'index.html', 'README.md', 'docs/clover-sync.md', 'tools/clover-sync.test.mjs'];
  for (const f of files) {
    const src = readFileSync(path.join(ROOT, f), 'utf8');
    assert.equal(/gk_[0-9a-fA-F]{24,}/.test(src), false, f + ' 에 열쇠 같은 값이 있어요');
  }
});

/* ============================================================
 * 6. 화면 연결 (index.html · sw.js)
 * ============================================================ */
test('index.html: 설정에 자동 동기화 칸이 있고, clover-sync.js를 불러온다', () => {
  const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const id of ['cs-box', 'cs-st', 'cs-key', 'cs-url', 'cs-connect', 'cs-now', 'cs-off', 'cs-msg', 'cs-shadow-restore']) {
    assert.ok(html.includes('id="' + id + '"'), '없는 요소: ' + id);
  }
  assert.ok(html.includes('src="clover-sync.js'));
  assert.ok(html.includes('<div class="aibox" id="cs-box" hidden>'), '스크립트가 없을 때(오프라인 파일)는 숨겨야 해요');
  assert.match(html, /gk_/, 'gk_ 열쇠라는 안내가 있어야 해요');
  assert.match(html, /APP_TOKEN/);
  // 기존 수동 백업·기존 구름 서버 연결은 그대로
  for (const id of ['bk-export', 'bk-file', 'ai-grum-save', 'ai-grum-off', 'ai-grum-u', 'ai-grum-t']) {
    assert.ok(html.includes('id="' + id + '"'), '기존 요소가 사라졌어요: ' + id);
  }
});

test('sw.js: clover-sync.js를 오프라인 캐시 목록에 넣는다', () => {
  const sw = readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes('"clover-sync.js"'));
  assert.match(sw, /const C="dandab-v93"/);
});

test('normalizeUrl · relTime · 상태 문구', () => {
  assert.equal(CS.normalizeUrl(''), CS.DEFAULT_URL);
  assert.equal(CS.normalizeUrl(' https://example.com/// '), 'https://example.com');
  assert.equal(CS.relTime(1000, 1500), '방금 전');
  assert.equal(CS.relTime(1000, 46000), '45초 전');
  assert.equal(CS.relTime(1000, 1000 + 3 * 60000), '3분 전');
  assert.equal(CS.relTime(1000, 1000 + 2 * 3600000), '2시간 전');
  assert.equal(CS.relTime(1000, 1000 + 25 * 3600000), '1일 전');
  assert.equal(CS.relTime(0, 1000), '');
});
