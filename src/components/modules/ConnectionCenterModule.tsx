import { useState } from 'react';
import { Cable, Usb, ShieldAlert, CheckCircle2, Info, ExternalLink } from 'lucide-react';
import {
  AA_VS_AAOS_COMPARISON,
  MODULE_READINESS_MATRIX,
  TARGET_HARDWARE_PROFILE,
} from '../../data/platformMatrix';
import { DeviceTelemetry } from '../../hooks/useDeviceTelemetry';
import { ReadinessStatus } from '../../types/autovision';

interface ConnectionCenterModuleProps {
  telemetry: DeviceTelemetry;
  onLog: (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => void;
}

function statusStyle(status: ReadinessStatus) {
  switch (status) {
    case 'Çalışan':
      return { color: '#10B981' };
    case 'Test Edilmemiş':
      return { color: '#38BDF8' };
    case 'Geliştirme Aşamasında':
      return { color: '#F59E0B' };
    case 'Platform Tarafından Desteklenmiyor':
      return { color: '#F43F5E' };
  }
}

export function ConnectionCenterModule({ telemetry, onLog }: ConnectionCenterModuleProps) {
  const [usbResult, setUsbResult] = useState<string>(
    'WebUSB cihaz taraması henüz başlatılmadı. Tarayıcı güvenlik kısıtı gereği Android Auto AOAP projeksiyonu yalnızca Native Android USB Host/Accessory katmanında çalışır.',
  );

  const probeWebUsb = async () => {
    const usb = (navigator as unknown as { usb?: { requestDevice: (opts: unknown) => Promise<{ productName?: string }> } })
      .usb;
    if (!usb) {
      const msg = 'Bu tarayıcı WebUSB API sunmuyor.';
      setUsbResult(msg);
      onLog('warning', 'WebUSB', msg);
      return;
    }
    try {
      const device = await usb.requestDevice({ filters: [] });
      const msg = `USB cihazı algılandı: ${device.productName || 'Bilinmeyen USB Aygıtı'}`;
      setUsbResult(msg);
      onLog('info', 'WebUSB', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'USB seçimi iptal edildi.';
      setUsbResult(`USB taraması iptal edildi veya izin verilmedi: ${msg}`);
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
            <Cable className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Android Auto Bağlantı Merkezi &amp; Platform Uyumluluğu</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Opel Astra K R 4.0 IntelliLink + Xiaomi Redmi Note 13 4G (Android 15 / HyperOS 2) teknik uyum raporu
          </p>
        </div>

        <button
          type="button"
          onClick={probeWebUsb}
          className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          <Usb className="w-4 h-4" />
          <span>WebUSB Cihaz Kontrolü</span>
        </button>
      </div>

      {/* Live USB / Environment Reality Notice */}
      <div
        className="rounded-2xl border p-4 space-y-2 text-xs"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
          <Info className="w-4 h-4" style={{ color: 'var(--av-accent)' }} />
          <span>Ortam ve Bağlantı Gerçeklik Bildirimi</span>
        </div>
        <p style={{ color: 'var(--av-muted)' }}>{usbResult}</p>
        <p style={{ color: 'var(--av-muted)' }}>
          Şu anda görüntülediğiniz arayüz <strong style={{ color: 'var(--av-text)' }}>etkileşimli React/TypeScript web prototipidir</strong>; gerçek bir
          Android Auto APK&apos;sı değildir. Native Kotlin/Compose Android projesi ise{' '}
          <code className="font-mono-tabular">android-project/</code> altında üretilmiştir ve Android Studio ile derlenmelidir.
        </p>
      </div>

      {/* Target Hardware Profile */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <h2 className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
          Hedef Donanım Profili
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { k: 'Araç', v: TARGET_HARDWARE_PROFILE.vehicle },
            { k: 'Multimedya Ünitesi', v: TARGET_HARDWARE_PROFILE.headUnit },
            { k: 'Telefon & İşlemci', v: `${TARGET_HARDWARE_PROFILE.phone} · ${TARGET_HARDWARE_PROFILE.soc}` },
            { k: 'Bellek & Sistem', v: `${TARGET_HARDWARE_PROFILE.ram} · ${TARGET_HARDWARE_PROFILE.os}` },
            { k: 'Android Auto Sürümü', v: TARGET_HARDWARE_PROFILE.androidAutoVersion },
            { k: 'Fiziksel Bağlantı', v: TARGET_HARDWARE_PROFILE.connection },
          ].map((item) => (
            <div
              key={item.k}
              className="p-3 rounded-xl border"
              style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
            >
              <div style={{ color: 'var(--av-muted)' }}>{item.k}</div>
              <div className="font-medium mt-1" style={{ color: 'var(--av-text)' }}>
                {item.v}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Android Auto vs Android Automotive OS */}
      <div
        className="rounded-2xl border p-4 space-y-3 overflow-x-auto"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <h2 className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
          Android Auto vs. Android Automotive OS (AAOS) Farkları
        </h2>
        <table className="w-full text-left text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b" style={{ borderColor: 'var(--av-border)', color: 'var(--av-muted)' }}>
              <th className="py-2 pr-4 font-medium">Kriter</th>
              <th className="py-2 pr-4 font-medium">Android Auto (Astra K R 4.0)</th>
              <th className="py-2 font-medium">Android Automotive OS (Gömülü)</th>
            </tr>
          </thead>
          <tbody>
            {AA_VS_AAOS_COMPARISON.map((row) => (
              <tr key={row.criterion} className="border-b last:border-b-0" style={{ borderColor: 'var(--av-border)' }}>
                <td className="py-3 pr-4 font-medium" style={{ color: 'var(--av-text)' }}>
                  {row.criterion}
                </td>
                <td className="py-3 pr-4" style={{ color: 'var(--av-muted)' }}>
                  {row.androidAuto}
                </td>
                <td className="py-3" style={{ color: 'var(--av-muted)' }}>
                  {row.aaos}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Module Readiness Matrix */}
      <div
        className="rounded-2xl border p-4 space-y-3 overflow-x-auto"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <h2 className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
          Modül Hazırlık ve Platform Sınıflandırma Matrisi
        </h2>
        <table className="w-full text-left text-xs border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b" style={{ borderColor: 'var(--av-border)', color: 'var(--av-muted)' }}>
              <th className="py-2 pr-3 font-medium">Modül</th>
              <th className="py-2 pr-3 font-medium">Web Prototipi</th>
              <th className="py-2 pr-3 font-medium">Native Android (Telefon)</th>
              <th className="py-2 pr-3 font-medium">Android Auto (Araç Ekranı)</th>
              <th className="py-2 font-medium">Teknik Açıklama</th>
            </tr>
          </thead>
          <tbody>
            {MODULE_READINESS_MATRIX.map((row) => (
              <tr key={row.moduleName} className="border-b last:border-b-0 align-top" style={{ borderColor: 'var(--av-border)' }}>
                <td className="py-3 pr-3 font-medium" style={{ color: 'var(--av-text)' }}>
                  {row.moduleName}
                </td>
                <td className="py-3 pr-3 font-semibold whitespace-nowrap" style={statusStyle(row.webPrototype)}>
                  {row.webPrototype}
                </td>
                <td className="py-3 pr-3 font-semibold whitespace-nowrap" style={statusStyle(row.nativeAndroidPhone)}>
                  {row.nativeAndroidPhone}
                </td>
                <td className="py-3 pr-3 font-semibold whitespace-nowrap" style={statusStyle(row.androidAutoHeadUnit)}>
                  {row.androidAutoHeadUnit}
                </td>
                <td className="py-3 leading-relaxed" style={{ color: 'var(--av-muted)' }}>
                  {row.technicalNote}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 1-to-1 Web Prototype to Native Android Mapping */}
      <div
        className="rounded-2xl border p-4 space-y-3 overflow-x-auto"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <h2 className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
          Web Prototipi ↔ Native Android (Kotlin / Compose) Birebir Karşılık Tablosu
        </h2>
        <table className="w-full text-left text-xs border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b" style={{ borderColor: 'var(--av-border)', color: 'var(--av-muted)' }}>
              <th className="py-2 pr-3 font-medium">Web Prototipi Modülü</th>
              <th className="py-2 pr-3 font-medium">Native Android Karşılığı (android-project/)</th>
              <th className="py-2 font-medium">Android Auto Davranışı</th>
            </tr>
          </thead>
          <tbody>
            {[
              {
                web: 'HomeDashboard + TopBar + BottomBar',
                native: 'AutoVisionCockpitScreens.kt (HomeCockpitScreen, CockpitTopBar, MainActivity)',
                aa: 'Telefon kokpit arayüzü; araç ekranında Car App şablonları gösterilir.',
              },
              {
                web: 'IptvModule (hls.js + M3U/EPG)',
                native: 'PlaybackEngine.kt (Media3 ExoPlayer + LibVLC 3.6.5) + M3uParser.kt + XmltvEpgParser.kt + Room ChannelDao',
                aa: 'Video araç ekranında kapalıdır; yalnızca park doğrulamasında telefonda açılır.',
              },
              {
                web: 'RadioModule + AudioEngine',
                native: 'AutoVisionMediaLibraryService.kt + PlaybackEngine.kt (AudioAttributes + Focus)',
                aa: 'Resmî Android Auto Media sekmesi ve direksiyon tuşlarıyla tam uyumludur.',
              },
              {
                web: 'MusicModule + VideoModule + FileManagerModule',
                native: 'Android Storage Access Framework (SAF) + Media3 + MediaLibraryService (ses)',
                aa: 'Ses dosyaları Android Auto üzerinden taranabilir; video yalnızca park halinde telefondadır.',
              },
              {
                web: 'ParkLockBanner (Sürüş / Park kilidi)',
                native: 'VehicleParkStateMonitor.kt (CarHardwareManager.carInfo hız sensörü + UNKNOWN güvenli varsayılan)',
                aa: 'Hız verisi doğrulanmadıkça video kilitli tutulur.',
              },
              {
                web: 'ObdModule (Web Bluetooth ELM327)',
                native: 'ObdReadOnlyClient.kt + Android Bluetooth RFCOMM (salt-okunur PID doğrulama)',
                aa: 'Telefon modülüdür; ECU yazma/kodlama/Mode 04 kesinlikle engellidir.',
              },
              {
                web: 'ThemeStoreModule + SettingsModule',
                native: 'AutoVisionThemes.kt (9 Compose teması) + UserPreferencesRepository.kt (DataStore)',
                aa: 'Araç ekranı teması Android Auto sistemi tarafından yönetilir.',
              },
              {
                web: 'YoutubeModule + NavigationModule + AssistantModule',
                native: 'Resmî YouTube Embed / Android Intent + Car App Library (AutoVisionCarAppService) + Android SpeechRecognizer',
                aa: 'Navigasyon ve medya sesli komutları desteklenir; YouTube video araç ekranına yansıtılmaz.',
              },
            ].map((item) => (
              <tr key={item.web} className="border-b last:border-b-0 align-top" style={{ borderColor: 'var(--av-border)' }}>
                <td className="py-2.5 pr-3 font-medium" style={{ color: 'var(--av-text)' }}>
                  {item.web}
                </td>
                <td className="py-2.5 pr-3 font-mono-tabular" style={{ color: 'var(--av-muted)' }}>
                  {item.native}
                </td>
                <td className="py-2.5" style={{ color: 'var(--av-muted)' }}>
                  {item.aa}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Fermata Auto Research & DHU Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className="rounded-2xl border p-4 space-y-2 text-xs"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Fermata Auto Araştırması &amp; Lisans Politikası</span>
          </div>
          <p className="leading-relaxed" style={{ color: 'var(--av-muted)' }}>
            Andrey Pavlenko tarafından geliştirilen açık kaynaklı Fermata Auto projesi (GNU GPL v3.0) mimari referans
            olarak incelenmiştir. AutoVision X, root yetkisi, değiştirilmiş Android Auto APK&apos;sı veya platform
            kısıtlamalarını aşan yansıtma yöntemleri kullanmaz. Yalnızca resmî{' '}
            <code className="font-mono-tabular">MediaLibraryService</code> ve{' '}
            <code className="font-mono-tabular">CarAppService</code> şablonlarını uygular.
          </p>
          <a
            href="https://github.com/AndreyPavlenko/Fermata"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium pt-1"
            style={{ color: 'var(--av-accent)' }}
          >
            <span>Fermata Açık Kaynak Deposu</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-2 text-xs"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Desktop Head Unit (DHU) Test Adımları</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 leading-relaxed" style={{ color: 'var(--av-muted)' }}>
            <li>Android SDK Manager üzerinden Android Auto DHU emülatörünü kurun.</li>
            <li>Redmi Note 13 4G üzerinde Android Auto geliştirici modundan Head Unit Sunucusunu başlatın.</li>
            <li>
              USB-C kablo ile bağlanıp <code className="font-mono-tabular">adb forward tcp:5277 tcp:5277</code> çalıştırın.
            </li>
            <li>
              <code className="font-mono-tabular">desktop-head-unit</code> komutunu başlatarak medya ve şablon ekranlarını doğrulayın.
            </li>
          </ol>
          <div className="pt-1 font-mono-tabular text-[11px]" style={{ color: 'var(--av-muted)' }}>
            Tarayıcı WebUSB: {telemetry.webUsbSupported ? 'Destekleniyor' : 'Desteklenmiyor'}
          </div>
        </div>
      </div>
    </div>
  );
}
