import { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import { getTodayDateKey, loadAllNotes, loadNote, saveNote } from '../lib/storage';
import type { DailyNote, ScratchpadMode } from '../types';

interface ScratchpadViewProps {
  mode: ScratchpadMode;
  onChangeMode: (mode: ScratchpadMode) => void;
  onDataChanged: () => void;
}

const renderer = new marked.Renderer();
renderer.html = ({ text }) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function ScratchpadView({
  mode,
  onChangeMode,
  onDataChanged,
}: ScratchpadViewProps) {
  const today = useMemo(() => getTodayDateKey(), []);
  const [selectedDate, setSelectedDate] = useState(today);
  const [content, setContent] = useState('');
  const [archive, setArchive] = useState<DailyNote[]>([]);
  const [search, setSearch] = useState('');
  const [savedAt, setSavedAt] = useState<number>(0);
  const saveTimer = useRef<number | null>(null);

  const refreshArchive = async () => {
    const all = await loadAllNotes();
    if (!all[today]) {
      all[today] = { date: today, content: '', updatedAt: 0 };
    }
    const sorted = Object.values(all).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    setArchive(sorted);
  };

  useEffect(() => {
    void refreshArchive();
  }, []);

  useEffect(() => {
    let active = true;
    void loadNote(selectedDate).then((note) => {
      if (!active) return;
      setContent(note.content);
      setSavedAt(note.updatedAt);
    });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const handleChange = (val: string) => {
    setContent(val);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      const saved = await saveNote(selectedDate, val);
      setSavedAt(saved.updatedAt);
      await refreshArchive();
      onDataChanged();
    }, 180);
  };

  const filteredArchive = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return archive;
    return archive.filter(
      (n) =>
        n.date.includes(q) || n.content.toLowerCase().includes(q)
    );
  }, [archive, search]);

  const renderedHtml = useMemo(() => {
    if (mode === 'raw') return '';
    return marked.parse(content || '_Empty note._', {
      async: false,
      breaks: true,
      renderer,
    }) as string;
  }, [content, mode]);

  return (
    <div className="scratchpad-layout">
      <aside className="archive-drawer" aria-label="Daily Archive">
        <input
          className="archive-search"
          placeholder="Search archive..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="archive-list">
          {filteredArchive.map((item) => (
            <button
              key={item.date}
              type="button"
              className={`archive-item ${item.date === selectedDate ? 'active' : ''}`}
              onClick={() => setSelectedDate(item.date)}
            >
              <span className="archive-date">
                {item.date === today ? `${item.date} (Today)` : item.date}
              </span>
              <span className="archive-snippet">
                {item.content.trim().split('\n')[0] || 'Empty note'}
              </span>
            </button>
          ))}
        </div>
      </aside>

      <section className="scratchpad-main">
        <div className="sub-toolbar">
          <span className="mono">
            {selectedDate}
            {savedAt > 0 &&
              ` · saved ${new Date(savedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}`}
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['raw', 'split', 'preview'] as ScratchpadMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`geist-btn ${mode === m ? 'active' : ''}`}
                onClick={() => onChangeMode(m)}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="editor-split">
          {mode !== 'preview' && (
            <textarea
              className="note-textarea"
              value={content}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={`# ${selectedDate}\n\nBrain-dump your day in Markdown...`}
              spellCheck={false}
            />
          )}
          {mode !== 'raw' && (
            <div
              className={`note-preview ${mode === 'preview' ? 'full' : ''}`}
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />
          )}
        </div>
      </section>
    </div>
  );
}
