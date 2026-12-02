import './style.css';
import * as THREE from 'three';
import { createEnv } from './env';
import { buildWorld } from './props';
import { createActor, setMood, updateActor, type WargaActor } from './warga';
import { FALLBACK_ROSTER, LAYOUT, PRAYERS, PRAYER_WINDOW, shafSlot, WARUNGS } from './data';
import { loadRoster } from './profiles';
import { createUI, type UIFeed } from './ui';
import { fetchMcState, warungStatus } from './mc';
import type { AgentProfile, McState, PrayerTime } from './types';

const app = document.getElementById('app') as HTMLElement;
const env = createEnv(app);
const scene = env.scene;
const camera = env.camera;
const renderer = env.renderer;
const controls = env.controls;
const applyHour = env.applyHour;

scene.add(buildWorld());

const actors: WargaActor[] = [];
const byId: Record<string, WargaActor> = {};

function homeFor(p: AgentProfile, index: number): THREE.Vector3 {
  if (p.warungId === 'mushola') {
    return new THREE.Vector3(LAYOUT.musholaX + 5.6, 0, LAYOUT.musholaZ + 5.2);
  }
  let wi = -1;
  for (let i = 0; i < WARUNGS.length; i++) {
    if (WARUNGS[i].id === p.warungId) wi = i;
  }
  const x = LAYOUT.warungX[wi >= 0 ? wi : 0];
  const slot = index % 3;
  return new THREE.Vector3(
    x + (slot - 1) * 1.9,
    0,
    LAYOUT.warungZ + 0.9 + (slot === 1 ? 0.7 : 0)
  );
}

/* ---------- kamera ---------- */
interface CamGoal { pos: THREE.Vector3; target: THREE.Vector3 }
let camGoal: CamGoal | null = null;

function viewPreset(id: string): CamGoal {
  if (id === 'jalan') {
    return { pos: new THREE.Vector3(0, 3.4, 17), target: new THREE.Vector3(2, 2, -3) };
  }
  if (id === 'mushola') {
    return {
      pos: new THREE.Vector3(LAYOUT.musholaX - 13, 9, LAYOUT.musholaZ + 14),
      target: new THREE.Vector3(LAYOUT.musholaX, 2.6, LAYOUT.musholaZ)
    };
  }
  if (id.indexOf('warung') === 0) {
    const i = Number(id.slice(6));
    const x = LAYOUT.warungX[i] === undefined ? 0 : LAYOUT.warungX[i];
    return {
      pos: new THREE.Vector3(x + 7, 6.5, LAYOUT.warungZ + 15),
      target: new THREE.Vector3(x, 2.2, LAYOUT.warungZ + 1)
    };
  }
  return { pos: new THREE.Vector3(6, 15, 33), target: new THREE.Vector3(3, 2, -1) };
}

function flyTo(goal: CamGoal): void {
  camGoal = goal;
}

function focusActor(a: WargaActor): void {
  const p = a.group.position;
  flyTo({
    pos: new THREE.Vector3(p.x + 3.4, 2.6, p.z + 4.6),
    target: new THREE.Vector3(p.x, 1.4, p.z)
  });
}

/* ---------- waktu & sholat ---------- */
const TIME_MODES: { label: string; hour: number | null }[] = [
  { label: 'Auto', hour: null },
  { label: 'Pagi', hour: 6.5 },
  { label: 'Siang', hour: 12 },
  { label: 'Sore', hour: 16.6 },
  { label: 'Malam', hour: 20 }
];
let timeMode = 0;
let manualHour: number | null = null;
let orbit = false;
let forced: { p: PrayerTime; until: number } | null = null;
let suppress: string | null = null;
let lastActive: string | null = null;
let lastForced = false;

