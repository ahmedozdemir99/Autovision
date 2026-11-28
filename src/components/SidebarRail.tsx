import { useState } from 'react';
import {
  Home,
  Play,
  Tv,
  Navigation,
  Music,
  Settings,
  Radio,
  Film,
  Bot,
  Gauge,
  FolderOpen,
  Star,
  Cable,
  Palette,
  Activity,
  Code2,
  LayoutGrid,
  X,
} from 'lucide-react';
import { DriveMode, ModuleId } from '../types/autovision';

interface SidebarRailProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  driveMode: DriveMode;
  iconScale: 'compact' | 'standard' | 'large';
}

export const ALL_MODULES: {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: typeof Home;
  parkOnly?: boolean;
}[] = [
  { id: 'home', label: 'Ana Sayfa', shortLabel: 'Ana', icon: Home },
  { id: 'youtube', label: 'YouTube', shortLabel: 'YouTube', icon: Play, parkOnly: true },
  { id: 'tv', label: 'Canlı TV (IPTV)', shortLabel: 'Canlı TV', icon: Tv, parkOnly: true },
  { id: 'navigation', label: 'Navigasyon', shortLabel: 'Harita', icon: Navigation },
  { id: 'music', label: 'Müzik Merkezi', shortLabel: 'Müzik', icon: Music },
  { id: 'radio', label: 'İnternet Radyosu', shortLabel: 'Radyo', icon: Radio },
  { id: 'video', label: 'Yerel Video', shortLabel: 'Video', icon: Film, parkOnly: true },
  { id: 'assistant', label: 'Gemini Asistan', shortLabel: 'Asistan', icon: Bot },
  { id: 'obd', label: 'Araç Bilgileri (OBD-II)', shortLabel: 'OBD-II', icon: Gauge },
  { id: 'files', label: 'Dosya Yöneticisi', shortLabel: 'Dosya', icon: FolderOpen, parkOnly: true },
  { id: 'favorites', label: 'Favoriler', shortLabel: 'Favori', icon: Star },
  { id: 'connection', label: 'Android Auto Merkezi', shortLabel: 'Bağlantı', icon: Cable },
  { id: 'themes', label: 'Tema Mağazası', shortLabel: 'Tema', icon: Palette },
  { id: 'diagnostics', label: 'Tanılama & Hata Analizi', shortLabel: 'Tanılama', icon: Activity },
  { id: 'android', label: 'Native Android Projesi', shortLabel: 'Kotlin', icon: Code2 },
  { id: 'settings', label: 'Ayarlar', shortLabel: 'Ayarlar', icon: Settings },
];

const PRIMARY_RAIL_IDS: ModuleId[] = ['home', 'youtube', 'tv', 'navigation', 'music', 'radio', 'assistant'];

export function SidebarRail({
  activeModule,
  onSelectModule,
  driveMode,
  iconScale,
}: SidebarRailProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const btnDim =
    iconScale === 'large' ? 'w-14 h-14' : iconScale === 'compact' ? 'w-11 h-11' : 'w-12 h-12';
  const iconDim =
    iconScale === 'large' ? 'w-6 h-6' : iconScale === 'compact' ? 'w-5 h-5' : 'w-5 h-5';

  const primaryItems = PRIMARY_RAIL_IDS.map((id) => ALL_MODULES.find((m) => m.id === id)!);

  return (
    <>
      <aside
        className="w-[74px] shrink-0 border-r flex flex-col items-center justify-between py-3 px-2 select-none"
        style={{
          backgroundColor: 'var(--av-surface)',
          borderColor: 'var(--av-border)',
        }}
        aria-label="Ana Modül Çubuğu"
      >
        <div className="flex flex-col items-center gap-2 overflow-y-auto w-full">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const lockedInDrive = driveMode === 'driving' && item.parkOnly;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                title={`${item.label}${lockedInDrive ? ' (Sürüş modunda kilitli)' : ''}`}
                aria-label={item.label}
                className={`${btnDim} rounded-xl flex items-center justify-center transition-colors relative cursor-pointer shrink-0`}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--av-accent-soft)',
                        color: 'var(--av-accent)',
                        border: '1px solid var(--av-accent)',
                      }
                    : {
                        color: lockedInDrive ? 'rgba(148,163,184,0.4)' : 'var(--av-muted)',
                      }
                }
              >
                <Icon className={iconDim} />
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="Tüm Modüller (16)"
            aria-label="Tüm Modülleri Aç"
            className={`${btnDim} rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0`}
            style={{ color: 'var(--av-muted)' }}
          >
            <LayoutGrid className={iconDim} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectModule('settings')}
          title="Ayarlar"
          aria-label="Ayarlar"
          className={`${btnDim} rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0`}
          style={
            activeModule === 'settings'
              ? {
                  backgroundColor: 'var(--av-accent-soft)',
                  color: 'var(--av-accent)',
                  border: '1px solid var(--av-accent)',
                }
              : { color: 'var(--av-muted)' }
          }
        >
          <Settings className={iconDim} />
        </button>
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl border p-6 max-h-[85vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--av-surface)',
              borderColor: 'var(--av-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold" style={{ color: 'var(--av-text)' }}>
                  Tüm Sistem Modülleri
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
                  {driveMode === 'driving'
                    ? 'Sürüş modu etkin: video ve dosya yönetimi güvenlik nedeniyle kilitlidir.'
                    : 'Park modu etkin: tüm desteklenen modüller erişilebilir.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center border cursor-pointer"
                style={{
                  backgroundColor: 'var(--av-surface-2)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {ALL_MODULES.map((mod) => {
                const Icon = mod.icon;
                const active = activeModule === mod.id;
                const locked = driveMode === 'driving' && mod.parkOnly;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      onSelectModule(mod.id);
                      setDrawerOpen(false);
                    }}
                    className="p-4 rounded-xl border text-left flex flex-col gap-2.5 transition-colors cursor-pointer min-h-[96px]"
                    style={{
                      backgroundColor: active ? 'var(--av-accent-soft)' : 'var(--av-surface-2)',
                      borderColor: active ? 'var(--av-accent)' : 'var(--av-border)',
                      opacity: locked ? 0.65 : 1,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <Icon
                        className="w-5 h-5"
                        style={{ color: active ? 'var(--av-accent)' : 'var(--av-text)' }}
                      />
                      {locked && (
                        <span className="text-[11px] font-medium text-amber-400">Park Gerekli</span>
                      )}
                    </div>
                    <span className="text-sm font-medium leading-snug" style={{ color: 'var(--av-text)' }}>
                      {mod.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
