import * as THREE from 'three';
import { LAYOUT, WARUNGS } from './data';
import { registerBulb, registerLamp } from './env';
import type { WarungConfig } from './types';

const cache: Record<string, THREE.Texture> = {};

function tex(w: number, h: number, key: string, draw: (g: CanvasRenderingContext2D) => void): THREE.Texture {
  const hit = cache[key];
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  cache[key] = t;
  return t;
}

function rep(t: THREE.Texture, x: number, y: number): THREE.Texture {
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
}

const sengTex = rep(tex(64, 64, 'seng', function (g) {
  g.fillStyle = '#8b8f93';
  g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) {
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(x, 0, 4, 64);
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(x + 5, 0, 2, 64);
  }
  g.fillStyle = 'rgba(130,70,35,.22)';
  g.fillRect(0, 50, 64, 14);
}), 4, 1);

const gedekTex = rep(tex(64, 64, 'gedek', function (g) {
  g.fillStyle = '#b59a63';
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 6) {
    g.fillStyle = 'rgba(88,62,28,.42)';
    g.fillRect(0, y, 64, 2);
  }
  for (let x = 0; x < 64; x += 10) {
    g.fillStyle = 'rgba(58,40,18,.32)';
    g.fillRect(x, 0, 2, 64);
  }
}), 3, 1);

