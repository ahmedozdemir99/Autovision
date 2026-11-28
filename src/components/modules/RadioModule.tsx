import { useState } from 'react';
import { Radio, Play, Pause, Star, Plus, Timer, Sliders, Volume2, AlertCircle, Search, Trash2 } from 'lucide-react';
import { STARTER_RADIO_STATIONS } from '../../data/starterMedia';
import { NowPlayingTrack } from '../../hooks/useAudioEngine';
import { EqSettings, RadioStation } from '../../types/autovision';

interface RadioModuleProps {
  currentTrack: NowPlayingTrack | null;
  isPlaying: boolean;
  isBuffering: boolean;
  errorMsg: string | null;
  volume: number;
  onChangeVolume: (v: number) => void;
  onPlayStation: (station: RadioStation, queue: RadioStation[]) => void;
  onTogglePlay: () => void;
  customStations: RadioStation[];
  onAddCustomStation: (station: RadioStation) => void;
  onRemoveCustomStation: (id: string) => void;
  favoriteRadioIds: string[];
  onToggleFavoriteRadio: (id: string) => void;
  sleepMinutesRemaining: number | null;
  onSetSleepTimer: (mins: number | null) => void;
  eq: EqSettings;
  onChangeEq: (eq: EqSettings) => void;
  eqActiveOnCurrentStream: boolean;
}

const EQ_PROFILES: Record<EqSettings['profile'], { bass: number; mid: number; treble: number }> = {
  Dengeli: { bass: 0, mid: 0, treble: 0 },
  'Bas Güçlü': { bass: 7, mid: -1, treble: 2 },
  'Vokal Net': { bass: -2, mid: 5, treble: 3 },
  Akustik: { bass: 3, mid: 2, treble: 4 },
  Özel: { bass: 0, mid: 0, treble: 0 },
};

