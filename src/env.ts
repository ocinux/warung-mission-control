import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

interface SkyKey {
  h: number;
  sky: number;
  fog: number;
  sun: number;
  sunColor: number;
  amb: number;
  lamp: number;
}

const KEYS: SkyKey[] = [
  { h: 0, sky: 0x0a1020, fog: 0x0a1020, sun: 0.05, sunColor: 0x3f5273, amb: 0.25, lamp: 1 },
  { h: 4.4, sky: 0x1b2438, fog: 0x1b2438, sun: 0.1, sunColor: 0x506a90, amb: 0.3, lamp: 1 },
  { h: 5.7, sky: 0x8a6a68, fog: 0x8a6a68, sun: 0.5, sunColor: 0xffb27a, amb: 0.55, lamp: 0.5 },
  { h: 6.8, sky: 0xf0b382, fog: 0xe8bf9a, sun: 1.1, sunColor: 0xffd0a0, amb: 0.72, lamp: 0.1 },
  { h: 9, sky: 0x8fc7e8, fog: 0xbcd8e6, sun: 1.6, sunColor: 0xfff2d8, amb: 0.85, lamp: 0 },
  { h: 12, sky: 0x6fb4dd, fog: 0xb6d6e8, sun: 1.95, sunColor: 0xffffff, amb: 0.95, lamp: 0 },
  { h: 15.5, sky: 0x7ab7dd, fog: 0xc2dbe6, sun: 1.75, sunColor: 0xfff0d0, amb: 0.9, lamp: 0 },
  { h: 17.5, sky: 0xd98a5a, fog: 0xdba578, sun: 1.0, sunColor: 0xffb070, amb: 0.68, lamp: 0.4 },
  { h: 18.6, sky: 0x6a4a5e, fog: 0x5c4356, sun: 0.3, sunColor: 0xd07a5a, amb: 0.45, lamp: 0.95 },
  { h: 20, sky: 0x101828, fog: 0x101828, sun: 0.06, sunColor: 0x415a80, amb: 0.3, lamp: 1 },
  { h: 24, sky: 0x0a1020, fog: 0x0a1020, sun: 0.05, sunColor: 0x3f5273, amb: 0.25, lamp: 1 }
];

const bulbs: THREE.MeshStandardMaterial[] = [];
const lamps: THREE.PointLight[] = [];

export function registerBulb(m: THREE.MeshStandardMaterial): void {
  bulbs.push(m);
}

export function registerLamp(l: THREE.PointLight): void {
  lamps.push(l);
}

export interface Env {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  applyHour: (hour: number) => void;
}

export function createEnv(app: HTMLElement): Env {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1020);
  scene.fog = new THREE.Fog(0x0a1020, 62, 165);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 420);
  camera.position.set(20, 15, 33);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(3, 2, -1);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 7;
  controls.maxDistance = 95;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotateSpeed = 0.6;
  controls.update();

  const hemi = new THREE.HemisphereLight(0xa8c6e8, 0x2a2018, 0.7);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff2d8, 1.8);
  sun.position.set(30, 40, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -48;
  sc.right = 48;
  sc.top = 36;
  sc.bottom = -36;
  sc.near = 1;
  sc.far = 180;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const starGeo = new THREE.BufferGeometry();
  const arr = new Float32Array(900);
  for (let i = 0; i < 300; i++) {
    arr[i * 3] = (Math.random() - 0.5) * 240;
    arr[i * 3 + 1] = 40 + Math.random() * 45;
    arr[i * 3 + 2] = (Math.random() - 0.5) * 240;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xdfe8ff, size: 0.5, transparent: true, opacity: 0, depthWrite: false
  });
  scene.add(new THREE.Points(starGeo, starMat));

  const ca = new THREE.Color();
  const cb = new THREE.Color();
  const out = new THREE.Color();

  function mix(a: number, b: number, t: number): THREE.Color {
    ca.setHex(a);
    cb.setHex(b);
    return out.copy(ca).lerp(cb, t);
  }

  function applyHour(hour: number): void {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].h < hour) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const span = b.h - a.h;
    const t = Math.max(0, Math.min(1, span === 0 ? 0 : (hour - a.h) / span));

    const bg = scene.background as THREE.Color;
    bg.copy(mix(a.sky, b.sky, t).clone());

    const fog = scene.fog as THREE.Fog;
    fog.color.copy(mix(a.fog, b.fog, t));

    sun.intensity = a.sun + (b.sun - a.sun) * t;
    sun.color.copy(mix(a.sunColor, b.sunColor, t));
    hemi.intensity = a.amb + (b.amb - a.amb) * t;

    const lampLevel = a.lamp + (b.lamp - a.lamp) * t;
    for (let k = 0; k < lamps.length; k++) lamps[k].intensity = lampLevel * 2.2;
    for (let k = 0; k < bulbs.length; k++) bulbs[k].emissiveIntensity = 1.1 + lampLevel * 1.6;
    starMat.opacity = Math.max(0, 1 - lampLevel * 1.4) * 0.85;

    const phase = ((hour - 6) / 12) * Math.PI;
    sun.position.set(Math.cos(phase) * 60, Math.max(4, Math.sin(phase) * 70), 26);
  }

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { renderer: renderer, scene: scene, camera: camera, controls: controls, applyHour: applyHour };
}
