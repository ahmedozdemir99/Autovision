import {
  Play,
  Tv,
  Radio,
  Gauge,
  Navigation,
  AudioLines,
  Pause,
  SkipBack,
  SkipForward,
  Bot,
  Cable,
  Palette,
  Activity,
  Code2,
  MapPin,
  Lock,
  FolderOpen,
  Star,
} from 'lucide-react';
import { NowPlayingTrack } from '../../hooks/useAudioEngine';
import { DashboardCardConfig, DriveMode, ModuleId } from '../../types/autovision';

interface HomeDashboardProps {
  driveMode: DriveMode;
  cards: DashboardCardConfig[];
  onSelectModule: (id: ModuleId) => void;
  currentTrack: NowPlayingTrack | null;
  isPlaying: boolean;
  currentTimeSec: number;
  durationSec: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  geoPosition: { lat: number; lng: number } | null;
  onRequestGeo: () => void;
}

const CARD_ICON_MAP: Partial<Record<ModuleId, typeof Play>> = {
  youtube: Play,
  tv: Tv,
  radio: Radio,
  obd: Gauge,
  music: AudioLines,
  navigation: Navigation,
  assistant: Bot,
  connection: Cable,
  files: FolderOpen,
  favorites: Star,
};

export function HomeDashboard({
  driveMode,
  cards,
  onSelectModule,
  currentTrack,
  isPlaying,
  currentTimeSec,
  durationSec,
  onTogglePlay,
  onPrev,
  onNext,
  geoPosition,
  onRequestGeo,
}: HomeDashboardProps) {
  const visibleCards = cards.filter((c) => c.visible);
  const progressPct =
    durationSec > 0 ? Math.min(100, Math.round((currentTimeSec / durationSec) * 100)) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-8 rounded-2xl border p-4 flex flex-col justify-center gap-4" style={{backgroundColor:'var(--av-surface)',borderColor:'var(--av-border)'}}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{backgroundColor:'var(--av-accent-soft)',color:'var(--av-accent)'}}><Navigation className="w-6 h-6" /></div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold" style={{color:'var(--av-text)'}}>Navigasyon</h2>
              <p className="text-xs mt-1" style={{color:'var(--av-muted)'}}>{geoPosition ? 'Konum alındı' : 'Google Maps · Waze'}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={()=>onSelectModule('navigation')} className="flex-1 min-h-11 rounded-xl px-3 text-sm font-semibold" style={{backgroundColor:'var(--av-accent)',color:'#080C12'}}>Haritayı aç</button>
            <button type="button" onClick={onRequestGeo} className="min-h-11 rounded-xl border px-3 flex items-center justify-center gap-2 text-xs" style={{borderColor:'var(--av-border)',color:'var(--av-text)'}}><MapPin className="w-4 h-4" />{geoPosition?'Konumu yenile':'Konumu al'}</button>
          </div>
        </section>

        <div
          className="lg:col-span-4 rounded-2xl border p-5 flex flex-col justify-between min-h-[170px]"
          style={{
            backgroundColor: 'var(--av-surface)',
            borderColor: 'var(--av-border)',
          }}
        >
          <div>
            <div className="text-xs font-medium tracking-wide" style={{ color: 'var(--av-muted)' }}>
              ŞİMDİ ÇALIYOR
            </div>

            <div className="mt-4 flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => onSelectModule(currentTrack?.sourceType === 'radio' ? 'radio' : 'music')}
                className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--av-accent-soft)',
                  color: 'var(--av-accent)',
                }}
                aria-label="Müzik Merkezini Aç"
              >
                <AudioLines className="w-7 h-7" />
              </button>
              <div className="min-w-0">
                <div className="text-base font-semibold truncate" style={{ color: 'var(--av-text)' }}>
                  {currentTrack ? currentTrack.title : 'Müzik merkezi'}
                </div>
                <div className="text-xs truncate mt-0.5" style={{ color: 'var(--av-muted)' }}>
                  {currentTrack ? currentTrack.subtitle : 'Radyo veya yerel ses seçin'}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={onPrev}
                className="w-11 h-11 rounded-xl flex items-center justify-center hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--av-text)' }}
                aria-label="Önceki Parça"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentTrack) {
                    onTogglePlay();
                  } else {
                    onSelectModule('radio');
                  }
                }}
                className="w-12 h-12 rounded-xl flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--av-surface-2)',
                  color: 'var(--av-text)',
                  border: '1px solid var(--av-border)',
                }}
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={onNext}
                className="w-11 h-11 rounded-xl flex items-center justify-center hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--av-text)' }}
                aria-label="Sonraki Parça"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--av-surface-2)' }}>
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: 'var(--av-accent)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {visibleCards.map((card) => {
          const Icon = CARD_ICON_MAP[card.id] || Play;
          const isParkRestricted =
            driveMode === 'driving' &&
            (card.id === 'youtube' || card.id === 'tv' || card.id === 'video' || card.id === 'files');
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectModule(card.id)}
              className="rounded-2xl border p-3 sm:p-5 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer min-h-[124px]"
              style={{
                backgroundColor: 'var(--av-surface)',
                borderColor: 'var(--av-border)',
              }}
            >
              <div className="flex items-start justify-between">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: card.accentColor, color: '#FFFFFF' }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                {isParkRestricted && (
                  <span className="text-[11px] font-medium text-amber-400 flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Park</span>
                  </span>
                )}
              </div>

              <div>
                <div className="text-base font-semibold" style={{ color: 'var(--av-text)' }}>
                  {card.title}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
                  {card.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { id: 'assistant' as ModuleId, title: 'Gemini Asistan', sub: 'Türkçe sesli komut', icon: Bot },
          { id: 'connection' as ModuleId, title: 'Android Auto', sub: 'Astra K uyumluluk', icon: Cable },
          { id: 'themes' as ModuleId, title: 'Tema Mağazası', sub: '9 özgün kokpit', icon: Palette },
          { id: 'diagnostics' as ModuleId, title: 'Hata Analizi', sub: 'Gerçek tanılama', icon: Activity },
          { id: 'android' as ModuleId, title: 'Native Android', sub: 'Kotlin + Compose ZIP', icon: Code2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className="rounded-xl border px-4 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--av-surface)',
                borderColor: 'var(--av-border)',
              }}
            >
              <Icon className="w-5 h-5 shrink-0" style={{ color: 'var(--av-accent)' }} />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate" style={{ color: 'var(--av-text)' }}>
                  {item.title}
                </div>
                <div className="text-xs truncate" style={{ color: 'var(--av-muted)' }}>
                  {item.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
