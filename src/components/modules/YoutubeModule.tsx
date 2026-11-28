import { useEffect, useState } from 'react';
import { Play, Search, Star, History, ListVideo, AlertCircle, Link2 } from 'lucide-react';
import { DriveMode, ModuleId, YoutubeSavedItem } from '../../types/autovision';
import { extractYoutubeId } from '../../utils/parsers';
import { ParkLockBanner } from '../ParkLockBanner';

interface YoutubeModuleProps {
  driveMode: DriveMode;
  onSwitchModule: (id: ModuleId) => void;
  youtubeConfigured: boolean;
  quotaUsedToday: number;
  quotaLimit: number;
  onUpdateQuota: (used: number, limit: number) => void;
  favorites: YoutubeSavedItem[];
  onToggleFavorite: (item: YoutubeSavedItem) => void;
  pendingYoutubeItem: YoutubeSavedItem | null;
  onClearPendingYoutubeItem: () => void;
  onLog: (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => void;
}

interface SearchResultItem {
  id: string;
  kind: 'video' | 'channel' | 'playlist';
  title: string;
  channelTitle: string;
  publishedAt: string;
  thumbnail: string;
}

const YT_HISTORY_KEY = 'autovisionx_yt_history_v1';

export function YoutubeModule({
  driveMode,
  onSwitchModule,
  youtubeConfigured,
  quotaUsedToday,
  quotaLimit,
  onUpdateQuota,
  favorites,
  onToggleFavorite,
  pendingYoutubeItem,
  onClearPendingYoutubeItem,
  onLog,
}: YoutubeModuleProps) {
  const [searchType, setSearchType] = useState<'video' | 'channel' | 'playlist'>('video');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [lastCached, setLastCached] = useState<boolean | null>(null);
  const [results, setResults] = useState<SearchResultItem[]>([]);

  const [directInput, setDirectInput] = useState('');
  const [activeEmbed, setActiveEmbed] = useState<{ id: string; kind: 'video' | 'playlist'; title: string } | null>(
    null,
  );
  const [history, setHistory] = useState<YoutubeSavedItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(YT_HISTORY_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const openEmbed = (id: string, kind: 'video' | 'playlist', title: string, channelTitle?: string) => {
    setActiveEmbed({ id, kind, title });
    const entry: YoutubeSavedItem = {
      id,
      title,
      channelTitle,
      kind,
      addedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    };
    setHistory((prev) => {
      const next = [entry, ...prev.filter((h) => h.id !== id)].slice(0, 12);
      try {
        localStorage.setItem(YT_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Depolama sınırı
      }
      return next;
    });
  };

  useEffect(() => {
    if (driveMode === 'parked' && pendingYoutubeItem) {
      openEmbed(
        pendingYoutubeItem.id,
        pendingYoutubeItem.kind === 'playlist' ? 'playlist' : 'video',
        pendingYoutubeItem.title,
        pendingYoutubeItem.channelTitle,
      );
      onClearPendingYoutubeItem();
    }
  }, [driveMode, pendingYoutubeItem, onClearPendingYoutubeItem]);

  if (driveMode === 'driving') {
    return <ParkLockBanner featureName="YouTube Video Modülü" onSwitchModule={onSwitchModule} />;
  }

  const handleApiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `/api/youtube/search?q=${encodeURIComponent(query.trim())}&type=${searchType}`,
      );
      const data = await res.json();
      if (typeof data.quotaUsedToday === 'number' && typeof data.quotaLimit === 'number') {
        onUpdateQuota(data.quotaUsedToday, data.quotaLimit);
      }
      if (!res.ok) {
        setSearchError(data.error || 'YouTube araması başarısız oldu.');
        onLog('warning', 'YouTube API', data.error || 'YouTube API yapılandırılmadı');
        setResults([]);
        setLastCached(null);
        return;
      }
      setLastCached(Boolean(data.cached));
      setResults(data.items || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ağ hatası';
      setSearchError(msg);
    } finally {
      setSearching(false);
    }
  };

  const handleOpenDirectUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = extractYoutubeId(directInput);
    if (!parsed) {
      setSearchError('Geçerli bir YouTube video/oynatma listesi URL’si veya 11 haneli video ID girin.');
      return;
    }
    setSearchError(null);
    openEmbed(parsed.id, parsed.kind, `YouTube ${parsed.kind === 'playlist' ? 'Listesi' : 'Videosu'} (${parsed.id})`);
  };

