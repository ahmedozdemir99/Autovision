import { Star, Radio, Tv, Play, MapPin } from 'lucide-react';
import { STARTER_RADIO_STATIONS, PUBLIC_LEGAL_TEST_CHANNELS } from '../../data/starterMedia';
import { ModuleId, RadioStation, SavedLocation, YoutubeSavedItem } from '../../types/autovision';

interface FavoritesModuleProps {
  favoriteRadioIds: string[];
  favoriteChannelIds: string[];
  youtubeFavorites: YoutubeSavedItem[];
  locations: SavedLocation[];
  onPlayRadio: (station: RadioStation, queue: RadioStation[]) => void;
  onSwitchModule: (id: ModuleId) => void;
}

export function FavoritesModule({
  favoriteRadioIds,
  favoriteChannelIds,
  youtubeFavorites,
  locations,
  onPlayRadio,
  onSwitchModule,
}: FavoritesModuleProps) {
  const favRadios = STARTER_RADIO_STATIONS.filter((r) => favoriteRadioIds.includes(r.id));
  const favChannels = PUBLIC_LEGAL_TEST_CHANNELS.filter((c) => favoriteChannelIds.includes(c.id));

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
          <Star className="w-5 h-5 text-amber-400" />
          <span>Birleşik Favoriler Merkezi</span>
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
          Radyo istasyonları, Canlı TV kanalları, YouTube ve kayıtlı konum kısayollarınız
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Radyo Favorileri */}
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Radio className="w-4 h-4 text-emerald-400" />
            <span>Favori Radyolar ({favRadios.length})</span>
          </div>
          {favRadios.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
              Henüz favori radyo seçilmedi.
            </p>
          ) : (
            <div className="space-y-2">
              {favRadios.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onPlayRadio(r, favRadios)}
                  className="w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                >
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--av-text)' }}>
                      {r.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
                      {r.genre}
                    </div>
                  </div>
                  <Play className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Canlı TV Favorileri */}
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Tv className="w-4 h-4 text-violet-400" />
            <span>Favori TV Kanalları ({favChannels.length})</span>
          </div>
          {favChannels.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
              Henüz favori TV kanalı seçilmedi.
            </p>
          ) : (
            <div className="space-y-2">
              {favChannels.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSwitchModule('tv')}
                  className="w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                >
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--av-text)' }}>
                      {c.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
                      {c.group} · {c.country}
                    </div>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--av-accent)' }}>
                    TV&apos;de Aç
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* YouTube Favorileri */}
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Play className="w-4 h-4 text-rose-400" />
            <span>YouTube Favorileri ({youtubeFavorites.length})</span>
          </div>
          {youtubeFavorites.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
              Henüz favori YouTube öğesi yok.
            </p>
          ) : (
            <div className="space-y-2">
              {youtubeFavorites.map((y) => (
                <button
                  key={y.id}
                  type="button"
                  onClick={() => onSwitchModule('youtube')}
                  className="w-full p-3 rounded-xl border text-left text-xs cursor-pointer"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
                >
                  {y.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Konumlar */}
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <MapPin className="w-4 h-4 text-cyan-400" />
            <span>Kayıtlı Konumlar ({locations.length})</span>
          </div>
          {locations.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
              Navigasyon modülünden Ev veya İş adresi ekleyebilirsiniz.
            </p>
          ) : (
            <div className="space-y-2">
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => onSwitchModule('navigation')}
                  className="w-full p-3 rounded-xl border text-left cursor-pointer"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                >
                  <div className="text-sm font-medium" style={{ color: 'var(--av-text)' }}>
                    {loc.label}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
                    {loc.address}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
