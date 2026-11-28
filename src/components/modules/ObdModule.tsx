import { useState } from 'react';
import { Gauge, Bluetooth, ShieldCheck, AlertCircle } from 'lucide-react';
import { DeviceTelemetry } from '../../hooks/useDeviceTelemetry';

interface ObdModuleProps {
  telemetry: DeviceTelemetry;
  onLog: (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => void;
}

const READ_ONLY_SENSORS = [
  { id: 'rpm', label: 'Motor Devri', pid: 'Mode 01 · PID 0C', unit: 'RPM' },
  { id: 'speed', label: 'Araç Hızı', pid: 'Mode 01 · PID 0D', unit: 'km/sa' },
  { id: 'coolant', label: 'Motor Sıcaklığı', pid: 'Mode 01 · PID 05', unit: '°C' },
  { id: 'battery', label: 'Akü Voltajı', pid: 'ELM327 · ATRV', unit: 'V' },
  { id: 'fuel', label: 'Yakıt Tüketimi', pid: 'MAF / PID 10', unit: 'L/100km' },
  { id: 'load', label: 'Motor Yükü', pid: 'Mode 01 · PID 04', unit: '%' },
  { id: 'dtc', label: 'Arıza Kodları (DTC)', pid: 'Mode 03 (Salt-Okunur)', unit: 'Kod' },
  { id: 'trip', label: 'Seyahat İstatistikleri', pid: 'Oturum Süresi / Mesafe', unit: 'Özet' },
];

export function ObdModule({ telemetry, onLog }: ObdModuleProps) {
  const [statusMessage, setStatusMessage] = useState<string>(
    'OBD-II adaptörü bağlı değil. Gerçek dışı sensör verisi üretilmez.',
  );
  const [pairedDeviceName, setPairedDeviceName] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const handleScanObd = async () => {
    const bt = (navigator as unknown as { bluetooth?: { requestDevice: (opts: unknown) => Promise<{ name?: string }> } })
      .bluetooth;
    if (!bt) {
      const msg =
        'Bu tarayıcı Web Bluetooth API desteklemiyor veya HTTPS/izin kısıtlaması altında. Gerçek Bluetooth RFCOMM OBD-II bağlantısı Native Android modülü (ObdReadOnlyClient.kt) üzerinden sağlanır.';
      setStatusMessage(msg);
      onLog('warning', 'OBD-II', msg, 'WEB_BT_UNSUPPORTED');
      return;
    }

    setScanning(true);
    try {
      const device = await bt.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['0000fff0-0000-1000-8000-00805f9b34fb'],
      });
      setPairedDeviceName(device.name || 'Bilinmeyen ELM327 Adaptörü');
      setStatusMessage(
        'Cihaz eşleştirme penceresi tamamlandı; tarayıcı üzerinden klasik SPP/RFCOMM seri protokolü desteklenmediği için canlı PID akışı Native Android uygulamasında yapılır.',
      );
      onLog('info', 'OBD-II', `Bluetooth cihazı seçildi: ${device.name || 'Adsız'}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Eşleştirme iptal edildi.';
      setStatusMessage(`OBD-II taraması tamamlanamadı: ${msg}`);
      onLog('warning', 'OBD-II', msg);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Gauge className="w-5 h-5 text-amber-400" />
            <span>Araç Bilgileri &amp; OBD-II (Salt-Okunur)</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Opel Astra K 1.6 CDTI · Yalnızca veri okuma (ECU yazma, kodlama veya arıza silme devre dışı)
          </p>
        </div>

        <button
          type="button"
          onClick={handleScanObd}
          disabled={scanning}
          className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          <Bluetooth className="w-4 h-4" />
          <span>{scanning ? 'Taranıyor...' : 'Bluetooth OBD-II Tara'}</span>
        </button>
      </div>

      <div
        className="rounded-2xl border p-4 flex items-start gap-3 text-xs"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold" style={{ color: 'var(--av-text)' }}>
            {pairedDeviceName ? `Seçili Adaptör: ${pairedDeviceName}` : 'OBD-II Bağlantısı Yok'}
          </div>
          <div style={{ color: 'var(--av-muted)' }}>{statusMessage}</div>
          <div style={{ color: 'var(--av-muted)' }}>
            Tarayıcı Web Bluetooth Desteği: {telemetry.webBluetoothSupported ? 'Var (BLE)' : 'Yok'} · Klasik ELM327
            RFCOMM desteği Native Android projesi içindeki <code className="font-mono-tabular">ObdReadOnlyClient.kt</code> sınıfındadır.
          </div>
        </div>
      </div>

      {/* 8 Read-Only Sensor Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {READ_ONLY_SENSORS.map((sensor) => (
          <div
            key={sensor.id}
            className="rounded-2xl border p-4 flex flex-col justify-between gap-3"
            style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
          >
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--av-text)' }}>
                {sensor.label}
              </div>
              <div className="text-[11px] font-mono-tabular mt-0.5" style={{ color: 'var(--av-muted)' }}>
                {sensor.pid}
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-2 border-t" style={{ borderColor: 'var(--av-border)' }}>
              <span className="font-mono-tabular text-lg font-semibold" style={{ color: 'var(--av-muted)' }}>
                — —
              </span>
              <span className="text-xs" style={{ color: 'var(--av-muted)' }}>
                Bağlı Değil ({sensor.unit})
              </span>
            </div>
          </div>
        ))}
      </div>

      <div
        className="rounded-2xl border p-4 flex items-start gap-3 text-xs"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div style={{ color: 'var(--av-muted)' }}>
          <strong style={{ color: 'var(--av-text)' }}>Güvenlik İlkesi:</strong> İlk sürüm yalnızca salt-okunur PID
          sorgularına (Mode 01 / Mode 03 / ATRV) izin verir. ECU yazma, kodlama ve arıza kodu silme (Mode 04)
          engellenmiştir.
        </div>
      </div>
    </div>
  );
}
