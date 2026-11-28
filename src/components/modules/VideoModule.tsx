import { useEffect, useMemo, useRef, useState } from 'react';
import { Film, Upload, Subtitles, Gauge, Play, RotateCcw, Maximize2 } from 'lucide-react';
import { DriveMode, LocalMediaItem, ModuleId } from '../../types/autovision';
import { convertSrtToVtt } from '../../utils/parsers';
import { ParkLockBanner } from '../ParkLockBanner';

interface VideoModuleProps {
  driveMode: DriveMode;
  onSwitchModule: (id: ModuleId) => void;
  localMedia: LocalMediaItem[];
  onAddLocalFiles: (files: FileList | null) => void;
}

const RESUME_STORAGE_KEY = 'autovisionx_video_resume_v1';

export function VideoModule({
  driveMode,
  onSwitchModule,
  localMedia,
  onAddLocalFiles,
}: VideoModuleProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<LocalMediaItem | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [subtitleName, setSubtitleName] = useState<string | null>(null);
  const [resumeMap, setResumeMap] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(RESUME_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const videoItems = useMemo(
    () => localMedia.filter((m) => m.kind === 'video'),
    [localMedia],
  );

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, selectedVideo]);

  useEffect(() => {
    return () => {
      if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    };
  }, [subtitleUrl]);

  if (driveMode === 'driving') {
    return <ParkLockBanner featureName="Yerel Video Oynatıcı" onSwitchModule={onSwitchModule} />;
  }

  const handleLoadSubtitle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const vttContent = file.name.toLowerCase().endsWith('.srt') ? convertSrtToVtt(raw) : raw;
    if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    const blobUrl = URL.createObjectURL(new Blob([vttContent], { type: 'text/vtt' }));
    setSubtitleUrl(blobUrl);
    setSubtitleName(file.name);
    e.target.value = '';
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current || !selectedVideo) return;
    const key = `${selectedVideo.name}_${selectedVideo.sizeBytes}`;
    const pos = Math.floor(videoRef.current.currentTime);
    if (pos > 0 && pos % 3 === 0) {
      const next = { ...resumeMap, [key]: pos };
      setResumeMap(next);
      try {
        localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // localStorage dolu olabilir
      }
    }
  };

  const savedPosition = selectedVideo
    ? resumeMap[`${selectedVideo.name}_${selectedVideo.sizeBytes}`] || 0
    : 0;

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Film className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Yerel Video Oynatıcı (Yalnızca Park Modu)</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            MP4, MKV, WebM · SRT / VTT altyazı · Hız &amp; görüntü sığdırma · Kaldığı yerden devam etme
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className="px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--av-surface-2)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <Subtitles className="w-4 h-4" />
            <span>{subtitleName ? `Altyazı: ${subtitleName}` : 'SRT / VTT Altyazı Ekle'}</span>
            <input type="file" accept=".srt,.vtt" className="hidden" onChange={handleLoadSubtitle} />
          </label>

          <label
            className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
          >
            <Upload className="w-4 h-4" />
            <span>Video Seç</span>
            <input
              type="file"
              accept="video/*,.mp4,.mkv,.webm"
              multiple
              className="hidden"
              onChange={(e) => onAddLocalFiles(e.target.files)}
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-8 rounded-2xl border overflow-hidden"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="aspect-video bg-black relative flex items-center justify-center">
            {selectedVideo ? (
              <video
                ref={videoRef}
                key={selectedVideo.id}
                src={selectedVideo.objectUrl}
                controls
                playsInline
                onTimeUpdate={handleTimeUpdate}
                className={`w-full h-full ${fitMode === 'cover' ? 'object-cover' : 'object-contain'}`}
              >
                {subtitleUrl && (
                  <track
                    label="Türkçe Altyazı"
                    kind="subtitles"
                    srcLang="tr"
                    src={subtitleUrl}
                    default
                  />
                )}
              </video>
            ) : (
              <div className="text-center p-6">
                <Film className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                <p className="text-sm text-slate-200">Yerel video dosyası seçin</p>
                <p className="text-xs text-slate-400 mt-1">
                  Sürüşe geçildiğinde video oynatımı otomatik olarak kilitlenir.
                </p>
              </div>
            )}
          </div>

          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--av-muted)' }}>
                  <Gauge className="w-4 h-4" />
                  <span>Hız:</span>
                </div>
                {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono-tabular cursor-pointer"
                    style={
                      playbackRate === rate
                        ? { backgroundColor: 'var(--av-accent)', color: '#080C12', fontWeight: 600 }
                        : { backgroundColor: 'var(--av-surface-2)', color: 'var(--av-text)' }
                    }
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                className="px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--av-surface-2)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{fitMode === 'contain' ? 'Görünüm: Sığdır' : 'Görünüm: Doldur'}</span>
              </button>
            </div>

            {selectedVideo && savedPosition > 5 && (
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = savedPosition;
                    videoRef.current.play().catch(() => {});
                  }
                }}
                className="px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--av-accent-soft)',
                  borderColor: 'var(--av-accent)',
                  color: 'var(--av-accent)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kaldığı Yerden Devam Et ({savedPosition} sn)</span>
              </button>
            )}

            <p className="text-[11px]" style={{ color: 'var(--av-muted)' }}>
              Çoklu ses parçası (AC3/DTS/MKV) seçimi tarayıcı kısıtları nedeniyle Native Android ExoPlayer / LibVLC katmanında tam desteklenir.
            </p>
          </div>
        </div>

        <div
          className="lg:col-span-4 rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
            Yüklenen Videolar ({videoItems.length})
          </div>
          {videoItems.length === 0 ? (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--av-muted)' }}>
              Henüz video dosyası eklenmedi. Native Android sürümünde Android Storage Access Framework (SAF) ile tüm
              klasörler taranır.
            </p>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              {videoItems.map((item) => {
                const active = selectedVideo?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedVideo(item)}
                    className="w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--av-accent-soft)' : 'var(--av-bg)',
                      borderColor: active ? 'var(--av-accent)' : 'var(--av-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate" style={{ color: 'var(--av-text)' }}>
                        {item.name}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--av-muted)' }}>
                        {(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB
                      </div>
                    </div>
                    <Play className="w-4 h-4 shrink-0" style={{ color: 'var(--av-accent)' }} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
