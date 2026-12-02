export type Attire = 'apron' | 'remo' | 'gandrung' | 'madura' | 'reog' | 'santri';
export type WarungVariant = 'kopi' | 'angkringan' | 'sate';
export type ProfileSource = 'json' | 'fallback';
export type JobState = 'antri' | 'masak' | 'tanya' | 'saji' | 'gagal';

export interface AvatarSpec {
  skin: string;
  shirt: number;
  pants: number;
  accent: number;
  attire: Attire;
}

export interface ProfileFile { path: string; size: number; kind: string; }

export interface MemoryEntry {
  title: string;
  body: string;
  confidence: number;
  age: string;
}

export interface AgentStats {
  tokens: number;
  context: number;
  latencyMs: number;
  tasksDone: number;
}

export interface AgentProfile {
  id: string;
  name: string;
  role: string;
  origin: string;
  warungId: string;
  duty: string;
  avatar: AvatarSpec;
  menu: string[];
  story: string[];
  files: ProfileFile[];
  memory: MemoryEntry[];
  stats: AgentStats;
}

export interface WarungConfig {
  id: string;
  name: string;
  subtitle: string;
  plate: string;
  accent: string;
  variant: WarungVariant;
  owner: string;
}

export interface PrayerTime { key: string; label: string; hour: number; }

export interface McJob {
  id: string;
  name: string;
  branch: string;
  status: JobState;
  rawStatus: string | null;
  agent: string | null;
  model: string | null;
  sessionId: string | null;
  worktree: string | null;
  error: string | null;
  prompt: string | null;
  startedAt: number | null;
  finishedAt: number | null;
  durationMs: number | null;
  tokens: number | null;
  warungId: string;
}

export interface McPlanJob {
  id: string;
  name: string;
  dependsOn: string[];
  status: JobState;
}

export interface McPlan {
  id: string;
  name: string;
  mode: string | null;
  jobs: McPlanJob[];
}

export interface McState {
  ok: boolean;
  project: string;
  available: boolean;
  demo?: boolean;
  updated: string;
  counts: Record<JobState, number>;
  plan: McPlan | null;
  jobs: McJob[];
  error?: string;
}
