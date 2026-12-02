#!/usr/bin/env node
/**
 * mission-control-adapter.mjs
 *
 * Menyajikan hasil build Vite + membuka state OpenCode Mission Control
 * sebagai JSON untuk scene Kampung Warung. Zero dependency, Node 18+.
 *
 *   node mission-control-adapter.mjs             -> data asli MC
 *   MC_DEMO=1 node mission-control-adapter.mjs   -> data contoh
 *
 * Env:
 *   PORT=5174
 *   WEB_ROOT=./dist
 *   MC_ROOT=~/.local/share/opencode-mission-control
 *   MC_PROJECT=nama-folder-project   (default: nama folder WEB_ROOT)
 */
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

const PORT = Number(process.env.PORT || 5174);
const WEB_ROOT = path.resolve(process.env.WEB_ROOT || path.join(process.cwd(), 'dist'));
const MC_ROOT = path.resolve(
  process.env.MC_ROOT || path.join(homedir(), '.local/share/opencode-mission-control')
);
const PROJECT = process.env.MC_PROJECT || path.basename(process.cwd());
const DEMO = process.env.MC_DEMO === '1' || process.env.MC_DEMO === 'true';

const WARUNG_IDS = ['kopi-tubruk', 'angkringan', 'sate-reyog'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2'
};

/* ---------- util ---------- */
async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

function ms(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const t = Date.parse(v);
    if (!Number.isNaN(t)) return t;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function pick(o, keys) {
  if (!o || typeof o !== 'object') return undefined;
  for (const k of keys) {
    const v = o[k];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
}

function normalizeStatus(raw) {
  const s = String(raw || '').toLowerCase();
  if (['pending', 'queued', 'waiting', 'created', 'antri'].indexOf(s) >= 0) return 'antri';
  if (['running', 'active', 'working', 'busy', 'masak'].indexOf(s) >= 0) return 'masak';
  if (['blocked', 'question', 'needs-input', 'waiting-input', 'needs_input'].indexOf(s) >= 0) return 'tanya';
  if (['completed', 'done', 'success', 'succeeded', 'saji', 'merged'].indexOf(s) >= 0) return 'saji';
  if (['failed', 'error', 'killed', 'cancelled', 'canceled', 'aborted', 'gagal'].indexOf(s) >= 0) return 'gagal';
  return 'antri';
}

function toJobArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.jobs)) return raw.jobs;
  const bag = raw.jobs && typeof raw.jobs === 'object' ? raw.jobs : raw;
  const out = [];
  for (const k of Object.keys(bag)) {
    const v = bag[k];
    if (v && typeof v === 'object' && k !== 'version') {
      out.push(Object.assign({ id: k }, v));
    }
  }
  return out;
}

const warungCache = new Map();

function assignWarung(jobId, cfg) {
  const map = cfg && cfg.warungMap ? cfg.warungMap : null;
  if (map && map[jobId]) return map[jobId];
  if (!warungCache.has(jobId)) {
    warungCache.set(jobId, WARUNG_IDS[warungCache.size % WARUNG_IDS.length]);
  }
  return warungCache.get(jobId);
}

