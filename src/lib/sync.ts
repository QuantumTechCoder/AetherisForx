import {
  loadAllNotes,
  loadSettings,
  loadTasks,
  saveNote,
  saveSettings,
  saveSyncHandle,
  saveTasks,
} from './storage';
import type { AetherisForxBackup } from '../types';

export function supportsFileSystemAccess(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showSaveFilePicker' in window &&
    'showOpenFilePicker' in window
  );
}

export async function buildBackup(): Promise<AetherisForxBackup> {
  const [notes, tasks, settings] = await Promise.all([
    loadAllNotes(),
    loadTasks(),
    loadSettings(),
  ]);
  return {
    version: 1,
    exportedAt: Date.now(),
    notes,
    tasks,
    settings,
  };
}

export async function restoreBackup(raw: unknown): Promise<AetherisForxBackup> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const data = raw as Partial<AetherisForxBackup>;
  if (data.version !== 1 || !data.notes || !Array.isArray(data.tasks) || !data.settings) {
    throw new Error('Unsupported or corrupted AetherisForx backup.');
  }

  await Promise.all([
    ...Object.values(data.notes).map((n) => saveNote(n.date, n.content)),
    saveTasks(data.tasks),
    saveSettings(data.settings),
  ]);

  return data as AetherisForxBackup;
}

export async function downloadJsonBackup(): Promise<void> {
  const backup = await buildBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `aetherisforx-backup-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function linkSaveFile(): Promise<FileSystemFileHandle | null> {
  if (!supportsFileSystemAccess()) return null;
  const win = window as unknown as {
    showSaveFilePicker: (opts?: unknown) => Promise<FileSystemFileHandle>;
  };
  const handle = await win.showSaveFilePicker({
    suggestedName: 'aetherisforx-sync.json',
    types: [
      {
        description: 'AetherisForx JSON Backup',
        accept: { 'application/json': ['.json'] },
      },
    ],
  });
  await saveSyncHandle(handle);
  await writeBackupToHandle(handle);
  return handle;
}

export async function openAndImportSyncFile(): Promise<{
  backup: AetherisForxBackup;
  handle: FileSystemFileHandle | null;
}> {
  if (supportsFileSystemAccess()) {
    const win = window as unknown as {
      showOpenFilePicker: (opts?: unknown) => Promise<FileSystemFileHandle[]>;
    };
    const [handle] = await win.showOpenFilePicker({
      multiple: false,
      types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
    });
    const file = await handle.getFile();
    const parsed = JSON.parse(await file.text());
    const backup = await restoreBackup(parsed);
    await saveSyncHandle(handle);
    return { backup, handle };
  }

  // Fallback for browsers without File System Access API
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (!file) return reject(new Error('No file selected.'));
        const parsed = JSON.parse(await file.text());
        const backup = await restoreBackup(parsed);
        resolve({ backup, handle: null });
      } catch (err) {
        reject(err);
      }
    };
    input.click();
  });
}

export async function writeBackupToHandle(handle: FileSystemFileHandle): Promise<boolean> {
  try {
    const writable = await handle.createWritable();
    const backup = await buildBackup();
    await writable.write(JSON.stringify(backup, null, 2));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
