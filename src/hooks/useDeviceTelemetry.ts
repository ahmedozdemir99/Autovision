import { useEffect, useState } from 'react';

export interface DeviceTelemetry {
  timeStr: string;
  dateStr: string;
  online: boolean;
  networkType: string | null;
  downlinkMbps: number | null;
  batteryPct: number | null;
  batteryCharging: boolean | null;
  deviceMemoryGb: number | null;
  cpuCores: number | null;
  jsHeapMb: { used: number; limit: number } | null;
  webUsbSupported: boolean;
  webBluetoothSupported: boolean;
  hlsJsSupported: boolean;
  codecSupport: {
    h264: boolean;
    hevc: boolean;
    vp9: boolean;
    av1: boolean;
    aac: boolean;
  };
  userAgent: string;
}

function formatNow() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = now.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return { timeStr, dateStr };
}

function checkCodecSupport() {
  if (typeof window === 'undefined' || typeof MediaSource === 'undefined') {
    return { h264: false, hevc: false, vp9: false, av1: false, aac: false };
  }
  const test = (mime: string) => {
    try {
      return MediaSource.isTypeSupported(mime);
    } catch {
      return false;
    }
  };
  return {
    h264: test('video/mp4; codecs="avc1.42E01E"'),
    hevc: test('video/mp4; codecs="hvc1.1.6.L93.B0"'),
    vp9: test('video/webm; codecs="vp9"'),
    av1: test('video/mp4; codecs="av01.0.04M.08"'),
    aac: test('audio/mp4; codecs="mp4a.40.2"'),
  };
}

export function useDeviceTelemetry(): DeviceTelemetry {
  const [{ timeStr, dateStr }, setClock] = useState(formatNow);
  const [online, setOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [battery, setBattery] = useState<{ pct: number | null; charging: boolean | null }>({
    pct: null,
    charging: null,
  });
  const [network, setNetwork] = useState<{ type: string | null; downlink: number | null }>({
    type: null,
    downlink: null,
  });
  const [jsHeapMb, setJsHeapMb] = useState<{ used: number; limit: number } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(formatNow());
      const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
      if (perfMem) {
        setJsHeapMb({
          used: Math.round(perfMem.usedJSHeapSize / (1024 * 1024)),
          limit: Math.round(perfMem.jsHeapSizeLimit / (1024 * 1024)),
        });
      }
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const nav = navigator as unknown as {
      connection?: {
        effectiveType?: string;
        type?: string;
        downlink?: number;
        addEventListener?: (evt: string, fn: () => void) => void;
        removeEventListener?: (evt: string, fn: () => void) => void;
      };
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener?: (evt: string, fn: () => void) => void;
      }>;
    };

    const readNetwork = () => {
      if (nav.connection) {
        setNetwork({
          type: nav.connection.type || nav.connection.effectiveType || null,
          downlink: typeof nav.connection.downlink === 'number' ? nav.connection.downlink : null,
        });
      }
    };
    readNetwork();
    nav.connection?.addEventListener?.('change', readNetwork);

    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bat) => {
          const updateBat = () =>
            setBattery({
              pct: Math.round(bat.level * 100),
              charging: bat.charging,
            });
          updateBat();
          bat.addEventListener?.('levelchange', updateBat);
          bat.addEventListener?.('chargingchange', updateBat);
        })
        .catch(() => {
          // Tarayıcı pil API'sine izin vermedi
        });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      nav.connection?.removeEventListener?.('change', readNetwork);
    };
  }, []);

  const navAny = typeof navigator !== 'undefined' ? (navigator as unknown as Record<string, unknown>) : {};

  return {
    timeStr,
    dateStr,
    online,
    networkType: network.type,
    downlinkMbps: network.downlink,
    batteryPct: battery.pct,
    batteryCharging: battery.charging,
    deviceMemoryGb: typeof navAny.deviceMemory === 'number' ? (navAny.deviceMemory as number) : null,
    cpuCores: typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null,
    jsHeapMb,
    webUsbSupported: typeof navAny.usb !== 'undefined',
    webBluetoothSupported: typeof navAny.bluetooth !== 'undefined',
    hlsJsSupported: typeof MediaSource !== 'undefined',
    codecSupport: checkCodecSupport(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  };
}