function hourNow(): number {
  if (manualHour !== null) return manualHour;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

function activePrayer(): PrayerTime | null {
  if (forced) {
    if (performance.now() < forced.until) return forced.p;
    forced = null;
  }
  const h = hourNow();
  for (const p of PRAYERS) {
    if (h >= p.hour && h < p.hour + PRAYER_WINDOW) {
      if (suppress === p.key) return null;
      return p;
    }
  }
  suppress = null;
  return null;
}

function nextPrayer(): PrayerTime {
  const h = hourNow();
  for (const p of PRAYERS) {
    if (p.hour > h) return p;
  }
  return PRAYERS[0];
}

function sesiName(h: number): string {
  if (h < 4) return 'Malam';
  if (h < 10) return 'Pagi';
  if (h < 15) return 'Siang';
  if (h < 18) return 'Sore';
  return 'Malam';
}

function pad2(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

function clockText(): string {
  const h = hourNow();
  const hh = Math.floor(h);
  const m = Math.round((h - hh) * 60);
  if (m === 60) return pad2((hh + 1) % 24) + ':00';
  return pad2(hh) + ':' + pad2(m);
}

function hhmm(x: number): string {
  const h = Math.floor(x);
  const m = Math.round((x - h) * 60);
  if (m === 60) return pad2((h + 1) % 24) + ':00';
  return pad2(h) + ':' + pad2(m);
}

/* ---------- Mission Control ---------- */
let mc: McState | null = null;

async function pollMc(): Promise<void> {
  const next = await fetchMcState('/api/mc/state');
  const before = mc;
  mc = next;
  if (next.demo && (!before || !before.demo)) {
    ui.toast('Mode demo: 6 job contoh Mission Control');
  }
  if (before && before.ok && !next.ok) {
    ui.toast('Adapter Mission Control terputus');
  }
  if (before && !before.ok && next.ok) {
    ui.toast('Adapter Mission Control tersambung: ' + next.project);
  }
}

/* ---------- UI ---------- */
const ui = createUI({
  warungs: WARUNGS,
  prayers: PRAYERS,
  onView: function (id) { flyTo(viewPreset(id)); },
  onWarga: function (p) {
    ui.openWarga(p);
    const a = byId[p.id];
    if (a) focusActor(a);
  },
  onAdzan: function () {
    const act = activePrayer();
    if (act) {
      suppress = act.key;
      forced = null;
      ui.toast('Sholat dibubarkan - warga kembali bekerja');
    } else {
      const nx = nextPrayer();
      forced = { p: nx, until: performance.now() + 60000 };
      lastActive = null;
      ui.toast('Adzan ' + nx.label + ' diputar - warga menuju mushola');
    }
  },
  onTimeMode: function () {
    timeMode = (timeMode + 1) % TIME_MODES.length;
    manualHour = TIME_MODES[timeMode].hour;
    const btn = document.getElementById('bWaktu') as HTMLElement | null;
    if (btn) {
      btn.textContent = 'Waktu: ' + TIME_MODES[timeMode].label;
      btn.className = manualHour !== null ? 'on' : '';
    }
  },
  onOrbit: function () {
    orbit = !orbit;
    const btn = document.getElementById('bOrbit') as HTMLElement | null;
    if (btn) btn.className = orbit ? 'on' : '';
  }
});

/* ---------- roster ---------- */
async function boot(): Promise<void> {
  const res = await loadRoster(FALLBACK_ROSTER);
  res.profiles.forEach(function (p, i) {
    const home = homeFor(p, i);
    const a = createActor(p, home, home.clone());
    const slot = shafSlot(actors.length);
    a.shaf.set(slot.x, 0, slot.z);
    scene.add(a.group);
    actors.push(a);
    byId[p.id] = a;
  });
  ui.setRoster(res.profiles, res.source, res.error);
  console.log('[roster] ' + res.profiles.length + ' profil via ' + res.source +
    (res.error ? ' (' + res.error + ')' : ''));
  await pollMc();
  window.setInterval(function () { void pollMc(); }, 3000);
}

/* ---------- klik 3D ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const dom = renderer.domElement;
let down: { x: number; y: number; moved: number } | null = null;

dom.addEventListener('pointerdown', function (e) {
  down = { x: e.clientX, y: e.clientY, moved: 0 };
});

dom.addEventListener('pointermove', function (e) {
  if (!down) return;
  down.moved += Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
  down.x = e.clientX;
  down.y = e.clientY;
});

dom.addEventListener('pointerup', function (e) {
  const wasDrag = down ? down.moved > 8 : false;
  down = null;
  if (wasDrag) return;
  ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
  ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  const groups: THREE.Object3D[] = [];
  for (const a of actors) groups.push(a.group);
  const hits = ray.intersectObjects(groups, true);
  for (const h of hits) {
    let o: THREE.Object3D | null = h.object;
    while (o && !o.userData.agentId) o = o.parent;
    if (o) {
      const found = byId[String(o.userData.agentId)];
      if (found) {
        ui.openWarga(found.profile);
        focusActor(found);
      }
      return;
    }
  }
});

/* ---------- loop ---------- */
const clock = new THREE.Clock();
let hudTimer = 0;

function loop(): void {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);

  const hour = hourNow();
  applyHour(hour);

  const act = activePrayer();
  const praying = act !== null;

  if (praying && lastActive !== act!.key) {
    ui.toast('Adzan ' + act!.label + ' (' + hhmm(act!.hour) + ') - warga menuju mushola');
    lastActive = act!.key;
    if (!forced) flyTo(viewPreset('mushola'));
  } else if (!praying && lastActive) {
    ui.toast('Sholat selesai - warga kembali ke warung');
    lastActive = null;
  }

  if (!forced && lastForced) {
    const btn = document.getElementById('bAdzan') as HTMLElement | null;
    if (btn) {
      btn.textContent = 'Adzan';
      btn.className = '';
    }
  }
  lastForced = forced !== null;

  for (const a of actors) {
    const st = warungStatus(mc, a.profile.warungId);
    setMood(a, praying ? null : st);
    updateActor(a, dt, praying);
  }

  if (camGoal) {
    camera.position.lerp(camGoal.pos, 0.08);
    controls.target.lerp(camGoal.target, 0.09);
    if (camera.position.distanceTo(camGoal.pos) < 0.25) {
      camera.position.copy(camGoal.pos);
      controls.target.copy(camGoal.target);
      camGoal = null;
    }
  }

  controls.autoRotate = orbit;
  controls.update();

  hudTimer += dt;
  if (hudTimer > 0.35) {
    hudTimer = 0;
    const states: Record<string, string> = {};
    for (const a of actors) {
      const st = warungStatus(mc, a.profile.warungId);
      if (praying) states[a.profile.id] = 'sholat';
      else if (!st) states[a.profile.id] = 'jaga';
      else if (st === 'masak') states[a.profile.id] = 'masak';
      else if (st === 'tanya') states[a.profile.id] = 'tanya';
      else if (st === 'gagal') states[a.profile.id] = 'gagal';
      else if (st === 'saji') states[a.profile.id] = 'saji';
      else states[a.profile.id] = 'antri';
    }
    const feed: UIFeed = {
      clock: clockText(),
      sesi: sesiName(hour),
      prayer: act ? act.label + ' - ' + hhmm(act.hour)
        : 'berikutnya ' + nextPrayer().label + ' ' + hhmm(nextPrayer().hour),
      praying: praying,
      mc: mc,
      states: states
    };
    ui.feed(feed);
  }

  renderer.render(scene, camera);
}

void boot().then(function () { loop(); });