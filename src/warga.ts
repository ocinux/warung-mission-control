import * as THREE from 'three';
import type { AgentProfile, JobState } from './types';
import { batikTex, bubbleTex, faceTex, fanTex, tagTex } from './props';

export type WargaState = 'idle' | 'walk' | 'pray' | 'work';

export interface WargaActor {
  profile: AgentProfile;
  group: THREE.Group;
  upper: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  tag: THREE.Sprite;
  bubble: THREE.Sprite;
  bubbleState: JobState | null;
  home: THREE.Vector3;
  shaf: THREE.Vector3;
  target: THREE.Vector3;
  state: WargaState;
  timer: number;
  t: number;
  speed: number;
  phase: number;
}

const MOOD_TONE: Record<string, string> = {
  masak: '#c98a3a',
  tanya: '#b8332c',
  gagal: '#6b4a4a',
  antri: '#8a7358',
  saji: '#7a9b4a'
};

const MOOD_SYM: Record<string, string> = {
  masak: '~',
  tanya: '?',
  gagal: 'x',
  antri: '.',
  saji: 'v'
};

function std(o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial(o);
}

function bx(w: number, h: number, d: number, m: THREE.Material, y: number, z: number): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(0, y, z);
  o.castShadow = true;
  return o;
}

export function createActor(profile: AgentProfile, home: THREE.Vector3, shaf: THREE.Vector3): WargaActor {
  const a = profile.avatar;
  const group = new THREE.Group();
  const skin = std({ color: new THREE.Color(a.skin), roughness: 0.9 });
  const shirt = std({ color: a.shirt, roughness: 0.92 });
  const pants = std({ color: a.pants, roughness: 0.95 });
  const accent = std({ color: a.accent, roughness: 0.7, metalness: 0.2 });
  const shoe = std({ color: 0x2a2118, roughness: 0.9 });

  const upper = new THREE.Group();
  upper.position.y = 0.72;
  group.add(upper);
  upper.add(bx(0.68, 0.74, 0.38, shirt, 0.37, 0));
  upper.add(bx(0.7, 0.1, 0.42, accent, 0.02, 0));

  const head = new THREE.Group();
  head.position.y = 0.68;
  upper.add(head);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex(a.skin) });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), [
    skin, skin, skin, skin, faceMat, skin
  ]);
  headMesh.position.y = 0.3;
  headMesh.castShadow = true;
  head.add(headMesh);

  const armL = new THREE.Group();
  armL.position.set(-0.46, 0.62, 0);
  upper.add(armL);
  armL.add(bx(0.22, 0.6, 0.24, shirt, -0.3, 0));
  armL.add(bx(0.22, 0.15, 0.24, skin, -0.66, 0.01));

  const armR = new THREE.Group();
  armR.position.set(0.46, 0.62, 0);
  upper.add(armR);
  armR.add(bx(0.22, 0.6, 0.24, shirt, -0.3, 0));
  armR.add(bx(0.22, 0.15, 0.24, skin, -0.66, 0.01));

  const legL = new THREE.Group();
  legL.position.set(-0.18, 0.72, 0);
  group.add(legL);
  legL.add(bx(0.26, 0.62, 0.28, pants, -0.31, 0));
  legL.add(bx(0.26, 0.14, 0.36, shoe, -0.65, 0.03));

  const legR = new THREE.Group();
  legR.position.set(0.18, 0.72, 0);
  group.add(legR);
  legR.add(bx(0.26, 0.62, 0.28, pants, -0.31, 0));
  legR.add(bx(0.26, 0.14, 0.36, shoe, -0.65, 0.03));

  if (a.attire === 'santri') {
    const sarung = std({ map: batikTex('#2c4a6e', '#d8c39a', 'sarung'), roughness: 0.95 });
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.4, 0.7, 10), sarung);
    s.position.y = 0.36;
    s.castShadow = true;
    group.add(s);
    head.add(bx(0.46, 0.16, 0.46, std({ color: 0x1a1612, roughness: 0.9 }), 0.64, 0));
  } else if (a.attire === 'reog') {
    const fan = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.7),
      new THREE.MeshBasicMaterial({
        map: fanTex, transparent: true, side: THREE.DoubleSide, depthWrite: false
      })
    );
    fan.position.set(0, 0.55, -0.34);
    head.add(fan);
    const sash = bx(0.1, 0.78, 0.1, accent, 0.38, 0.2);
    sash.rotation.z = 0.45;
    upper.add(sash);
  } else if (a.attire === 'remo') {
    head.add(bx(0.36, 0.14, 0.36, std({ color: 0x2a2118, roughness: 0.8 }), 0.63, -0.04));
    head.add(bx(0.34, 0.05, 0.34, accent, 0.58, 0.02));
    const keris = bx(0.07, 0.6, 0.09, std({ color: 0x9aa0a6, metalness: 0.9, roughness: 0.3 }), 0.18, -0.25);
    keris.rotation.x = 0.35;
    upper.add(keris);
  } else if (a.attire === 'gandrung') {
    head.add(bx(0.4, 0.06, 0.4, accent, 0.6, 0));
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), accent);
      cone.position.set(-0.18 + i * 0.09, 0.72, 0);
      head.add(cone);
    }
    const sel = bx(0.14, 0.6, 0.06, accent, 0.4, 0.16);
    sel.rotation.z = -0.3;
    upper.add(sel);
  } else if (a.attire === 'madura') {
    head.add(bx(0.62, 0.1, 0.62, std({ color: 0xb8332c, roughness: 0.85 }), 0.52, 0));
    head.add(bx(0.64, 0.05, 0.64, std({ color: 0xe4e0d6, roughness: 0.85 }), 0.44, 0));
  } else {
    upper.add(bx(0.5, 0.56, 0.04, std({ color: 0x2f3b2f, roughness: 0.9 }), 0.28, 0.2));
    head.add(bx(0.62, 0.1, 0.62, std({ color: 0xb23a32, roughness: 0.85 }), 0.56, 0));
  }

  const tag = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tagTex(profile.name), transparent: true, depthTest: false, depthWrite: false
  }));
  tag.scale.set(1.5, 0.42, 1);
  tag.position.y = 2.62;
  group.add(tag);

  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({
    map: bubbleTex('?', '#8a7358'), transparent: true, depthTest: false, depthWrite: false
  }));
  bubble.scale.set(0.7, 0.7, 1);
  bubble.position.y = 3.08;
  bubble.visible = false;
  group.add(bubble);

  group.position.copy(home);
  group.userData.agentId = profile.id;

  return {
    profile: profile,
    group: group,
    upper: upper,
    head: head,
    armL: armL,
    armR: armR,
    legL: legL,
    legR: legR,
    tag: tag,
    bubble: bubble,
    bubbleState: null,
    home: home.clone(),
    shaf: shaf.clone(),
    target: home.clone(),
    state: 'idle',
    timer: 2 + Math.random() * 8,
    t: Math.random() * 8,
    speed: 1.3 + Math.random() * 0.4,
    phase: Math.random() * Math.PI * 2
  };
}

