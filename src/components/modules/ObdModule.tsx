import { useState } from 'react';
import { Gauge, Bluetooth, ShieldCheck, AlertCircle } from 'lucide-react';
import { DeviceTelemetry } from '../../hooks/useDeviceTelemetry';

interface ObdModuleProps {
  telemetry: DeviceTelemetry;
  onLog: (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => void;
}

interface ObdReadingState {
  rpm: number | null;
  speedKmh: number | null;
  coolantTempC: number | null;
  batteryVoltage: string | null;
  engineLoadPct: number | null;
}

const READ_ONLY_SENSORS = [
  { id: 'rpm' as const, label: 'Motor Devri', pid: 'Mode 01 · PID 0C', unit: 'RPM' },
  { id: 'speedKmh' as const, label: 'Araç Hızı', pid: 'Mode 01 · PID 0D', unit: 'km/sa' },
  { id: 'coolantTempC' as const, label: 'Motor Sıcaklığı', pid: 'Mode 01 · PID 05', unit: '°C' },
  { id: 'batteryVoltage' as const, label: 'Akü Voltajı', pid: 'ELM327 · ATRV', unit: 'V' },
  { id: 'fuel' as const, label: 'Yakıt Tüketimi', pid: 'MAF / PID 10', unit: 'L/100km' },
  { id: 'engineLoadPct' as const, label: 'Motor Yükü', pid: 'Mode 01 · PID 04', unit: '%' },
  { id: 'dtc' as const, label: 'Arıza Kodları (DTC)', pid: 'Mode 03 (Salt-Okunur)', unit: 'Kod' },
  { id: 'trip' as const, label: 'Seyahat İstatistikleri', pid: 'Oturum Süresi / Mesafe', unit: 'Özet' },
];

export function ObdModule({ telemetry, onLog }: ObdModuleProps) {
  const [statusMessage, setStatusMessage] = useState<string>(
    'OBD-II adaptörü bağlı değil. Gerçek dışı sensör verisi üretilmez.',
  );
  const [pairedDeviceName, setPairedDeviceName] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [readings, setReadings] = useState<ObdReadingState>({
    rpm: null,
    speedKmh: null,
    coolantTempC: null,
    batteryVoltage: null,
    engineLoadPct: null,
  });

  const parseElmResponse = (raw: string) => {
    const clean = raw.replace(/\s+/g, '').toUpperCase();
    const rpmIdx = clean.indexOf('410C');
    if (rpmIdx !== -1 && clean.length >= rpmIdx + 8) {
      const a = parseInt(clean.slice(rpmIdx + 4, rpmIdx + 6), 16);
      const b = parseInt(clean.slice(rpmIdx + 6, rpmIdx + 8), 16);
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        setReadings((prev) => ({ ...prev, rpm: Math.round((a * 256 + b) / 4) }));
      }
    }
    const spdIdx = clean.indexOf('410D');
    if (spdIdx !== -1 && clean.length >= spdIdx + 6) {
      const s = parseInt(clean.slice(spdIdx + 4, spdIdx + 6), 16);
      if (!Number.isNaN(s)) setReadings((prev) => ({ ...prev, speedKmh: s }));
    }
    const tempIdx = clean.indexOf('4105');
    if (tempIdx !== -1 && clean.length >= tempIdx + 6) {
      const t = parseInt(clean.slice(tempIdx + 4, tempIdx + 6), 16);
      if (!Number.isNaN(t)) setReadings((prev) => ({ ...prev, coolantTempC: t - 40 }));
    }
    const loadIdx = clean.indexOf('4104');
    if (loadIdx !== -1 && clean.length >= loadIdx + 6) {
      const l = parseInt(clean.slice(loadIdx + 4, loadIdx + 6), 16);
      if (!Number.isNaN(l)) setReadings((prev) => ({ ...prev, engineLoadPct: Math.round((l * 100) / 255) }));
    }
    const voltMatch = raw.match(/(\d{2}\.\d)V/i);
    if (voltMatch) {
      setReadings((prev) => ({ ...prev, batteryVoltage: voltMatch[1] }));
    }
  };

