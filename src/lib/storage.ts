import { createStore, del, get, keys, set, type UseStore } from 'idb-keyval';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type DailyNote,
  type KanbanTask,
} from '../types';

const NOTE_PREFIX = 'note:';
const TASKS_KEY = 'kanban:tasks';
const SETTINGS_KEY = 'settings';
const SYNC_HANDLE_KEY = 'sync:fileHandle';

// In-memory fallback for environments without IndexedDB (e.g. unit tests)
const memoryStore = new Map<string, unknown>();
const hasIDB = typeof indexedDB !== 'undefined';
let idbStore: UseStore | undefined;

function getStore(): UseStore | null {
  if (!hasIDB) return null;
  if (!idbStore) {
    idbStore = createStore('aetherisforx-db', 'aetherisforx-store');
  }
  return idbStore;
}

async function kvGet<T>(key: string): Promise<T | undefined> {
  const store = getStore();
  if (!store) return memoryStore.get(key) as T | undefined;
  return get<T>(key, store);
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  const store = getStore();
  if (!store) {
    memoryStore.set(key, value);
    return;
  }
  await set(key, value, store);
}

async function kvDel(key: string): Promise<void> {
  const store = getStore();
  if (!store) {
    memoryStore.delete(key);
    return;
  }
  await del(key, store);
}

async function kvKeys(): Promise<string[]> {
  const store = getStore();
  if (!store) return Array.from(memoryStore.keys());
  const all = await keys(store);
  return all.map(String);
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function loadNote(date: string): Promise<DailyNote> {
  const existing = await kvGet<DailyNote>(`${NOTE_PREFIX}${date}`);
  return existing ?? { date, content: '', updatedAt: 0 };
}

export async function saveNote(date: string, content: string): Promise<DailyNote> {
  const note: DailyNote = { date, content, updatedAt: Date.now() };
  await kvSet(`${NOTE_PREFIX}${date}`, note);
  return note;
}

export async function loadAllNotes(): Promise<Record<string, DailyNote>> {
  const allKeys = await kvKeys();
  const noteKeys = allKeys.filter((k) => k.startsWith(NOTE_PREFIX));
  const entries = await Promise.all(
    noteKeys.map(async (k) => {
      const note = await kvGet<DailyNote>(k);
      return note ? ([note.date, note] as const) : null;
    })
  );
  const result: Record<string, DailyNote> = {};
  for (const entry of entries) {
    if (entry) result[entry[0]] = entry[1];
  }
  return result;
}

export async function loadTasks(): Promise<KanbanTask[]> {
  const tasks = await kvGet<KanbanTask[]>(TASKS_KEY);
  return tasks ?? [];
}

export async function saveTasks(tasks: KanbanTask[]): Promise<void> {
  await kvSet(TASKS_KEY, tasks);
}

export async function loadSettings(): Promise<AppSettings> {
  const saved = await kvGet<Partial<AppSettings>>(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await kvSet(SETTINGS_KEY, settings);
}

export async function loadSyncHandle(): Promise<FileSystemFileHandle | null> {
  const handle = await kvGet<FileSystemFileHandle>(SYNC_HANDLE_KEY);
  return handle ?? null;
}

export async function saveSyncHandle(handle: FileSystemFileHandle): Promise<void> {
  await kvSet(SYNC_HANDLE_KEY, handle);
}

export async function clearSyncHandle(): Promise<void> {
  await kvDel(SYNC_HANDLE_KEY);
}
