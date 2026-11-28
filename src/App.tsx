import { useCallback, useEffect, useMemo, useState } from 'react';
import { AUTOMOTIVE_THEMES } from './data/themes';
import { INITIAL_DASHBOARD_CARDS } from './data/platformMatrix';
import { STARTER_RADIO_STATIONS } from './data/starterMedia';
import { useDeviceTelemetry } from './hooks/useDeviceTelemetry';
import { useAudioEngine } from './hooks/useAudioEngine';
import { TopBar } from './components/TopBar';
import { SidebarRail } from './components/SidebarRail';
import { BottomBar } from './components/BottomBar';
import { HomeDashboard } from './components/modules/HomeDashboard';
import { IptvModule } from './components/modules/IptvModule';
import { RadioModule } from './components/modules/RadioModule';
import { MusicModule } from './components/modules/MusicModule';
import { VideoModule } from './components/modules/VideoModule';
import { YoutubeModule } from './components/modules/YoutubeModule';
import { NavigationModule } from './components/modules/NavigationModule';
import { AssistantActionResult, AssistantModule } from './components/modules/AssistantModule';
import { ObdModule } from './components/modules/ObdModule';
import { FileManagerModule } from './components/modules/FileManagerModule';
import { FavoritesModule } from './components/modules/FavoritesModule';
import { ConnectionCenterModule } from './components/modules/ConnectionCenterModule';
import { ThemeStoreModule } from './components/modules/ThemeStoreModule';
import { DiagnosticsModule } from './components/modules/DiagnosticsModule';
import { AndroidProjectModule } from './components/modules/AndroidProjectModule';
import { SettingsModule } from './components/modules/SettingsModule';
import {
  DashboardCardConfig,
  DiagnosticLogEntry,
  DriveMode,
  IconScale,
  LocalMediaItem,
  ModuleId,
  SavedLocation,
  ScreenInch,
  ThemeId,
  YoutubeSavedItem,
} from './types/autovision';

const PREFS_KEY = 'autovisionx_prefs_v1';

const SCREEN_MAX_WIDTH: Record<ScreenInch | 'full', string> = {
  full: '100%',
  '7': '820px',
  '8': '920px',
  '9': '1040px',
  '10': '1160px',
  '12': '1360px',
};

