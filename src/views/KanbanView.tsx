import { useEffect, useMemo, useRef, useState } from 'react';
import { loadTasks, saveTasks } from '../lib/storage';
import type { KanbanColumn, KanbanTask } from '../types';

export const COLUMNS: { id: KanbanColumn; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

export function moveTaskColumn(
  tasks: KanbanTask[],
  taskId: string,
  targetColumn: KanbanColumn
): KanbanTask[] {
  return tasks.map((t) =>
    t.id === taskId ? { ...t, column: targetColumn } : t
  );
}

export function deleteTaskById(tasks: KanbanTask[], taskId: string): KanbanTask[] {
  return tasks.filter((t) => t.id !== taskId);
}

interface KanbanViewProps {
  onDataChanged: () => void;
}

export function KanbanView({ onDataChanged }: KanbanViewProps) {
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [focusedColIdx, setFocusedColIdx] = useState(0);
  const [focusedTaskIdx, setFocusedTaskIdx] = useState(0);
  const [creatingInCol, setCreatingInCol] = useState<KanbanColumn | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadTasks().then(setTasks);
  }, []);

  useEffect(() => {
    if (creatingInCol || editingId) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [creatingInCol, editingId]);

  const persist = async (next: KanbanTask[]) => {
    setTasks(next);
    await saveTasks(next);
    onDataChanged();
  };

  const colTasks = useMemo(
    () =>
      COLUMNS.map((col) =>
        tasks.filter((t) => t.column === col.id).sort((a, b) => a.order - b.order)
      ),
    [tasks]
  );

  const focusedTask = colTasks[focusedColIdx]?.[focusedTaskIdx] ?? null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey) {
        return;
      }

      const currentList = colTasks[focusedColIdx] ?? [];

      if (e.key === 'n') {
        e.preventDefault();
        setDraftTitle('');
        setCreatingInCol(COLUMNS[focusedColIdx].id);
        return;
      }

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        if (!focusedTask) return;
        e.preventDefault();
        const targetIdx = Number(e.key) - 1;
        const next = moveTaskColumn(tasks, focusedTask.id, COLUMNS[targetIdx].id);
        void persist(next);
        setFocusedColIdx(targetIdx);
        return;
      }

      if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        if (!focusedTask) return;
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const targetIdx = Math.max(0, Math.min(2, focusedColIdx + dir));
        if (targetIdx !== focusedColIdx) {
          const next = moveTaskColumn(tasks, focusedTask.id, COLUMNS[targetIdx].id);
          void persist(next);
          setFocusedColIdx(targetIdx);
          setFocusedTaskIdx(0);
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'h') {
        e.preventDefault();
        setFocusedColIdx((c) => Math.max(0, c - 1));
        setFocusedTaskIdx(0);
      } else if (e.key === 'ArrowRight' || e.key === 'l') {
        e.preventDefault();
        setFocusedColIdx((c) => Math.min(2, c + 1));
        setFocusedTaskIdx(0);
      } else if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        if (currentList.length) {
          setFocusedTaskIdx((i) => Math.min(currentList.length - 1, i + 1));
        }
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        setFocusedTaskIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && focusedTask) {
        e.preventDefault();
        setDraftTitle(focusedTask.title);
        setEditingId(focusedTask.id);
      } else if ((e.key === 'x' || e.key === 'Backspace') && focusedTask) {
        e.preventDefault();
        const next = deleteTaskById(tasks, focusedTask.id);
        void persist(next);
        setFocusedTaskIdx((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [colTasks, focusedColIdx, focusedTask, tasks]);

  const commitCreate = () => {
    if (!creatingInCol) return;
    const title = draftTitle.trim();
    if (title) {
      const next: KanbanTask = {
        id: crypto.randomUUID(),
        title,
        column: creatingInCol,
        createdAt: Date.now(),
        order: Date.now(),
      };
      void persist([...tasks, next]);
    }
    setCreatingInCol(null);
    setDraftTitle('');
  };

  const commitEdit = () => {
    if (!editingId) return;
    const title = draftTitle.trim();
    if (title) {
      const next = tasks.map((t) =>
        t.id === editingId ? { ...t, title } : t
      );
      void persist(next);
    }
    setEditingId(null);
    setDraftTitle('');
  };

  return (
    <div className="kanban-wrap">
      <div className="kanban-grid">
        {COLUMNS.map((col, colIdx) => {
          const list = colTasks[colIdx];
          return (
            <div
              key={col.id}
              className={`kanban-col ${focusedColIdx === colIdx ? 'focused-col' : ''}`}
              onClick={() => setFocusedColIdx(colIdx)}
            >
              <div className="kanban-col-header">
                <span>
                  {col.label} <span className="mono">({list.length})</span>
                </span>
                <button
                  type="button"
                  className="geist-btn"
                  style={{ padding: '2px 7px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFocusedColIdx(colIdx);
                    setDraftTitle('');
                    setCreatingInCol(col.id);
                  }}
                >
                  +
                </button>
              </div>

              <div className="kanban-list">
                {creatingInCol === col.id && (
                  <input
                    ref={inputRef}
                    className="kanban-input"
                    placeholder="Task title (Enter to save, Esc to cancel)"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitCreate();
                      if (e.key === 'Escape') setCreatingInCol(null);
                    }}
                    onBlur={commitCreate}
                  />
                )}

                {list.map((task, taskIdx) => {
                  const isFocused =
                    focusedColIdx === colIdx && focusedTaskIdx === taskIdx;
                  if (editingId === task.id) {
                    return (
                      <input
                        key={task.id}
                        ref={inputRef}
                        className="kanban-input"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        onBlur={commitEdit}
                      />
                    );
                  }
                  return (
                    <div
                      key={task.id}
                      className={`kanban-card ${isFocused ? 'focused' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedColIdx(colIdx);
                        setFocusedTaskIdx(taskIdx);
                      }}
                      onDoubleClick={() => {
                        setDraftTitle(task.title);
                        setEditingId(task.id);
                      }}
                    >
                      <span>{task.title}</span>
                      <span className="kbd">{colIdx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <footer className="kanban-footer">
        <span>hjkl / ←↓↑→ navigate</span>
        <span>Shift+←/→ or 1/2/3 move</span>
        <span>n new</span>
        <span>Enter edit</span>
        <span>x delete</span>
      </footer>
    </div>
  );
}
