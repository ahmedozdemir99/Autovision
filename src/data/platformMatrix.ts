import { DashboardCardConfig, ModuleReadinessRow } from '../types/autovision';

export const TARGET_HARDWARE_PROFILE = {
  vehicle: 'Opel Astra K 2016 Dynamic 1.6 CDTI AT',
  headUnit: 'R 4.0 IntelliLink (7 inç kapasitif dokunmatik, 800×480 projeksiyon)',
  phone: 'Xiaomi Redmi Note 13 4G',
  soc: 'Qualcomm Snapdragon 685 (6 nm, 4×2.8 GHz + 4×1.9 GHz, ARM64)',
  ram: '8 GB LPDDR4X',
  os: 'Android 15 · HyperOS 2.0.212.0',
  androidAutoVersion: 'Android Auto 18.1.664444',
  connection: 'USB-A (Araç) — USB-C (Telefon) kablolu veri bağlantısı',
  language: 'Türkçe (tr-TR)',
};

export const INITIAL_DASHBOARD_CARDS: DashboardCardConfig[] = [
  {
    id: 'youtube',
    title: 'YouTube',
    subtitle: 'Video merkezi',
    visible: true,
    accentColor: '#EF4444',
  },
  {
    id: 'tv',
    title: 'Canlı TV',
    subtitle: 'IPTV · M3U',
    visible: true,
    accentColor: '#8B5CF6',
  },
  {
    id: 'radio',
    title: 'Radyo',
    subtitle: 'İnternet radyosu',
    visible: true,
    accentColor: '#10B981',
  },
  {
    id: 'obd',
    title: 'Araç',
    subtitle: 'OBD-II',
    visible: true,
    accentColor: '#F59E0B',
  },
];

export const MODULE_READINESS_MATRIX: ModuleReadinessRow[] = [
  {
    moduleName: 'Ana Kontrol Paneli & Tema Sistemi (9 Tema)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Geliştirme Aşamasında',
    androidAutoHeadUnit: 'Platform Tarafından Desteklenmiyor',
    technicalNote:
      'Android Auto özel serbest launcher/dashboard çizimine izin vermez; yalnızca şablon tabanlı Car App Library veya Medya görünümü desteklenir.',
  },
  {
    moduleName: 'İnternet Radyosu & Yerel Müzik (Media3)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Test Edilmemiş',
    androidAutoHeadUnit: 'Test Edilmemiş',
    technicalNote:
      'Resmî MediaLibraryService + MediaSession üzerinden Astra K R 4.0 IntelliLink ve direksiyon tuşlarıyla tam uyumlu çalışacak şekilde tasarlandı.',
  },
  {
    moduleName: 'Gelişmiş IPTV & Canlı TV (M3U/M3U8/HLS/XMLTV)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Geliştirme Aşamasında',
    androidAutoHeadUnit: 'Platform Tarafından Desteklenmiyor',
    technicalNote:
      'Standart Android Auto sürüşte ve R 4.0 IntelliLink projeksiyonunda harici video/IPTV oynatımına izin vermez; yalnızca telefon ekranında (park halinde) kullanılır.',
  },
  {
    moduleName: 'YouTube (Resmî API + Gömülü Oynatıcı)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Geliştirme Aşamasında',
    androidAutoHeadUnit: 'Platform Tarafından Desteklenmiyor',
    technicalNote:
      'DRM/reklam atlatma yok. Video yalnızca telefon ekranında veya Android Auto tarafından izin verilen park edilmiş resmi şablonlarla sınırlıdır.',
  },
  {
    moduleName: 'Yerel Video Oynatıcı (MP4/MKV/WebM + SRT/VTT)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Geliştirme Aşamasında',
    androidAutoHeadUnit: 'Platform Tarafından Desteklenmiyor',
    technicalNote:
      'Sürüş esnasında araç ekranında video oynatımı Android Auto politikaları gereği kesinlikle kapalıdır.',
  },
  {
    moduleName: 'Navigasyon Merkezi (Google Maps / Waze)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Test Edilmemiş',
    androidAutoHeadUnit: 'Test Edilmemiş',
    technicalNote:
      'Web prototipi gerçek tarayıcı konumu ve dış harita yönlendirme bağlantıları kullanır; sahte rota veya GPS telemetrisi üretmez.',
  },
  {
    moduleName: 'Gemini Yapay Zekâ Asistanı (Türkçe)',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Geliştirme Aşamasında',
    androidAutoHeadUnit: 'Geliştirme Aşamasında',
    technicalNote:
      'Sunucu tarafı Gemini API + tarayıcı Web Speech API ile çalışır. Güvenlik açısından kritik araç sistemlerini kontrol etmez.',
  },
  {
    moduleName: 'Araç Bilgileri & OBD-II (ELM327 Salt-Okunur)',
    webPrototype: 'Test Edilmemiş',
    nativeAndroidPhone: 'Test Edilmemiş',
    androidAutoHeadUnit: 'Platform Tarafından Desteklenmiyor',
    technicalNote:
      'Web Bluetooth API uyumlu adaptör gerektirir. Android Auto üçüncü parti ham OBD-II gösterge paneli yansıtmaz; yalnızca telefon ekranında salt-okunur okuma yapılır.',
  },
  {
    moduleName: 'Bağlantı Merkezi & Hata Analizi',
    webPrototype: 'Çalışan',
    nativeAndroidPhone: 'Test Edilmemiş',
    androidAutoHeadUnit: 'Test Edilmemiş',
    technicalNote:
      'Gerçek tarayıcı/cihaz yeteneklerini okur ve kişisel verilerden arındırılmış tanılama raporu dışa aktarır.',
  },
];

export const AA_VS_AAOS_COMPARISON = [
  {
    criterion: 'Çalışma Ortamı',
    androidAuto: 'Telefon üzerinde çalışır, USB/Kablosuz ile R 4.0 IntelliLink ekranına projeksiyon yapar.',
    aaos: 'Doğrudan aracın gömülü bilgi-eğlence donanımında (head unit) çalışan tam işletim sistemidir.',
  },
  {
    criterion: 'Opel Astra K 2016 Durumu',
    androidAuto: 'Desteklenir (USB-A — USB-C kablolu projeksiyon ile).',
    aaos: 'Desteklenmez (R 4.0 IntelliLink gömülü Android Automotive OS değildir).',
  },
  {
    criterion: 'Özel Launcher & Tam Ekran Yansıtma',
    androidAuto: 'İzin verilmez. Yalnızca MediaLibraryService ve Car App Library şablonları kullanılır.',
    aaos: 'OEM imzalı sistem uygulamaları tarafından desteklenebilir.',
  },
  {
    criterion: 'Video & Canlı TV Oynatımı',
    androidAuto: 'Sürüşte kesinlikle yasak; üçüncü parti uygulamalar için araç ekranında video yüzeyi açılmaz.',
    aaos: 'Yalnızca araç park (P) konumundayken OEM/Google onaylı video uygulamalarına izin verilebilir.',
  },
];