/** Tampilkan gelembung status job di atas kepala warga. */
export function setMood(a: WargaActor, state: JobState | null): void {
  if (state === a.bubbleState) return;
  a.bubbleState = state;
  if (!state) {
    a.bubble.visible = false;
    return;
  }
  const mat = a.bubble.material as THREE.SpriteMaterial;
  const sym = MOOD_SYM[state] || '?';
  const tone = MOOD_TONE[state] || '#8a7358';
  mat.map = bubbleTex(sym, tone);
  mat.needsUpdate = true;
  a.bubble.visible = true;
}

function ang(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function walk(a: WargaActor, k: number): void {
  const s = Math.sin(a.t * 9 + a.phase) * 0.55 * k;
  a.legL.rotation.x = s;
  a.legR.rotation.x = -s;
  a.armL.rotation.x = -s * 0.9;
  a.armR.rotation.x = s * 0.9;
  a.upper.rotation.x = 0;
  a.upper.position.y = 0.72 + Math.abs(Math.sin(a.t * 9 + a.phase)) * 0.035 * k;
}

function idle(a: WargaActor): void {
  a.legL.rotation.x = 0;
  a.legR.rotation.x = 0;
  a.upper.rotation.x = 0;
  a.upper.position.y = 0.72;
  if (a.bubbleState === 'tanya') {
    a.armL.rotation.x = 0;
    a.armR.rotation.x = -2.2 + Math.sin(a.t * 3) * 0.16;
    return;
  }
  a.armL.rotation.x = Math.sin(a.t * 1.3 + a.phase) * 0.08;
  a.armR.rotation.x = -Math.sin(a.t * 1.3 + a.phase) * 0.08;
}

function work(a: WargaActor): void {
  a.legL.rotation.x = 0;
  a.legR.rotation.x = 0;
  a.upper.rotation.x = 0.22 + Math.sin(a.t * 3.4) * 0.08;
  a.upper.position.y = 0.72;
  a.armL.rotation.x = -1.0 + Math.sin(a.t * 4.2) * 0.3;
  a.armR.rotation.x = -1.0 - Math.sin(a.t * 4.2) * 0.3;
}

function pray(a: WargaActor): void {
  const c = (a.t * 0.15) % 1;
  let tilt = 0;
  let low = 0.72;
  let legs = 0;
  if (c >= 0.3 && c < 0.46) {
    tilt = 1.15 * ((c - 0.3) / 0.16);
  } else if (c >= 0.46 && c < 0.64) {
    tilt = 1.4;
    low = 0.44;
    legs = 1.25;
  } else if (c >= 0.64 && c < 0.82) {
    const k = (c - 0.64) / 0.18;
    tilt = 1.4 * (1 - k);
    low = 0.72 - 0.55 * k;
    legs = 1.25 * (1 - k);
  }
  a.upper.rotation.x = tilt;
  a.upper.position.y = low;
  a.legL.rotation.x = legs;
  a.legR.rotation.x = legs;
  a.armL.rotation.x = -0.25;
  a.armR.rotation.x = -0.25;
}

export function updateActor(a: WargaActor, dt: number, prayMode: boolean): void {
  a.t += dt;
  const g = a.group;

  if (prayMode) {
    a.state = 'pray';
    const d = a.shaf.clone().sub(g.position);
    d.y = 0;
    const dist = d.length();
    if (dist > 0.3) {
      d.normalize();
      g.position.addScaledVector(d, Math.min(4.4 * dt, dist));
      g.rotation.y += ang(g.rotation.y, Math.atan2(d.x, d.z)) * Math.min(1, dt * 6);
      walk(a, 1.3);
    } else {
      g.position.set(a.shaf.x, 0, a.shaf.z);
      g.rotation.y += ang(g.rotation.y, -Math.PI / 2) * Math.min(1, dt * 3);
      pray(a);
    }
    return;
  }

  if (a.state === 'pray') {
    a.state = 'walk';
    a.target.copy(a.home);
    a.timer = 12;
  }

  a.timer -= dt;

  if (a.state === 'walk') {
    const d = a.target.clone().sub(g.position);
    d.y = 0;
    const dist = d.length();
    if (dist > 0.22 && a.timer > 0) {
      d.normalize();
      g.position.addScaledVector(d, Math.min(a.speed * dt, dist));
      g.rotation.y += ang(g.rotation.y, Math.atan2(d.x, d.z)) * Math.min(1, dt * 5);
      walk(a, 1);
    } else {
      a.state = 'idle';
      a.timer = 5 + Math.random() * 9;
    }
    return;
  }

  if (a.bubbleState === 'masak') {
    a.state = 'work';
    work(a);
    g.rotation.y += ang(g.rotation.y, Math.PI) * Math.min(1, dt * 2);
    return;
  }

  idle(a);
  g.rotation.y += ang(g.rotation.y, Math.PI) * Math.min(1, dt * 2);
  if (a.bubbleState === 'tanya' || a.bubbleState === 'gagal') return;
  if (a.timer <= 0) {
    a.target.set(
      a.home.x + (Math.random() - 0.5) * 4.4,
      0,
      a.home.z + (Math.random() - 0.5) * 2.2
    );
    a.state = 'walk';
    a.timer = 12 + Math.random() * 8;
  }
}
