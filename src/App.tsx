import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CommandPalette, type PaletteAction } from './components/CommandPalette';
import { HeaderBar } from './components/HeaderBar';
import {
  clearSyncHandle,
  loadSettings,
  loadSyncHandle,
  saveSettings,
} from './lib/storage';
import {
  downloadJsonBackup,
  linkSaveFile,
  openAndImportSyncFile,
  supportsFileSystemAccess,
  writeBackupToHandle,
} from './lib/sync';
import { DEFAULT_SETTINGS, type AppSettings, type ViewId } from './types';
import { KanbanView } from './views/KanbanView';
import { ScratchpadView } from './views/ScratchpadView';
import { TimerView } from './views/TimerView';

export function App() {
  const [activeView, setActiveView] = useState<ViewId>('scratchpad');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [syncHandle, setSyncHandle] = useState<FileSystemFileHandle | null>(null);
  const [syncStatus, setSyncStatus] = useState('Local');
  const [dataVersion, setDataVersion] = useState(0);
  const syncTimer = useRef<number | null>(null);

  useEffect(() => {
    void loadSettings().then((s) => {
      setSettings(s);
      document.documentElement.setAttribute('data-theme', s.theme);
    });
    void loadSyncHandle().then((h) => {
      if (h) {
        setSyncHandle(h);
        setSyncStatus('Linked');
      }
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      document.documentElement.setAttribute('data-theme', next.theme);
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleDataChanged = useCallback(() => {
    if (!syncHandle) return;
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(async () => {
      const ok = await writeBackupToHandle(syncHandle);
      setSyncStatus(
        ok
          ? `Synced ${new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}`
          : 'Sync Pending'
      );
    }, 800);
  }, [syncHandle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        paletteOpen
      ) {
        return;
      }

      if (e.key === '1') setActiveView('scratchpad');
      if (e.key === '2') setActiveView('kanban');
      if (e.key === '3') setActiveView('timer');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  const actions: PaletteAction[] = useMemo(() => {
    const list: PaletteAction[] = [
      {
        id: 'view-scratchpad',
        group: 'View',
        label: 'Daily Scratchpad',
        shortcut: '1',
        run: () => setActiveView('scratchpad'),
      },
      {
        id: 'view-kanban',
        group: 'View',
        label: 'Micro-Kanban Board',
        shortcut: '2',
        run: () => setActiveView('kanban'),
      },
      {
        id: 'view-timer',
        group: 'View',
        label: 'Deep Work Timer & Noise',
        shortcut: '3',
        run: () => setActiveView('timer'),
      },
      {
        id: 'toggle-theme',
        group: 'UI',
        label: `Switch to ${settings.theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        run: () =>
          updateSettings({
            theme: settings.theme === 'dark' ? 'light' : 'dark',
          }),
      },
      {
        id: 'toggle-eco',
        group: 'Perf',
        label: settings.ecoMode
          ? 'Enable 3D Ambient Orb (Three.js)'
          : 'Enable 2D Eco Mode (Zero WebGL)',
        run: () => updateSettings({ ecoMode: !settings.ecoMode }),
      },
      {
        id: 'export-json',
        group: 'Sync',
        label: 'Export JSON Backup',
        run: () => void downloadJsonBackup(),
      },
      {
        id: 'import-json',
        group: 'Sync',
        label: 'Import / Open JSON Backup',
        run: () => {
          void openAndImportSyncFile()
            .then(({ backup, handle }) => {
              setSettings(backup.settings);
              document.documentElement.setAttribute(
                'data-theme',
                backup.settings.theme
              );
              if (handle) {
                setSyncHandle(handle);
                setSyncStatus('Linked');
              }
              setDataVersion((v) => v + 1);
            })
            .catch(() => {
              // User cancelled file picker
            });
        },
      },
    ];

    if (supportsFileSystemAccess()) {
      list.push({
        id: 'link-sync',
        group: 'Sync',
        label: syncHandle
          ? 'Relink Local Sync File (iCloud / Drive / Dropbox)'
          : 'Link Local Sync File (Auto-Save)',
        run: () => {
          void linkSaveFile()
            .then((h) => {
              if (h) {
                setSyncHandle(h);
                setSyncStatus('Linked');
              }
            })
            .catch(() => {});
        },
      });
      if (syncHandle) {
        list.push({
          id: 'unlink-sync',
          group: 'Sync',
          label: 'Unlink Local Sync File',
          run: () => {
            void clearSyncHandle();
            setSyncHandle(null);
            setSyncStatus('Local');
          },
        });
      }
    }

    return list;
  }, [settings.theme, settings.ecoMode, syncHandle, updateSettings]);

  return (
    <div className="app-shell">
      <HeaderBar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenPalette={() => setPaletteOpen(true)}
        syncStatus={syncStatus}
      />

      <main className="main-workspace" key={dataVersion}>
        {activeView === 'scratchpad' && (
          <ScratchpadView
            mode={settings.scratchpadMode}
            onChangeMode={(scratchpadMode) => updateSettings({ scratchpadMode })}
            onDataChanged={handleDataChanged}
          />
        )}
        {activeView === 'kanban' && (
          <KanbanView onDataChanged={handleDataChanged} />
        )}
        {activeView === 'timer' && (
          <TimerView
            ecoMode={settings.ecoMode}
            theme={settings.theme}
            workMinutes={settings.workMinutes}
            breakMinutes={settings.breakMinutes}
          />
        )}
      </main>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        actions={actions}
      />
    </div>
  );
}
