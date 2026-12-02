import type { AgentProfile, JobState, McState, PrayerTime, ProfileSource, WarungConfig } from './types';
import { COLUMNS, STATE_LABEL, STATE_TONE, jobsOf } from './mc';

export interface UIStatus {
  hour: number;
  activeKey: string | null;
  next: PrayerTime;
}

export interface UIFeed {
  hour?: number;
  clock: string;
  sesi: string;
  prayer: string;
  praying: boolean;
  mc: McState | null;
  states: Record<string, string>;
}

export interface UIOptions {
  warungs: WarungConfig[];
  prayers: PrayerTime[];
  onView: (id: string) => void;
  onAdzan: () => void;
  onTimeMode: () => void;
  onOrbit: () => void;
  onWarga: (p: AgentProfile) => void;
}

export interface UIHandles {
  setRoster: (profiles: AgentProfile[], source: ProfileSource, error?: string) => void;
  feed: (f: UIFeed) => void;
  openWarga: (p: AgentProfile) => void;
  openPapan: (i: number) => void;
  toast: (msg: string) => void;
  closeAll: () => void;
}

function pad(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

export function hhmm(x: number): string {
  const h = Math.floor(x);
  const m = Math.round((x - h) * 60);
  return m === 60 ? pad((h + 1) % 24) + ':00' : pad(h) + ':' + pad(m);
}

function dur(ms: number | null): string {
  if (ms === null) return '-';
  const s = Math.round(ms / 1000);
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'm ' + (s % 60) + 's';
  return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
}

function esc(s: string): string {
  return s
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split('"').join('&quot;');
}

export function createUI(opts: UIOptions): UIHandles {
  const root = document.getElementById('ui') as HTMLElement;

  let h = '';
  h += '<div id="top">';
  h += '<div class="brand"><div class="mk"></div><div>';
  h += '<h1>KAMPUNG WARUNG <span>- MISSION CONTROL</span></h1>';
  h += '<div class="sub" id="sub">state/jobs.json -&gt; warung 3D</div>';
  h += '</div></div>';
  h += '<nav id="nav"></nav>';
  h += '<div class="st"><span class="d" id="dot"></span><span id="jam">--:--</span></div>';
  h += '</div>';

  h += '<div id="hud">';
  h += '<div class="chip" id="cJobBox">JOB <b id="cJob">-</b></div>';
  h += '<div class="chip">PROJECT <b id="cProj">-</b></div>';
  h += '<div class="chip">SUASANA <b id="cSesi">-</b></div>';
  h += '<div class="chip" id="cSholatBox">SHOLAT <b id="cSholat">-</b></div>';
  h += '<div class="chip">WARGA <b id="cWarga">0</b></div>';
  h += '<div class="chip">SUMBER <b id="cSumber">-</b></div>';
  h += '</div>';

  h += '<div id="crew"><div class="ph"><span>Warga Kampung</span><span id="pCount">0</span></div>';
  h += '<ul id="wList"></ul></div>';

  h += '<div id="tools">';
  h += '<button data-view="jejer" class="on">Jejer</button>';
  h += '<button data-view="jalan">Dari Jalan</button>';
  h += '<button data-view="mushola">Mushola</button>';
  h += '<div class="sep"></div>';
  h += '<button id="bPapan">Papan Job</button>';
  h += '<button id="bJadwal">Jadwal</button>';
  h += '<div class="sep"></div>';
  h += '<button id="bAdzan">Adzan</button>';
  h += '<button id="bWaktu">Waktu: Auto</button>';
  h += '<button id="bOrbit">Orbit</button>';
  h += '</div>';

  h += '<div class="hint">Drag orbit - Scroll zoom - Klik warga - 1-4 pindah tempat</div>';
  h += '<div id="toast"></div>';

  h += '<div class="mod" id="mWarga"><div class="sh n">';
  h += '<div class="hd"><h2><span id="wNama">Warga</span><small id="wPeran">-</small></h2>';
  h += '<button class="x" data-close>x</button></div>';
  h += '<div class="bd"><div class="tp"><div class="a2" id="wAv">W</div>';
  h += '<div><h3 id="wNama2">Warga</h3><p id="wPeran2">-</p></div></div>';
  h += '<div class="tabs" id="wTabs">';
  h += '<button data-t="profil" class="on">Profil</button>';
  h += '<button data-t="folder">Folder</button>';
  h += '<button data-t="memori">Memori</button>';
  h += '<button data-t="job">Job</button>';
  h += '</div><div id="wBody"></div></div></div></div>';

  h += '<div class="mod" id="mPapan"><div class="sh">';
  h += '<div class="hd"><h2>Papan Job<small>Mission Control -&gt; warung</small></h2>';
  h += '<button class="x" data-close>x</button></div>';
  h += '<div class="bd"><div class="tabs" id="pTabs"></div>';
  h += '<div class="src" id="pSrc"></div><div class="kb" id="pBody"></div></div></div></div>';

  h += '<div class="mod" id="mJadwal"><div class="sh n">';
  h += '<div class="hd"><h2>Jadwal Sholat<small>warga &amp; mushola</small></h2>';
  h += '<button class="x" data-close>x</button></div>';
  h += '<div class="bd" id="jBody"></div></div></div>';

  root.innerHTML = h;

  const el = function (id: string): HTMLElement {
    return document.getElementById(id) as HTMLElement;
  };

  let profiles: AgentProfile[] = [];
  let current: AgentProfile | null = null;
  let wargaTab = 'profil';
  let papanIndex = 0;
  let lastMc: McState | null = null;
  const rowRefs: Record<string, HTMLElement> = {};

  /* nav */
  const nav = el('nav');
  const navItems: { label: string; sub: string; view: string }[] = [];
  for (let i = 0; i < opts.warungs.length; i++) {
    navItems.push({
      label: opts.warungs[i].plate,
      sub: 'WARUNG ' + (i + 1) + ' - job',
      view: 'warung' + i
    });
  }
  navItems.push({ label: 'Mushola', sub: 'AL-IKHLAS', view: 'mushola' });

  for (let i = 0; i < navItems.length; i++) {
    const b = document.createElement('button');
    b.innerHTML = esc(navItems[i].label) + '<b>' + esc(navItems[i].sub) + '</b>';
    if (i === 0) b.className = 'on';
    (function (idx) {
      b.onclick = function () {
        for (let k = 0; k < nav.children.length; k++) {
          (nav.children[k] as HTMLElement).className = k === idx ? 'on' : '';
        }
        opts.onView(navItems[idx].view);
      };
    })(i);
    nav.appendChild(b);
  }

  /* crew */
  const list = el('wList');

  function buildList(): void {
    list.innerHTML = '';
    for (const key in rowRefs) delete rowRefs[key];
    for (const p of profiles) {
      const li = document.createElement('li');
      li.innerHTML =
        '<span class="av" style="background:' + p.avatar.skin + '"></span>' +
        '<span class="nm">' + esc(p.name) + '</span>' +
        '<span class="sm">-</span>';
      (function (pr) {
        li.onclick = function () { opts.onWarga(pr); };
      })(p);
      list.appendChild(li);
      rowRefs[p.id] = li.querySelector('.sm') as HTMLElement;
    }
    el('pCount').textContent = String(profiles.length);
    el('cWarga').textContent = String(profiles.length);
  }

  /* papan job */
  const pTabs = el('pTabs');
  for (let i = 0; i < opts.warungs.length; i++) {
    const b = document.createElement('button');
    b.textContent = 'W' + (i + 1) + ' - ' + opts.warungs[i].plate;
    if (i === 0) b.className = 'on';
    (function (idx) {
      b.onclick = function () {
        papanIndex = idx;
        renderPapan();
      };
    })(i);
    pTabs.appendChild(b);
  }

  function jobCard(j: McState['jobs'][number], st: JobState): string {
    let s = '<div class="kd" style="border-left-color:' + STATE_TONE[st] + '">';
    s += '<b>' + esc(j.name) + '</b>';
    s += '<span class="br">' + esc(j.branch) + '</span>';
    if (j.rawStatus) s += '<span class="raw">mc: ' + esc(String(j.rawStatus)) + '</span>';
    if (j.error) s += '<span class="err">' + esc(j.error) + '</span>';
    s += '<i>' + esc(j.agent || 'agent');
    if (j.model) s += ' / ' + esc(j.model);
    s += ' - ' + dur(j.durationMs);
    if (j.tokens) s += ' - ' + (Math.round(j.tokens / 100) / 10) + 'k tok';
    s += '</i></div>';
    return s;
  }

  function renderPapan(): void {
    for (let k = 0; k < pTabs.children.length; k++) {
      (pTabs.children[k] as HTMLElement).className = k === papanIndex ? 'on' : '';
    }
    const w = opts.warungs[papanIndex];
    const src = el('pSrc');
    const body = el('pBody');
    const mc = lastMc;

    if (!mc || !mc.ok) {
      src.innerHTML = '';
      const why = mc && mc.error ? mc.error : 'tidak ada respon dari adapter';
      body.innerHTML = '<div class="warn">Adapter belum terhubung (' + esc(why) + ').<br />' +
        'Jalankan <b>npm run mc</b> untuk data Mission Control asli, atau ' +
        '<b>npm run demo</b> untuk data contoh, lalu buka ulang halaman.</div>';
      return;
    }

    const tone = mc.demo ? '#e8b865' : (mc.available ? '#7a9b4a' : '#b8332c');
    const label = mc.demo ? 'MODE DEMO' : (mc.available ? 'LIVE' : 'KOSONG');
    src.innerHTML =
      '<span class="pill" style="border-color:' + tone + ';color:' + tone + '">' + label + '</span>' +
      '<span class="srcl">project <b>' + esc(mc.project) + '</b> - ' + mc.jobs.length +
      ' job - ' + (mc.counts.masak || 0) + ' dikerjakan, ' +
      (mc.counts.tanya || 0) + ' bertanya, ' + (mc.counts.gagal || 0) + ' gagal</span>';

    if (!mc.available) {
      body.innerHTML = '<div class="warn">Belum ada job untuk project <b>' + esc(mc.project) +
        '</b>.<br />Jalankan <b>mc_launch</b> di OpenCode Mission Control, lalu tunggu maksimal 3 detik.</div>';
      return;
    }

    const jobs = jobsOf(mc, w.id);
    let out = '';
    for (const st of COLUMNS) {
      const items = jobs.filter(function (j) { return j.status === st; });
      let inner = '';
      if (items.length === 0) inner = '<div class="kd empty">-</div>';
      for (const j of items) inner += jobCard(j, st);
      out += '<div class="kc"><h4>' + STATE_LABEL[st] +
        '<span>' + items.length + '</span></h4>' + inner + '</div>';
    }
    body.innerHTML = out;
  }

  /* warga */
  function jobsOfProfile(p: AgentProfile): McState['jobs'] {
    if (!lastMc || !lastMc.jobs) return [];
    return lastMc.jobs.filter(function (j) { return j.warungId === p.warungId; });
  }

  function renderWarga(): void {
    const p = current;
    if (!p) return;
    const body = el('wBody');

    if (wargaTab === 'profil') {
      body.innerHTML =
        '<dl class="kv">' +
        '<dt>Nama</dt><dd>' + esc(p.name) + '</dd>' +
        '<dt>Peran</dt><dd>' + esc(p.role) + '</dd>' +
        '<dt>Asal</dt><dd>' + esc(p.origin) + '</dd>' +
        '<dt>Pakaian</dt><dd>' + esc(p.avatar.attire) + '</dd>' +
        '<dt>Bertugas</dt><dd>' + esc(p.duty) + '</dd>' +
        '<dt>Warung</dt><dd>' + esc(p.warungId) + '</dd>' +
        '<dt>Token</dt><dd>' + p.stats.tokens.toFixed(2) + 'M - ctx ' +
        Math.round(p.stats.context / 1000) + 'k</dd>' +
        '<dt>Latensi</dt><dd>' + p.stats.latencyMs + ' ms</dd>' +
        '</dl>' +
        '<div class="card" style="margin-top:12px"><h5>Menu</h5><p>' +
        (p.menu.length ? esc(p.menu.join(' - ')) : '-') + '</p></div>' +
        (p.story.length
          ? '<div class="card"><h5>Cerita kampung</h5><p>' +
            esc(p.story.join(' ')) + '</p></div>'
          : '');
      return;
    }

    if (wargaTab === 'folder') {
      let s = '<div class="card"><h5>Working folder</h5><p>~/' + esc(p.id) + '</p></div>';
      if (p.files.length) {
        for (const f of p.files) {
          s += '<div class="fl"><span class="ic">&gt;</span>' + esc(f.path) +
            '<span class="sz">' + esc(f.kind) + ' - ' + f.size + ' KB</span></div>';
        }
      } else {
        s += '<div class="card"><p>Belum ada berkas.</p></div>';
      }
      body.innerHTML = s;
      return;
    }

    if (wargaTab === 'memori') {
      let s = '';
      if (p.memory.length) {
        for (const m of p.memory) {
          s += '<div class="card"><h5>' + esc(m.title) + '</h5><p>' + esc(m.body) + '</p>' +
            '<div class="fl"><span class="ic">-</span>confidence ' + m.confidence +
            '%<span class="sz">' + esc(m.age) + '</span></div></div>';
        }
      } else {
        s = '<div class="card"><p>Memori masih kosong.</p></div>';
      }
      body.innerHTML = s;
      return;
    }

    const jobs = jobsOfProfile(p);
    let s = '';
    if (!lastMc || !lastMc.ok) {
      s = '<div class="warn">Adapter Mission Control belum terhubung.</div>';
    } else if (jobs.length === 0) {
      s = '<div class="card"><p>Belum ada job di warung ini.</p></div>';
    } else {
      for (const j of jobs) {
        s += '<div class="card" style="border-left:2px solid ' + STATE_TONE[j.status] + '">' +
          '<h5>' + esc(j.name) + ' - ' + STATE_LABEL[j.status] + '</h5>' +
          '<p>' + esc(j.branch) + '</p>' +
          '<div class="fl"><span class="ic">-</span>' + esc(j.worktree || 'tanpa worktree') + '</div>' +
          '<div class="fl"><span class="ic">-</span>session ' + esc(j.sessionId || '-') +
          '<span class="sz">' + dur(j.durationMs) + '</span></div>' +
          (j.prompt ? '<p style="margin-top:6px">' + esc(j.prompt) + '</p>' : '') +
          '</div>';
      }
    }
    body.innerHTML = s;
  }

  const wTabs = el('wTabs');
  for (let i = 0; i < wTabs.children.length; i++) {
    const btn = wTabs.children[i] as HTMLElement;
    btn.onclick = function () {
      const t = btn.getAttribute('data-t') || 'profil';
      wargaTab = t;
      for (let k = 0; k < wTabs.children.length; k++) {
        (wTabs.children[k] as HTMLElement).className =
          (wTabs.children[k] as HTMLElement) === btn ? 'on' : '';
      }
      renderWarga();
    };
  }

  /* jadwal */
  function renderJadwal(f: UIFeed): void {
    let s = '<div class="warn">Saat adzan, semua warga berhenti bekerja, berjalan ke ' +
      '<b>Mushola Al-Ikhlas</b> dan berbaris sesuai shaf. Setelah sholat mereka kembali.</div>';
    s += '<table class="jd"><tr><th>Waktu</th><th>Jam</th><th>Status</th></tr>';
    for (const p of opts.prayers) {
      const act = f.praying && f.prayer.indexOf(p.label) === 0;
      const done = (f.hour ?? 0) >= p.hour + 0.8;
      s += '<tr class="' + (act ? 'act' : '') + '"><td><b>' + esc(p.label) + '</b></td>' +
        '<td>' + hhmm(p.hour) + '</td><td>' +
        (act ? '<span class="badge">berlangsung</span>'
          : done ? '<span style="color:#8a7358">selesai</span>'
          : '<span style="color:#8a7358">menunggu</span>') +
        '</td></tr>';
    }
    s += '</table>';
    s += '<div class="warn" style="margin-top:12px">' + esc(f.prayer) + '</div>';
    el('jBody').innerHTML = s;
  }

  /* tombol */
  const viewBtns = document.querySelectorAll('#tools [data-view]');
  for (let i = 0; i < viewBtns.length; i++) {
    const b = viewBtns[i] as HTMLElement;
    b.onclick = function () {
      for (let k = 0; k < viewBtns.length; k++) {
        (viewBtns[k] as HTMLElement).className = viewBtns[k] === b ? 'on' : '';
      }
      opts.onView(b.getAttribute('data-view') || 'jejer');
    };
  }

  el('bPapan').onclick = function () { renderPapan(); el('mPapan').classList.add('on'); };
  el('bJadwal').onclick = function () {
    if (lastFeed) renderJadwal(lastFeed);
    el('mJadwal').classList.add('on');
  };
  el('bAdzan').onclick = function () { opts.onAdzan(); };
  el('bWaktu').onclick = function () { opts.onTimeMode(); };
  el('bOrbit').onclick = function () { opts.onOrbit(); };

  function closeAll(): void {
    const mods = document.querySelectorAll('.mod');
    for (let i = 0; i < mods.length; i++) mods[i].classList.remove('on');
  }

  const closers = document.querySelectorAll('[data-close]');
  for (let i = 0; i < closers.length; i++) {
    (closers[i] as HTMLElement).onclick = closeAll;
  }
  const mods = document.querySelectorAll('.mod');
  for (let i = 0; i < mods.length; i++) {
    const m = mods[i] as HTMLElement;
    m.addEventListener('click', function (e) {
      if (e.target === m) closeAll();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
    const n = Number(e.key);
    if (n >= 1 && n <= 4 && nav.children[n - 1]) (nav.children[n - 1] as HTMLElement).click();
  });

  const toastEl = el('toast');
  let toastTimer = 0;
  let lastFeed: UIFeed | null = null;

  return {
    setRoster: function (ps, source, error) {
      profiles = ps;
      buildList();
      const chip = el('cSumber');
      chip.textContent = source === 'json' ? 'openbot.json' : 'fallback';
      chip.title = error ? 'fallback: ' + error : source;
      if (error) el('sub').textContent = 'Roster fallback - ' + error;
    },

    feed: function (f) {
      lastFeed = f;
      lastMc = f.mc;
      el('jam').textContent = f.clock;
      el('cSesi').textContent = f.sesi;

      const box = el('cSholatBox');
      box.innerHTML = 'SHOLAT <b>' + esc(f.prayer) + '</b>';
      if (f.praying) box.classList.add('hot');
      else box.classList.remove('hot');

      const jb = el('cJobBox');
      const mc = f.mc;
      if (!mc || !mc.ok) {
        jb.className = 'chip dead';
        el('cJob').textContent = 'offline';
        el('cProj').textContent = '-';
      } else {
        jb.className = 'chip ' + (mc.demo ? 'demo' : 'live');
        el('cJob').textContent = mc.demo ? 'demo' : 'live';
        el('cProj').textContent = mc.project;
        el('dot').className = 'd';
      }
      if (!mc || !mc.ok) el('dot').className = 'd off';

      for (const id in f.states) {
        const ref = rowRefs[id];
        if (ref) ref.textContent = f.states[id];
      }

      if (el('mPapan').classList.contains('on')) renderPapan();
      if (el('mJadwal').classList.contains('on')) renderJadwal(f);
    },

    openWarga: function (p) {
      current = p;
      wargaTab = 'profil';
      el('wNama').textContent = p.name;
      el('wPeran').textContent = p.role + ' - ' + p.origin;
      el('wNama2').textContent = p.name;
      el('wPeran2').textContent = p.role + ' - ' + p.origin;
      const av = el('wAv');
      av.textContent = p.name.split(' ').map(function (w) { return w.charAt(0); }).slice(0, 2).join('');
      av.style.background = 'linear-gradient(135deg,' + p.avatar.skin + ',#8a6a3a)';
      for (let i = 0; i < wTabs.children.length; i++) {
        (wTabs.children[i] as HTMLElement).className = i === 0 ? 'on' : '';
      }
      renderWarga();
      el('mWarga').classList.add('on');
    },

    openPapan: function (i) {
      papanIndex = i;
      renderPapan();
      el('mPapan').classList.add('on');
    },

    toast: function (msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('on');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { toastEl.classList.remove('on'); }, 6000);
    },

    closeAll: closeAll
  };
}
