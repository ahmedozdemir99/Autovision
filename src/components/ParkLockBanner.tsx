import { ShieldAlert, Radio, Music, Navigation } from 'lucide-react';
import { ModuleId } from '../types/autovision';

interface ParkLockBannerProps {
  featureName: string;
  onSwitchModule: (id: ModuleId) => void;
}

export function ParkLockBanner({ featureName, onSwitchModule }: ParkLockBannerProps) {
  return (
    <div
      className="rounded-2xl border p-8 max-w-2xl mx-auto my-8 flex flex-col gap-5"
      style={{
        backgroundColor: 'var(--av-surface)',
        borderColor: 'rgba(245, 158, 11, 0.35)',
      }}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15 text-amber-400">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-semibold" style={{ color: 'var(--av-text)' }}>
            {featureName} Sürüş Modunda Kilitli
          </h2>
          <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--av-muted)' }}>
            Sürüş güvenliği ve Android Auto uyumluluk kuralları gereği video, Canlı TV ve dosya yönetimi özellikleri
            araç hareket halindeyken veya park durumu doğrulanamadığında kapalı tutulur. Bu kısıtlama güvenlik
            nedeniyle devre dışı bırakılamaz.
          </p>
        </div>
      </div>

      <div className="pt-2 border-t flex flex-wrap gap-3" style={{ borderColor: 'var(--av-border)' }}>
        <button
          type="button"
          onClick={() => onSwitchModule('radio')}
          className="px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 border cursor-pointer"
          style={{
            backgroundColor: 'var(--av-surface-2)',
            borderColor: 'var(--av-border)',
            color: 'var(--av-text)',
          }}
        >
          <Radio className="w-4 h-4 text-emerald-400" />
          <span>İnternet Radyosuna Geç</span>
        </button>
        <button
          type="button"
          onClick={() => onSwitchModule('music')}
          className="px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 border cursor-pointer"
          style={{
            backgroundColor: 'var(--av-surface-2)',
            borderColor: 'var(--av-border)',
            color: 'var(--av-text)',
          }}
        >
          <Music className="w-4 h-4 text-sky-400" />
          <span>Müzik Merkezine Geç</span>
        </button>
        <button
          type="button"
          onClick={() => onSwitchModule('navigation')}
          className="px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 border cursor-pointer"
          style={{
            backgroundColor: 'var(--av-surface-2)',
            borderColor: 'var(--av-border)',
            color: 'var(--av-text)',
          }}
        >
          <Navigation className="w-4 h-4 text-cyan-400" />
          <span>Navigasyonu Aç</span>
        </button>
      </div>
    </div>
  );
}