  const embedSrc = activeEmbed
    ? activeEmbed.kind === 'playlist'
      ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(activeEmbed.id)}&rel=0`
      : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeEmbed.id)}?rel=0`
    : null;

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
              <Play className="w-5 h-5 text-rose-500" />
              <span>YouTube Modülü (Resmî API &amp; İzin Verilen Oynatıcı)</span>
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
              Reklam veya DRM atlatma içermez · Yalnızca park halinde telefon veya izinli araç ekranında kullanılır
            </p>
          </div>
          <div className="text-right text-xs space-y-0.5">
            <div style={{ color: youtubeConfigured ? '#10B981' : 'var(--av-muted)' }}>
              {youtubeConfigured ? 'Sunucu API Anahtarı Etkin' : 'Doğrudan Gömülü URL Modu'}
            </div>
            {youtubeConfigured && (
              <div className="font-mono-tabular text-[11px]" style={{ color: 'var(--av-muted)' }}>
                Günlük Kota: {quotaUsedToday}/{quotaLimit}
                {lastCached !== null ? (lastCached ? ' · Önbellekten' : ' · Canlı API') : ''}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleApiSearch} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value as 'video' | 'channel' | 'playlist')}
            className="md:col-span-2 px-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <option value="video">Video</option>
            <option value="channel">Kanal</option>
            <option value="playlist">Oynatma Listesi</option>
          </select>
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--av-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Resmî YouTube Data API v3 ile ara..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs outline-none"
              style={{
                backgroundColor: 'var(--av-bg)',
                borderColor: 'var(--av-border)',
                color: 'var(--av-text)',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="md:col-span-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
          >
            {searching ? 'Aranıyor...' : 'API ile Ara'}
          </button>
        </form>

        <form onSubmit={handleOpenDirectUrl} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-10 relative">
            <Link2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--av-muted)' }} />
            <input
              type="text"
              value={directInput}
              onChange={(e) => setDirectInput(e.target.value)}
              placeholder="Veya YouTube video / oynatma listesi bağlantısı yapıştırın (https://www.youtube.com/watch?v=...)"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs outline-none"
              style={{
                backgroundColor: 'var(--av-bg)',
                borderColor: 'var(--av-border)',
                color: 'var(--av-text)',
              }}
            />
          </div>
          <button
            type="submit"
            className="md:col-span-2 px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--av-surface-2)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            Oynatıcıda Aç
          </button>
        </form>

        {searchError && (
          <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-8 rounded-2xl border overflow-hidden"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="aspect-video bg-black flex items-center justify-center">
            {embedSrc ? (
              <iframe
                src={embedSrc}
                title={activeEmbed?.title || 'YouTube Oynatıcı'}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="text-center p-6">
                <Play className="w-10 h-10 text-slate-500 mx-auto mb-2" />
                <p className="text-sm text-slate-200">Resmî Gömülü YouTube Oynatıcı</p>
                <p className="text-xs text-slate-400 mt-1">
                  Kalite seçimi ve tam ekran denetimleri doğrudan YouTube gömülü oynatıcı arayüzü üzerinden sağlanır.
                </p>
              </div>
            )}
          </div>

          {activeEmbed && (
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold truncate" style={{ color: 'var(--av-text)' }}>
                {activeEmbed.title}
              </div>
              <button
                type="button"
                onClick={() =>
                  onToggleFavorite({
                    id: activeEmbed.id,
                    title: activeEmbed.title,
                    kind: activeEmbed.kind,
                    addedAt: new Date().toLocaleDateString('tr-TR'),
                  })
                }
                className="px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: favorites.some((f) => f.id === activeEmbed.id) ? '#F59E0B' : 'var(--av-text)',
                }}
              >
                <Star
                  className="w-3.5 h-3.5"
                  fill={favorites.some((f) => f.id === activeEmbed.id) ? 'currentColor' : 'none'}
                />
                <span>Favorilere Kaydet</span>
              </button>
            </div>
          )}

          {results.length > 0 && (
            <div className="p-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ borderColor: 'var(--av-border)' }}>
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.kind === 'video' || item.kind === 'playlist') {
                      openEmbed(item.id, item.kind, item.title, item.channelTitle);
                    }
                  }}
                  className="p-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                >
                  {item.thumbnail && (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-20 h-12 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium line-clamp-2" style={{ color: 'var(--av-text)' }}>
                      {item.title}
                    </div>
                    <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--av-muted)' }}>
                      {item.channelTitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div
            className="rounded-2xl border p-4 space-y-2.5"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
              <ListVideo className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
              <span>Favori Videolar &amp; Listeler ({favorites.length})</span>
            </div>
            {favorites.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
                Henüz favori eklenmedi.
              </p>
            ) : (
              <div className="space-y-2">
                {favorites.map((fav) => (
                  <button
                    key={fav.id}
                    type="button"
                    onClick={() => openEmbed(fav.id, fav.kind === 'playlist' ? 'playlist' : 'video', fav.title)}
                    className="w-full p-2.5 rounded-xl border text-left text-xs cursor-pointer"
                    style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
                  >
                    {fav.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className="rounded-2xl border p-4 space-y-2.5"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
              <History className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
              <span>İzleme Geçmişi</span>
            </div>
            {history.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
                Henüz video açılmadı.
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => openEmbed(h.id, h.kind === 'playlist' ? 'playlist' : 'video', h.title)}
                    className="w-full p-2.5 rounded-xl border text-left text-xs flex justify-between gap-2 cursor-pointer"
                    style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                  >
                    <span className="truncate" style={{ color: 'var(--av-text)' }}>
                      {h.title}
                    </span>
                    <span className="font-mono-tabular shrink-0" style={{ color: 'var(--av-muted)' }}>
                      {h.addedAt}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
