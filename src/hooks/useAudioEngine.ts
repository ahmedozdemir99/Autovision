import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { EqSettings, LocalMediaItem, RadioStation } from '../types/autovision';

export interface NowPlayingTrack {
  id: string;
  title: string;
  subtitle: string;
  sourceType: 'radio' | 'local-audio';
  streamUrl: string;
}

interface UseAudioEngineOptions {
  onLog: (level: 'info' | 'warning' | 'error', source: string, message: string, code?: string) => void;
}

export function useAudioEngine({ onLog }: UseAudioEngineOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const midFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleFilterRef = useRef<BiquadFilterNode | null>(null);
  const sourceNodeConnectedRef = useRef(false);

  const [currentTrack, setCurrentTrack] = useState<NowPlayingTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<'off' | 'one' | 'all'>('off');
  const [sleepMinutesRemaining, setSleepMinutesRemaining] = useState<number | null>(null);
  const [eqActiveOnCurrentStream, setEqActiveOnCurrentStream] = useState(false);

  const [eq, setEq] = useState<EqSettings>({
    profile: 'Dengeli',
    bassDb: 0,
    midDb: 0,
    trebleDb: 0,
  });

  const radioQueueRef = useRef<RadioStation[]>([]);
  const localQueueRef = useRef<LocalMediaItem[]>([]);

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  const ensureLocalEqGraph = useCallback((audioEl: HTMLAudioElement) => {
    if (sourceNodeConnectedRef.current) return true;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return false;
      const ctx = audioCtxRef.current ?? new Ctx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaElementSource(audioEl);
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 120;

      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1000;
      mid.Q.value = 1;

      const treble = ctx.createBiquadFilter();
      treble.type = 'highshelf';
      treble.frequency.value = 4200;

      source.connect(bass);
      bass.connect(mid);
      mid.connect(treble);
      treble.connect(ctx.destination);

      bassFilterRef.current = bass;
      midFilterRef.current = mid;
      trebleFilterRef.current = treble;
      sourceNodeConnectedRef.current = true;
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (bassFilterRef.current) bassFilterRef.current.gain.value = eq.bassDb;
    if (midFilterRef.current) midFilterRef.current.gain.value = eq.midDb;
    if (trebleFilterRef.current) trebleFilterRef.current.gain.value = eq.trebleDb;
  }, [eq]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    const onPlay = () => {
      setIsPlaying(true);
      setIsBuffering(false);
    };
    const onPause = () => {
      setIsPlaying(false);
      setIsBuffering(false);
    };
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onTimeUpdate = () => {
      setCurrentTimeSec(audio.currentTime || 0);
      setDurationSec(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      const code = audio.error?.code;
      const msg =
        code === 4
          ? 'Ses formatı desteklenmiyor veya yayın sunucusu erişime kapalı (CORS/Codec).'
          : code === 2
            ? 'Ağ bağlantısı hatası nedeniyle ses akışı alınamadı.'
            : 'Ses kaynağı yüklenemedi.';
      setErrorMsg(msg);
      onLog('error', 'AudioEngine', msg, code ? `MEDIA_ERR_${code}` : undefined);
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('error', onError);

    return () => {
      destroyHls();
      audio.pause();
      audio.src = '';
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('error', onError);
    };
  }, [destroyHls, onLog]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const playStream = useCallback(
    async (track: NowPlayingTrack) => {
      const audio = audioRef.current;
      if (!audio) return;

      setErrorMsg(null);
      setIsBuffering(true);
      setCurrentTrack(track);
      destroyHls();

      // Local blob URL'lerde Web Audio EQ güvenle bağlanır; uzak radyolarda CORS engeli olmaması için doğrudan audio kullanılır
      if (track.sourceType === 'local-audio') {
        const connected = ensureLocalEqGraph(audio);
        setEqActiveOnCurrentStream(connected);
        if (audioCtxRef.current?.state === 'suspended') {
          await audioCtxRef.current.resume().catch(() => {});
        }
      } else {
        setEqActiveOnCurrentStream(sourceNodeConnectedRef.current);
      }

      const isHls = track.streamUrl.toLowerCase().includes('.m3u8');

      if (isHls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          maxBufferLength: 20,
        });
        hlsRef.current = hls;
        hls.loadSource(track.streamUrl);
        hls.attachMedia(audio);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          audio.play().catch((err) => {
            setIsBuffering(false);
            setErrorMsg(`Oynatma başlatılamadı: ${err.message}`);
            onLog('error', 'AudioEngine', err.message, 'HLS_PLAY_ERR');
          });
        });
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal) {
            setIsBuffering(false);
            setIsPlaying(false);
            const detail =
              data.type === Hls.ErrorTypes.NETWORK_ERROR
                ? 'Radyo HLS akışına ağ üzerinden erişilemedi (CORS veya zaman aşımı).'
                : 'Radyo akışı çözümlenemedi.';
            setErrorMsg(detail);
            onLog('error', 'AudioEngine', `${detail} (${data.details})`, data.type);
            destroyHls();
          }
        });
      } else {
        audio.src = track.streamUrl;
        audio.load();
        audio.play().catch((err) => {
          setIsBuffering(false);
          setIsPlaying(false);
          setErrorMsg(`Oynatma başlatılamadı: ${err.message}`);
          onLog('error', 'AudioEngine', err.message, 'AUDIO_PLAY_ERR');
        });
      }

      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.subtitle,
          album: 'AutoVision X',
        });
      }

      onLog('info', 'AudioEngine', `Oynatılıyor: ${track.title}`);
    },
    [destroyHls, ensureLocalEqGraph, onLog],
  );

  const playRadioStation = useCallback(
    (station: RadioStation, queue?: RadioStation[]) => {
      if (queue) radioQueueRef.current = queue;
      return playStream({
        id: station.id,
        title: station.name,
        subtitle: `${station.genre} · ${station.country}`,
        sourceType: 'radio',
        streamUrl: station.streamUrl,
      });
    },
    [playStream],
  );

  const playLocalAudio = useCallback(
    (item: LocalMediaItem, queue?: LocalMediaItem[]) => {
      if (queue) localQueueRef.current = queue;
      return playStream({
        id: item.id,
        title: item.name,
        subtitle: item.artist || 'Yerel Ses Dosyası',
        sourceType: 'local-audio',
        streamUrl: item.objectUrl,
      });
    },
    [playStream],
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [currentTrack]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    if (audioRef.current && currentTrack) {
      audioRef.current.play().catch(() => {});
    }
  }, [currentTrack]);

  const seekTo = useCallback((sec: number) => {
    if (audioRef.current && Number.isFinite(sec)) {
      audioRef.current.currentTime = sec;
    }
  }, []);

  const stepTrack = useCallback(
    (direction: 1 | -1) => {
      if (!currentTrack) return;
      if (currentTrack.sourceType === 'radio' && radioQueueRef.current.length > 0) {
        const list = radioQueueRef.current;
        const idx = list.findIndex((s) => s.id === currentTrack.id);
        const nextIdx = shuffle
          ? Math.floor(Math.random() * list.length)
          : (idx + direction + list.length) % list.length;
        playRadioStation(list[nextIdx]);
      } else if (currentTrack.sourceType === 'local-audio' && localQueueRef.current.length > 0) {
        const list = localQueueRef.current;
        const idx = list.findIndex((s) => s.id === currentTrack.id);
        const nextIdx = shuffle
          ? Math.floor(Math.random() * list.length)
          : (idx + direction + list.length) % list.length;
        playLocalAudio(list[nextIdx]);
      }
    },
    [currentTrack, playLocalAudio, playRadioStation, shuffle],
  );

  // Repeat & auto-next on ended
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => {
      if (repeat === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else if (repeat === 'all' || localQueueRef.current.length > 1) {
        stepTrack(1);
      }
    };
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, [repeat, stepTrack]);

  // MediaSession hardware/Bluetooth steering-wheel handlers
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', resume);
      navigator.mediaSession.setActionHandler('pause', pause);
      navigator.mediaSession.setActionHandler('previoustrack', () => stepTrack(-1));
      navigator.mediaSession.setActionHandler('nexttrack', () => stepTrack(1));
    } catch {
      // Desteklenmeyen medya tuşu aksiyonu
    }
  }, [pause, resume, stepTrack]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepMinutesRemaining === null) return;
    if (sleepMinutesRemaining <= 0) {
      pause();
      setSleepMinutesRemaining(null);
      onLog('info', 'Uyku Zamanlayıcısı', 'Süre doldu, ses oynatma duraklatıldı.');
      return;
    }
    const timer = setTimeout(() => {
      setSleepMinutesRemaining((prev) => (prev !== null ? prev - 1 : null));
    }, 60_000);
    return () => clearTimeout(timer);
  }, [sleepMinutesRemaining, pause, onLog]);

  return {
    currentTrack,
    isPlaying,
    isBuffering,
    errorMsg,
    currentTimeSec,
    durationSec,
    volume,
    setVolume,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    sleepMinutesRemaining,
    setSleepMinutesRemaining,
    eq,
    setEq,
    eqActiveOnCurrentStream,
    playRadioStation,
    playLocalAudio,
    togglePlayPause,
    pause,
    resume,
    seekTo,
    stepTrack,
    setRadioQueue: (q: RadioStation[]) => {
      radioQueueRef.current = q;
    },
  };
}
