import { describe, expect, it } from 'vitest';
import { generateNoiseSamples } from '../lib/noiseEngine';
import { getTodayDateKey, loadNote, saveNote, saveTasks, loadTasks } from '../lib/storage';
import { buildBackup, restoreBackup } from '../lib/sync';
import { deleteTaskById, moveTaskColumn } from '../views/KanbanView';
import type { KanbanTask } from '../types';

describe('AetherisForx core logic', () => {
  it('formats today date key as YYYY-MM-DD', () => {
    const key = getTodayDateKey(new Date(2026, 11, 6));
    expect(key).toBe('2026-12-06');
  });

  it('saves, loads, exports, and restores notes and tasks', async () => {
    await saveNote('2026-12-06', '# Daily Plan\n- Ship AetherisForx');
    const tasks: KanbanTask[] = [
      { id: '1', title: 'Write tests', column: 'today', createdAt: 1, order: 1 },
    ];
    await saveTasks(tasks);

    const backup = await buildBackup();
    expect(backup.version).toBe(1);
    expect(backup.notes['2026-12-06'].content).toContain('Ship AetherisForx');
    expect(backup.tasks).toHaveLength(1);

    await saveNote('2026-12-06', 'overwritten');
    await restoreBackup(backup);

    const restoredNote = await loadNote('2026-12-06');
    const restoredTasks = await loadTasks();
    expect(restoredNote.content).toContain('Ship AetherisForx');
    expect(restoredTasks[0].title).toBe('Write tests');
  });

  it('moves and deletes Kanban tasks cleanly', () => {
    const initial: KanbanTask[] = [
      { id: 'a', title: 'Task A', column: 'today', createdAt: 1, order: 1 },
      { id: 'b', title: 'Task B', column: 'in_progress', createdAt: 2, order: 2 },
    ];

    const moved = moveTaskColumn(initial, 'a', 'done');
    expect(moved.find((t) => t.id === 'a')?.column).toBe('done');

    const deleted = deleteTaskById(moved, 'b');
    expect(deleted).toHaveLength(1);
    expect(deleted[0].id).toBe('a');
  });

  it('generates bounded finite Brown and Pink noise samples', () => {
    for (const type of ['brown', 'pink'] as const) {
      const samples = generateNoiseSamples(type, 4096);
      expect(samples).toHaveLength(4096);
      for (let i = 0; i < samples.length; i++) {
        expect(Number.isFinite(samples[i])).toBe(true);
        expect(samples[i]).toBeGreaterThanOrEqual(-1);
        expect(samples[i]).toBeLessThanOrEqual(1);
      }
    }
  });
});
