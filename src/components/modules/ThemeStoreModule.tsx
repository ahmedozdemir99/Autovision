import { Palette, ArrowUp, ArrowDown, Eye, EyeOff, Monitor } from 'lucide-react';
import { AUTOMOTIVE_THEMES } from '../../data/themes';
import { DashboardCardConfig, IconScale, ScreenInch, ThemeId } from '../../types/autovision';

interface ThemeStoreModuleProps {
  activeThemeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  isDark: boolean;
  onToggleDark: () => void;
  cards: DashboardCardConfig[];
  onMoveCard: (index: number, dir: -1 | 1) => void;
  onToggleCardVisibility: (index: number) => void;
  iconScale: IconScale;
  onChangeIconScale: (scale: IconScale) => void;
  screenInch: ScreenInch | 'full';
  onChangeScreenInch: (inch: ScreenInch | 'full') => void;
}

export function ThemeStoreModule({
  activeThemeId,
  onSelectTheme,
  isDark,
  onToggleDark,
  cards,
  onMoveCard,
  onToggleCardVisibility,
  iconScale,
  onChangeIconScale,
  screenInch,
  onChangeScreenInch,
}: ThemeStoreModuleProps) {
  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Palette className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Tema Mağazası &amp; Kokpit Kişiselleştirme</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            9 özgün otomotiv teması · Gündüz/Gece modu · Kart sıralama ve 7&quot;–12&quot; ekran uyarlama
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          {isDark ? 'Gündüz Temasına Geç' : 'Gece Temasına Geç'}
        </button>
      </div>

      {/* 9 Themes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {AUTOMOTIVE_THEMES.map((theme) => {
          const active = activeThemeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onSelectTheme(theme.id)}
              className="rounded-2xl border p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--av-accent-soft)' : 'var(--av-surface)',
                borderColor: active ? theme.accentHex : 'var(--av-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
                  {theme.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-4 h-4 rounded-full border border-white/20"
                    style={{ backgroundColor: isDark ? theme.darkBg : theme.lightBg }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-white/20"
                    style={{ backgroundColor: isDark ? theme.darkSurface : theme.lightSurface }}
                  />
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: theme.accentHex }}
                  />
                </div>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--av-muted)' }}>
                {theme.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Card Layout & Display Scaling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-7 rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
            Ana Ekran Kart Sırası ve Görünürlüğü
          </div>
          <div className="space-y-2">
            {cards.map((card, idx) => (
              <div
                key={card.id}
                className="p-3 rounded-xl border flex items-center justify-between gap-3"
                style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-sm"
                    style={{ backgroundColor: card.accentColor }}
                  />
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--av-text)' }}>
                      {card.title}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
                      {card.subtitle}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveCard(idx, -1)}
                    className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-40"
                    style={{ borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
                    aria-label="Yukarı Taşı"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === cards.length - 1}
                    onClick={() => onMoveCard(idx, 1)}
                    className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-40"
                    style={{ borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
                    aria-label="Aşağı Taşı"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCardVisibility(idx)}
                    className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{
                      borderColor: 'var(--av-border)',
                      color: card.visible ? 'var(--av-accent)' : 'var(--av-muted)',
                    }}
                    aria-label={card.visible ? 'Gizle' : 'Göster'}
                  >
                    {card.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="lg:col-span-5 rounded-2xl border p-4 space-y-4"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div>
            <div className="text-sm font-semibold mb-2" style={{ color: 'var(--av-text)' }}>
              İkon Boyutu (Dokunmatik Hedef)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'compact' as IconScale, label: 'Kompakt' },
                { id: 'standard' as IconScale, label: 'Standart' },
                { id: 'large' as IconScale, label: 'Büyük' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeIconScale(opt.id)}
                  className="py-2.5 rounded-xl text-xs font-medium border cursor-pointer"
                  style={
                    iconScale === opt.id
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
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t" style={{ borderColor: 'var(--av-border)' }}>
            <div className="text-sm font-semibold mb-2 flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
              <Monitor className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
              <span>Multimedya Ekran Ölçüsü Önizleme</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['full', '7', '8', '9', '10', '12'] as const).map((inch) => (
                <button
                  key={inch}
                  type="button"
                  onClick={() => onChangeScreenInch(inch)}
                  className="py-2 rounded-xl text-xs font-mono-tabular border cursor-pointer"
                  style={
                    screenInch === inch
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
                  {inch === 'full' ? 'Tam Ekran' : `${inch} inç`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
