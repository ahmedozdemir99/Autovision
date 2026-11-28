import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Tv,
  Plus,
  Upload,
  Search,
  Star,
  Activity,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sliders,
  Trash2,
} from 'lucide-react';
import { DriveMode, EpgProgramme, IptvChannel, IptvPlaylist, ModuleId } from '../../types/autovision';
import { formatXmltvTime, parseM3uPlaylist, parseXmltvEpg } from '../../utils/parsers';
import { ParkLockBanner } from '../ParkLockBanner';

interface IptvModuleProps {
  driveMode: DriveMode;
  onSwitchModule: (id: ModuleId) => void;
  playlists: IptvPlaylist[];
  channels: IptvChannel[];
  epgProgrammes: EpgProgramme[];
  onAddPlaylistWithChannels: (playlist: IptvPlaylist, newChannels: IptvChannel[]) => void;
  onRemovePlaylist: (playlistId: string) => void;
  onSetEpgProgrammes: (epg: EpgProgramme[]) => void;
  recentChannelIds: string[];
  onRecordRecentChannel: (channelId: string) => void;
  pendingChannelToPlay: IptvChannel | null;
  onClearPendingChannel: () => void;
  favoriteChannelIds: string[];
  onToggleFavoriteChannel: (id: string) => void;
  onLog: (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => void;
  bufferSec: number;
  onChangeBufferSec: (sec: number) => void;
}

interface StreamDiagnosticState {
  status: 'idle' | 'probing' | 'playing' | 'error';
  code?: string;
  message?: string;
  latencyMs?: number;
}

export function IptvModule({
  driveMode,
  onSwitchModule,
  playlists,
  channels,
  epgProgrammes,
  onAddPlaylistWithChannels,
  onRemovePlaylist,
  onSetEpgProgrammes,
  recentChannelIds,
  onRecordRecentChannel,
  pendingChannelToPlay,
  onClearPendingChannel,
  favoriteChannelIds,
  onToggleFavoriteChannel,
  onLog,
  bufferSec,
  onChangeBufferSec,
}: IptvModuleProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [activePlaylistId, setActivePlaylistId] = useState<string>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('Tümü');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [m3uUrlInput, setM3uUrlInput] = useState('');
  const [playlistNameInput, setPlaylistNameInput] = useState('');
  const [importingUrl, setImportingUrl] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const [activeChannel, setActiveChannel] = useState<IptvChannel | null>(null);
  const [engine, setEngine] = useState<'hls.js' | 'native'>('hls.js');
  const [hwAccelHint, setHwAccelHint] = useState(true);
  const [autoReconnect, setAutoReconnect] = useState(true);
  const [streamDiag, setStreamDiag] = useState<StreamDiagnosticState>({ status: 'idle' });

  // All hooks MUST run before any conditional return
  const countries = useMemo(() => {
    const set = new Set(channels.map((c) => c.country));
    return ['Tümü', ...Array.from(set)];
  }, [channels]);

  const categories = useMemo(() => {
    const set = new Set(channels.map((c) => c.group));
    return ['Tümü', ...Array.from(set)];
  }, [channels]);

  const filteredChannels = useMemo(() => {
    return channels.filter((ch) => {
      if (activePlaylistId !== 'all' && ch.playlistId !== activePlaylistId) return false;
      if (selectedCountry !== 'Tümü' && ch.country !== selectedCountry) return false;
      if (selectedCategory !== 'Tümü' && ch.group !== selectedCategory) return false;
      if (onlyFavorites && !favoriteChannelIds.includes(ch.id)) return false;
      if (searchQuery.trim() && !ch.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [
    channels,
    activePlaylistId,
    selectedCountry,
    selectedCategory,
    onlyFavorites,
    favoriteChannelIds,
    searchQuery,
  ]);

  const activeChannelEpg = useMemo(() => {
    if (!activeChannel?.epgId) return [];
    return epgProgrammes.filter((e) => e.channelId === activeChannel.epgId).slice(0, 5);
  }, [activeChannel, epgProgrammes]);

  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, []);

  const playChannel = useCallback(
    (ch: IptvChannel) => {
      setActiveChannel(ch);
      onRecordRecentChannel(ch.id);

      const isMpegTs = /\.ts(\?|$)/i.test(ch.url);
      if (isMpegTs) {
        setStreamDiag({
          status: 'error',
          code: 'MPEG_TS_WEB_UNSUPPORTED',
          message:
            'Ham MPEG-TS (.ts) akışı tarayıcı HTML5/MSE motorunda doğrudan çözümlenemez. Native Android uygulamasında Media3 / isteğe bağlı LibVLC motoru bu akışı oynatır.',
        });
        onLog('warning', 'IPTV Player', `${ch.name}: Ham MPEG-TS tarayıcıda desteklenmiyor.`, 'MPEG_TS_WEB_UNSUPPORTED');
        return;
      }

      setStreamDiag({ status: 'probing', message: 'Akış başlatılıyor...' });

      const video = videoRef.current;
      if (!video) return;

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      const useHlsJs = engine === 'hls.js' && Hls.isSupported() && !ch.url.toLowerCase().endsWith('.mp4');

      if (useHlsJs) {
        const hls = new Hls({
          enableWorker: hwAccelHint,
          maxBufferLength: bufferSec,
          manifestLoadingTimeOut: 10000,
          fragLoadingTimeOut: 12000,
        });
        hlsRef.current = hls;
        hls.loadSource(ch.url);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setStreamDiag({ status: 'playing', code: 'OK', message: 'HLS akışı aktif.' });
          video.play().catch((err) => {
            setStreamDiag({
              status: 'error',
              code: 'AUTOPLAY_OR_DECODE',
              message: `Oynatma başlatılamadı: ${err.message}`,
            });
          });
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          let code = 'STREAM_ERROR';
          let explanation = 'Yayın açılamadı.';

          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            const httpStatus = data.response?.code;
            if (httpStatus === 401 || httpStatus === 403) {
              code = 'ACCESS_DENIED';
              explanation = `Erişim Hatası (HTTP ${httpStatus}): Yetkisiz erişim veya coğrafi kısıtlama.`;
            } else if (httpStatus && httpStatus >= 500) {
              code = 'SERVER_ERROR';
              explanation = `Sunucu Hatası (HTTP ${httpStatus}): Kaynak yayın sunucusu yanıt veremiyor.`;
            } else if (data.details === 'manifestLoadTimeOut' || data.details === 'fragLoadTimeOut') {
              code = 'TIMEOUT';
              explanation = 'Bağlantı Zaman Aşımı: Yayın segmenti zamanında indirilemedi.';
            } else {
              code = 'NETWORK_OR_CORS';
              explanation =
                'Ağ / CORS Hatası: Tarayıcı güvenlik politikası veya kesilen ağ bağlantısı nedeniyle akış alınamadı. Native Android uygulamada Media3 / LibVLC doğrudan açabilir.';
            }
            if (autoReconnect && hlsRef.current) {
              hlsRef.current.startLoad();
            }
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            code = 'CODEC_MISMATCH';
            explanation =
              'Codec Uyumsuzluğu: Tarayıcı video/ses çözücüsü bu akışı desteklemiyor. Android sürümünde LibVLC motoruna geçiş önerilir.';
          }

          setStreamDiag({ status: 'error', code, message: explanation });
          onLog('error', 'IPTV Player', `${ch.name}: ${explanation}`, code);
        });
      } else {
        video.src = ch.url;
        video.load();
        video
          .play()
          .then(() => {
            setStreamDiag({ status: 'playing', code: 'NATIVE_OK', message: 'Yerel HTML5 oynatıcı aktif.' });
          })
          .catch((err) => {
            setStreamDiag({
              status: 'error',
              code: 'NATIVE_UNSUPPORTED',
              message: `Yerel oynatıcı bu formatı tarayıcıda açamadı: ${err.message}`,
            });
          });
      }
    },
    [autoReconnect, bufferSec, engine, hwAccelHint, onLog, onRecordRecentChannel],
  );

  // Auto-launch requested channel from Favorites or Gemini Assistant
  useEffect(() => {
    if (driveMode === 'parked' && pendingChannelToPlay) {
      playChannel(pendingChannelToPlay);
      onClearPendingChannel();
    }
  }, [driveMode, pendingChannelToPlay, playChannel, onClearPendingChannel]);

  if (driveMode === 'driving') {
    return <ParkLockBanner featureName="Canlı TV (IPTV)" onSwitchModule={onSwitchModule} />;
  }

  const handleImportM3uUrl = async () => {
    if (!m3uUrlInput.trim()) return;
    setImportingUrl(true);
    setImportFeedback(null);
    try {
      const resp = await fetch('/api/iptv/fetch-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: m3uUrlInput.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.text) {
        const errText = data.error || 'Liste indirilemedi.';
        setImportFeedback(errText);
        onLog('error', 'IPTV Liste', errText, data.code);
        return;
      }
      const id = `pl-${Date.now()}`;
      const parsed = parseM3uPlaylist(data.text, id);
      if (parsed.length === 0) {
        setImportFeedback('Dosya indirildi ancak geçerli #EXTINF / akış bağlantısı bulunamadı.');
        return;
      }
      onAddPlaylistWithChannels(
        {
          id,
          name: playlistNameInput.trim() || `IPTV Liste (${parsed.length})`,
          sourceType: 'url',
          sourceUrl: m3uUrlInput.trim(),
          channelCount: parsed.length,
          addedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        },
        parsed,
      );
      setActivePlaylistId(id);
      setM3uUrlInput('');
      setPlaylistNameInput('');
      setImportFeedback(`${parsed.length} kanal başarıyla eklendi.`);
      onLog('info', 'IPTV Liste', `${parsed.length} kanallı M3U listesi eklendi.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ağ hatası';
      setImportFeedback(`Bağlantı hatası: ${msg}`);
    } finally {
      setImportingUrl(false);
    }
  };

  const handleUploadLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.toLowerCase().endsWith('.xml')) {
      const parsedEpg = parseXmltvEpg(text);
      onSetEpgProgrammes(parsedEpg);
      setImportFeedback(
        parsedEpg.length > 0
          ? `XMLTV EPG yüklendi: ${parsedEpg.length} yayın akışı kaydı.`
          : 'XMLTV dosyası çözümlenemedi veya program kaydı bulunamadı.',
      );
      onLog('info', 'XMLTV EPG', `${parsedEpg.length} EPG kaydı yüklendi.`);
    } else {
      const id = `file-${Date.now()}`;
      const parsed = parseM3uPlaylist(text, id);
      if (parsed.length === 0) {
        setImportFeedback('Seçilen dosyada geçerli M3U/M3U8 kanalı bulunamadı.');
        return;
      }
      onAddPlaylistWithChannels(
        {
          id,
          name: file.name,
          sourceType: 'file',
          channelCount: parsed.length,
          addedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        },
        parsed,
      );
      setActivePlaylistId(id);
      setImportFeedback(`${file.name} içinden ${parsed.length} kanal eklendi.`);
    }
    e.target.value = '';
  };

  const probeChannel = async (ch: IptvChannel) => {
    setStreamDiag({ status: 'probing', message: 'Yayın bağlantısı kontrol ediliyor...' });
    try {
      const res = await fetch('/api/iptv/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: ch.url }),
      });
      const data = await res.json();
      setStreamDiag({
        status: data.reachable ? 'playing' : 'error',
        code: data.code,
        message: data.explanation,
        latencyMs: data.latencyMs,
      });
      onLog(data.reachable ? 'info' : 'warning', 'IPTV Probe', `${ch.name}: ${data.explanation}`, data.code);
    } catch {
      setStreamDiag({
        status: 'error',
        code: 'PROBE_FAILED',
        message: 'Sunucu bağlantı testi gerçekleştirilemedi.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
              <Tv className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
              <span>Gelişmiş IPTV &amp; Canlı TV Merkezi</span>
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
              M3U, M3U8, HLS, MPEG-TS (native Android) ve XMLTV EPG desteği · Yalnızca yasal veya erişim yetkiniz olan yayınlar
            </p>
          </div>

          <label
            className="px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--av-surface-2)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <Upload className="w-4 h-4" />
            <span>M3U / XMLTV Yükle</span>
            <input
              type="file"
              accept=".m3u,.m3u8,.xml"
              className="hidden"
              onChange={handleUploadLocalFile}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={playlistNameInput}
            onChange={(e) => setPlaylistNameInput(e.target.value)}
            placeholder="Liste adı (isteğe bağlı)"
            className="md:col-span-3 px-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          />
          <input
            type="url"
            value={m3uUrlInput}
            onChange={(e) => setM3uUrlInput(e.target.value)}
            placeholder="M3U / M3U8 liste adresi (https://...)"
            className="md:col-span-7 px-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          />
          <button
            type="button"
            disabled={importingUrl || !m3uUrlInput.trim()}
            onClick={handleImportM3uUrl}
            className="md:col-span-2 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
          >
            <Plus className="w-4 h-4" />
            <span>{importingUrl ? 'İndiriliyor...' : 'Liste Ekle'}</span>
          </button>
        </div>

        {importFeedback && (
          <div className="text-xs px-3 py-2 rounded-lg border" style={{ borderColor: 'var(--av-border)', color: 'var(--av-text)' }}>
            {importFeedback}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          <div
            className="rounded-2xl border overflow-hidden"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="aspect-video bg-black relative flex items-center justify-center">
              <video ref={videoRef} controls playsInline className="w-full h-full object-contain" />
              {!activeChannel && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
                  <Tv className="w-10 h-10 mb-3 text-slate-500" />
                  <p className="text-sm font-medium text-slate-200">Oynatmak için sağdan bir kanal seçin</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Yayın açılmazsa &quot;Bağlantı Testi&quot; ile gerçek hata kodunu görebilirsiniz.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
                    {activeChannel ? activeChannel.name : 'Kanal Seçilmedi'}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
                    {activeChannel
                      ? `${activeChannel.group} · ${activeChannel.country} · Motor: ${engine}`
                      : 'Çoklu liste ve XMLTV EPG destekli oynatıcı'}
                  </div>
                </div>

                {activeChannel && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => probeChannel(activeChannel)}
                      className="px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--av-surface-2)',
                        borderColor: 'var(--av-border)',
                        color: 'var(--av-text)',
                      }}
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>Bağlantı Testi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => playChannel(activeChannel)}
                      className="px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--av-surface-2)',
                        borderColor: 'var(--av-border)',
                        color: 'var(--av-text)',
                      }}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Yeniden Bağlan</span>
                    </button>
                  </div>
                )}
              </div>

              {streamDiag.status !== 'idle' && (
                <div
                  className="p-3 rounded-xl border text-xs flex items-start gap-2.5"
                  style={{
                    backgroundColor: 'var(--av-bg)',
                    borderColor:
                      streamDiag.status === 'error'
                        ? 'rgba(239, 68, 68, 0.4)'
                        : streamDiag.status === 'playing'
                          ? 'rgba(16, 185, 129, 0.4)'
                          : 'var(--av-border)',
                  }}
                >
                  {streamDiag.status === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-semibold" style={{ color: 'var(--av-text)' }}>
                      {streamDiag.code ? `Durum: ${streamDiag.code}` : 'Bağlantı Kontrolü'}
                      {typeof streamDiag.latencyMs === 'number' && ` (${streamDiag.latencyMs} ms)`}
                    </div>
                    <div style={{ color: 'var(--av-muted)' }}>{streamDiag.message}</div>
                  </div>
                </div>
              )}

              <div
                className="pt-3 border-t grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
                style={{ borderColor: 'var(--av-border)' }}
              >
                <div>
                  <label className="block mb-1 font-medium" style={{ color: 'var(--av-muted)' }}>
                    Oynatma Motoru
                  </label>
                  <select
                    value={engine}
                    onChange={(e) => setEngine(e.target.value as 'hls.js' | 'native')}
                    className="w-full px-2.5 py-2 rounded-lg border outline-none"
                    style={{
                      backgroundColor: 'var(--av-bg)',
                      borderColor: 'var(--av-border)',
                      color: 'var(--av-text)',
                    }}
                  >
                    <option value="hls.js">HLS.js (Web Media3 Benzeri)</option>
                    <option value="native">Tarayıcı Yerel Oynatıcı</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-medium" style={{ color: 'var(--av-muted)' }}>
                    Tampon Bellek ({bufferSec} sn)
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={bufferSec}
                    onChange={(e) => onChangeBufferSec(Number(e.target.value))}
                    className="w-full accent-cyan-400 mt-2"
                  />
                </div>

                <div className="flex flex-col justify-center gap-1.5">
                  <label className="flex items-center gap-2 cursor-pointer" style={{ color: 'var(--av-text)' }}>
                    <input
                      type="checkbox"
                      checked={autoReconnect}
                      onChange={(e) => setAutoReconnect(e.target.checked)}
                    />
                    <span>Otomatik Yeniden Bağlan</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer" style={{ color: 'var(--av-text)' }}>
                    <input
                      type="checkbox"
                      checked={hwAccelHint}
                      onChange={(e) => setHwAccelHint(e.target.checked)}
                    />
                    <span>Web Worker / Donanım Hızı</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
                <Clock className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
                <span>Elektronik Yayın Akışı (XMLTV EPG)</span>
              </div>
              <span className="text-xs tabular-nums" style={{ color: 'var(--av-muted)' }}>
                {epgProgrammes.length} kayıt
              </span>
            </div>
            {activeChannelEpg.length > 0 ? (
              <div className="space-y-2 mt-3">
                {activeChannelEpg.map((prog, idx) => (
                  <div
                    key={`${prog.channelId}-${idx}`}
                    className="p-2.5 rounded-xl border text-xs flex items-start justify-between gap-3"
                    style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                  >
                    <div>
                      <div className="font-medium" style={{ color: 'var(--av-text)' }}>
                        {prog.title}
                      </div>
                      {prog.description && (
                        <div className="mt-0.5 line-clamp-2" style={{ color: 'var(--av-muted)' }}>
                          {prog.description}
                        </div>
                      )}
                    </div>
                    <span className="font-mono-tabular shrink-0" style={{ color: 'var(--av-accent)' }}>
                      {formatXmltvTime(prog.start)} – {formatXmltvTime(prog.stop)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
                {epgProgrammes.length === 0
                  ? 'EPG görmek için yukarıdan bir XMLTV (.xml) dosyası yükleyin.'
                  : 'Seçili kanalın tvg-id bilgisiyle eşleşen EPG kaydı bulunamadı.'}
              </p>
            )}
          </div>
        </div>

        <div
          className="lg:col-span-5 rounded-2xl border p-4 flex flex-col gap-3 max-h-[680px]"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--av-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kanal ara..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={activePlaylistId}
                onChange={(e) => setActivePlaylistId(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              >
                <option value="all">Tüm Listeler ({channels.length})</option>
                {playlists.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name} ({pl.channelCount})
                  </option>
                ))}
              </select>

              {activePlaylistId !== 'all' && activePlaylistId !== 'public-legal' && (
                <button
                  type="button"
                  onClick={() => {
                    onRemovePlaylist(activePlaylistId);
                    setActivePlaylistId('all');
                  }}
                  className="w-9 h-9 rounded-xl border flex items-center justify-center text-rose-400 cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                  title="Seçili Listeyi Sil"
                  aria-label="Seçili Listeyi Sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="px-2.5 py-2 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              >
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <Sliders className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--av-muted)' }} />
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="px-2.5 py-1 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer"
                    style={
                      selectedCategory === cat
                        ? { backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)' }
                        : { backgroundColor: 'var(--av-surface-2)', color: 'var(--av-muted)' }
                    }
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOnlyFavorites((v) => !v)}
                className="px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 shrink-0 cursor-pointer border"
                style={{
                  backgroundColor: onlyFavorites ? 'rgba(245, 158, 11, 0.15)' : 'var(--av-bg)',
                  borderColor: onlyFavorites ? '#F59E0B' : 'var(--av-border)',
                  color: onlyFavorites ? '#F59E0B' : 'var(--av-muted)',
                }}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Favori</span>
              </button>
            </div>
          </div>

          {recentChannelIds.length > 0 && (
            <div className="text-xs flex items-center gap-2 overflow-x-auto py-1 border-y" style={{ borderColor: 'var(--av-border)' }}>
              <span className="shrink-0 font-medium" style={{ color: 'var(--av-muted)' }}>
                Son:
              </span>
              {recentChannelIds.map((rid) => {
                const found = channels.find((c) => c.id === rid);
                if (!found) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => playChannel(found)}
                    className="px-2 py-1 rounded-md text-xs whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ backgroundColor: 'var(--av-surface-2)', color: 'var(--av-text)' }}
                  >
                    {found.name}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredChannels.map((ch) => {
              const isFav = favoriteChannelIds.includes(ch.id);
              const isSelected = activeChannel?.id === ch.id;
              return (
                <div
                  key={ch.id}
                  className="p-3 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: isSelected ? 'var(--av-accent-soft)' : 'var(--av-bg)',
                    borderColor: isSelected ? 'var(--av-accent)' : 'var(--av-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => playChannel(ch)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border"
                      style={{ backgroundColor: 'var(--av-surface-2)', borderColor: 'var(--av-border)' }}
                    >
                      {ch.logo ? (
                        <img
                          src={ch.logo}
                          alt={ch.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Tv className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--av-text)' }}>
                        {ch.name}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--av-muted)' }}>
                        {ch.group} · {ch.country}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavoriteChannel(ch.id)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                    style={{ color: isFav ? '#F59E0B' : 'var(--av-muted)' }}
                    aria-label={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                  >
                    <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
              );
            })}

            {filteredChannels.length === 0 && (
              <div className="py-10 text-center text-xs" style={{ color: 'var(--av-muted)' }}>
                Eşleşen kanal bulunamadı.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
