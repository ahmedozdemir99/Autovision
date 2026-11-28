import { Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { DeviceTelemetry } from '../hooks/useDeviceTelemetry';
import { NowPlayingTrack } from '../hooks/useAudioEngine';
import { DriveMode } from '../types/autovision';

interface BottomBarProps {
  driveMode: DriveMode;
  telemetry: DeviceTelemetry;
  currentTrack: NowPlayingTrack | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenAudioModule: () => void;
}

export function BottomBar({
  driveMode,
  telemetry,
  currentTrack,
  isPlaying,
  onTogglePlay,
  onPrev,
  onNext,
  onOpenAudioModule,
}: BottomBarProps) {
  return (
    <footer
      className="h-14 shrink-0 px-5 border-t flex items-center justify-between gap-4"
      style={{
        backgroundColor: 'var(--av-surface)',
        borderColor: 'var(--av-border)',
      }}
    >
      {/* Left: Park / Drive indicator */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <span
          className="text-xs font-semibold tracking-wide whitespace-nowrap"
          style={{ color: driveMode === 'parked' ? 'var(--av-accent)' : '#F59E0B' }}
        >
          {driveMode === 'parked' ? 'P · PARK MODU' : 'D · SÜRÜŞ MODU'}
        </span>
        <span className="hidden lg:inline text-xs" style={{ color: 'var(--av-muted)' }}>
          Opel Astra K · R 4.0 IntelliLink
        </span>
      </div>

      {/* Center: Persistent Mini Media Controls */}
      <div className="flex items-center gap-3 min-w-0 max-w-md flex-1 justify-center">
        {currentTrack ? (
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border min-w-0 w-full justify-between"
            style={{
              backgroundColor: 'var(--av-surface-2)',
              borderColor: 'var(--av-border)',
            }}
          >
            <button
              type="button"
              onClick={onOpenAudioModule}
              className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
            >
              <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--av-accent)' }} />
              <div className="min-w-0">
                <div className="text-xs font-medium truncate" style={{ color: 'var(--av-text)' }}>
                  {currentTrack.title}
                </div>
              </div>
            </button>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onPrev}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--av-text)' }}
                aria-label="Önceki"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--av-accent)',
                  color: '#080C12',
                }}
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onNext}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--av-text)' }}
                aria-label="Sonraki"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <span className="text-xs truncate" style={{ color: 'var(--av-muted)' }}>
            Aktif medya oynatımı yok
          </span>
        )}
      </div>

      {/* Right: Real Network / Battery summary */}
      <div className="flex items-center gap-2 text-xs tabular-nums shrink-0" style={{ color: 'var(--av-muted)' }}>
        <span className="whitespace-nowrap">
          {telemetry.networkType ? telemetry.networkType.toUpperCase() : telemetry.online ? 'Ağ Hazır' : 'Çevrimdışı'}
        </span>
        {telemetry.batteryPct !== null && (
          <>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">%{telemetry.batteryPct}</span>
          </>
        )}
      </div>
    </footer>
  );
}