export function batikTex(base: string, line: string, key: string): THREE.Texture {
  return tex(96, 96, 'batik-' + key, function (g) {
    g.fillStyle = base;
    g.fillRect(0, 0, 96, 96);
    g.strokeStyle = line;
    g.lineWidth = 2.5;
    for (let i = -96; i < 192; i += 14) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 96, 96);
      g.stroke();
      g.beginPath();
      g.moveTo(i + 96, 0);
      g.lineTo(i, 96);
      g.stroke();
    }
    g.fillStyle = line;
    for (let y = 7; y < 96; y += 14) {
      for (let x = 7; x < 96; x += 14) {
        g.beginPath();
        g.arc(x, y, 1.9, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

function signTex(plate: string, sub: string, bg: string, fg: string): THREE.Texture {
  return tex(512, 120, 'sign-' + plate, function (g) {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 120);
    g.strokeStyle = fg;
    g.lineWidth = 5;
    g.strokeRect(8, 8, 496, 104);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.font = 'bold 44px Georgia,serif';
    g.fillText(plate, 256, 58);
    g.globalAlpha = 0.85;
    g.font = '500 19px Georgia,serif';
    g.fillText(sub, 256, 92);
  });
}

export function faceTex(skin: string): THREE.Texture {
  return tex(96, 96, 'face-' + skin, function (g) {
    g.fillStyle = skin;
    g.fillRect(0, 0, 96, 96);
    g.fillStyle = '#20160f';
    g.beginPath();
    g.arc(33, 42, 5.5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(63, 42, 5.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#20160f';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(48, 54, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(26, 30);
    g.lineTo(40, 27);
    g.stroke();
    g.beginPath();
    g.moveTo(70, 30);
    g.lineTo(56, 27);
    g.stroke();
  });
}

export function tagTex(name: string): THREE.Texture {
  return tex(256, 72, 'tag-' + name, function (g) {
    g.clearRect(0, 0, 256, 72);
    g.fillStyle = 'rgba(30,20,12,.84)';
    g.beginPath();
    g.roundRect(2, 6, 252, 60, 16);
    g.fill();
    g.strokeStyle = 'rgba(226,168,90,.75)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#ffeccb';
    g.font = 'bold 26px Georgia,serif';
    g.textAlign = 'center';
    g.fillText(name, 128, 46);
  });
}

export function bubbleTex(sym: string, tone: string): THREE.Texture {
  return tex(128, 128, 'bub-' + sym + tone, function (g) {
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = tone;
    g.beginPath();
    g.roundRect(10, 8, 108, 84, 22);
    g.fill();
    g.beginPath();
    g.moveTo(52, 90);
    g.lineTo(76, 90);
    g.lineTo(62, 116);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff6e4';
    g.font = 'bold 62px Georgia,serif';
    g.textAlign = 'center';
    g.fillText(sym, 64, 72);
  });
}

export const fanTex = tex(256, 256, 'fan', function (g) {
  g.clearRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 248;
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI / 2 + (i - 7) * 0.135;
    const len = 92 + Math.sin(i * 1.7) * 16 + (i === 7 ? 26 : 0);
    const x = cx + Math.cos(a) * len;
    const y = cy + Math.sin(a) * len;
    g.strokeStyle = '#1d6338';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(x, y);
    g.stroke();
    g.fillStyle = '#c8a02a';
    g.beginPath();
    g.arc(x, y, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1b4f8a';
    g.beginPath();
    g.arc(x, y, 5, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#b8332c';
  g.beginPath();
  g.arc(cx, cy - 8, 26, Math.PI, 0);
  g.fill();
  g.fillStyle = '#f2e6d0';
  g.beginPath();
  g.arc(cx, cy - 8, 18, Math.PI, 0);
  g.fill();
});

const maskTex = tex(256, 320, 'mask', function (g) {
  g.fillStyle = '#221c17';
  g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#1d6338';
  g.beginPath();
  g.arc(128, 186, 118, Math.PI, 0);
  g.fill();
  g.fillStyle = '#c8a02a';
  for (let i = 1; i < 17; i++) {
    const a = Math.PI + (i / 17) * Math.PI;
    g.beginPath();
    g.arc(128 + Math.cos(a) * 104, 186 + Math.sin(a) * 104, 7, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#b8332c';
  g.beginPath();
  g.ellipse(128, 202, 60, 72, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f2e6d0';
  g.beginPath();
  g.ellipse(128, 214, 42, 52, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1a1a1a';
  g.beginPath();
  g.ellipse(105, 186, 11, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(151, 186, 11, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fffcf5';
  for (let t = 0; t < 6; t++) g.fillRect(99 + t * 10, 253, 7, 13);
});

function std(o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial(o);
}

export const M = {
  woodD: std({ color: 0x3d2a18, roughness: 0.9 }),
  woodL: std({ color: 0x8f6435, roughness: 0.8 }),
  bamboo: std({ color: 0xb59a63, roughness: 0.9 }),
  seng: std({ map: sengTex, roughness: 0.55, metalness: 0.45 }),
  gedek: std({ map: gedekTex, roughness: 0.95 }),
  tile: std({ color: 0x8f8578, roughness: 0.85 }),
  concrete: std({ color: 0x9a9186, roughness: 0.9 }),
  wall: std({ color: 0xe6dcc4, roughness: 0.9 }),
  dome: std({ color: 0x3f7a5e, roughness: 0.7, metalness: 0.15 }),
  metal: std({ color: 0x9aa0a6, metalness: 0.85, roughness: 0.3 }),
  dark: std({ color: 0x1e1a16, roughness: 0.85 }),
  glass: std({ color: 0xdfeff0, transparent: true, opacity: 0.45, roughness: 0.15, metalness: 0.25 }),
  leaf: std({ color: 0x2b6b3f, roughness: 0.9 }),
  gold: std({ color: 0xc8a02a, metalness: 0.6, roughness: 0.35 }),
  red: std({ color: 0xb8332c, roughness: 0.8 }),
  plasticR: std({ color: 0xb23a32, roughness: 0.6 }),
  plasticB: std({ color: 0x2f5f9e, roughness: 0.6 }),
  plasticW: std({ color: 0xe4e0d6, roughness: 0.6 }),
  ember: std({ color: 0x6a2418, emissive: 0xc0491e, emissiveIntensity: 1.4, roughness: 0.9 }),
  road: std({ color: 0x33322f, roughness: 0.95 }),
  dash: std({ color: 0xd9d2bd, roughness: 0.9 }),
  curb: std({ color: 0x8d8478, roughness: 0.95 }),
  dirt: std({ color: 0x4a3d2b, roughness: 1 })
};

export const bulbMat = std({
  color: 0xfff0c0, emissive: 0xffcf88, emissiveIntensity: 2, roughness: 0.4
});
registerBulb(bulbMat);

export function box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export function cyl(rt: number, rb: number, h: number, seg: number, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

function pohon(x: number, z: number, s: number): THREE.Group {
  const g = new THREE.Group();
  g.add(cyl(0.15, 0.24, 2.4, 7, M.woodD, 0, 1.2, 0));
  const leafA = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 7), M.leaf);
  leafA.position.set(0, 3.1, 0);
  leafA.castShadow = true;
  const leafB = new THREE.Mesh(new THREE.SphereGeometry(1.1, 9, 6), M.leaf);
  leafB.position.set(0.9, 2.7, 0.4);
  leafB.castShadow = true;
  const leafC = new THREE.Mesh(new THREE.SphereGeometry(1.05, 9, 6), M.leaf);
  leafC.position.set(-0.85, 2.9, -0.4);
  leafC.castShadow = true;
  g.add(leafA, leafB, leafC);
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  return g;
}

function lampuJalan(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.add(cyl(0.09, 0.14, 4.4, 8, M.metal, 0, 2.2, 0));
  g.add(box(0.9, 0.09, 0.09, M.metal, 0.45, 4.3, 0));
  g.add(box(0.5, 0.16, 0.3, M.metal, 0.88, 4.2, 0));
  g.add(box(0.42, 0.06, 0.24, bulbMat, 0.88, 4.1, 0));
  const light = new THREE.PointLight(0xffc27a, 0, 18);
  light.position.set(0.88, 3.9, 0);
  g.add(light);
  registerLamp(light);
  g.position.set(x, 0, z);
  return g;
}

export function buildGround(): THREE.Group {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 62), M.dirt);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);
  g.add(box(130, 0.06, 7, M.road, 0, 0.03, 5.5));
  for (let x = -54; x < 56; x += 6) g.add(box(2.6, 0.02, 0.16, M.dash, x, 0.07, 5.5));
  g.add(box(130, 0.14, 1.4, M.curb, 0, 0.07, 1.6));
  const trees = [[-24, -11], [-8, -12], [8, -11.5], [22, -12], [-32, 2], [36, 2]];
  for (let i = 0; i < trees.length; i++) {
    g.add(pohon(trees[i][0], trees[i][1], 1 + Math.random() * 0.25));
  }
  const lampsAt = [[-26, 0.6], [-7, 0.6], [12, 0.6], [30, 0.6]];
  for (let i = 0; i < lampsAt.length; i++) {
    g.add(lampuJalan(lampsAt[i][0], lampsAt[i][1]));
  }
  return g;
}

function meja(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(1.2, 0.07, 0.9, M.woodL, 0, 0.72, 0));
  const legs = [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.35], [0.5, 0.35]];
  for (let i = 0; i < legs.length; i++) {
    g.add(box(0.07, 0.72, 0.07, M.woodD, legs[i][0], 0.36, legs[i][1]));
  }
  g.position.set(x, 0, z);
  return g;
}

function kursi(x: number, z: number, rot: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.46, 0.06, 0.44, m, 0, 0.42, 0));
  g.add(box(0.46, 0.5, 0.05, m, 0, 0.68, -0.2));
  const legs = [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]];
  for (let i = 0; i < legs.length; i++) {
    g.add(box(0.05, 0.42, 0.05, m, legs[i][0], 0.21, legs[i][1]));
  }
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  return g;
}

export function buildWarung(cfg: WarungConfig, cx: number, cz: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  g.add(box(9.6, 0.08, 6.2, M.tile, 0, 0.04, 0));

  const posts = [[-4.2, -2.4], [4.2, -2.4], [-4.2, 2.3], [4.2, 2.3]];
  for (let i = 0; i < posts.length; i++) {
    g.add(box(0.2, 3.1, 0.2, M.woodD, posts[i][0], 1.55, posts[i][1]));
  }
  g.add(box(8.5, 2.7, 0.12, M.gedek, 0, 1.45, -2.35));
  g.add(box(0.12, 2.7, 2, M.gedek, -4.2, 1.45, -1.3));
  g.add(box(0.12, 2.7, 2, M.gedek, 4.2, 1.45, -1.3));

  const roofF = box(9.8, 0.1, 3.4, M.seng, 0, 3.4, -1.55);
  roofF.rotation.x = -0.16;
  const roofB = box(9.8, 0.1, 3.4, M.seng, 0, 3.4, 1.55);
  roofB.rotation.x = 0.16;
  g.add(roofF, roofB);
  g.add(box(9.9, 0.18, 0.22, M.woodD, 0, 3.66, 0));
  g.add(box(9.6, 0.1, 0.1, M.bamboo, 0, 3.08, 2.42));

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1),
    new THREE.MeshBasicMaterial({ map: signTex(cfg.plate, cfg.subtitle, '#2a1c11', '#f0d9a8') })
  );
  sign.position.set(0, 2.55, 2.46);
  g.add(sign);

  g.add(box(6.4, 0.88, 0.7, M.woodD, 0, 0.44, 1.85));
  g.add(box(6.7, 0.08, 0.86, M.woodL, 0, 0.92, 1.85));

  for (let b = 0; b < 9; b++) {
    g.add(box(0.1, 0.14, 0.1, bulbMat, -3.6 + b * 0.9, 2.94, 2.4));
    g.add(box(0.02, 0.16, 0.02, M.dark, -3.6 + b * 0.9, 3.06, 2.4));
  }

  g.add(cyl(0.18, 0.18, 0.36, 10, M.glass, -2.4, 1.14, 1.85));
  g.add(cyl(0.13, 0.14, 0.44, 10, M.plasticR, -1.5, 1.18, 1.85));
  for (let i = 0; i < 4; i++) g.add(cyl(0.055, 0.045, 0.13, 8, M.glass, -0.6 + i * 0.22, 1.02, 1.85));

  if (cfg.variant === 'kopi') {
    g.add(cyl(0.16, 0.2, 0.24, 10, M.metal, 0.9, 1.04, 1.85));
    g.add(cyl(0.16, 0.2, 0.24, 10, M.metal, 1.4, 1.04, 1.85));
    for (let s = 0; s < 6; s++) {
      g.add(box(0.14, 0.26, 0.02, M.plasticW, 1.9 + s * 0.22, 2.0, 2.1));
      g.add(box(0.35, 0.02, 0.02, M.woodD, 1.75 + s * 0.11, 2.18, 2.1));
    }
    g.add(meja(-2.6, 0.2), meja(2.4, 0.2));
    g.add(kursi(-2.6, 1.1, Math.PI, M.plasticR), kursi(-2.6, -0.7, 0, M.plasticB));
    g.add(kursi(2.4, 1.1, Math.PI, M.plasticB), kursi(2.4, -0.7, 0, M.plasticR));
  } else if (cfg.variant === 'angkringan') {
    const tikar = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 2.3),
      std({ map: batikTex('#5d3f2a', '#d8c39a', 'tikar'), roughness: 0.95 })
    );
    tikar.rotation.x = -Math.PI / 2;
    tikar.position.set(0, 0.19, -0.9);
    g.add(box(5.8, 0.14, 2.6, M.woodL, 0, 0.1, -0.9));
    g.add(tikar);
    g.add(meja(-1.6, -0.9), meja(1.6, -0.9));
    g.add(cyl(0.3, 0.34, 0.34, 10, M.tile, -3.2, 0.17, -0.6));
    g.add(cyl(0.26, 0.26, 0.04, 10, M.ember, -3.2, 0.36, -0.6));
    const teplok = [[-3.6, -0.6], [3.6, -0.6], [0, -0.9]];
    for (let i = 0; i < teplok.length; i++) {
      g.add(cyl(0.1, 0.13, 0.16, 8, M.glass, teplok[i][0], 2.4, teplok[i][1]));
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 8, 6),
        std({ color: 0xffcf6a, emissive: 0xffa53a, emissiveIntensity: 3 })
      );
      flame.position.set(teplok[i][0], 2.5, teplok[i][1]);
      g.add(flame);
    }
  } else {
    const mask = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.2),
      new THREE.MeshBasicMaterial({ map: maskTex })
    );
    mask.position.set(0, 1.95, -2.27);
    g.add(mask);
    g.add(box(2.8, 0.1, 0.1, M.gold, 0, 3.6, -2.3));

    g.add(box(0.16, 2, 0.16, M.woodD, -3.1, 1, -1.5));
    g.add(box(0.16, 2, 0.16, M.woodD, -1.7, 1, -1.5));
    g.add(box(1.7, 0.16, 0.16, M.woodD, -2.4, 2, -1.5));
    const gong = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 20), M.gold);
    gong.position.set(-2.4, 1.3, -1.5);
    g.add(gong);
    g.add(cyl(0.36, 0.36, 0.03, 16, M.gold, -2.4, 1.3, -1.5));

    const grill = new THREE.Group();
    grill.add(box(1.9, 0.6, 0.7, M.dark, 0, 0.3, 0));
    grill.add(box(1.8, 0.05, 0.6, M.ember, 0, 0.62, 0));
    for (let s = 0; s < 8; s++) grill.add(box(0.06, 0.03, 0.6, M.woodL, -0.7 + s * 0.2, 0.68, 0));
    grill.position.set(3.2, 0, 1.3);
    g.add(grill);
    g.add(box(8.5, 0.4, 0.06, M.red, 0, 2.85, -2.28));
  }

  const dirt = new THREE.Mesh(new THREE.CircleGeometry(5.4, 24), M.dirt);
  dirt.rotation.x = -Math.PI / 2;
  dirt.position.set(0, 0.02, 3.2);
  g.add(dirt);
  return g;
}