  const handleScanObd = async () => {
    const bt = (navigator as unknown as {
      bluetooth?: {
        requestDevice: (opts: unknown) => Promise<{
          name?: string;
          gatt?: {
            connect: () => Promise<{
              getPrimaryService: (uuid: string) => Promise<{
                getCharacteristics: () => Promise<Array<{
                  properties: { notify?: boolean; write?: boolean; writeWithoutResponse?: boolean };
                  startNotifications: () => Promise<void>;
                  addEventListener: (evt: string, fn: (e: { target: { value: DataView } }) => void) => void;
                  writeValue: (val: BufferSource) => Promise<void>;
                }>>;
              }>;
            }>;
          };
        }>;
      };
    }).bluetooth;

    if (!bt) {
      const msg =
        'Bu tarayıcı Web Bluetooth API desteklemiyor veya HTTPS/izin kısıtlaması altında. Gerçek Bluetooth RFCOMM OBD-II bağlantısı Native Android modülü (ObdReadOnlyClient.kt) üzerinden sağlanır.';
      setStatusMessage(msg);
      onLog('warning', 'OBD-II', msg, 'WEB_BT_UNSUPPORTED');
      return;
    }

    setScanning(true);
    try {
      const serviceUuids = [
        '0000fff0-0000-1000-8000-00805f9b34fb',
        '0000ffe0-0000-1000-8000-00805f9b34fb',
        '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
      ];
      const device = await bt.requestDevice({
        acceptAllDevices: true,
        optionalServices: serviceUuids,
      });
      setPairedDeviceName(device.name || 'ELM327 Adaptörü');

      if (!device.gatt) {
        setStatusMessage('Cihaz seçildi ancak GATT servisi bulunamadı.');
        return;
      }

      const server = await device.gatt.connect();
      let foundService = null;
      for (const uuid of serviceUuids) {
        foundService = await server.getPrimaryService(uuid).catch(() => null);
        if (foundService) break;
      }

      if (!foundService) {
        setStatusMessage(
          'BLE adaptöre bağlanıldı ancak standart ELM327 GATT servisi (FFF0/FFE0/Nordic UART) bulunamadı. Klasik Bluetooth SPP/RFCOMM adaptörler Native Android uygulamasında desteklenir.',
        );
        return;
      }

      const chars = await foundService.getCharacteristics();
      const notifyChar = chars.find((c) => c.properties.notify);
      const writeChar = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse);

      if (!notifyChar || !writeChar) {
        setStatusMessage('GATT okuma/yazma karakteristikleri uyumsuz.');
        return;
      }

      await notifyChar.startNotifications();
      const decoder = new TextDecoder();
      notifyChar.addEventListener('characteristicvaluechanged', (evt) => {
        const text = decoder.decode(evt.target.value);
        parseElmResponse(text);
      });

      const encoder = new TextEncoder();
      for (const cmd of ['ATZ\r', 'ATE0\r', 'ATRV\r', '010C\r', '010D\r', '0105\r', '0104\r']) {
        await writeChar.writeValue(encoder.encode(cmd));
      }

      setStatusMessage('Salt-okunur BLE OBD-II sorguları gönderildi. Yanıt veren PID verileri gerçek zamanlı işlenir.');
      onLog('info', 'OBD-II', `BLE OBD-II bağlandı: ${device.name || 'ELM327'}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Eşleştirme iptal edildi.';
      setStatusMessage(`OBD-II bağlantısı kurulamadı: ${msg}`);
      onLog('warning', 'OBD-II', msg);
    } finally {
      setScanning(false);
    }
  };

  const renderValue = (id: typeof READ_ONLY_SENSORS[number]['id']) => {
    switch (id) {
      case 'rpm':
        return readings.rpm !== null ? String(readings.rpm) : '— —';
      case 'speedKmh':
        return readings.speedKmh !== null ? String(readings.speedKmh) : '— —';
      case 'coolantTempC':
        return readings.coolantTempC !== null ? String(readings.coolantTempC) : '— —';
      case 'batteryVoltage':
        return readings.batteryVoltage !== null ? readings.batteryVoltage : '— —';
      case 'engineLoadPct':
        return readings.engineLoadPct !== null ? String(readings.engineLoadPct) : '— —';
      default:
        return '— —';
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {READ_ONLY_SENSORS.map((sensor) => {
          const val = renderValue(sensor.id);
          const hasData = val !== '— —';
          return (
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
                <span
                  className="font-mono-tabular text-lg font-semibold"
                  style={{ color: hasData ? 'var(--av-accent)' : 'var(--av-muted)' }}
                >
                  {val}
                </span>
                <span className="text-xs" style={{ color: 'var(--av-muted)' }}>
                  {hasData ? sensor.unit : `Bağlı Değil (${sensor.unit})`}
                </span>
              </div>
            </div>
          );
        })}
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
