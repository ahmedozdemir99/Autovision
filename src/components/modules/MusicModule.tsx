import { useMemo, useState } from 'react';
import {
  Music,
  Upload,
  Play,
  Pause,
  Shuffle,
  Repeat,
  SkipBack,
  SkipForward,
  Disc3,
} from 'lucide-react';
import { NowPlayingTrack } from '../../hooks/useAudioEngine';
import { LocalMediaItem } from '../../types/autovision';

interface MusicModuleProps {
  localMedia: LocalMediaItem[];
  onAddLocalFiles: (files: FileList | null) => void;
  currentTrack: NowPlayingTrack | null;
  isPlaying: boolean;
  currentTimeSec: number;
  durationSec: number;
  shuffle: boolean;
  repeat: 'off' | 'one' | 'all';
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onPlayLocalAudio: (item: LocalMediaItem, queue: LocalMediaItem[]) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MusicModule({
  localMedia,
  onAddLocalFiles,
  currentTrack,
  isPlaying,
  currentTimeSec,
  durationSec,
  shuffle,
  repeat,
  onToggleShuffle,
  onCycleRepeat,
  onPlayLocalAudio,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
}: MusicModuleProps) {
  const [groupBy, setGroupBy] = useState<'all' | 'artist' | 'album'>('all');

  const audioItems = useMemo(
    () => localMedia.filter((m) => m.kind === 'audio'),
    [localMedia],
  );

  const grouped = useMemo(() => {
    if (groupBy === 'all') return { 'Tüm Parçalar': audioItems };
    const map: Record<string, LocalMediaItem[]> = {};
    for (const item of audioItems) {
      const key =
        groupBy === 'artist'
          ? item.artist || 'Bilinmeyen Sanatçı'
          : item.album || 'Yerel Albüm';
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [audioItems, groupBy]);

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Music className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Yerel Müzik Merkezi</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            MP3, FLAC, WAV, AAC dosyaları · Web Audio 3 bantlı EQ ve MediaSession destekli
          </p>
        </div>

        <label
          className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          <Upload className="w-4 h-4" />
          <span>Müzik Dosyası Seç</span>
          <input
            type="file"
            accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a"
            multiple
            className="hidden"
            onChange={(e) => onAddLocalFiles(e.target.files)}
          />
        </label>
      </div>

      {/* Active Local Player Card */}
      <div
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)' }}
            >
              <Disc3 className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <div className="text-base font-semibold truncate" style={{ color: 'var(--av-text)' }}>
                {currentTrack?.sourceType === 'local-audio' ? currentTrack.title : 'Yerel Parça Seçilmedi'}
              </div>
              <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--av-muted)' }}>
                {currentTrack?.sourceType === 'local-audio'
                  ? currentTrack.subtitle
                  : 'Cihazınızdan ses dosyaları yükleyip hemen dinleyin'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
              style={{
                backgroundColor: shuffle ? 'var(--av-accent-soft)' : 'var(--av-bg)',
                borderColor: shuffle ? 'var(--av-accent)' : 'var(--av-border)',
                color: shuffle ? 'var(--av-accent)' : 'var(--av-muted)',
              }}
              title="Karışık Oynat"
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
              aria-label="Önceki"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
              aria-label="Sonraki"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onCycleRepeat}
              className="px-3 h-10 rounded-xl border flex items-center gap-1.5 text-xs cursor-pointer"
              style={{
                backgroundColor: repeat !== 'off' ? 'var(--av-accent-soft)' : 'var(--av-bg)',
                borderColor: repeat !== 'off' ? 'var(--av-accent)' : 'var(--av-border)',
                color: repeat !== 'off' ? 'var(--av-accent)' : 'var(--av-muted)',
              }}
            >
              <Repeat className="w-4 h-4" />
              <span>{repeat === 'off' ? 'Tekrar Yok' : repeat === 'one' ? 'Tek Parça' : 'Tümü'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <input
            type="range"
            min={0}
            max={durationSec || 100}
            value={Math.min(currentTimeSec, durationSec || 100)}
            disabled={!durationSec}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
          <div className="flex justify-between font-mono-tabular text-xs" style={{ color: 'var(--av-muted)' }}>
            <span>{formatDuration(currentTimeSec)}</span>
            <span>{formatDuration(durationSec)}</span>
          </div>
        </div>
      </div>

      {/* Group Switcher & Track List */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all' as const, label: 'Tümü' },
              { id: 'artist' as const, label: 'Sanatçıya Göre' },
              { id: 'album' as const, label: 'Albüme Göre' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroupBy(tab.id)}
                className="px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                style={
                  groupBy === tab.id
                    ? { backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)', fontWeight: 600 }
                    : { backgroundColor: 'var(--av-surface-2)', color: 'var(--av-muted)' }
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs tabular-nums" style={{ color: 'var(--av-muted)' }}>
            {audioItems.length} parça
          </span>
        </div>

        {audioItems.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium" style={{ color: 'var(--av-text)' }}>
              Henüz yerel ses dosyası yüklenmedi
            </p>
            <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
              Yukarıdaki &quot;Müzik Dosyası Seç&quot; düğmesi ile telefonunuzdan veya bilgisayarınızdan parçalar ekleyin.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(grouped).map(([groupTitle, list]) => (
              <div key={groupTitle} className="space-y-2">
                <div className="text-xs font-semibold" style={{ color: 'var(--av-muted)' }}>
                  {groupTitle}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {list.map((item) => {
                    const active = currentTrack?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPlayLocalAudio(item, audioItems)}
                        className="p-3 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--av-accent-soft)' : 'var(--av-bg)',
                          borderColor: active ? 'var(--av-accent)' : 'var(--av-border)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate" style={{ color: 'var(--av-text)' }}>
                            {item.name}
                          </div>
                          <div className="text-xs truncate" style={{ color: 'var(--av-muted)' }}>
                            {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                          </div>
                        </div>
                        <Play className="w-4 h-4 shrink-0" style={{ color: 'var(--av-accent)' }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
