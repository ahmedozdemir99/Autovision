import { Activity, Download, Trash2 } from 'lucide-react';
import { DeviceTelemetry } from '../../hooks/useDeviceTelemetry';
import { DiagnosticLogEntry } from '../../types/autovision';
import { sanitizeDiagnosticReport } from '../../utils/parsers';

interface DiagnosticsModuleProps {
  telemetry: DeviceTelemetry;
  logs: DiagnosticLogEntry[];
  onClearLogs: () => void;
  geminiConfigured: boolean;
  youtubeConfigured: boolean;
}

export function DiagnosticsModule({
  telemetry,
  logs,
  onClearLogs,
  geminiConfigured,
  youtubeConfigured,
}: DiagnosticsModuleProps) {
  const handleExportReport = () => {
    const json = sanitizeDiagnosticReport({
      deviceSummary: {
        online: telemetry.online,
        networkType: telemetry.networkType,
        downlinkMbps: telemetry.downlinkMbps,
        deviceMemoryGb: telemetry.deviceMemoryGb,
        cpuCores: telemetry.cpuCores,
        jsHeapMb: telemetry.jsHeapMb,
        webUsbSupported: telemetry.webUsbSupported,
        webBluetoothSupported: telemetry.webBluetoothSupported,
        codecSupport: telemetry.codecSupport,
        geminiConfigured,
        youtubeConfigured,
      },
      logs,
    });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `autovisionx-tanilama-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rows = [
    {
      label: 'Çalışma Ortamı',
      value: 'Web Tarayıcı Prototipi (Native Android APK değil)',
    },
    {
      label: 'Uygulama Sürümü',
      value: 'AutoVision X 1.0.0-alpha',
    },
    {
      label: 'Kullanılabilir Bellek (JS / RAM)',
      value: telemetry.jsHeapMb
        ? `${telemetry.jsHeapMb.used} MB / ${telemetry.jsHeapMb.limit} MB JS Heap${telemetry.deviceMemoryGb ? ` · Cihaz ~${telemetry.deviceMemoryGb} GB` : ''}`
        : telemetry.deviceMemoryGb
          ? `Yaklaşık ${telemetry.deviceMemoryGb} GB (Tarayıcı raporu)`
          : 'Tarayıcı tarafından paylaşılmıyor',
    },
    {
      label: 'İnternet Bağlantısı',
      value: telemetry.online
        ? `Çevrimiçi (${telemetry.networkType || 'standart'}${telemetry.downlinkMbps ? `, ~${telemetry.downlinkMbps} Mbps` : ''})`
        : 'Çevrimdışı',
    },
    {
      label: 'USB / Android Auto Durumu',
      value: telemetry.webUsbSupported
        ? 'WebUSB API mevcut (Android Auto AOAP yalnızca Native Android)'
        : 'WebUSB desteklenmiyor',
    },
    {
      label: 'Medya Oynatma Motoru',
      value: telemetry.hlsJsSupported ? 'HTML5 MediaSource + HLS.js' : 'Temel HTML5 Audio/Video',
    },
    {
      label: 'Codec Desteği (MediaSource)',
      value: `H.264: ${telemetry.codecSupport.h264 ? 'Var' : 'Yok'} · HEVC: ${telemetry.codecSupport.hevc ? 'Var' : 'Yok'} · VP9: ${telemetry.codecSupport.vp9 ? 'Var' : 'Yok'} · AV1: ${telemetry.codecSupport.av1 ? 'Var' : 'Yok'} · AAC: ${telemetry.codecSupport.aac ? 'Var' : 'Yok'}`,
    },
    {
      label: 'Sunucu API Durumu',
      value: `Gemini: ${geminiConfigured ? 'Yapılandırılmış' : 'Anahtar Yok'} · YouTube Data API: ${youtubeConfigured ? 'Yapılandırılmış' : 'Anahtar Yok'}`,
    },
  ];

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Activity className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Bağlantı ve Hata Analizi</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Gerçek tarayıcı/cihaz metrikleri ve kişisel verilerden arındırılmış hata raporu dışa aktarımı
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearLogs}
            className="px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--av-surface-2)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <Trash2 className="w-4 h-4" />
            <span>Kayıtları Temizle</span>
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
          >
            <Download className="w-4 h-4" />
            <span>Raporu Dışa Aktar (JSON)</span>
          </button>
        </div>
      </div>

      {/* Real Telemetry Table */}
      <div
        className="rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        {rows.map((r) => (
          <div
            key={r.label}
            className="p-3 rounded-xl border"
            style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
          >
            <div style={{ color: 'var(--av-muted)' }}>{r.label}</div>
            <div className="font-medium mt-1 font-mono-tabular break-words" style={{ color: 'var(--av-text)' }}>
              {r.value}
            </div>
          </div>
        ))}
      </div>

      {/* Event & Error Log */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
            Uygulama Hata ve Olay Kayıtları ({logs.length})
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
            Henüz kaydedilmiş hata veya olay yok.
          </p>
        ) : (
          <div className="space-y-2 max-h-[340px] overflow-y-auto">
            {logs.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl border text-xs flex flex-wrap items-start justify-between gap-2"
                style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-semibold"
                      style={{
                        color:
                          entry.level === 'error'
                            ? '#F43F5E'
                            : entry.level === 'warning'
                              ? '#F59E0B'
                              : '#10B981',
                      }}
                    >
                      [{entry.level.toUpperCase()}]
                    </span>
                    <span className="font-medium" style={{ color: 'var(--av-text)' }}>
                      {entry.source}
                    </span>
                    {entry.code && (
                      <span className="font-mono-tabular" style={{ color: 'var(--av-muted)' }}>
                        ({entry.code})
                      </span>
                    )}
                  </div>
                  <div style={{ color: 'var(--av-muted)' }}>{entry.message}</div>
                </div>
                <span className="font-mono-tabular shrink-0" style={{ color: 'var(--av-muted)' }}>
                  {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