export default function App() {
  const telemetry = useDeviceTelemetry();

  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [driveMode, setDriveMode] = useState<DriveMode>('parked');
  const [isDark, setIsDark] = useState(true);
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>('ocean-blue');
  const [cards, setCards] = useState<DashboardCardConfig[]>(INITIAL_DASHBOARD_CARDS);
  const [iconScale, setIconScale] = useState<IconScale>('standard');
  const [screenInch, setScreenInch] = useState<ScreenInch | 'full'>('full');
  const [bufferSec, setBufferSec] = useState<number>(20);

  const [favoriteRadioIds, setFavoriteRadioIds] = useState<string[]>(['radio-trt-radyo1', 'radio-trt-fm']);
  const [favoriteChannelIds, setFavoriteChannelIds] = useState<string[]>(['pub-trt-haber']);
  const [youtubeFavorites, setYoutubeFavorites] = useState<YoutubeSavedItem[]>([]);
  const [locations, setLocations] = useState<SavedLocation[]>([]);
  const [localMedia, setLocalMedia] = useState<LocalMediaItem[]>([]);

  const [geoPosition, setGeoPosition] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [youtubeConfigured, setYoutubeConfigured] = useState(false);
  const [logs, setLogs] = useState<DiagnosticLogEntry[]>([]);

  // Load saved preferences on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.isDark === 'boolean') setIsDark(parsed.isDark);
        if (parsed.activeThemeId) setActiveThemeId(parsed.activeThemeId);
        if (Array.isArray(parsed.cards)) setCards(parsed.cards);
        if (parsed.iconScale) setIconScale(parsed.iconScale);
        if (typeof parsed.bufferSec === 'number') setBufferSec(parsed.bufferSec);
        if (Array.isArray(parsed.favoriteRadioIds)) setFavoriteRadioIds(parsed.favoriteRadioIds);
        if (Array.isArray(parsed.favoriteChannelIds)) setFavoriteChannelIds(parsed.favoriteChannelIds);
        if (Array.isArray(parsed.youtubeFavorites)) setYoutubeFavorites(parsed.youtubeFavorites);
        if (Array.isArray(parsed.locations)) setLocations(parsed.locations);
      }
    } catch {
      // İlk çalıştırmada varsayılan tercihler kullanılır
    }
  }, []);

  // Save preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          isDark,
          activeThemeId,
          cards,
          iconScale,
          bufferSec,
          favoriteRadioIds,
          favoriteChannelIds,
          youtubeFavorites,
          locations,
        }),
      );
    } catch {
      // Depolama sınırı
    }
  }, [
    isDark,
    activeThemeId,
    cards,
    iconScale,
    bufferSec,
    favoriteRadioIds,
    favoriteChannelIds,
    youtubeFavorites,
    locations,
  ]);

  const addLog = useCallback(
    (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => {
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          level,
          source,
          message,
          code,
        },
        ...prev.slice(0, 79),
      ]);
    },
    [],
  );

  // Probe server health once
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
        setYoutubeConfigured(Boolean(data.youtubeConfigured));
      })
      .catch(() => {
        addLog('warning', 'Sunucu', 'API sağlık kontrolüne ulaşılamadı.', 'HEALTH_ERR');
      });
  }, [addLog]);

  const audioEngine = useAudioEngine({ onLog: addLog });

  // Apply theme CSS variables and dark class
  const activeTheme = useMemo(
    () => AUTOMOTIVE_THEMES.find((t) => t.id === activeThemeId) || AUTOMOTIVE_THEMES[0],
    [activeThemeId],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--av-bg', isDark ? activeTheme.darkBg : activeTheme.lightBg);
    root.style.setProperty('--av-surface', isDark ? activeTheme.darkSurface : activeTheme.lightSurface);
    root.style.setProperty('--av-surface-2', isDark ? activeTheme.darkSurface2 : activeTheme.lightSurface2);
    root.style.setProperty('--av-accent', activeTheme.accentHex);
    root.style.setProperty('--av-accent-soft', activeTheme.accentSoftHex);
    root.style.setProperty('--av-text', isDark ? '#F1F5F9' : '#0F172A');
    root.style.setProperty('--av-muted', isDark ? '#94A3B8' : '#475569');
    root.style.setProperty(
      '--av-border',
      isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.1)',
    );
  }, [activeTheme, isDark]);

  const handleRequestGeo = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeoError('Bu tarayıcı Geolocation API desteklemiyor.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoError(null);
        setGeoPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        addLog('info', 'Konum', 'Cihaz GPS konumu güncellendi.');
      },
      (err) => {
        const msg = `Konum izni alınamadı: ${err.message}`;
        setGeoError(msg);
        addLog('warning', 'Konum', msg, 'GEO_ERR');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [addLog]);

  const handleAddLocalFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const added: LocalMediaItem[] = [];
      Array.from(files).forEach((file) => {
        const isVideo =
          file.type.startsWith('video/') ||
          /\.(mp4|mkv|webm|mov|avi)$/i.test(file.name);
        added.push({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          kind: isVideo ? 'video' : 'audio',
          sizeBytes: file.size,
          mimeType: file.type,
          objectUrl: URL.createObjectURL(file),
          lastModified: file.lastModified,
        });
      });
      setLocalMedia((prev) => [...added, ...prev]);
      addLog('info', 'Dosya Yöneticisi', `${added.length} yerel medya dosyası eklendi.`);
    },
    [addLog],
  );

  const handleRemoveLocalFile = useCallback((id: string) => {
    setLocalMedia((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const handleMoveCard = (index: number, dir: -1 | 1) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= cards.length) return;
    setCards((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, removed);
      return copy;
    });
  };

  const handleToggleCardVisibility = (index: number) => {
    setCards((prev) =>
      prev.map((c, idx) => (idx === index ? { ...c, visible: !c.visible } : c)),
    );
  };

  const handleToggleFavoriteRadio = (id: string) => {
    setFavoriteRadioIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleToggleFavoriteChannel = (id: string) => {
    setFavoriteChannelIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleToggleYoutubeFavorite = (item: YoutubeSavedItem) => {
    setYoutubeFavorites((prev) =>
      prev.some((x) => x.id === item.id) ? prev.filter((x) => x.id !== item.id) : [item, ...prev],
    );
  };

  const handleResetPreferences = () => {
    localStorage.removeItem(PREFS_KEY);
    setIsDark(true);
    setActiveThemeId('ocean-blue');
    setCards(INITIAL_DASHBOARD_CARDS);
    setIconScale('standard');
    setScreenInch('full');
    setBufferSec(20);
    addLog('info', 'Ayarlar', 'Sistem tercihleri varsayılana döndürüldü.');
  };

  const handleAssistantAction = (res: AssistantActionResult) => {
    switch (res.action) {
      case 'NAVIGATE_MODULE': {
        const mod = res.target as ModuleId | undefined;
        if (mod) setActiveModule(mod);
        break;
      }
      case 'PLAY_CHANNEL':
        if (driveMode === 'parked') {
          setActiveModule('tv');
        }
        break;
      case 'OPEN_FAVORITE_RADIO': {
        const fav =
          STARTER_RADIO_STATIONS.find((s) => favoriteRadioIds.includes(s.id)) ||
          STARTER_RADIO_STATIONS[0];
        if (fav) {
          audioEngine.playRadioStation(fav, STARTER_RADIO_STATIONS);
          setActiveModule('radio');
        }
        break;
      }
      case 'PAUSE_MEDIA':
        audioEngine.pause();
        break;
      case 'RESUME_MEDIA':
        audioEngine.resume();
        break;
      case 'NEXT_TRACK':
        audioEngine.stepTrack(1);
        break;
      case 'PREV_TRACK':
        audioEngine.stepTrack(-1);
        break;
      case 'SET_THEME_MODE':
        setIsDark(res.target !== 'light');
        break;
      case 'OPEN_NAVIGATION_HOME':
        setActiveModule('navigation');
        break;
      case 'CHECK_CONNECTION':
        setActiveModule('connection');
        break;
      default:
        break;
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center"
      style={{ backgroundColor: 'var(--av-bg)' }}
    >
      <div
        className="w-full h-screen flex flex-col overflow-hidden transition-[max-width] duration-200"
        style={{
          maxWidth: SCREEN_MAX_WIDTH[screenInch],
          backgroundColor: 'var(--av-bg)',
          color: 'var(--av-text)',
          borderLeft: screenInch !== 'full' ? '1px solid var(--av-border)' : undefined,
          borderRight: screenInch !== 'full' ? '1px solid var(--av-border)' : undefined,
        }}
      >
        <TopBar
          telemetry={telemetry}
          driveMode={driveMode}
          onChangeDriveMode={setDriveMode}
          isDark={isDark}
          onToggleDark={() => setIsDark((d) => !d)}
          onOpenConnection={() => setActiveModule('connection')}
        />

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <SidebarRail
            activeModule={activeModule}
            onSelectModule={setActiveModule}
            driveMode={driveMode}
            iconScale={iconScale}
          />

          <main className="flex-1 overflow-y-auto p-4 md:p-5">
            {activeModule === 'home' && (
              <HomeDashboard
                driveMode={driveMode}
                cards={cards}
                onSelectModule={setActiveModule}
                currentTrack={audioEngine.currentTrack}
                isPlaying={audioEngine.isPlaying}
                currentTimeSec={audioEngine.currentTimeSec}
                durationSec={audioEngine.durationSec}
                onTogglePlay={audioEngine.togglePlayPause}
                onPrev={() => audioEngine.stepTrack(-1)}
                onNext={() => audioEngine.stepTrack(1)}
                geoPosition={geoPosition}
                onRequestGeo={handleRequestGeo}
              />
            )}

            {activeModule === 'tv' && (
              <IptvModule
                driveMode={driveMode}
                onSwitchModule={setActiveModule}
                favoriteChannelIds={favoriteChannelIds}
                onToggleFavoriteChannel={handleToggleFavoriteChannel}
                onLog={addLog}
                bufferSec={bufferSec}
                onChangeBufferSec={setBufferSec}
              />
            )}

            {activeModule === 'radio' && (
              <RadioModule
                currentTrack={audioEngine.currentTrack}
                isPlaying={audioEngine.isPlaying}
                isBuffering={audioEngine.isBuffering}
                errorMsg={audioEngine.errorMsg}
                volume={audioEngine.volume}
                onChangeVolume={audioEngine.setVolume}
                onPlayStation={audioEngine.playRadioStation}
                onTogglePlay={audioEngine.togglePlayPause}
                favoriteRadioIds={favoriteRadioIds}
                onToggleFavoriteRadio={handleToggleFavoriteRadio}
                sleepMinutesRemaining={audioEngine.sleepMinutesRemaining}
                onSetSleepTimer={audioEngine.setSleepMinutesRemaining}
                eq={audioEngine.eq}
                onChangeEq={audioEngine.setEq}
                eqActiveOnCurrentStream={audioEngine.eqActiveOnCurrentStream}
              />
            )}

            {activeModule === 'music' && (
              <MusicModule
                localMedia={localMedia}
                onAddLocalFiles={handleAddLocalFiles}
                currentTrack={audioEngine.currentTrack}
                isPlaying={audioEngine.isPlaying}
                currentTimeSec={audioEngine.currentTimeSec}
                durationSec={audioEngine.durationSec}
                shuffle={audioEngine.shuffle}
                repeat={audioEngine.repeat}
                onToggleShuffle={() => audioEngine.setShuffle((s) => !s)}
                onCycleRepeat={() =>
                  audioEngine.setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
                }
                onPlayLocalAudio={audioEngine.playLocalAudio}
                onTogglePlay={audioEngine.togglePlayPause}
                onPrev={() => audioEngine.stepTrack(-1)}
                onNext={() => audioEngine.stepTrack(1)}
                onSeek={audioEngine.seekTo}
              />
            )}

            {activeModule === 'video' && (
              <VideoModule
                driveMode={driveMode}
                onSwitchModule={setActiveModule}
                localMedia={localMedia}
                onAddLocalFiles={handleAddLocalFiles}
              />
            )}

            {activeModule === 'youtube' && (
              <YoutubeModule
                driveMode={driveMode}
                onSwitchModule={setActiveModule}
                youtubeConfigured={youtubeConfigured}
                favorites={youtubeFavorites}
                onToggleFavorite={handleToggleYoutubeFavorite}
                onLog={addLog}
              />
            )}

            {activeModule === 'navigation' && (
              <NavigationModule
                geoPosition={geoPosition}
                geoError={geoError}
                onRequestGeo={handleRequestGeo}
                locations={locations}
                onAddLocation={(loc) => setLocations((prev) => [loc, ...prev])}
              />
            )}

            {activeModule === 'assistant' && (
              <AssistantModule
                driveMode={driveMode}
                geminiConfigured={geminiConfigured}
                isDark={isDark}
                online={telemetry.online}
                onExecuteAction={handleAssistantAction}
              />
            )}

            {activeModule === 'obd' && <ObdModule telemetry={telemetry} onLog={addLog} />}

            {activeModule === 'files' && (
              <FileManagerModule
                driveMode={driveMode}
                onSwitchModule={setActiveModule}
                localMedia={localMedia}
                onAddLocalFiles={handleAddLocalFiles}
                onRemoveLocalFile={handleRemoveLocalFile}
                onPlayAudio={audioEngine.playLocalAudio}
              />
            )}

            {activeModule === 'favorites' && (
              <FavoritesModule
                favoriteRadioIds={favoriteRadioIds}
                favoriteChannelIds={favoriteChannelIds}
                youtubeFavorites={youtubeFavorites}
                locations={locations}
                onPlayRadio={audioEngine.playRadioStation}
                onSwitchModule={setActiveModule}
              />
            )}

            {activeModule === 'connection' && (
              <ConnectionCenterModule telemetry={telemetry} onLog={addLog} />
            )}

            {activeModule === 'themes' && (
              <ThemeStoreModule
                activeThemeId={activeThemeId}
                onSelectTheme={setActiveThemeId}
                isDark={isDark}
                onToggleDark={() => setIsDark((d) => !d)}
                cards={cards}
                onMoveCard={handleMoveCard}
                onToggleCardVisibility={handleToggleCardVisibility}
                iconScale={iconScale}
                onChangeIconScale={setIconScale}
                screenInch={screenInch}
                onChangeScreenInch={setScreenInch}
              />
            )}

            {activeModule === 'diagnostics' && (
              <DiagnosticsModule
                telemetry={telemetry}
                logs={logs}
                onClearLogs={() => setLogs([])}
                geminiConfigured={geminiConfigured}
                youtubeConfigured={youtubeConfigured}
              />
            )}

            {activeModule === 'android' && <AndroidProjectModule />}

            {activeModule === 'settings' && (
              <SettingsModule
                bufferSec={bufferSec}
                onChangeBufferSec={setBufferSec}
                onResetPreferences={handleResetPreferences}
              />
            )}
          </main>
        </div>

        <BottomBar
          driveMode={driveMode}
          telemetry={telemetry}
          currentTrack={audioEngine.currentTrack}
          isPlaying={audioEngine.isPlaying}
          onTogglePlay={audioEngine.togglePlayPause}
          onPrev={() => audioEngine.stepTrack(-1)}
          onNext={() => audioEngine.stepTrack(1)}
          onOpenAudioModule={() =>
            setActiveModule(audioEngine.currentTrack?.sourceType === 'radio' ? 'radio' : 'music')
          }
        />
      </div>
    </div>
  );
}
