import { useState } from 'react';
import { FolderOpen, Upload, Music, Film, Trash2 } from 'lucide-react';
import { DriveMode, LocalMediaItem, ModuleId } from '../../types/autovision';
import { ParkLockBanner } from '../ParkLockBanner';

interface FileManagerModuleProps {
  driveMode: DriveMode;
  onSwitchModule: (id: ModuleId) => void;
  localMedia: LocalMediaItem[];
  onAddLocalFiles: (files: FileList | null) => void;
  onRemoveLocalFile: (id: string) => void;
  onPlayAudio: (item: LocalMediaItem, queue: LocalMediaItem[]) => void;
}

export function FileManagerModule({
  driveMode,
  onSwitchModule,
  localMedia,
  onAddLocalFiles,
  onRemoveLocalFile,
  onPlayAudio,
}: FileManagerModuleProps) {
  const [filterKind, setFilterKind] = useState<'all' | 'audio' | 'video'>('all');

  if (driveMode === 'driving') {
    return <ParkLockBanner featureName="Dosya Yöneticisi" onSwitchModule={onSwitchModule} />;
  }

  const filtered = localMedia.filter((item) => filterKind === 'all' || item.kind === filterKind);
  const audioQueue = localMedia.filter((m) => m.kind === 'audio');

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <FolderOpen className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Dosya Yöneticisi</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Web dosya seçici · Native Android uygulamasında Android Storage Access Framework (SAF) kullanır
          </p>
        </div>

        <label
          className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          <Upload className="w-4 h-4" />
          <span>Dosya / Medya Ekle</span>
          <input
            type="file"
            accept="audio/*,video/*,.mp4,.mkv,.webm,.mp3,.flac,.wav"
            multiple
            className="hidden"
            onChange={(e) => onAddLocalFiles(e.target.files)}
          />
        </label>
      </div>

      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {[
              { id: 'all' as const, label: `Tümü (${localMedia.length})` },
              { id: 'audio' as const, label: `Ses (${audioQueue.length})` },
              { id: 'video' as const, label: `Video (${localMedia.length - audioQueue.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterKind(tab.id)}
                className="px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                style={
                  filterKind === tab.id
                    ? { backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)', fontWeight: 600 }
                    : { backgroundColor: 'var(--av-surface-2)', color: 'var(--av-muted)' }
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs" style={{ color: 'var(--av-muted)' }}>
            Henüz dosya seçilmedi. Ses veya video dosyaları ekleyerek Müzik ve Video oynatıcılarına aktarabilirsiniz.
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border flex items-center justify-between gap-3"
                style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.kind === 'audio' ? (
                    <Music className="w-4 h-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Film className="w-4 h-4 shrink-0 text-sky-400" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate" style={{ color: 'var(--av-text)' }}>
                      {item.name}
                    </div>
                    <div className="text-xs font-mono-tabular" style={{ color: 'var(--av-muted)' }}>
                      {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB · {item.mimeType || item.kind}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.kind === 'audio') {
                        onPlayAudio(item, audioQueue);
                        onSwitchModule('music');
                      } else {
                        onSwitchModule('video');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    style={{ backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)' }}
                  >
                    {item.kind === 'audio' ? 'Müzikte Aç' : 'Videoda Aç'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveLocalFile(item.id)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-400 cursor-pointer"
                    aria-label="Kaldır"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