/* ---------- demo ---------- */
function demoRaw() {
  const now = Date.now();
  const m = 60000;
  return {
    jobs: [
      { id: 'mc/auth-refactor', name: 'auth-refactor', branch: 'mc/auth-refactor',
        status: 'running', agent: 'opencode', model: 'claude-sonnet',
        startedAt: now - 12 * m, sessionId: 'ses_8f21a', worktree: '/tmp/mc/auth-refactor',
        prompt: 'Pisahkan sesi login ke service sendiri' },
      { id: 'mc/kopi-cart', name: 'kopi-cart', branch: 'mc/kopi-cart',
        status: 'blocked', agent: 'opencode', model: 'claude-sonnet',
        startedAt: now - 26 * m, sessionId: 'ses_4ba90', worktree: '/tmp/mc/kopi-cart',
        prompt: 'Keranjang pesanan: perlu keputusan format harga' },
      { id: 'mc/gamelan-audio', name: 'gamelan-audio', branch: 'mc/gamelan-audio',
        status: 'pending', agent: 'opencode', model: 'claude-sonnet',
        startedAt: now - 2 * m, prompt: 'Loop gamelan untuk latar warung' },
      { id: 'mc/sate-menu', name: 'sate-menu', branch: 'mc/sate-menu',
        status: 'completed', agent: 'opencode', model: 'claude-sonnet',
        startedAt: now - 70 * m, finishedAt: now - 38 * m,
        sessionId: 'ses_77c31', worktree: '/tmp/mc/sate-menu',
        prompt: 'Tambah varian sate kambing dan gule' },
      { id: 'mc/teplok-lamp', name: 'teplok-lamp', branch: 'mc/teplok-lamp',
        status: 'failed', agent: 'opencode', model: 'claude-sonnet',
        startedAt: now - 55 * m, finishedAt: now - 44 * m,
        error: 'tes gagal: intensitas lampu di luar batas',
        prompt: 'Lampu teplok: animasi api dan minyak' },
      { id: 'mc/lesehan-layout', name: 'lesehan-layout', branch: 'mc/lesehan-layout',
        status: 'running', agent: 'opencode', model: 'claude-sonnet',
        startedAt: now - 6 * m, sessionId: 'ses_11ab4', worktree: '/tmp/mc/lesehan-layout',
        prompt: 'Tata ulang tikar lesehan angkringan' }
    ]
  };
}

const DEMO_REPORTS = {
  'mc/sate-menu': { summary: 'menu sate selesai, tes lulus', tokens: 184000 },
  'mc/auth-refactor': { summary: 'masih menulis service sesi', tokens: 96000 }
};

/* ---------- payload ---------- */
async function buildState() {
  const base = path.join(MC_ROOT, PROJECT);
  const jobsFile = path.join(base, 'state', 'jobs.json');

  let jobsRaw = null;
  let plan = null;
  let cfg = null;
  let reports = {};

  if (DEMO) {
    jobsRaw = demoRaw();
    reports = DEMO_REPORTS;
    plan = {
      id: 'plan-demo',
      name: 'Rombak warung kopi',
      mode: 'autopilot',
      jobs: [
        { id: 'mc/gamelan-audio', name: 'gamelan-audio', dependsOn: [], status: 'pending' },
        { id: 'mc/auth-refactor', name: 'auth-refactor', dependsOn: ['mc/gamelan-audio'], status: 'running' },
        { id: 'mc/sate-menu', name: 'sate-menu', dependsOn: ['mc/auth-refactor'], status: 'completed' }
      ]
    };
  } else {
    jobsRaw = await readJson(jobsFile);
    plan = await readJson(path.join(base, 'state', 'plan.json'));
    cfg = await readJson(path.join(base, 'state', 'config.json'));
    const reportDir = path.join(base, 'reports');
    try {
      const list = await readdir(reportDir);
      for (const f of list) {
        if (f.slice(-5) !== '.json') continue;
        const r = await readJson(path.join(reportDir, f));
        if (r) reports[f.slice(0, -5)] = r;
      }
    } catch {
      reports = {};
    }
  }

  const all = toJobArray(jobsRaw);
  const jobs = [];

  for (const j of all) {
    const id = String(pick(j, ['id', 'name', 'job']) || '');
    if (!id) continue;
    const started = ms(pick(j, ['startedAt', 'started_at', 'createdAt', 'launchedAt']));
    const ended = ms(pick(j, ['finishedAt', 'finished_at', 'endedAt', 'completedAt']));
    const report = reports[id] || {};
    const repTok = pick(report, ['tokens', 'tokensUsed']);
    jobs.push({
      id: id,
      name: String(pick(j, ['name', 'title', 'job']) || id),
      branch: String(pick(j, ['branch', 'branchName']) || ('mc/' + id.replace(/^mc\//, ''))),
      status: normalizeStatus(pick(j, ['status', 'state', 'phase'])),
      rawStatus: pick(j, ['status', 'state', 'phase']) || null,
      agent: pick(j, ['agent', 'agentName']) || null,
      model: pick(j, ['model']) || null,
      sessionId: pick(j, ['sessionId', 'sessionID', 'session']) || null,
      worktree: pick(j, ['worktree', 'path', 'worktreePath']) || null,
      error: pick(j, ['error', 'failureReason', 'reason']) || null,
      prompt: pick(j, ['prompt', 'task']) || null,
      startedAt: started,
      finishedAt: ended,
      durationMs: started && ended ? Math.max(0, ended - started) : null,
      tokens: typeof repTok === 'number' ? repTok : null,
      warungId: assignWarung(id, cfg)
    });
  }

  jobs.sort(function (a, b) { return (b.startedAt || 0) - (a.startedAt || 0); });

  const counts = { antri: 0, masak: 0, tanya: 0, saji: 0, gagal: 0 };
  for (const j of jobs) counts[j.status]++;

  let planOut = null;
  if (plan) {
    const pj = [];
    if (Array.isArray(plan.jobs)) {
      plan.jobs.forEach(function (p, i) {
        pj.push({
          id: String(pick(p, ['id', 'name']) || 'job-' + i),
          name: String(pick(p, ['name', 'title']) || 'job ' + (i + 1)),
          dependsOn: Array.isArray(p.dependsOn) ? p.dependsOn.map(String) : [],
          status: normalizeStatus(pick(p, ['status', 'state']))
        });
      });
    }
    planOut = {
      id: String(pick(plan, ['id', 'planId']) || ''),
      name: String(pick(plan, ['name', 'title']) || ''),
      mode: pick(plan, ['mode']) || null,
      jobs: pj
    };
  }

  return {
    ok: true,
    demo: DEMO,
    project: PROJECT,
    mcRoot: base,
    available: all.length > 0,
    updated: new Date().toISOString(),
    counts: counts,
    plan: planOut,
    jobs: jobs
  };
}

/* ---------- HTTP ---------- */
function sendJson(res, code, body) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body, null, 2));
}