export function RadioModule({
  currentTrack,
  isPlaying,
  isBuffering,
  errorMsg,
  volume,
  onChangeVolume,
  onPlayStation,
  onTogglePlay,
  customStations,
  onAddCustomStation,
  onRemoveCustomStation,
  favoriteRadioIds,
  onToggleFavoriteRadio,
  sleepMinutesRemaining,
  onSetSleepTimer,
  eq,
  onChangeEq,
  eqActiveOnCurrentStream,
}: RadioModuleProps) {
  const [nameInput, setNameInput] = useState('');
  const [genreInput, setGenreInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [filterFav, setFilterFav] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const allStations = [...STARTER_RADIO_STATIONS, ...customStations];
  const visibleStations = allStations.filter((s) => {
    if (filterFav && !favoriteRadioIds.includes(s.id)) return false;
    if (searchQuery.trim() && !`${s.name} ${s.genre}`.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !/^https?:\/\//i.test(urlInput.trim())) return;
    onAddCustomStation({
      id: `custom-radio-${Date.now()}`,
      name: nameInput.trim(),
      genre: genreInput.trim() || 'Özel Akış',
      country: 'TR',
      streamUrl: urlInput.trim(),
      isCustom: true,
    });
    setNameInput('');
    setGenreInput('');
    setUrlInput('');
  };

  const applyProfile = (profile: EqSettings['profile']) => {
    if (profile === 'Özel') {
      onChangeEq({ ...eq, profile });
      return;
    }
    const preset = EQ_PROFILES[profile];
    onChangeEq({
      profile,
      bassDb: preset.bass,
      midDb: preset.mid,
      trebleDb: preset.treble,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
                  <Radio className="w-5 h-5 text-emerald-400" />
                  <span>İnternet Radyosu</span>
                </h1>
                <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
                  MediaSession &amp; direksiyon medya tuşlarıyla uyumlu canlı ses akışı
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFilterFav((f) => !f)}
                className="px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: filterFav ? 'rgba(245, 158, 11, 0.15)' : 'var(--av-bg)',
                  borderColor: filterFav ? '#F59E0B' : 'var(--av-border)',
                  color: filterFav ? '#F59E0B' : 'var(--av-text)',
                }}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Favoriler ({favoriteRadioIds.length})</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--av-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Radyo veya tür ara..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleStations.map((station) => {
                const isActive = currentTrack?.id === station.id;
                const isFav = favoriteRadioIds.includes(station.id);
                return (
                  <div
                    key={station.id}
                    className="p-3.5 rounded-xl border flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: isActive ? 'var(--av-accent-soft)' : 'var(--av-bg)',
                      borderColor: isActive ? 'var(--av-accent)' : 'var(--av-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => (isActive ? onTogglePlay() : onPlayStation(station, allStations))}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isActive ? 'var(--av-accent)' : 'var(--av-surface-2)',
                          color: isActive ? '#080C12' : 'var(--av-text)',
                        }}
                      >
                        {isActive && isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate" style={{ color: 'var(--av-text)' }}>
                          {station.name}
                        </div>
                        <div className="text-xs truncate" style={{ color: 'var(--av-muted)' }}>
                          {isActive && isBuffering ? 'Bağlanıyor...' : `${station.genre} · ${station.country}`}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteRadio(station.id)}
                        className="w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
                        style={{ color: isFav ? '#F59E0B' : 'var(--av-muted)' }}
                        aria-label="Favori"
                      >
                        <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      {station.isCustom && (
                        <button
                          type="button"
                          onClick={() => onRemoveCustomStation(station.id)}
                          className="w-8 h-9 rounded-lg flex items-center justify-center text-rose-400 cursor-pointer"
                          aria-label="Özel İstasyonu Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleAddStation}
            className="rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
              Özel İnternet Radyosu Ekle (Kalıcı Kayıt)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="İstasyon adı"
                className="sm:col-span-4 px-3 py-2.5 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              />
              <input
                type="text"
                value={genreInput}
                onChange={(e) => setGenreInput(e.target.value)}
                placeholder="Tür (ör. Caz)"
                className="sm:col-span-3 px-3 py-2.5 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Akış URL (https://... .mp3 / .m3u8)"
                className="sm:col-span-5 px-3 py-2.5 rounded-xl border text-xs outline-none"
                style={{
                  backgroundColor: 'var(--av-bg)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
            >
              <Plus className="w-4 h-4" />
              <span>Radyo Listesine Ekle</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div
            className="rounded-2xl border p-4 space-y-4"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
                <Volume2 className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
                <span>Ses Düzeyi &amp; Uyku Zamanlayıcısı</span>
              </div>
              <span className="font-mono-tabular text-xs" style={{ color: 'var(--av-text)' }}>
                %{Math.round(volume * 100)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />

            <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--av-border)' }}>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--av-muted)' }}>
                  <Timer className="w-3.5 h-3.5" />
                  <span>Uyku Zamanlayıcısı</span>
                </span>
                <span style={{ color: 'var(--av-accent)' }}>
                  {sleepMinutesRemaining !== null ? `${sleepMinutesRemaining} dk kaldı` : 'Kapalı'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[null, 15, 30, 45, 60].map((m) => (
                  <button
                    key={String(m)}
                    type="button"
                    onClick={() => onSetSleepTimer(m)}
                    className="px-3 py-1.5 rounded-lg text-xs cursor-pointer border"
                    style={
                      sleepMinutesRemaining === m
                        ? {
                            backgroundColor: 'var(--av-accent-soft)',
                            borderColor: 'var(--av-accent)',
                            color: 'var(--av-accent)',
                          }
                        : {
                            backgroundColor: 'var(--av-bg)',
                            borderColor: 'var(--av-border)',
                            color: 'var(--av-text)',
                          }
                    }
                  >
                    {m === null ? 'Kapat' : `${m} dk`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className="rounded-2xl border p-4 space-y-4"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
                <Sliders className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
                <span>Ekolayzır &amp; Ses Profilleri</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(EQ_PROFILES) as EqSettings['profile'][]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyProfile(p)}
                  className="px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                  style={
                    eq.profile === p
                      ? { backgroundColor: 'var(--av-accent)', color: '#080C12', fontWeight: 600 }
                      : { backgroundColor: 'var(--av-surface-2)', color: 'var(--av-text)' }
                  }
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="space-y-3 text-xs">
              {[
                { key: 'bassDb' as const, label: 'Bas (120 Hz)' },
                { key: 'midDb' as const, label: 'Orta (1 kHz)' },
                { key: 'trebleDb' as const, label: 'Tiz (4.2 kHz)' },
              ].map((band) => (
                <div key={band.key}>
                  <div className="flex justify-between mb-1">
                    <span style={{ color: 'var(--av-muted)' }}>{band.label}</span>
                    <span className="font-mono-tabular" style={{ color: 'var(--av-text)' }}>
                      {eq[band.key] > 0 ? `+${eq[band.key]}` : eq[band.key]} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={eq[band.key]}
                    onChange={(e) =>
                      onChangeEq({ ...eq, profile: 'Özel', [band.key]: Number(e.target.value) })
                    }
                    className="w-full accent-cyan-400"
                  />
                </div>
              ))}
            </div>

            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--av-muted)' }}>
              {eqActiveOnCurrentStream
                ? 'Web Audio API 3 bantlı ekolayzır aktif akış üzerinde çalışıyor.'
                : 'Not: Uzak radyo akışlarında CORS kısıtlamaları nedeniyle tarayıcı doğrudan ses çıkışı kullanır; yerel müzik dosyalarında Web Audio EQ doğrudan uygulanır.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
