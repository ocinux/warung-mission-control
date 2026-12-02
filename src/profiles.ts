import type { AgentProfile, MemoryEntry, ProfileFile, ProfileSource } from './types';

export interface RosterResult {
  profiles: AgentProfile[];
  source: ProfileSource;
  error?: string;
}

function isStr(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

function numOf(o: Record<string, unknown>, k: string, d: number): number {
  const v = o[k];
  return isNum(v) ? v : d;
}

export function parseProfile(raw: unknown): AgentProfile | null {
  const p = obj(raw);
  const av = obj(p.avatar);
  if (!isStr(p.id) || !isStr(p.name) || !isStr(p.role) || !isStr(p.warungId)) return null;
  if (!isStr(av.skin) || !isStr(av.attire)) return null;
  if (!isNum(av.shirt) || !isNum(av.pants) || !isNum(av.accent)) return null;

  const files: ProfileFile[] = [];
  if (Array.isArray(p.files)) {
    for (const f of p.files) {
      const o = obj(f);
      if (!isStr(o.path)) continue;
      files.push({
        path: o.path,
        size: numOf(o, 'size', 0),
        kind: isStr(o.kind) ? o.kind : 'source'
      });
    }
  }

  const memory: MemoryEntry[] = [];
  if (Array.isArray(p.memory)) {
    for (const m of p.memory) {
      const o = obj(m);
      if (!isStr(o.title) || !isStr(o.body)) continue;
      memory.push({
        title: o.title,
        body: o.body,
        confidence: numOf(o, 'confidence', 80),
        age: isStr(o.age) ? o.age : '-'
      });
    }
  }

  const menu: string[] = [];
  if (Array.isArray(p.menu)) {
    for (const m of p.menu) if (isStr(m)) menu.push(m);
  }

  const story: string[] = [];
  if (Array.isArray(p.story)) {
    for (const s of p.story) if (isStr(s)) story.push(s);
  }

  const st = obj(p.stats);

  return {
    id: p.id,
    name: p.name,
    role: p.role,
    origin: isStr(p.origin) ? p.origin : 'Jawa Timur',
    warungId: p.warungId,
    duty: isStr(p.duty) ? p.duty : '-',
    avatar: {
      skin: av.skin,
      shirt: av.shirt,
      pants: av.pants,
      accent: av.accent,
      attire: av.attire as AgentProfile['avatar']['attire']
    },
    menu: menu,
    story: story,
    files: files,
    memory: memory,
    stats: {
      tokens: numOf(st, 'tokens', 0),
      context: numOf(st, 'context', 0),
      latencyMs: numOf(st, 'latencyMs', 0),
      tasksDone: numOf(st, 'tasksDone', 0)
    }
  };
}

export async function loadRoster(fallback: AgentProfile[]): Promise<RosterResult> {
  try {
    const url = import.meta.env.BASE_URL + 'agents/openbot.json';
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = obj(await res.json());
    const list = Array.isArray(data.profiles) ? data.profiles : [];
    const profiles: AgentProfile[] = [];
    for (const raw of list) {
      const p = parseProfile(raw);
      if (p) profiles.push(p);
    }
    if (profiles.length === 0) throw new Error('tidak ada profil valid');
    return { profiles: profiles, source: 'json' };
  } catch (err) {
    return {
      profiles: fallback,
      source: 'fallback',
      error: err instanceof Error ? err.message : 'gagal membaca roster'
    };
  }
}
