export type ViewId = 'scratchpad' | 'kanban' | 'timer';
export type ThemeMode = 'dark' | 'light';
export type ScratchpadMode = 'raw' | 'split' | 'preview';
export type KanbanColumn = 'today' | 'in_progress' | 'done';
export type NoiseType = 'off' | 'brown' | 'pink';

export interface DailyNote {
  date: string; // YYYY-MM-DD
  content: string;
  updatedAt: number;
}

export interface KanbanTask {
  id: string;
  title: string;
  column: KanbanColumn;
  createdAt: number;
  order: number;
}

export interface AppSettings {
  theme: ThemeMode;
  ecoMode: boolean;
  scratchpadMode: ScratchpadMode;
  workMinutes: number;
  breakMinutes: number;
}

export interface AetherisForxBackup {
  version: 1;
  exportedAt: number;
  notes: Record<string, DailyNote>;
  tasks: KanbanTask[];
  settings: AppSettings;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  ecoMode: false,
  scratchpadMode: 'raw',
  workMinutes: 25,
  breakMinutes: 5,
};
