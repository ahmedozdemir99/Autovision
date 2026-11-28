import { Moon, Sun, ShieldAlert, ParkingCircle } from 'lucide-react';
import { DeviceTelemetry } from '../hooks/useDeviceTelemetry';
import { DriveMode } from '../types/autovision';

interface TopBarProps {
  telemetry: DeviceTelemetry;
  driveMode: DriveMode;
  onChangeDriveMode: (mode: DriveMode) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenConnection: () => void;
}

export function TopBar({
  telemetry,
  driveMode,
  onChangeDriveMode,
  isDark,
  onToggleDark,
  onOpenConnection,
}: TopBarProps) {
  return (
    <header
      className="h-14 shrink-0 px-5 flex items-center justify-between gap-6 border-b"
      style={{
        backgroundColor: 'var(--av-surface)',
        borderColor: 'var(--av-border)',
      }}
    >
      {/* Zone 1: Brand Title (single text element) */}
      <span
        className="font-display text-lg font-bold tracking-wider whitespace-nowrap shrink-0"
        style={{ color: 'var(--av-accent)' }}
      >
        AUTOVISION X
      </span>

      {/* Zone 2: Real Environment Telemetry & Connection */}
      <div className="hidden md:flex items-center gap-5 text-xs" style={{ color: 'var(--av-muted)' }}>
        <button
          type="button"
          onClick={onOpenConnection}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{telemetry.online ? 'İnternet Bağlı' : 'Çevrimdışı'}</span>
          <span aria-hidden="true">·</span>
          <span>Web Prototip Ortamı</span>
          {telemetry.batteryPct !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Pil %{telemetry.batteryPct}</span>
            </>
          )}
        </button>
      </div>

      {/* Zone 3: Mode & Day/Night Controls */}
      <div className="flex items-center gap-3 shrink-0">
        <div
          className="flex items-center p-1 rounded-lg border"
          style={{
            backgroundColor: 'var(--av-bg)',
            borderColor: 'var(--av-border)',
          }}
          role="group"
          aria-label="Araç Hareket Durumu"
        >
          <button
            type="button"
            onClick={() => onChangeDriveMode('parked')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              driveMode === 'parked'
                ? { backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)' }
                : { color: 'var(--av-muted)' }
            }
          >
            <ParkingCircle className="w-3.5 h-3.5" />
            <span>Park</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDriveMode('driving')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              driveMode === 'driving'
                ? { backgroundColor: 'rgba(245, 158, 11, 0.16)', color: '#F59E0B' }
                : { color: 'var(--av-muted)' }
            }
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Sürüş</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="h-9 w-9 flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--av-surface-2)',
            borderColor: 'var(--av-border)',
            color: 'var(--av-text)',
          }}
          title={isDark ? 'Gündüz Temasına Geç' : 'Gece Temasına Geç'}
          aria-label={isDark ? 'Gündüz Temasına Geç' : 'Gece Temasına Geç'}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="text-right tabular-nums pl-1 shrink-0">
          <div className="font-mono-tabular text-base font-semibold leading-tight" style={{ color: 'var(--av-text)' }}>
            {telemetry.timeStr}
          </div>
          <div className="text-[11px] leading-tight hidden sm:block" style={{ color: 'var(--av-muted)' }}>
            {telemetry.dateStr}
          </div>
        </div>
      </div>
    </header>
  );
}
