export type ModuleId =
  | 'home'
  | 'youtube'
  | 'tv'
  | 'radio'
  | 'music'
  | 'video'
  | 'navigation'
  | 'assistant'
  | 'obd'
  | 'files'
  | 'favorites'
  | 'connection'
  | 'themes'
  | 'diagnostics'
  | 'android'
  | 'settings';

export type DriveMode = 'parked' | 'driving';

export type ThemeId =
  | 'ocean-blue'
  | 'midnight-black'
  | 'carbon-sport'
  | 'german-luxury'
  | 'electric-minimal'
  | 'classic-opel'
  | 'neon-ambient'
  | 'titanium-silver'
  | 'amoled-black';

export type ScreenInch = '7' | '8' | '9' | '10' | '12';
export type IconScale = 'compact' | 'standard' | 'large';

export type ReadinessStatus =
  | 'Çalışan'
  | 'Test Edilmemiş'
  | 'Geliştirme Aşamasında'
  | 'Platform Tarafından Desteklenmiyor';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  accentHex: string;
  accentSoftHex: string;
  darkBg: string;
  darkSurface: string;
  darkSurface2: string;
  lightBg: string;
  lightSurface: string;
  lightSurface2: string;
}

export interface IptvChannel {
  id: string;
  playlistId: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  country: string;
  epgId?: string;
}

export interface IptvPlaylist {
  id: string;
  name: string;
  sourceType: 'url' | 'file' | 'manual';
  sourceUrl?: string;
  channelCount: number;
  addedAt: string;
}

export interface EpgProgramme {
  channelId: string;
  title: string;
  start: string;
  stop: string;
  description?: string;
}

export interface RadioStation {
  id: string;
  name: string;
  genre: string;
  country: string;
  streamUrl: string;
  isCustom?: boolean;
}

export interface LocalMediaItem {
  id: string;
  name: string;
  kind: 'audio' | 'video';
  sizeBytes: number;
  mimeType: string;
  objectUrl: string;
  artist?: string;
  album?: string;
  lastModified: number;
}

export interface EqSettings {
  profile: 'Dengeli' | 'Bas Güçlü' | 'Vokal Net' | 'Akustik' | 'Özel';
  bassDb: number; // -12 to +12
  midDb: number; // -12 to +12
  trebleDb: number; // -12 to +12
}

export interface SavedLocation {
  id: string;
  label: string;
  address: string;
  tag: 'home' | 'work' | 'favorite';
  lat?: number;
  lng?: number;
}

export interface YoutubeSavedItem {
  id: string;
  title: string;
  channelTitle?: string;
  kind: 'video' | 'playlist' | 'channel';
  addedAt: string;
}

export interface DiagnosticLogEntry {
  id: string;
  timestamp: string;
  source: string;
  level: 'info' | 'warning' | 'error';
  code?: string;
  message: string;
}

export interface DashboardCardConfig {
  id: ModuleId;
  title: string;
  subtitle: string;
  visible: boolean;
  accentColor: string;
}

export interface ModuleReadinessRow {
  moduleName: string;
  webPrototype: ReadinessStatus;
  nativeAndroidPhone: ReadinessStatus;
  androidAutoHeadUnit: ReadinessStatus;
  technicalNote: string;
}
