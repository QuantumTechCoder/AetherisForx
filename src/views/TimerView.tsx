import { lazy, Suspense, useEffect, useState } from 'react';
import { noiseEngine } from '../lib/noiseEngine';
import type { NoiseType, ThemeMode } from '../types';

const LazyThreeOrb = lazy(() =>
  import('../components/ThreeOrb').then((m) => ({ default: m.ThreeOrb }))
);

interface TimerViewProps {
  ecoMode: boolean;
  theme: ThemeMode;
  workMinutes: number;
  breakMinutes: number;
}

export function TimerView({
  ecoMode,
  theme,
  workMinutes,
  breakMinutes,
}: TimerViewProps) {
  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(workMinutes * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [noise, setNoise] = useState<NoiseType>('off');
  const [volume, setVolume] = useState(0.35);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          noiseEngine.playChime();
          const nextPhase = phase === 'work' ? 'break' : 'work';
          if (phase === 'work') setSessions((s) => s + 1);
          setPhase(nextPhase);
          setRunning(false);
          return (nextPhase === 'work' ? workMinutes : breakMinutes) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase, workMinutes, breakMinutes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setRunning((r) => !r);
      } else if (e.key === 'r' || e.key === 'R') {
        setRunning(false);
        setSecondsLeft((phase === 'work' ? workMinutes : breakMinutes) * 60);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, workMinutes, breakMinutes]);

  const toggleNoise = (next: NoiseType) => {
    const target = noise === next ? 'off' : next;
    setNoise(target);
    noiseEngine.start(target);
  };

  const applyPreset = (w: number) => {
    setRunning(false);
    setPhase('work');
    setSecondsLeft(w * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="timer-wrap">
      {!ecoMode && (
        <Suspense fallback={null}>
          <LazyThreeOrb running={running} theme={theme} />
        </Suspense>
      )}

      <div className="timer-card">
        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em' }}>
          {phase === 'work' ? 'DEEP WORK' : 'RECOVERY'} · SESSIONS: {sessions}
        </div>

        <div className="timer-digits">
          {mm}:{ss}
        </div>

        <div className="timer-row">
          <button
            type="button"
            className="geist-btn primary"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? 'Pause (Space)' : 'Start (Space)'}
          </button>
          <button
            type="button"
            className="geist-btn"
            onClick={() => {
              setRunning(false);
              setSecondsLeft((phase === 'work' ? workMinutes : breakMinutes) * 60);
            }}
          >
            Reset (R)
          </button>
        </div>

        <div className="timer-row">
          <button type="button" className="geist-btn" onClick={() => applyPreset(25)}>
            25m
          </button>
          <button type="button" className="geist-btn" onClick={() => applyPreset(50)}>
            50m
          </button>
          <button type="button" className="geist-btn" onClick={() => applyPreset(90)}>
            90m
          </button>
        </div>

        <div className="noise-controls">
          <div className="timer-row">
            <button
              type="button"
              className={`geist-btn ${noise === 'brown' ? 'active' : ''}`}
              onClick={() => toggleNoise('brown')}
            >
              Brown Noise
            </button>
            <button
              type="button"
              className={`geist-btn ${noise === 'pink' ? 'active' : ''}`}
              onClick={() => toggleNoise('pink')}
            >
              Pink Noise
            </button>
            {noise !== 'off' && (
              <button
                type="button"
                className="geist-btn"
                onClick={() => toggleNoise('off')}
              >
                Mute
              </button>
            )}
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            aria-label="Noise volume"
            className="volume-slider"
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              noiseEngine.setVolume(v);
            }}
          />
        </div>
      </div>
    </div>
  );
}
