import { Settings, Cpu, BatteryCharging, RotateCcw } from 'lucide-react';

interface SettingsModuleProps {
  bufferSec: number;
  onChangeBufferSec: (sec: number) => void;
  onResetPreferences: () => void;
}

export function SettingsModule({
  bufferSec,
  onChangeBufferSec,
  onResetPreferences,
}: SettingsModuleProps) {
  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
          <Settings className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
          <span>Sistem Ayarları ve Optimizasyon</span>
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
          Snapdragon 685 &amp; HyperOS 2.0.212.0 uyumluluk yönergeleri ve oynatma tampon tercihleri
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Cpu className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
            <span>Snapdragon 685 Bellek &amp; Tampon Politikası</span>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span style={{ color: 'var(--av-muted)' }}>Varsayılan Akış Tamponu</span>
              <span className="font-mono-tabular" style={{ color: 'var(--av-text)' }}>
                {bufferSec} sn
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              step={5}
              value={bufferSec}
              onChange={(e) => onChangeBufferSec(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--av-muted)' }}>
            Native Android projesinde yalnızca ARM64 (<code className="font-mono-tabular">arm64-v8a</code>) ABI
            derlenir; R8/Proguard ve asenkron medya yükleme aktiftir. Gerçek FPS ve RAM değerleri cihaz üzerinde Android
            Profiler ile ölçülmeden kesin başarı oranı iddia edilmez.
          </p>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <BatteryCharging className="w-4 h-4 text-emerald-400" />
            <span>HyperOS 2.0.212.0 Güç Yönetimi Rehberi</span>
          </div>
          <ul className="text-xs space-y-1.5 list-disc list-inside leading-relaxed" style={{ color: 'var(--av-muted)' }}>
            <li>
              <strong style={{ color: 'var(--av-text)' }}>Pil Tasarrufu:</strong> Ayarlar &gt; Uygulamalar &gt;
              AutoVision X &gt; Kısıtlama yok seçeneğini işaretleyin.
            </li>
            <li>
              <strong style={{ color: 'var(--av-text)' }}>Ön Plan Medya Servisi:</strong>{' '}
              <code className="font-mono-tabular">foregroundServiceType=&quot;mediaPlayback&quot;</code> telefon ekranı
              kapandığında sesin kesilmesini engeller.
            </li>
            <li>
              <strong style={{ color: 'var(--av-text)' }}>USB Veri Kablosu:</strong> Opel Astra K R 4.0 IntelliLink
              projeksiyonu için yalnızca veri destekli kaliteli USB-A — USB-C kablo kullanın.
            </li>
          </ul>
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
          Tema, kart düzeni ve kayıtlı favori tercihlerini varsayılana sıfırlayın.
        </div>
        <button
          type="button"
          onClick={onResetPreferences}
          className="px-4 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          style={{
            backgroundColor: 'var(--av-surface-2)',
            borderColor: 'var(--av-border)',
            color: 'var(--av-text)',
          }}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Tercihleri Sıfırla</span>
        </button>
      </div>
    </div>
  );
}