export function buildMushola(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(LAYOUT.musholaX, 0, LAYOUT.musholaZ);
  g.add(box(9.6, 0.08, 7.8, M.concrete, 0, 0.04, 0));
  g.add(box(8.4, 3.2, 0.2, M.wall, 0, 1.9, -3.6));
  g.add(box(0.2, 3.2, 7, M.wall, 4.1, 1.9, 0));
  g.add(box(0.2, 3.2, 7, M.wall, -4.1, 1.9, 0));

  const cols = [-2.8, 0, 2.8];
  for (let i = 0; i < cols.length; i++) g.add(box(0.36, 3, 0.36, M.wall, cols[i], 1.6, 3.5));
  g.add(box(9.2, 0.4, 0.34, M.wall, 0, 3.3, 3.5));

  g.add(box(9.4, 0.28, 8.2, M.wall, 0, 3.5, 0));
  g.add(cyl(2, 2.2, 0.5, 20, M.wall, 0, 3.85, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.dome);
  dome.position.y = 4.1;
  g.add(dome);
  g.add(cyl(0.1, 0.1, 0.5, 6, M.gold, 0, 6.2, 0));

  g.add(cyl(0.44, 0.54, 6, 12, M.wall, 5.6, 3.1, -3.5));
  g.add(cyl(0.68, 0.68, 0.18, 12, M.wall, 5.6, 6.1, -3.5));
  const minDome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), M.dome);
  minDome.position.set(5.6, 6.2, -3.5);
  g.add(minDome);

  const karpet = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 6.4),
    std({ map: batikTex('#1f5c46', '#d8c39a', 'karpet'), roughness: 0.96 })
  );
  karpet.rotation.x = -Math.PI / 2;
  karpet.position.set(0, 0.1, 0);
  g.add(karpet);
  for (let r = 0; r < 3; r++) g.add(box(0.05, 0.02, 5.8, M.gold, -1.2 + r * 1.5, 0.12, 0.1));

  g.add(box(0.14, 2.4, 1.9, M.dome, -4, 1.3, -0.2));
  g.add(box(1.2, 0.4, 1.2, M.woodD, -2.4, 0.2, 2.2));
  g.add(box(1, 0.4, 1, M.woodD, -2.4, 0.6, 2.2));

  const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat);
  lampBall.position.set(0, 2.75, 0);
  g.add(cyl(0.02, 0.02, 0.6, 4, M.dark, 0, 3.1, 0));
  g.add(lampBall);
  const pl = new THREE.PointLight(0xffd9a0, 0.9, 14);
  pl.position.set(0, 2.6, 0);
  g.add(pl);

  const wudhu = new THREE.Group();
  wudhu.add(box(3, 0.5, 1.5, M.tile, 0, 0.25, 0));
  wudhu.add(box(2.8, 0.1, 1.3, std({ color: 0x4a7f8a, roughness: 0.4, metalness: 0.3 }), 0, 0.52, 0));
  for (let k = 0; k < 3; k++) {
    wudhu.add(cyl(0.03, 0.03, 0.4, 6, M.metal, -0.8 + k * 0.8, 0.75, -0.55));
    wudhu.add(box(0.12, 0.03, 0.12, M.metal, -0.8 + k * 0.8, 0.95, -0.6));
  }
  wudhu.position.set(-6.6, 0, 2.4);
  g.add(wudhu);

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.7),
    new THREE.MeshBasicMaterial({ map: signTex('AL-IKHLAS', 'mushola warga', '#1f5c46', '#f0d9a8') })
  );
  plate.position.set(3.2, 2.9, 3.62);
  g.add(plate);

  g.add(pohon(7.4, 2.4, 0.9));
  return g;
}

export function buildWorld(): THREE.Group {
  const g = new THREE.Group();
  g.add(buildGround());
  for (let i = 0; i < WARUNGS.length; i++) {
    g.add(buildWarung(WARUNGS[i], LAYOUT.warungX[i], LAYOUT.warungZ));
  }
  g.add(buildMushola());
  return g;
}
