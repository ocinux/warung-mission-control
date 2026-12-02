import type { AgentProfile, PrayerTime, WarungConfig } from './types';

export const LAYOUT = {
  warungX: [-15, 0, 15],
  warungZ: -6,
  musholaX: 27,
  musholaZ: -5
};

export const WARUNGS: WarungConfig[] = [
  {
    id: 'kopi-tubruk',
    name: 'Warung Kopi Tubruk',
    subtitle: 'Surabaya - sejak 1998',
    plate: 'KOPI TUBRUK',
    accent: '#c98a3a',
    variant: 'kopi',
    owner: 'Mas Bagas'
  },
  {
    id: 'angkringan',
    name: 'Angkringan Mbah Jo',
    subtitle: 'Jogja - lesehan dan teplok',
    plate: 'ANGKRINGAN',
    accent: '#b08a54',
    variant: 'angkringan',
    owner: 'Bu Yati'
  },
  {
    id: 'sate-reyog',
    name: 'Warung Sate Reyog',
    subtitle: 'Ponorogo - sate dan gamelan',
    plate: 'SATE REYOG',
    accent: '#b8332c',
    variant: 'sate',
    owner: 'Cak To'
  }
];

export const PRAYERS: PrayerTime[] = [
  { key: 'subuh', label: 'Subuh', hour: 4.45 },
  { key: 'dzuhur', label: 'Dzuhur', hour: 11.7 },
  { key: 'ashar', label: 'Ashar', hour: 15.05 },
  { key: 'maghrib', label: 'Maghrib', hour: 17.8 },
  { key: 'isya', label: 'Isya', hour: 19.0 }
];

export const PRAYER_WINDOW = 0.8;

export function shafSlot(i: number): { x: number; z: number } {
  const perRow = 4;
  return {
    x: LAYOUT.musholaX - 3.1 + Math.floor(i / perRow) * 1.5,
    z: LAYOUT.musholaZ - 2.5 + (i % perRow) * 1.65
  };
}

function mk(
  id: string,
  name: string,
  role: string,
  origin: string,
  warungId: string,
  duty: string,
  attire: AgentProfile['avatar']['attire'],
  skin: string,
  shirt: number,
  pants: number,
  accent: number,
  menu: string[]
): AgentProfile {
  return {
    id: id,
    name: name,
    role: role,
    origin: origin,
    warungId: warungId,
    duty: duty,
    avatar: { attire: attire, skin: skin, shirt: shirt, pants: pants, accent: accent },
    menu: menu,
    story: [],
    files: [],
    memory: [],
    stats: { tokens: 0, context: 0, latencyMs: 0, tasksDone: 0 }
  };
}

export const FALLBACK_ROSTER: AgentProfile[] = [
  mk('cak-to', 'Cak To', 'Warok Reog', 'Ponorogo', 'sate-reyog',
    'Menabuh gamelan dan menjaga panggangan sate', 'reog', '#c98d5f',
    0x1b1716, 0x141210, 0xb8332c, ['Sate ayam 15K', 'Gule 12K']),
  mk('mbak-sri', 'Mbak Sri', 'Penari Remo', 'Surabaya', 'kopi-tubruk',
    'Melayani kopi tubruk dan roti bakar', 'remo', '#e0b088',
    0x8f2a24, 0x2c1d16, 0xd8a94a, ['Kopi tubruk 5K', 'Roti bakar 10K']),
  mk('bu-yati', 'Bu Yati', 'Penari Gandrung', 'Banyuwangi', 'angkringan',
    'Menjaga angkringan dan tikar lesehan', 'gandrung', '#f0c9a0',
    0xd8a94a, 0x33241a, 0xb8332c, ['Cekak 2K', 'Teh jahe 4K'])
];
