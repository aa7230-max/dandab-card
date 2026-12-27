/* ☁️ 구름 자동 동기화 — clover-sync.js
 *
 * 단답카드의 가벼운 학습 기록(진도·오답·다시 보기·북마크·체크·내 답)을 구름 서버(D1)에
 * 손으로 JSON 백업하지 않아도 자동으로 저장하고, 앱을 새로 깔거나 다른 기기에서 열면
 * 자동으로 되살려 줘요. 수동 백업(dandab-backup.json)·기존 구름 서버(무료 AI) 연결은 그대로예요.
 *
 * 서버 계약 (clover PR #491 · server/src/dandab-sync.js)
 *   GET  {url}/v1/dandab/sync   Authorization: Bearer <글래스 열쇠>
 *        → 200 { ok:true, updatedAt, version, data }   (저장 전이면 updatedAt:0, version:0, data:null)
 *   PUT  {url}/v1/dandab/sync   Authorization: Bearer <글래스 열쇠>
 *        본문 { data, clientUpdatedAt?, deviceId? }   → 200 { ok:true, updatedAt, version }
 *        본문 전체 2MiB(2,097,152B) 초과 → 413 · 분당 120회 초과 → 429 · 열쇠 없음/틀림 → 401
 *   글래스 열쇠 = 구름 앱 → 설정 → 글래스 → [주소·열쇠 보기]에 보이는 값.
 *   서버(server/src/bridge.js bridgeKey)는 GLASSES_API_KEY/OPENAI_BRIDGE_KEY 가 설정돼 있으면 그 값을,
 *   없으면 APP_TOKEN 에서 파생한 gk_… 값을 그대로 써요. 그래서 접두사(gk_)로 미리 막지 않고
 *   서버가 401로 판단하게 둬요.
 *
 * 지키는 선 (공개 저장소)
 *  · 열쇠는 사용자가 넣은 이 기기의 localStorage('dandab-clover-sync-auth')에만 있어요.
 *    코드·URL·화면 문구·오류 메시지·로그 어디에도 열쇠 원문을 찍지 않아요.
 *  · 올리는 것은 가벼운 학습 기록만. 사진(data:image) · 손글씨 획 · 연결 설정/열쇠 · 임시 화면 상태는 빼요.
 *    (허용 목록에 있는 키만 올리고, dandab2 안의 사진 값은 지워요 · 본문 전체 2MiB 가드)
 *  · 서버가 준 기록도 허용 목록의 키만 이 기기에 써요(다른 키를 심는 데 쓰지 않아요).
 *  · 열쇠 이름에 'auth'가 들어가 Android 자동 백업(MainActivity SKIP_RE)에서도 빠져요.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CloverSync = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DEFAULT_URL = "https://si-character-server.seacat.workers.dev";
  var ENDPOINT = "/v1/dandab/sync";
  var CONFIG_KEY = "dandab-clover-sync-auth";     // 이름에 'auth' → Android 자동 백업(DUMP_JS SKIP_RE)에서 빠짐
  var SHADOW_KEY = "dandab-clover-sync-shadow";   // 다른 기기 기록으로 덮어쓰기 전 이 기기 기록 보관(기기 안에만)
  var RELOAD_KEY = "clover-sync-reload-at";       // sessionStorage — 새로고침 반복 방지
  var SCHEMA = "clover-sync-1";
  var APP = "dandab";

  var MAX_BODY_BYTES = 2 * 1024 * 1024;           // 2 MiB — 서버 readCappedText 와 같은 상한 (본문 전체)
  var DEBOUNCE_MS = 3000;                         // 기록이 바뀐 뒤 올리기까지 기다리는 시간
  var PULL_MIN_GAP_MS = 15000;                    // 화면 복귀 등이 잦을 때 GET 최소 간격
  var RETRY_MS = 60000;                           // 실패 뒤 다시 시도하는 간격
  var STALE_PULL_MS = 60000;                      // 앱을 오래 열어 둘 때 다른 기기 기록 확인 간격
  var TIMEOUT_MS = 15000;                         // 요청 하나의 최대 대기
  var HEARTBEAT_MS = 30000;
  var RELOAD_GUARD_MS = 4000;
  var AUTH_MSG = "구름 열쇠가 맞지 않아요. 구름 앱 → 설정 → 글래스 → [주소·열쇠 보기]에서 복사한 열쇠(gk_… 또는 설정된 글래스 열쇠)인지 확인해 주세요. (구름 서버 비밀번호 APP_TOKEN은 안 돼요)";

  /* ---------- 올리는 키 허용 목록 (tier 가 작을수록 꼭 지켜요) ----------
   * 0 = 핵심 진도 · 1 = 보조 기록 · 2 = 문제별 큰 글(한도가 넘으면 먼저 빼요)
   * 여기 없는 키(사진·손글씨 획·연결 설정·열쇠·임시 화면 상태)는 절대 올리지 않아요.
   * 전체 조사 내역은 docs/clover-sync.md 참고.
   */
  var EXACT = {
    "dandab2": 0,               // 메인 공부 기록 S: status·user(내 과목)·edits(고친 답)·marks(오답/다시 보기)·folders·prefs·session
    "dandab-worksheet-v1": 0,   // 오늘의 학습지 풀이
    "dandab-gichul-v1": 0,      // 실기 기출 풀이
    "dandab-teach-v1": 0,       // 따라 배우기 수업 기록(lessons·wrong·reviews·log)
    "ek-prog-v1": 0,            // 실기 복원 문제 체크·점수·오답노트·모의
    "ssib-bm": 0,               // 필기 기출 북마크
    "ssib-why": 0,              // 북마크 이유
    "ssib-wrong": 0,            // 필기 기출 틀린 횟수
    "ssib-srs": 0,              // 필기 암기카드 간격 반복
    "study-done": 0,            // 실기 학습 노트 체크
    "gasGameDone": 0,           // 현장 게임 푼 문제
    "gasGameV2": 0,             // 현장 게임 진도
    "ssib-sess": 1,             // 필기 기출 풀이 회차(답안·점수)
    "grum-study": 1,            // 복원 문제에서 구름이랑 같이 본 기록
    "grum-study-log": 1         // 카드 공부에서 구름이랑 같이 본 회차 기록
  };
  var PREFIX = {
    "ek-my:": 2,                // 복원 문제 내가 쓴 답 (문제별)
    "ek-gex:": 2                // 복원 문제 구름이 해설 (문제별)
  };

  /* ---------- 작은 도우미 ---------- */
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function num(v, d) { var n = Number(v); return isFinite(n) && n >= 0 ? n : d; }
  function prefixTier(name) {
    for (var p in PREFIX) if (hasOwn(PREFIX, p) && name.length > p.length && name.indexOf(p) === 0) return PREFIX[p];
    return null;
  }
  function isSyncedKey(name) {
    if (typeof name !== "string" || !name) return false;
    if (hasOwn(EXACT, name)) return true;
    return prefixTier(name) != null;
  }
  function tierOf(name) { return hasOwn(EXACT, name) ? EXACT[name] : prefixTier(name); }

  function utf8Bytes(s) {
    try {
      if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(String(s)).length;
    } catch (e) { }
    try { return unescape(encodeURIComponent(String(s))).length; } catch (e2) { return String(s).length; }
  }
  function hashString(s) {
    s = String(s);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return (h >>> 0).toString(36);
  }
  function listKeys(storage) {
    var out = [];
    try { for (var i = 0; i < storage.length; i++) { var k = storage.key(i); if (k != null) out.push(String(k)); } } catch (e) { }
    return out;
  }
  function sGet(storage, k) { try { return storage.getItem(k); } catch (e) { return null; } }
  function sSet(storage, k, v) { try { storage.setItem(k, v); return true; } catch (e) { return false; } }
  function sDel(storage, k) { try { storage.removeItem(k); return true; } catch (e) { return false; } }

  function normalizeUrl(u) {
    u = String(u == null ? "" : u).trim();
    if (!u) return DEFAULT_URL;
    return u.replace(/\/+$/, "");
  }
  function newDeviceId() {
    var s = "dv-";
    try {
      var c = (typeof crypto !== "undefined") ? crypto : null;
      if (c && c.getRandomValues) {
        var a = new Uint8Array(8); c.getRandomValues(a);
        for (var i = 0; i < a.length; i++) s += ("0" + a[i].toString(16)).slice(-2);
        return s;
      }
    } catch (e) { }
    for (var j = 0; j < 16; j++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }
  function relTime(t, now) {
    if (!t) return "";
    var d = Math.max(0, now - t);
    if (d < 10000) return "방금 전";
    if (d < 60000) return Math.floor(d / 1000) + "초 전";
    if (d < 3600000) return Math.floor(d / 60000) + "분 전";
    if (d < 86400000) return Math.floor(d / 3600000) + "시간 전";
    return Math.floor(d / 86400000) + "일 전";
  }

  /* ---------- 기록 다듬기: 사진(data:image) 값은 지워요 ---------- */
  function isHeavyString(s) {
    return s.length > 512 && (/^data:image\//i.test(s) || /^data:application\/(pdf|octet-stream)/i.test(s));
  }
  function stripHeavy(v, depth) {
    if (v == null || typeof v !== "object" || depth > 10) return v;
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) {
        var x = v[i];
        if (typeof x === "string") { if (isHeavyString(x)) v[i] = ""; }
        else if (x && typeof x === "object") stripHeavy(x, depth + 1);
      }
      return v;
    }
    for (var k in v) {
      if (!hasOwn(v, k)) continue;
      var y = v[k];
      if (typeof y === "string") { if (isHeavyString(y)) delete v[k]; }   // 폴더 표지 사진(F.photo) 등
      else if (y && typeof y === "object") stripHeavy(y, depth + 1);
    }
    return v;
  }
  /* dandab2.prefs 안에서 기기마다 다른(또는 화면을 열 때마다 바뀌는) 값 — 올리지 않아요.
   *  lastAff·lastPh: 화면 열 때마다 무작위로 바뀌는 오늘의 한마디 → 매번 헛 PUT이 생겨요.
   *  look·mute·vol_*·snd_*·pad·padTab·autosay·groupYr·folder: 그 기기의 화면·소리·입력 설정
   *  (examBest·subject·mode·scope·shuffle·sel 같은 학습 기록·선택은 그대로 둬요.) */
  var DEVICE_PREFS = {
    lastAff: 1, lastPh: 1, look: 1, mute: 1, pad: 1, padTab: 1, autosay: 1, groupYr: 1, folder: 1,
    vol_music: 1, vol_nature: 1, vol_fx: 1, snd_music: 1, snd_nature: 1, snd_fx: 1
  };

  /** dandab2(메인 상태 S)에서 사진 값·기기 전용 설정을 지우고 다시 문자열로. 읽을 수 없으면 null */
  function sanitizeDandab2(raw) {
    var o;
    try { o = JSON.parse(raw); } catch (e) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    stripHeavy(o, 0);
    if (o.prefs && typeof o.prefs === "object" && !Array.isArray(o.prefs)) {
      for (var k in DEVICE_PREFS) if (hasOwn(DEVICE_PREFS, k)) delete o.prefs[k];
    }
    var out = JSON.stringify(o);
    if (out.length > 8 * 1024 * 1024) return null;   // 비정상적으로 큰 상태는 올리지 않아요
    return out;
  }

  /* ---------- 기록이 의미 있게 있는지 ---------- */
  function nonEmptyObj(x) { return !!x && typeof x === "object" && Object.keys(x).length > 0; }
  function meaningfulText(v) {
    if (typeof v !== "string") return false;
    var t = v.trim();
    if (!t || t === "{}" || t === "[]" || t === "null" || t === "\"\"" || t === "0" || t === "false") return false;
    if (t.charAt(0) === "{" || t.charAt(0) === "[") {
      try { return nonEmptyObj(JSON.parse(t)); } catch (e) { return true; }
    }
    return true;
  }
  function meaningfulDandab2(raw) {
    var o;
    try { o = JSON.parse(raw); } catch (e) { return false; }
    if (!o || typeof o !== "object") return false;
    if (nonEmptyObj(o.status) || nonEmptyObj(o.user) || nonEmptyObj(o.edits)) return true;
    if (o.marks && (nonEmptyObj(o.marks.wrong) || nonEmptyObj(o.marks.later))) return true;
    if (o.session && typeof o.session === "object" && Object.keys(o.session).length) return true;
    if (o.prefs && Number(o.prefs.examBest) > 0) return true;
    if (Number(o.unsent) > 0) return true;
    return false;
  }
  function hasLocalRecords(storage) {
    var names = listKeys(storage);
    for (var i = 0; i < names.length; i++) {
      var k = names[i];
      if (!isSyncedKey(k)) continue;
      var v = sGet(storage, k);
      if (k === "dandab2") { if (meaningfulDandab2(v || "")) return true; continue; }
      var t = tierOf(k);
      if (t === 2) { if (typeof v === "string" && v.trim() !== "") return true; continue; }   // 내 답·해설 글
      if (meaningfulText(v)) return true;
    }
    return false;
  }

  /* ---------- 스냅샷(올릴 data) 만들기 ---------- */
  function contentHashOfData(data) {
    var keys = (data && data.keys && typeof data.keys === "object" && !Array.isArray(data.keys)) ? data.keys : {};
    var sorted = {};
    Object.keys(keys).sort().forEach(function (k) { sorted[k] = keys[k]; });
    var om = Array.isArray(data && data.omitted) ? data.omitted.slice().sort() : [];
    return hashString(JSON.stringify({ keys: sorted, omitted: om }));
  }
  /**
   * storage → { data, bytes, contentHash, omitted, tooLarge, keys }
   * 본문({data, clientUpdatedAt, deviceId}) 전체가 2MiB를 넘으면 tier 2 → tier 1 순으로 큰 것부터 빼요.
   * 그래도 넘으면(핵심 기록만으로 2MiB 초과) tooLarge=true, data=null.
   */
  function buildSnapshot(storage, o) {
    o = o || {};
    var nowMs = typeof o.now === "number" ? o.now : Date.now();
    var maxBytes = num(o.maxBodyBytes, MAX_BODY_BYTES);
    var deviceId = o.deviceId || "dv-0000000000000000";
    var entries = [];
    var names = listKeys(storage);
    names.forEach(function (k) {
      if (!isSyncedKey(k)) return;
      var v = sGet(storage, k);
      if (typeof v !== "string" || v === "") return;
      if (k === "dandab2") { v = sanitizeDandab2(v); if (v == null) return; }
      entries.push({ key: k, value: v, tier: tierOf(k) });
    });
    entries.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });

    function make(list, omittedList) {
      var keys = {};
      for (var i = 0; i < list.length; i++) keys[list[i].key] = list[i].value;
      var d = { app: APP, schema: SCHEMA, savedAt: new Date(nowMs).toISOString(), keys: keys };
      if (omittedList.length) d.omitted = omittedList.slice().sort();
      return d;
    }
    function bodyBytes(d) {
      return utf8Bytes(JSON.stringify({ data: d, clientUpdatedAt: nowMs, deviceId: deviceId }));
    }

    var omitted = [];
    var cur = entries.slice();
    var data = make(cur, omitted);
    var bytes = bodyBytes(data);
    for (var t = 2; t >= 1 && bytes > maxBytes; t--) {
      while (bytes > maxBytes) {
        var cand = -1, csize = -1;
        for (var j = 0; j < cur.length; j++) {
          if (cur[j].tier === t && cur[j].value.length > csize) { csize = cur[j].value.length; cand = j; }
        }
        if (cand < 0) break;
        omitted.push(cur[cand].key);
        cur.splice(cand, 1);
        data = make(cur, omitted);
        bytes = bodyBytes(data);
      }
    }
    var tooLarge = bytes > maxBytes;
    return {
      data: tooLarge ? null : data,
      bytes: bytes,
      contentHash: contentHashOfData(data),
      omitted: omitted.slice(),
      tooLarge: tooLarge,
      keys: cur.length
    };
  }

  /** 서버가 준 data 를 이 기기 localStorage 에 써요. 허용 목록의 키만, 문자열 값만. */
  function applySnapshot(storage, data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return { applied: 0, blocked: 0 };
    if (data.app !== APP || !data.keys || typeof data.keys !== "object" || Array.isArray(data.keys)) return { applied: 0, blocked: 0 };
    var applied = 0, blocked = 0;
    Object.keys(data.keys).forEach(function (k) {
      if (!isSyncedKey(k)) { blocked++; return; }
      var v = data.keys[k];
      if (typeof v !== "string" || !v) { blocked++; return; }
      if (k === "dandab2") { v = sanitizeDandab2(v); if (v == null) { blocked++; return; } }
      if (sSet(storage, k, v)) applied++; else blocked++;
    });
    return { applied: applied, blocked: blocked };
  }

  /** 처음 연결할 때 둘 중 누가 새로운지 가늠하려고 기록 안의 시각(ms) 중 가장 늦은 값을 찾아요 */
  function estimateLocalActivity(data) {
    var max = 0;
    var LO = 1577836800000;   // 2020-01-01
    var HI = 4102444800000;   // 2100-01-01
    function visit(v, depth) {
      if (depth > 8 || v == null) return;
      if (typeof v === "number") { if (v >= LO && v <= HI && v > max) max = v; return; }
      if (typeof v === "string") {
        if (v.length > 2 && v.length < 4000000 && (v.charAt(0) === "{" || v.charAt(0) === "[")) {
          try { visit(JSON.parse(v), depth + 1); } catch (e) { }
        }
        return;
      }
      if (typeof v === "object") { for (var k in v) if (hasOwn(v, k)) visit(v[k], depth + 1); }
    }
    if (data && data.keys) visit(data.keys, 0);
    return max;
  }

  /* ---------- 충돌·복원 판단 (순수 함수) ---------- */
  /**
   * server: { has, updatedAt, version }
   * local:  { has, hash, lastHash, dirty, localChangedAt, baseUpdatedAt, activityAt }
   * → { action: "push" | "apply" | "none", shadow?: boolean, reason }
   */
  function decide(inp) {
    var s = (inp && inp.server) || {}, l = (inp && inp.local) || {};
    var sAt = Number(s.updatedAt) || 0;
    var changedLocally = !!l.dirty || (!!l.lastHash && l.hash !== l.lastHash);
    if (!s.has) {
      if (l.has || changedLocally) return { action: "push", reason: "server-empty" };
      return { action: "none", reason: "both-empty" };
    }
    if (!l.has) {
      if (l.dirty) return { action: "push", reason: "local-cleared" };   // 기록을 다 지운 것도 내 선택 — 서버를 비워요
      return { action: "apply", shadow: false, reason: "local-empty" };  // 새로 깔거나 빈 기기 → 무조건 서버 기록 복원
    }
    if (l.baseUpdatedAt && sAt === Number(l.baseUpdatedAt)) {
      if (changedLocally) return { action: "push", reason: "local-changed" };
      return { action: "none", reason: "up-to-date" };
    }
    if (!l.baseUpdatedAt) {
      // 처음 연결(또는 되살리기): 이 기기가 방금 바뀐 것이 서버보다 새로우면 올리고,
      // 아니면 서버 기록이 이 기기의 마지막 학습 시각보다 새로울 때 서버 기록으로
      if (l.dirty && (Number(l.localChangedAt) || 0) >= sAt) return { action: "push", reason: "first-sync-local-newer" };
      if (sAt > 0 && sAt >= (Number(l.activityAt) || 0)) return { action: "apply", shadow: true, reason: "first-sync-server-newer" };
      return { action: "push", reason: "first-sync-local-newer" };
    }
    // 서버가 그동안 바뀌었어요
    if (!changedLocally) return { action: "apply", shadow: false, reason: "server-newer" };
    if ((Number(l.localChangedAt) || 0) > sAt) return { action: "push", reason: "local-newer" };
    return { action: "apply", shadow: true, reason: "server-newer-than-dirty-local" };
  }

  /* ================= 인스턴스 ================= */
  function create(env) {
    env = env || {};
    var storage = env.storage || null;
    var fetchFn = env.fetchFn || null;
    var doc = env.doc || null;
    var win = env.win || null;
    var nav = env.navigator || null;
    var loc = env.location || null;
    var sessionStore = env.session || null;
    var nowFn = env.now || function () { return Date.now(); };
    var setT = env.setT || function (f, ms) { return setTimeout(f, ms); };
    var clearT = env.clearT || function (id) { clearTimeout(id); };
    var o = {
      debounceMs: num(env.debounceMs, DEBOUNCE_MS),
      pullMinGapMs: num(env.pullMinGapMs, PULL_MIN_GAP_MS),
      retryMs: num(env.retryMs, RETRY_MS),
      stalePullMs: num(env.stalePullMs, STALE_PULL_MS),
      timeoutMs: num(env.timeoutMs, TIMEOUT_MS),
      heartbeatMs: num(env.heartbeatMs, HEARTBEAT_MS),
      maxBodyBytes: num(env.maxBodyBytes, MAX_BODY_BYTES)
    };

    var cfg = defaultCfg();
    loadCfg();
    var state = "off";
    var uiMsg = "";
    var clearKeyField = false;   // [해제] 때만 입력칸을 비워요 (연결 실패·401 때는 입력한 값을 그대로 둬요)
    var busy = false, again = false, current = null;
    var timer = null, retryTimer = null, heartbeatTimer = null;
    var lastPullAt = 0, lastAttemptAt = 0, lastReloadAt = 0;
    var applying = false, inited = false;

    function defaultCfg() {
      return {
        url: DEFAULT_URL, key: "", deviceId: "",
        baseUpdatedAt: 0, version: 0, lastSyncAt: 0, lastHash: "",
        dirty: false, localChangedAt: 0, authBad: false,
        omit: 0, flash: ""
      };
    }
    function loadCfg() {
      if (!storage) return;
      var x = null;
      try { x = JSON.parse(sGet(storage, CONFIG_KEY) || "null"); } catch (e) { x = null; }
      var c = defaultCfg();
      if (x && typeof x === "object") {
        c.url = typeof x.url === "string" && x.url ? normalizeUrl(x.url) : DEFAULT_URL;
        c.key = typeof x.key === "string" ? x.key : "";
        c.deviceId = typeof x.deviceId === "string" ? x.deviceId : "";
        c.baseUpdatedAt = Number(x.baseUpdatedAt) || 0;
        c.version = Number(x.version) || 0;
        c.lastSyncAt = Number(x.lastSyncAt) || 0;
        c.lastHash = typeof x.lastHash === "string" ? x.lastHash : "";
        c.dirty = !!x.dirty;
        c.localChangedAt = Number(x.localChangedAt) || 0;
        c.authBad = !!x.authBad;
        c.omit = Number(x.omit) || 0;
        c.flash = typeof x.flash === "string" ? x.flash : "";
      }
      cfg = c;
    }
    function saveCfg() {
      if (!storage) return;
      // 열쇠는 이 기기 localStorage(CONFIG_KEY)에만 남겨요. 어디에도 찍지 않아요.
      sSet(storage, CONFIG_KEY, JSON.stringify(cfg));
    }

    /* ---------- 상태 문구 ---------- */
    function offline() {
      try { return !!(nav && nav.onLine === false); } catch (e) { return false; }
    }
    function statusText() {
      switch (state) {
        case "off": return "열쇠 필요";
        case "synced": return "동기화됨 · " + (cfg.lastSyncAt ? relTime(cfg.lastSyncAt, nowFn()) : "방금 전");
        case "syncing": return "동기화 중…";
        case "pending": return "저장 대기 중…";
        case "offline": return "오프라인 · 대기 중";
        case "auth": return "열쇠가 맞지 않아요";
        case "toolarge": return "2MB 초과 · 동기화 안 함";
        case "error": return "동기화 실패 · 다시 시도";
        default: return "";
      }
    }
    function statusClass() {
      if (state === "synced") return " ok";
      if (state === "auth" || state === "toolarge" || state === "error") return " err";
      return "";
    }
    var DEFAULT_HELP = "구름 앱 → 설정 → 글래스 → [주소·열쇠 보기]에서 복사한 열쇠(gk_… 또는 설정된 글래스 열쇠)를 넣고 [연결]을 누르면 끝나요. 구름 서버 비밀번호(APP_TOKEN)는 안 돼요. " +
      "학습 기록이 바뀌면 3초 뒤 저절로 구름에 저장하고, 앱을 새로 깔거나 다른 기기에서 연결하면 저절로 불러와요. 사진·설정·열쇠는 올리지 않아요. " +
      "(위의 '구름 서버' 무료 AI 연결과는 따로 동작해요.)";

    function el(id) { try { return doc ? doc.getElementById(id) : null; } catch (e) { return null; } }
    function refreshUI() {
      if (!doc) return;
      var st = el("cs-st");
      if (st) { st.textContent = statusText(); st.className = "aist" + statusClass(); }
      var keyEl = el("cs-key");
      if (keyEl && doc.activeElement !== keyEl) {
        if (cfg.key) keyEl.value = cfg.key;
        else if (clearKeyField) { keyEl.value = ""; clearKeyField = false; }
        // cfg.key 가 비어 있어도(연결 실패·401) 사용자가 입력해 둔 칸 값은 지우지 않아요 — 비우는 건 [해제] 때만
      }
      var urlEl = el("cs-url");
      if (urlEl && doc.activeElement !== urlEl) urlEl.value = cfg.url || DEFAULT_URL;
      var msgEl = el("cs-msg");
      if (msgEl) msgEl.textContent = uiMsg || DEFAULT_HELP;
      var nowBtn = el("cs-now"); if (nowBtn) nowBtn.disabled = !cfg.key || busy;
      var offBtn = el("cs-off"); if (offBtn) offBtn.disabled = !cfg.key;
      var shBtn = el("cs-shadow-restore"); if (shBtn) shBtn.hidden = !hasShadow();
    }
    function setState(s) {
      state = s;
      refreshUI();
    }

    /* ---------- 기록 바뀜 감지 → 3초 디바운스 후 올리기 ---------- */
    function markLocalChange() {
      cfg.dirty = true;
      cfg.localChangedAt = nowFn();
      if (cfg.flash && uiMsg === cfg.flash) uiMsg = "";
      cfg.flash = "";
      saveCfg();
    }
    function clearTimer() { if (timer) { clearT(timer); timer = null; } }
    function schedule(ms) {
      if (!cfg.key) return;
      clearTimer();
      timer = setT(function () { timer = null; runSync(false); }, Math.max(0, ms));
    }
    function scheduleRetry(ms) {
      if (!cfg.key || cfg.authBad) return;
      if (retryTimer) { clearT(retryTimer); retryTimer = null; }
      retryTimer = setT(function () {
        retryTimer = null;
        if (!cfg.key || cfg.authBad) return;
        if (offline()) { setState("offline"); return; }
        runSync(false);
      }, Math.max(0, ms));
    }
    function onStorageWrite(key) {
      if (applying) return;
      if (!isSyncedKey(key)) return;
      if (!cfg.key) return;
      markLocalChange();
      if (cfg.authBad) { refreshUI(); return; }
      state = "pending";
      refreshUI();
      schedule(o.debounceMs);
    }

    /* ---------- 서버 요청 ---------- */
    function request(method, body) {
      if (typeof fetchFn !== "function") return Promise.resolve({ status: 0, ok: false, net: true, json: null, noFetch: true });
      var url = normalizeUrl(cfg.url) + ENDPOINT;
      var ctl = null;
      try { if (typeof AbortController !== "undefined") ctl = new AbortController(); } catch (e) { ctl = null; }
      var tid = ctl ? setT(function () { try { ctl.abort(); } catch (e) { } }, o.timeoutMs) : null;
      var headers = { "Authorization": "Bearer " + cfg.key };
      var opt = { method: method, headers: headers, cache: "no-store" };
      if (ctl) opt.signal = ctl.signal;
      if (body !== undefined) { headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
      return fetchFn(url, opt).then(function (res) {
        if (tid) clearT(tid);
        return res.text().then(function (txt) {
          var j = null;
          try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
          return { status: res.status, ok: !!(res.ok && j && j.ok !== false), json: j };
        }, function () {
          return { status: res.status, ok: false, json: null, net: true };
        });
      }, function (err) {
        if (tid) clearT(tid);
        return { status: 0, ok: false, net: true, json: null, timeout: !!(err && err.name === "AbortError") };
      });
    }
    /** 실패 응답을 상태로 옮기고, 열쇠 원문 없이 결과 코드만 돌려줘요 */
    function failResult(r) {
      if (r && r.status === 401) {
        cfg.authBad = true; saveCfg();
        clearTimer(); if (retryTimer) { clearT(retryTimer); retryTimer = null; }
        uiMsg = AUTH_MSG;
        setState("auth");
        return { ok: false, action: "auth" };
      }
      if (r && r.status === 413) {
        uiMsg = "기록이 2MB를 넘어 구름에 올리지 못했어요. 사진이 많이 든 항목은 빼고 다시 시도해 주세요.";
        setState("toolarge");
        return { ok: false, action: "toolarge" };
      }
      if (r && r.status === 429) {
        var ra = Number(r.json && r.json.retryAfter) || 30;
        uiMsg = "요청이 잠시 몰렸어요. " + ra + "초 뒤 다시 시도해요.";
        setState("error");
        scheduleRetry(ra * 1000 + 500);
        return { ok: false, action: "ratelimited", retryAfter: ra };
      }
      if (!r || r.net) {
        var off = offline();
        uiMsg = off ? "인터넷이 없어요. 연결되면 그때 저절로 올려요." : "서버에 닿지 않아요. 잠시 뒤 다시 시도해요.";
        setState(off ? "offline" : "error");
        scheduleRetry(o.retryMs);
        return { ok: false, action: off ? "offline" : "error" };
      }
      uiMsg = "동기화에 실패했어요(" + (r.status || "?") + "). 기록은 이 기기에 그대로 있고, 잠시 뒤 다시 시도해요.";
      setState("error");
      scheduleRetry(o.retryMs);
      return { ok: false, action: "error" };
    }

    /* ---------- 그림자(실수 방지): 덮어쓰기 전 이 기기 기록 보관 ---------- */
    function saveShadow(snapData) {
      if (!storage || !snapData) return false;
      var packed = JSON.stringify({ at: nowFn(), schema: SCHEMA, data: snapData });
      if (!sSet(storage, SHADOW_KEY, packed)) {
        // 자리 부족이면 더 오래된 보관본을 지우고 한 번 더
        sDel(storage, SHADOW_KEY);
        return sSet(storage, SHADOW_KEY, packed);
      }
      return true;
    }
    function loadShadow() {
      if (!storage) return null;
      var x = null;
      try { x = JSON.parse(sGet(storage, SHADOW_KEY) || "null"); } catch (e) { x = null; }
      if (!x || typeof x !== "object" || !x.data || x.data.app !== APP || !x.data.keys) return null;
      return x;
    }
    function hasShadow() { return !!loadShadow(); }

    /* ---------- 적용(덮어쓰기·복원) ---------- */
    function reloadPage(force) {
      lastReloadAt = nowFn();
      if (doc) setT(function () { try { loc.reload(); } catch (e) { } }, 60);
    }
    function canReload() {
      var prev = 0;
      try { prev = Number(sessionStore && sessionStore.getItem(RELOAD_KEY)) || 0; } catch (e) { prev = 0; }
      var t = nowFn();
      if (prev && t - prev < RELOAD_GUARD_MS) return false;   // 방금 새로고침했는데 또 복원 결정이면 반복을 막아요
      try { if (sessionStore) sessionStore.setItem(RELOAD_KEY, String(t)); } catch (e) { }
      return true;
    }
    function doApply(remoteData, sAt, sVer, shadowWanted) {
      var saved = false;
      if (shadowWanted) {
        var cur = buildSnapshot(storage, { now: nowFn(), deviceId: cfg.deviceId, maxBodyBytes: o.maxBodyBytes });
        if (cur.data) saved = saveShadow(cur.data);
      }
      applying = true;
      var res;
      try { res = applySnapshot(storage, remoteData); } finally { applying = false; }
      cfg.baseUpdatedAt = sAt; cfg.version = sVer || 0; cfg.lastSyncAt = nowFn();
      cfg.dirty = false; cfg.localChangedAt = 0; cfg.authBad = false;
      var after = buildSnapshot(storage, { now: nowFn(), deviceId: cfg.deviceId, maxBodyBytes: o.maxBodyBytes });
      var remoteHash = contentHashOfData(remoteData);
      cfg.lastHash = remoteHash;   // 서버에서 받은 내용의 해시 — 이 기기에만 있던 키가 있으면 해시가 달라 다음에 합쳐 올려요
      if (!after.tooLarge && remoteHash !== after.contentHash) {
        // 이 기기에만 있던 기록은 그대로 두고(위로 합쳐요) — 새로고침 뒤 올려요
        cfg.dirty = true; cfg.localChangedAt = after.data ? nowFn() : 0;
      }
      cfg.flash = saved
        ? "다른 기기의 최신 기록을 불러왔어요. 덮어쓰기 전 이 기기 기록은 보관해 두었어요."
        : (res.applied ? "구름에 있던 기록을 이 기기에 불러왔어요." : "구름 기록을 확인했어요.");
      uiMsg = cfg.flash;
      saveCfg();
      setState(cfg.dirty ? "pending" : "synced");
      if (doc && loc && typeof loc.reload === "function") {
        if (canReload()) reloadPage(true);
      }
      return { ok: true, action: "applied", applied: res.applied, shadow: saved, willPush: cfg.dirty };
    }

    /* ---------- 한 바퀴: GET → 판단 → PUT 또는 적용 ---------- */
    function runSync(manual) {
      if (!storage) return Promise.resolve({ ok: false, action: "off" });
      if (!cfg.key) { setState("off"); return Promise.resolve({ ok: false, action: "off" }); }
      if (!manual && cfg.authBad) { setState("auth"); return Promise.resolve({ ok: false, action: "auth" }); }
      if (busy) { again = true; return current || Promise.resolve({ ok: true, action: "busy" }); }
      busy = true; again = false;
      lastAttemptAt = nowFn();
      var p;
      try { p = Promise.resolve(syncInner(!!manual)); } catch (e) { p = Promise.resolve({ ok: false, action: "error" }); }
      var done = p.then(function (r) {
        busy = false; current = null;
        refreshUI();
        if (again && cfg.key) { again = false; schedule(o.debounceMs); }
        return r || { ok: false, action: "error" };
      }, function () {
        busy = false; current = null; refreshUI();
        return { ok: false, action: "error" };
      });
      current = done;
      return done;
    }
    function syncInner(manual) {
      var t0 = nowFn();
      var snap = buildSnapshot(storage, { now: t0, deviceId: cfg.deviceId, maxBodyBytes: o.maxBodyBytes });
      if (snap.tooLarge) {
        uiMsg = "학습 기록이 2MB를 넘어 구름에 올리지 못했어요. 사진을 뺀 상태로도 넘치면 해설·내 답 같은 큰 글을 줄여 주세요.";
        setState("toolarge");
        return Promise.resolve({ ok: false, action: "toolarge" });
      }
      var localHash = snap.contentHash;
      var localHas = hasLocalRecords(storage);
      if (cfg.lastHash && localHash !== cfg.lastHash && !cfg.dirty) {
        // 다른 페이지(pilgi·restore 등)나 네이티브 복원이 바꾼 경우 — 해시가 달라졌으니 이 기기가 바뀐 것
        cfg.dirty = true; cfg.localChangedAt = t0; saveCfg();
      } else if (cfg.dirty && cfg.lastHash && localHash === cfg.lastHash) {
        // 내용이 그대로인데 앱이 같은 값을 다시 쓴 경우(화면 설정 저장 등) — 올릴 것이 없어요
        cfg.dirty = false; cfg.localChangedAt = 0; saveCfg();
      }
      if (offline()) { setState("offline"); scheduleRetry(o.retryMs); return Promise.resolve({ ok: false, action: "offline" }); }
      setState("syncing");
      lastPullAt = t0;
      return request("GET").then(function (g) {
        if (!g.ok) {
          cfg.dirty = cfg.dirty || (!!cfg.lastHash && localHash !== cfg.lastHash);
          saveCfg();
          return failResult(g);
        }
        var j = g.json || {};
        var sAt = Number(j.updatedAt) || 0;
        var sVer = Number(j.version) || 0;
        var serverHas = !!j.data && typeof j.data === "object";
        var local = {
          has: localHas, hash: localHash, lastHash: cfg.lastHash, dirty: cfg.dirty,
          localChangedAt: cfg.localChangedAt, baseUpdatedAt: cfg.baseUpdatedAt,
          activityAt: (serverHas && localHas && !cfg.baseUpdatedAt) ? estimateLocalActivity(snap.data) : 0
        };
        var d = decide({ server: { has: serverHas, updatedAt: sAt, version: sVer }, local: local, now: t0 });

        if (d.action === "none") {
          cfg.lastSyncAt = nowFn(); cfg.authBad = false;
          cfg.lastHash = localHash;
          if (serverHas) { cfg.baseUpdatedAt = sAt; cfg.version = sVer; }
          saveCfg(); setState("synced");
          return { ok: true, action: "none" };
        }
        if (d.action === "apply") {
          return doApply(j.data, sAt, sVer, !!d.shadow);
        }
        // push
        return doPush(snap, localHash, localHas);
      });
    }
    function doPush(snap, snapHash, localHas) {
      var body = {
        data: snap.data,
        clientUpdatedAt: cfg.localChangedAt || nowFn(),
        deviceId: cfg.deviceId || newDeviceId()
      };
      if (!cfg.deviceId) { cfg.deviceId = body.deviceId; saveCfg(); }
      var bodyBytes = utf8Bytes(JSON.stringify(body));
      if (bodyBytes > o.maxBodyBytes) {   // 빌드할 때 막지만, 마지막 한 번 더 확인
        uiMsg = "기록이 2MB를 넘어 구름에 올리지 못했어요.";
        setState("toolarge");
        return Promise.resolve({ ok: false, action: "toolarge" });
      }
      setState("syncing");
      return request("PUT", body).then(function (p) {
        if (!p.ok) {
          cfg.dirty = true; cfg.localChangedAt = cfg.localChangedAt || nowFn(); saveCfg();
          return failResult(p);
        }
        var j = p.json || {};
        cfg.dirty = false; cfg.localChangedAt = 0; cfg.authBad = false;
        cfg.baseUpdatedAt = Number(j.updatedAt) || nowFn();
        cfg.version = Number(j.version) || cfg.version || 0;
        cfg.lastSyncAt = nowFn();
        cfg.lastHash = snapHash;
        cfg.omit = snap.omitted.length;
        saveCfg();
        // 올리는 사이에 또 바뀌었으면 한 번 더
        var after = buildSnapshot(storage, { now: nowFn(), deviceId: cfg.deviceId, maxBodyBytes: o.maxBodyBytes });
        if (!after.tooLarge && after.contentHash !== snapHash) {
          cfg.dirty = true; cfg.localChangedAt = nowFn(); saveCfg();
          setState("pending"); schedule(o.debounceMs);
          return { ok: true, action: "pushed", more: true };
        }
        uiMsg = snap.omitted.length
          ? "구름에 저장했어요. 큰 기록 " + snap.omitted.length + "개는 2MB 한도 때문에 빼고 올렸어요."
          : (cfg.flash && uiMsg === cfg.flash ? uiMsg : "");
        setState("synced");
        return { ok: true, action: "pushed", more: false };
      });
    }

    /* ---------- 사용자 동작: 연결 / 지금 동기화 / 해제 / 되살리기 ---------- */
    function connect(keyValue, urlValue) {
      var key = String(keyValue == null ? "" : keyValue).trim();
      var url = normalizeUrl(urlValue);
      if (!key) { uiMsg = "구름 열쇠를 넣어 주세요. 구름 앱 → 설정 → 글래스 → [주소·열쇠 보기]에서 복사한 값이에요."; refreshUI(); return Promise.resolve({ ok: false, action: "need-key" }); }
      // 접두사(gk_) 검사는 하지 않아요 — 서버가 설정된 글래스 열쇠(f… 등)를 쓰면 gk_로 시작하지 않고,
      // 맞는 열쇠인지는 서버(/v1/dandab/sync)가 401로 판단해요.
      if (!/^https:\/\/\S+$/i.test(url)) {
        uiMsg = "구름 서버 주소는 https://로 시작해야 해요.";
        refreshUI();
        return Promise.resolve({ ok: false, action: "bad-url" });
      }
      var prev = JSON.parse(JSON.stringify(cfg));
      var same = (key === prev.key && url === prev.url);
      cfg.key = key; cfg.url = url; cfg.authBad = false; cfg.flash = "";
      if (!cfg.deviceId) cfg.deviceId = newDeviceId();
      if (!same) { cfg.baseUpdatedAt = 0; cfg.version = 0; cfg.lastHash = ""; cfg.dirty = false; cfg.localChangedAt = 0; }
      saveCfg();
      clearTimer();
      uiMsg = "연결 확인 중…";
      refreshUI();
      var wait = (busy && current) ? current.then(function () { return runSync(true); }, function () { return runSync(true); }) : runSync(true);
      return wait.then(function (r) {
        if (r && r.action === "auth") {
          // 열쇠가 틀리면 이전 연결 상태로 되돌려요 (저장은 안 하고, 맞지 않는다고 알려요)
          cfg = prev; saveCfg();
          state = "auth";
          uiMsg = AUTH_MSG;
          refreshUI();   // cfg.key 가 비어 있어도 입력칸에 넣은 값은 그대로 남아요
          return r;
        }
        if (r && r.ok) {
          if (r.action === "applied") { /* doApply 가 flash 를 남겨요 */ }
          else if (r.action === "pushed") uiMsg = "연결했어요 · 이 기기 기록을 구름에 저장했어요.";
          else if (r.action === "none") uiMsg = "연결했어요 · 구름과 같은 기록이에요.";
          refreshUI();
          return r;
        }
        if (r && (r.action === "offline" || r.action === "error" || r.action === "ratelimited")) {
          uiMsg = "열쇠는 저장했어요. 지금은 서버에 닿지 않아요 — 연결되면 저절로 다시 시도해요.";
          refreshUI();
          return r;
        }
        refreshUI();
        return r || { ok: false, action: "error" };
      });
    }
    function disconnect() {
      clearTimer();
      if (retryTimer) { clearT(retryTimer); retryTimer = null; }
      cfg.key = ""; cfg.authBad = false; cfg.dirty = false; cfg.localChangedAt = 0;
      cfg.baseUpdatedAt = 0; cfg.version = 0; cfg.lastHash = ""; cfg.flash = "";
      saveCfg();
      clearKeyField = true;   // 해제할 때만 입력칸을 비워요
      uiMsg = "자동 동기화를 해제했어요. 기록은 이 기기에 그대로 있고, 구름에 있던 기록도 남아 있어요.";
      setState("off");
      return { ok: true, action: "off" };
    }
    function restoreShadow() {
      var sh = loadShadow();
      if (!sh) { uiMsg = "보관해 둔 이전 기록이 없어요."; refreshUI(); return { ok: false, action: "none" }; }
      applying = true;
      var res;
      try { res = applySnapshot(storage, sh.data); } finally { applying = false; }
      sDel(storage, SHADOW_KEY);
      cfg.dirty = true; cfg.localChangedAt = nowFn();
      cfg.baseUpdatedAt = 0; cfg.version = 0; cfg.lastHash = ""; cfg.flash = "";
      saveCfg();
      uiMsg = "덮어쓰기 전 이 기기 기록을 되살렸어요. 잠시 뒤 구름에도 저장해요.";
      setState("pending");
      if (cfg.key) schedule(400);
      if (doc && loc && typeof loc.reload === "function") { try { loc.reload(); } catch (e) { } }
      return { ok: true, action: "restored", applied: res.applied };
    }

    /* ---------- 이벤트·시작 ---------- */
    function patchStorage() {
      if (!win || !win.Storage || !win.Storage.prototype) return false;
      var proto = win.Storage.prototype;
      if (proto.__cloverSyncPatched) return true;
      var origSet = proto.setItem, origRemove = proto.removeItem;
      if (typeof origSet !== "function") return false;
      try {
        proto.setItem = function (k, v) { origSet.call(this, k, v); if (this === storage) onStorageWrite(String(k)); };
        proto.removeItem = function (k) { origRemove.call(this, k); if (this === storage) onStorageWrite(String(k)); };
        try { Object.defineProperty(proto, "__cloverSyncPatched", { value: true, configurable: true }); } catch (e) { proto.__cloverSyncPatched = true; }
        return true;
      } catch (e) { return false; }
    }
    function heartbeat() {
      refreshUI();
      if (doc && doc.hidden) return;
      if (!cfg.key || busy || cfg.authBad) return;
      var t = nowFn();
      if (cfg.dirty && !timer && !retryTimer && (t - lastAttemptAt) > o.retryMs && !offline()) { runSync(false); return; }
      if ((t - lastPullAt) > o.stalePullMs && !offline()) runSync(false);
    }
    function wireUI() {
      var c = el("cs-connect"); if (c) c.onclick = function () { connect(el("cs-key") ? el("cs-key").value : "", el("cs-url") ? el("cs-url").value : ""); };
      var n = el("cs-now"); if (n) n.onclick = function () {
        if (!cfg.key) { uiMsg = "먼저 구름 열쇠를 넣고 [연결]을 눌러 주세요."; refreshUI(); return; }
        uiMsg = "동기화 중…"; refreshUI(); runSync(true);
      };
      var f = el("cs-off"); if (f) f.onclick = function () { disconnect(); };
      var s = el("cs-shadow-restore"); if (s) s.onclick = function () { restoreShadow(); };
      ["cs-key", "cs-url"].forEach(function (id) {
        var e = el(id); if (e) e.addEventListener("keydown", function (ev) { if (ev && ev.key === "Enter") { ev.preventDefault(); if (c) c.click(); } });
      });
      var gs = el("go-set"); if (gs && gs.addEventListener) gs.addEventListener("click", function () { setT(refreshUI, 0); });
    }
    function addListeners() {
      if (win && win.addEventListener) {
        win.addEventListener("online", function () {
          if (retryTimer) { clearT(retryTimer); retryTimer = null; }
          if (cfg.key && !cfg.authBad) schedule(150);
        });
        win.addEventListener("offline", function () { if (cfg.key) { setState(cfg.dirty ? "offline" : state === "synced" ? "synced" : state); refreshUI(); } });
        win.addEventListener("pagehide", function () { if (cfg.key && cfg.dirty && !busy) runSync(false); });
        win.addEventListener("storage", function (ev) {
          if (applying) return;
          var k = ev && ev.key;
          if (k && isSyncedKey(k) && cfg.key) { markLocalChange(); state = "pending"; refreshUI(); schedule(o.debounceMs); }
        });
      }
      if (doc && doc.addEventListener) {
        doc.addEventListener("visibilitychange", function () {
          if (doc.hidden) {
            if (cfg.key && cfg.dirty && !busy) { clearTimer(); runSync(false); }
            return;
          }
          if (!cfg.key || cfg.authBad) { refreshUI(); return; }
          var t = nowFn();
          if (busy) { again = true; return; }
          if ((t - lastPullAt) >= o.pullMinGapMs) runSync(false);
        });
      }
    }
    function init() {
      if (inited) return api; inited = true;
      loadCfg();
      if (cfg.flash) uiMsg = cfg.flash;
      state = !cfg.key ? "off" : (cfg.authBad ? "auth" : (cfg.dirty ? "pending" : "synced"));
      patchStorage();
      wireUI();
      addListeners();
      var box = el("cs-box"); if (box) box.hidden = false;   // 오프라인 파일(스크립트 없음)에서는 숨긴 채로 둬요
      refreshUI();
      if (cfg.key) schedule(600);   // 앱이 다 뜬 뒤 첫 동기화 (GET → 필요하면 복원/올리기)
      if (doc) heartbeatTimer = setInterval(heartbeat, o.heartbeatMs);
      return api;
    }
    function stop() {
      clearTimer();
      if (retryTimer) { clearT(retryTimer); retryTimer = null; }
      if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    }

    var api = {
      init: init, stop: stop, refreshUI: refreshUI,
      syncNow: function () { return runSync(true); },
      runSync: runSync,
      connect: connect, disconnect: disconnect, restoreShadow: restoreShadow,
      onLocalWrite: onStorageWrite,
      getState: function () { return state; },
      getStatus: statusText,
      getConfig: function () { return JSON.parse(JSON.stringify(cfg)); },
      getMessage: function () { return uiMsg; },
      hasShadow: hasShadow,
      _reloadCfg: loadCfg
    };
    return api;
  }

  /* ================= 브라우저 자동 시작 (index.html 에서 defer 로 불러요) ================= */
  var api = {
    VERSION: 1,
    DEFAULT_URL: DEFAULT_URL, ENDPOINT: ENDPOINT, CONFIG_KEY: CONFIG_KEY, SHADOW_KEY: SHADOW_KEY,
    MAX_BODY_BYTES: MAX_BODY_BYTES, SCHEMA: SCHEMA,
    EXACT: EXACT, PREFIX: PREFIX,
    create: create,
    isSyncedKey: isSyncedKey, tierOf: tierOf,
    sanitizeDandab2: sanitizeDandab2, buildSnapshot: buildSnapshot, applySnapshot: applySnapshot,
    hasLocalRecords: hasLocalRecords, meaningfulDandab2: meaningfulDandab2,
    contentHashOfData: contentHashOfData, estimateLocalActivity: estimateLocalActivity,
    decide: decide, normalizeUrl: normalizeUrl, relTime: relTime,
    utf8Bytes: utf8Bytes, hashString: hashString
  };

  if (typeof window !== "undefined" && typeof document !== "undefined" && window.localStorage) {
    try {
      var sess = null;
      try { sess = window.sessionStorage; } catch (e) { sess = null; }
      var inst = create({
        storage: window.localStorage,
        fetchFn: window.fetch ? window.fetch.bind(window) : null,
        doc: document, win: window, navigator: window.navigator,
        location: window.location, session: sess
      });
      api.instance = inst;
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { inst.init(); });
      else inst.init();
    } catch (e) { /* 동기화를 못 켜도 앱은 그대로 동작해야 해요 */ }
  }
  return api;
});
