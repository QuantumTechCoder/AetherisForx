import type { ViewId } from '../types';

interface HeaderBarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  onOpenPalette: () => void;
  syncStatus: string;
}

const VIEWS: { id: ViewId; label: string; key: string }[] = [
  { id: 'scratchpad', label: 'Scratchpad', key: '1' },
  { id: 'kanban', label: 'Kanban', key: '2' },
  { id: 'timer', label: 'Deep Work', key: '3' },
];

export function HeaderBar({
  activeView,
  onSelectView,
  onOpenPalette,
  syncStatus,
}: HeaderBarProps) {
  return (
    <header className="header-bar">
      <div className="brand">
        <span className="brand-dot" />
        <span>AETHERISFORX</span>
      </div>

      <nav className="nav-tabs" aria-label="Primary views">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={`nav-tab ${activeView === v.id ? 'active' : ''}`}
            onClick={() => onSelectView(v.id)}
          >
            <span className="kbd">{v.key}</span>
            <span>{v.label}</span>
          </button>
        ))}
      </nav>

      <div className="header-actions">
        <span className="sync-badge">{syncStatus}</span>
        <button type="button" className="cmd-trigger" onClick={onOpenPalette}>
          <span>Command</span>
          <span className="kbd">⌘K</span>
        </button>
      </div>
    </header>
  );
}