async function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const file = path.join(WEB_ROOT, rel);
  if (!file.startsWith(WEB_ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403');
    return;
  }
  try {
    const s = await stat(file);
    if (s.isDirectory()) {
      res.writeHead(301, { Location: rel.replace(/\/?$/, '/') + 'index.html' });
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    createReadStream(file).pipe(res);
  } catch {
    let hint = '';
    try {
      const list = await readdir(WEB_ROOT);
      hint = '\n\nIsi WEB_ROOT:\n  ' + list.join('\n  ');
    } catch {
      hint = '\n\nWEB_ROOT tidak ada: ' + WEB_ROOT;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 ' + rel + hint);
  }
}

const server = createServer(async function (req, res) {
  const url = req.url || '/';

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS'
    });
    res.end();
    return;
  }

  if (url.indexOf('/api/mc/state') === 0) {
    try {
      sendJson(res, 200, await buildState());
    } catch (e) {
      sendJson(res, 500, { ok: false, error: e instanceof Error ? e.message : String(e) });
    }
    return;
  }

  if (url.indexOf('/api/mc/jobs') === 0) {
    const s = await buildState();
    sendJson(res, 200, { ok: true, counts: s.counts, jobs: s.jobs });
    return;
  }

  await serveStatic(req, res, url);
});

server.on('error', function (e) {
  if (e.code === 'EADDRINUSE') {
    console.error('\n  Port ' + PORT + ' sudah dipakai. Coba: PORT=5175 npm run mc\n');
  } else {
    console.error(e);
  }
});

server.listen(PORT, function () {
  console.log('');
  console.log('  Kampung Warung x Mission Control');
  console.log('  -->  http://localhost:' + PORT + '/');
  console.log('');
  console.log('  mode       : ' + (DEMO ? 'DEMO (data contoh)' : 'LIVE (baca jobs.json)'));
  console.log('  WEB_ROOT   : ' + WEB_ROOT);
  console.log('  MC_PROJECT : ' + PROJECT);
  console.log('  MC_ROOT    : ' + MC_ROOT);
  console.log('  API        : /api/mc/state  -  /api/mc/jobs');
  if (!DEMO) {
    console.log('');
    console.log('  Kalau job kosong, cek folder:');
    console.log('    ' + path.join(MC_ROOT, PROJECT, 'state', 'jobs.json'));
  }
  console.log('');
});