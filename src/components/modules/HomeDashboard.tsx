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
    durationSec > 0 ? Math.min(100, Math.round((currentTimeSec / durationSec) * 100)) : isPlaying ? 38 : 0;

  return (
    <div className="space-y-4">
      {/* Top 2-Column Split matching attached AutoVision X cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Navigation Card (8 cols) */}
        <div
          className="lg:col-span-8 rounded-2xl border relative overflow-hidden min-h-[220px] flex flex-col justify-between p-5"
          style={{
            backgroundColor: 'var(--av-surface)',
            borderColor: 'var(--av-border)',
          }}
        >
          {/* Architectural road grid vector backdrop */}
          <svg
            viewBox="0 0 640 240"
            className="absolute inset-0 w-full h-full opacity-80 pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <g stroke="currentColor" className="text-slate-600/25" strokeWidth="7" strokeLinecap="round">
              <line x1="20" y1="35" x2="620" y2="195" />
              <line x1="25" y1="155" x2="610" y2="215" />
              <line x1="120" y1="225" x2="290" y2="10" />
              <line x1="310" y1="225" x2="465" y2="15" />
              <line x1="5" y1="95" x2="210" y2="15" />
            </g>
            <polyline
              points="75,205 240,115 385,140 560,30"
              fill="none"
              stroke="var(--av-accent)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="240" cy="115" r="14" fill="var(--av-accent)" fillOpacity="0.25" />
            <circle cx="240" cy="115" r="8" fill="#FFFFFF" stroke="var(--av-accent)" strokeWidth="3" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectModule('navigation')}
              className="px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer"
              style={{
                backgroundColor: 'var(--av-bg)',
                borderColor: 'var(--av-border)',
                color: 'var(--av-text)',
              }}
            >
              Navigasyon
            </button>

            <button
              type="button"
              onClick={onRequestGeo}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--av-surface-2)',
                borderColor: 'var(--av-border)',
                color: 'var(--av-text)',
              }}
            >
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--av-accent)' }} />
              <span>{geoPosition ? 'Konum Güncel' : 'Konumu Al'}</span>
            </button>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-4 pt-16">
            <div>
              {geoPosition ? (
                <div className="font-mono-tabular text-xs" style={{ color: 'var(--av-text)' }}>
                  {geoPosition.lat.toFixed(5)}, {geoPosition.lng.toFixed(5)}
                </div>
              ) : (
                <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
                  Sahte rota üretilmez · Google Maps / Waze veya cihaz konumu için Navigasyon&apos;u açın
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelectModule('navigation')}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--av-accent)',
                color: '#080C12',
              }}
            >
              Haritaya Git
            </button>
          </div>
        </div>

        {/* Right: Now Playing Card (4 cols) */}
        <div
          className="lg:col-span-4 rounded-2xl border p-5 flex flex-col justify-between min-h-[220px]"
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

      {/* Middle Row: 4 Primary Customizable Module Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {visibleCards.map((card) => {
          const Icon = CARD_ICON_MAP[card.id] || Play;
          const isParkRestricted =
            driveMode === 'driving' && (card.id === 'youtube' || card.id === 'tv' || card.id === 'video');
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectModule(card.id)}
              className="rounded-2xl border p-5 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer min-h-[124px]"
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

      {/* Secondary Quick Access Strip for System & Engineering Modules */}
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
