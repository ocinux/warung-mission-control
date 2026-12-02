import type { JobState, McJob, McState } from './types';

export const EMPTY: McState = {
  ok: false,
  project: '-',
  available: false,
  updated: '',
  counts: { antri: 0, masak: 0, tanya: 0, saji: 0, gagal: 0 },
  plan: null,
  jobs: []
};

export const COLUMNS: JobState[] = ['antri', 'masak', 'tanya', 'saji', 'gagal'];

export const STATE_LABEL: Record<JobState, string> = {
  antri: 'Antri',
  masak: 'Dikerjakan',
  tanya: 'Bertanya',
  saji: 'Selesai',
  gagal: 'Gagal'
};

export const STATE_TONE: Record<JobState, string> = {
  antri: '#8a7358',
  masak: '#c98a3a',
  tanya: '#b8332c',
  saji: '#7a9b4a',
  gagal: '#6b4a4a'
};

export const STATE_GLYPH: Record<JobState, string> = {
  antri: '.',
  masak: '~',
  tanya: '?',
  saji: 'v',
  gagal: 'x'
};

export async function fetchMcState(url: string = '/api/mc/state'): Promise<McState> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = (await res.json()) as McState;
    return Object.assign({}, EMPTY, data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'adapter tidak merespon';
    return Object.assign({}, EMPTY, { error: msg });
  }
}

export function jobsOf(state: McState | null, warungId: string): McJob[] {
  if (!state || !state.jobs) return [];
  return state.jobs.filter(function (j) { return j.warungId === warungId; });
}

export function warungStatus(state: McState | null, warungId: string): JobState | null {
  const jobs = jobsOf(state, warungId);
  if (jobs.length === 0) return null;
  const has = function (s: JobState): boolean {
    return jobs.some(function (j) { return j.status === s; });
  };
  if (has('tanya')) return 'tanya';
  if (has('masak')) return 'masak';
  if (has('gagal')) return 'gagal';
  if (has('antri')) return 'antri';
  return 'saji';
}
