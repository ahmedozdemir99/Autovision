import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import http from 'http';
import https from 'https';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const SUPPORTED_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
  'gemini-4-argon',
  'gemini-4-carbon',
] as const;

type SupportedGeminiModel = (typeof SUPPORTED_GEMINI_MODELS)[number];

function resolveConfiguredGeminiModel(): { model: SupportedGeminiModel; validOverride: boolean } {
  const raw = process.env.GEMINI_MODEL?.trim();
  if (!raw) {
    return { model: 'gemini-2.5-flash', validOverride: true };
  }
  if ((SUPPORTED_GEMINI_MODELS as readonly string[]).includes(raw)) {
    return { model: raw as SupportedGeminiModel, validOverride: true };
  }
  return { model: 'gemini-2.5-flash', validOverride: false };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Per-IP sliding window rate limiter
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = rateBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }
  bucket.timestamps.push(now);
  rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

function getClientKey(req: Request, scope: string): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return `${scope}:${ip}`;
}

// YouTube API TTL Cache + Daily Quota Tracker
interface YoutubeCacheEntry {
  expiresAt: number;
  items: Array<{
    id: string;
    kind: string;
    title: string;
    channelTitle: string;
    publishedAt: string;
    thumbnail: string;
  }>;
}

const YOUTUBE_CACHE_TTL_MS = 10 * 60 * 1000;
const YOUTUBE_CACHE_MAX_ENTRIES = 100;
const YOUTUBE_SEARCH_COST_UNITS = 100;
const youtubeCache = new Map<string, YoutubeCacheEntry>();

let quotaDateKey = new Date().toISOString().slice(0, 10);
let youtubeQuotaUsedToday = 0;

function getYoutubeQuotaLimit(): number {
  const parsed = Number(process.env.YOUTUBE_DAILY_QUOTA_LIMIT || '10000');
  return Number.isFinite(parsed) && parsed >= 100 ? Math.floor(parsed) : 10000;
}

function syncQuotaDay() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (today !== quotaDateKey) {
    quotaDateKey = today;
    youtubeQuotaUsedToday = 0;
  }
}

function setYoutubeCache(key: string, entry: YoutubeCacheEntry) {
  if (youtubeCache.size >= YOUTUBE_CACHE_MAX_ENTRIES) {
    const oldestKey = youtubeCache.keys().next().value;
    if (oldestKey) youtubeCache.delete(oldestKey);
  }
  youtubeCache.set(key, entry);
}

// Hardened IP validation (blocks loopback, private, link-local, CGNAT, multicast, reserved)
function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some(Number.isNaN)) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 169 && b === 254) return true; // Link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0) return true; // IETF protocol assignments
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark testing
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true;
    }
    if (normalized.startsWith('ff')) return true; // Multicast
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrBlockedIp(normalized.slice(7));
    }
    return false;
  }
  return true;
}

interface PinnedTarget {
  url: URL;
  address: string;
  family: 4 | 6;
}

async function resolveAndPinExternalUrl(rawUrl: string): Promise<PinnedTarget> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('INVALID_URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('UNSUPPORTED_PROTOCOL');
  }
  if (parsed.username || parsed.password) {
    throw new Error('INVALID_URL');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_HOST');
  }

  const ipType = net.isIP(hostname);
  if (ipType === 4 || ipType === 6) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('BLOCKED_HOST');
    }
    return { url: parsed, address: hostname, family: ipType };
  }

  const addresses = await dns.lookup(hostname, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateOrBlockedIp(a.address))) {
    throw new Error('BLOCKED_HOST');
  }
  const chosen = addresses[0];
  const family: 4 | 6 = chosen.family === 6 ? 6 : 4;
  return { url: parsed, address: chosen.address, family };
}

interface SafeHttpResult {
  status: number;
  statusText: string;
  headers: http.IncomingHttpHeaders;
  bodyText: string;
}

const MAX_CONCURRENT_IPTV_REQUESTS = 8;
let activeIptvRequests = 0;

function performPinnedSingleRequest(
  target: PinnedTarget,
  options: {
    method: 'GET' | 'HEAD';
    headers: Record<string, string>;
    timeoutMs: number;
    maxBytes: number;
  },
): Promise<SafeHttpResult> {
  return new Promise((resolve, reject) => {
    const isHttps = target.url.protocol === 'https:';
    const transport = isHttps ? https : http;
    let settled = false;

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const req = transport.request(
      {
        protocol: target.url.protocol,
        hostname: target.url.hostname,
        port: target.url.port ? Number(target.url.port) : isHttps ? 443 : 80,
        path: `${target.url.pathname}${target.url.search}`,
        method: options.method,
        headers: options.headers,
        timeout: options.timeoutMs,
        // Pin DNS resolution to the pre-validated IP to prevent DNS rebinding
        lookup: (_hostname, opts, cb) => {
          if (opts && typeof opts === 'object' && opts.all) {
            cb(null, [{ address: target.address, family: target.family }]);
          } else {
            cb(null, target.address, target.family);
          }
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const statusText = res.statusMessage ?? '';
        const contentLength = Number(res.headers['content-length'] || '0');
        if (Number.isFinite(contentLength) && contentLength > options.maxBytes) {
          res.destroy();
          finishError(new Error('TOO_LARGE'));
          return;
        }

        if (options.method === 'HEAD' || (status >= 300 && status < 400)) {
          res.resume();
          if (!settled) {
            settled = true;
            resolve({ status, statusText, headers: res.headers, bodyText: '' });
          }
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;

        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > options.maxBytes) {
            res.destroy();
            finishError(new Error('TOO_LARGE'));
            return;
          }
          chunks.push(chunk);
        });

        res.on('end', () => {
          if (!settled) {
            settled = true;
            resolve({
              status,
              statusText,
              headers: res.headers,
              bodyText: Buffer.concat(chunks).toString('utf-8'),
            });
          }
        });

        res.on('error', (err) => finishError(err));
      },
    );

    req.on('timeout', () => {
      const timeoutErr = new Error('TIMEOUT');
      timeoutErr.name = 'AbortError';
      req.destroy(timeoutErr);
      finishError(timeoutErr);
    });

    req.on('error', (err) => finishError(err));
    req.end();
  });
}

async function fetchExternalWithSafeRedirects(
  rawUrl: string,
  options: {
    method: 'GET' | 'HEAD';
    headers: Record<string, string>;
    timeoutMs: number;
    maxBytes: number;
    maxRedirects?: number;
  },
): Promise<SafeHttpResult> {
  const maxRedirects = options.maxRedirects ?? 3;
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const pinned = await resolveAndPinExternalUrl(currentUrl);
    const result = await performPinnedSingleRequest(pinned, options);

    if ([301, 302, 303, 307, 308].includes(result.status)) {
      const locationHeader = result.headers.location;
      const location = Array.isArray(locationHeader) ? locationHeader[0] : locationHeader;
      if (!location) {
        return result;
      }
      if (hop === maxRedirects) {
        throw new Error('TOO_MANY_REDIRECTS');
      }
      currentUrl = new URL(location, pinned.url).toString();
      continue;
    }

    return result;
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    syncQuotaDay();
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY',
    );
    const youtubeConfigured = Boolean(process.env.YOUTUBE_API_KEY?.trim());
    const geminiModelInfo = resolveConfiguredGeminiModel();

    res.json({
      status: 'ok',
      geminiConfigured,
      geminiModel: geminiModelInfo.model,
      geminiModelValidOverride: geminiModelInfo.validOverride,
      supportedGeminiModels: SUPPORTED_GEMINI_MODELS,
      youtubeConfigured,
      youtubeQuotaUsed: youtubeQuotaUsedToday,
      youtubeQuotaLimit: getYoutubeQuotaLimit(),
      youtubeCacheEntries: youtubeCache.size,
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
    });
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const limit = checkRateLimit(getClientKey(req, 'assistant'), 20, 60_000);
    if (!limit.allowed) {
      return res.status(429).json({
        error: `Çok fazla asistan isteği gönderildi. Lütfen ${limit.retryAfterSec} saniye sonra tekrar deneyin.`,
        code: 'RATE_LIMITED',
      });
    }

    const command = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    const context = typeof req.body?.context === 'object' && req.body.context ? req.body.context : {};

    if (!command || command.length > 500) {
      return res.status(400).json({
        error: 'Geçerli bir Türkçe sesli veya yazılı komut girin (1–500 karakter).',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Sunucu tarafında GEMINI_API_KEY yapılandırılmamış. Ayarlar > Gizli Anahtarlar (Secrets) panelinden API anahtarınızı ekleyin.',
        code: 'MISSING_API_KEY',
      });
    }

    const { model } = resolveConfiguredGeminiModel();

    try {
      const systemInstruction = `Sen AutoVision X otomotiv multimedya sisteminin Türkçe sesli asistanısın.
Hedef araç: Opel Astra K 2016 Dynamic 1.6 CDTI AT (R 4.0 IntelliLink).
Görevin: Kullanıcının Türkçe komutunu anlayıp hem kısa, net, sürüşe uygun seslendirilebilir bir Türkçe yanıt üretmek hem de uygulanabilir bir sistem eylemi seçmektir.

GÜVENLİK KURALLARI:
1. Motor, fren, direksiyon, şanzıman, hız sabitleyici, far, kilit veya ECU arıza silme gibi güvenlik açısından kritik araç sistemlerini ASLA kontrol etme. Bu tür taleplerde action = "SAFETY_REFUSED" döndür ve safetyNote alanına nedenini yaz.
2. Kullanıcı sürüş modundayken ("driveMode": "driving") video veya Canlı TV açmak isterse video oynatmayı reddet, park moduna geçmeden video açılamayacağını belirt ve action = "SAFETY_REFUSED" döndür.
3. Sahte sensör verisi, sahte navigasyon süresi veya sahte bağlantı durumu uydurma. Bağlamdaki gerçek bilgileri kullan.

Desteklenen action değerleri:
- "NONE": Yalnızca bilgilendirme / sohbet yanıtı.
- "NAVIGATE_MODULE": Modüle git. target şunlardan biri olabilir: "home", "youtube", "tv", "radio", "music", "video", "navigation", "assistant", "obd", "files", "favorites", "connection", "themes", "diagnostics", "android", "settings".
- "PLAY_CHANNEL": Canlı TV kanalı aç (yalnızca park modunda). target = kanal adı (ör. "TRT Haber").
- "OPEN_FAVORITE_RADIO": Favori radyoyu çal veya radyo modülünü aç. target = isteğe bağlı radyo adı.
- "PAUSE_MEDIA": Aktif medya oynatmayı duraklat.
- "RESUME_MEDIA": Aktif medya oynatmayı sürdür.
- "NEXT_TRACK": Sonraki parça / istasyon.
- "PREV_TRACK": Önceki parça / istasyon.
- "SET_THEME_MODE": Gündüz veya gece temasına geç. target = "dark" veya "light".
- "OPEN_NAVIGATION_HOME": Ev adresine navigasyon başlat / navigasyon modülünü aç. target = "home" veya hedef metni.
- "CHECK_CONNECTION": Bağlantı merkezi ve tanılama özetini aç.
- "SAFETY_REFUSED": Güvenlik veya sürüş modu kısıtlaması nedeniyle reddedildi.

Mevcut sistem bağlamı: ${JSON.stringify(context)}`;

      const response = await ai.models.generateContent({
        model,
        contents: command,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Kullanıcıya sesli ve yazılı gösterilecek kısa Türkçe yanıt.',
              },
              action: {
                type: Type.STRING,
                description: 'Seçilen sistem eylemi.',
              },
              target: {
                type: Type.STRING,
                description: 'Varsa hedef modül, kanal adı, tema modu veya adres.',
              },
              safetyNote: {
                type: Type.STRING,
                description: 'Varsa sürüş güvenliği uyarısı.',
              },
            },
            required: ['reply', 'action'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      return res.json({
        model,
        reply: typeof parsed.reply === 'string' ? parsed.reply : 'Komut işlendi.',
        action: typeof parsed.action === 'string' ? parsed.action : 'NONE',
        target: typeof parsed.target === 'string' ? parsed.target : undefined,
        safetyNote: typeof parsed.safetyNote === 'string' ? parsed.safetyNote : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen Gemini API hatası';
      return res.status(502).json({
        error: `Gemini API isteği başarısız oldu (${model}): ${message}`,
        code: 'UPSTREAM_GEMINI_ERROR',
      });
    }
  });

  app.get('/api/youtube/search', async (req: Request, res: Response) => {
    const limit = checkRateLimit(getClientKey(req, 'youtube'), 20, 60_000);
    if (!limit.allowed) {
      return res.status(429).json({
        configured: true,
        error: `YouTube arama hız sınırı aşıldı. ${limit.retryAfterSec} saniye sonra tekrar deneyin.`,
      });
    }

    syncQuotaDay();
    const quotaLimit = getYoutubeQuotaLimit();

    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const searchType = req.query.type === 'channel' || req.query.type === 'playlist' ? req.query.type : 'video';
    if (!query || query.length > 120) {
      return res.status(400).json({ error: 'Arama sorgusu 1–120 karakter arasında olmalıdır.' });
    }

    const ytKey = process.env.YOUTUBE_API_KEY?.trim();
    if (!ytKey) {
      return res.status(501).json({
        configured: false,
        error:
          'Sunucuda resmî YOUTUBE_API_KEY tanımlı değil. Resmî YouTube Data API araması yerine doğrudan YouTube video/oynatma listesi bağlantısı veya ID ile izin verilen gömülü oynatıcıyı kullanabilirsiniz.',
      });
    }

    const cacheKey = `${searchType}:${query.toLowerCase()}`;
    const cachedEntry = youtubeCache.get(cacheKey);
    if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
      return res.json({
        configured: true,
        cached: true,
        quotaUsedToday: youtubeQuotaUsedToday,
        quotaLimit,
        items: cachedEntry.items,
      });
    }

    if (youtubeQuotaUsedToday + YOUTUBE_SEARCH_COST_UNITS > quotaLimit) {
      return res.status(429).json({
        configured: true,
        quotaUsedToday: youtubeQuotaUsedToday,
        quotaLimit,
        error: `Günlük YouTube Data API arama kotası sınırına (${youtubeQuotaUsedToday}/${quotaLimit} birim) ulaşıldı. Doğrudan YouTube URL yapıştırma modu kullanılabilir.`,
      });
    }

    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/search');
      url.searchParams.set('part', 'snippet');
      url.searchParams.set('maxResults', '12');
      url.searchParams.set('q', query);
      url.searchParams.set('type', searchType);
      url.searchParams.set('relevanceLanguage', 'tr');
      url.searchParams.set('key', ytKey);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      youtubeQuotaUsedToday += YOUTUBE_SEARCH_COST_UNITS;
      const upstream = await fetch(url.toString(), { signal: controller.signal }).finally(() => clearTimeout(timer));

      if (!upstream.ok) {
        const errData = await upstream.json().catch(() => ({}));
        return res.status(upstream.status).json({
          configured: true,
          quotaUsedToday: youtubeQuotaUsedToday,
          quotaLimit,
          error: `YouTube Data API hatası (${upstream.status}): ${errData?.error?.message || upstream.statusText}`,
        });
      }

      const data = await upstream.json();
      const items = Array.isArray(data.items)
        ? data.items.map((item: any) => ({
            id: item?.id?.videoId || item?.id?.channelId || item?.id?.playlistId || '',
            kind: searchType,
            title: item?.snippet?.title || '',
            channelTitle: item?.snippet?.channelTitle || '',
            publishedAt: item?.snippet?.publishedAt || '',
            thumbnail: item?.snippet?.thumbnails?.medium?.url || item?.snippet?.thumbnails?.default?.url || '',
          }))
        : [];

      setYoutubeCache(cacheKey, {
        expiresAt: Date.now() + YOUTUBE_CACHE_TTL_MS,
        items,
      });

      return res.json({
        configured: true,
        cached: false,
        quotaUsedToday: youtubeQuotaUsedToday,
        quotaLimit,
        items,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ağ hatası';
      return res.status(502).json({
        configured: true,
        quotaUsedToday: youtubeQuotaUsedToday,
        quotaLimit,
        error: `YouTube API bağlantısı kurulamadı: ${message}`,
      });
    }
  });

  app.post('/api/iptv/fetch-playlist', async (req: Request, res: Response) => {
    const limit = checkRateLimit(getClientKey(req, 'iptv-playlist'), 15, 60_000);
    if (!limit.allowed) {
      return res.status(429).json({
        code: 'RATE_LIMITED',
        error: `Çok fazla liste yükleme isteği. ${limit.retryAfterSec} saniye sonra tekrar deneyin.`,
      });
    }

    if (activeIptvRequests >= MAX_CONCURRENT_IPTV_REQUESTS) {
      return res.status(429).json({
        code: 'BUSY',
        error: 'Sunucu şu anda diğer yayın isteklerini işliyor; lütfen birazdan tekrar deneyin.',
      });
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    activeIptvRequests += 1;
    try {
      const result = await fetchExternalWithSafeRedirects(rawUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'AutoVisionX-IPTV-Client/1.0',
          Accept: '*/*',
        },
        timeoutMs: 10_000,
        maxBytes: 4 * 1024 * 1024,
        maxRedirects: 3,
      });

      if (result.status < 200 || result.status >= 300) {
        return res.status(result.status || 502).json({
          code: result.status >= 500 ? 'SERVER_ERROR' : 'ACCESS_ERROR',
          status: result.status,
          error:
            result.status === 401 || result.status === 403
              ? `Erişim reddedildi (HTTP ${result.status}). Bu liste veya yayın yetki gerektiriyor.`
              : `Liste indirilemedi (HTTP ${result.status} ${result.statusText}).`,
        });
      }

      const contentTypeHeader = result.headers['content-type'];
      const contentType = Array.isArray(contentTypeHeader)
        ? contentTypeHeader[0]
        : contentTypeHeader || 'text/plain';

      return res.json({
        ok: true,
        contentType,
        text: result.bodyText,
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === 'INVALID_URL' || err.message === 'UNSUPPORTED_PROTOCOL') {
          return res.status(400).json({ code: 'INVALID_URL', error: 'Yalnızca geçerli http:// veya https:// adresleri desteklenir.' });
        }
        if (err.message === 'BLOCKED_HOST') {
          return res.status(403).json({ code: 'BLOCKED_HOST', error: 'Yerel ağ veya özel IP adreslerine sunucu üzerinden erişilemez.' });
        }
        if (err.message === 'TOO_LARGE') {
          return res.status(413).json({ code: 'TOO_LARGE', error: 'Liste dosyası 4 MB sınırını aşıyor.' });
        }
        if (err.message === 'TOO_MANY_REDIRECTS') {
          return res.status(400).json({ code: 'TOO_MANY_REDIRECTS', error: 'Yönlendirme sayısı güvenlik sınırını (3) aştı.' });
        }
        if (err.name === 'AbortError' || err.message === 'TIMEOUT') {
          return res.status(504).json({ code: 'TIMEOUT', error: 'Bağlantı zaman aşımına uğradı (10 sn).' });
        }
        return res.status(502).json({ code: 'NETWORK_ERROR', error: `Sunucuya ulaşılamadı: ${err.message}` });
      }
      return res.status(500).json({ code: 'UNKNOWN', error: 'Bilinmeyen liste yükleme hatası.' });
    } finally {
      activeIptvRequests = Math.max(0, activeIptvRequests - 1);
    }
  });

  app.post('/api/iptv/probe', async (req: Request, res: Response) => {
    const limit = checkRateLimit(getClientKey(req, 'iptv-probe'), 30, 60_000);
    if (!limit.allowed) {
      return res.status(429).json({
        reachable: false,
        code: 'RATE_LIMITED',
        explanation: `Yayın kontrol hız sınırı aşıldı (${limit.retryAfterSec} sn bekleyin).`,
      });
    }

    if (activeIptvRequests >= MAX_CONCURRENT_IPTV_REQUESTS) {
      return res.status(429).json({
        reachable: false,
        code: 'BUSY',
        explanation: 'Eşzamanlı yayın kontrol sınırı dolu.',
      });
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const startedAt = Date.now();
    activeIptvRequests += 1;
    try {
      let result = await fetchExternalWithSafeRedirects(rawUrl, {
        method: 'HEAD',
        headers: { 'User-Agent': 'AutoVisionX-Probe/1.0' },
        timeoutMs: 7000,
        maxBytes: 16 * 1024,
        maxRedirects: 3,
      }).catch((err: unknown) => {
        if (
          err instanceof Error &&
          (err.message === 'INVALID_URL' ||
            err.message === 'UNSUPPORTED_PROTOCOL' ||
            err.message === 'BLOCKED_HOST' ||
            err.message === 'TOO_MANY_REDIRECTS')
        ) {
          throw err;
        }
        return null;
      });

      if (!result || result.status === 405 || result.status === 501) {
        result = await fetchExternalWithSafeRedirects(rawUrl, {
          method: 'GET',
          headers: {
            'User-Agent': 'AutoVisionX-Probe/1.0',
            Range: 'bytes=0-1023',
          },
          timeoutMs: 7000,
          maxBytes: 16 * 1024,
          maxRedirects: 3,
        });
      }

      const latencyMs = Date.now() - startedAt;
      const contentTypeHeader = result.headers['content-type'];
      const contentType = Array.isArray(contentTypeHeader)
        ? contentTypeHeader[0]
        : contentTypeHeader || 'bilinmiyor';

      if (result.status < 200 || result.status >= 300) {
        let code = 'HTTP_ERROR';
        let explanation = `Yayın sunucusu HTTP ${result.status} hatası döndürdü.`;
        if (result.status === 401 || result.status === 403) {
          code = 'ACCESS_DENIED';
          explanation = `Erişim hatası (HTTP ${result.status}): Yetkisiz erişim, coğrafi kısıtlama veya geçersiz oturum anahtarı.`;
        } else if (result.status === 404 || result.status === 410) {
          code = 'STREAM_NOT_FOUND';
          explanation = `Yayın bulunamadı (HTTP ${result.status}): Kanal akış adresi kaldırılmış veya değişmiş olabilir.`;
        } else if (result.status >= 500) {
          code = 'SERVER_ERROR';
          explanation = `Yayın sunucusu hatası (HTTP ${result.status}): Kaynak sunucu şu anda yanıt veremiyor.`;
        }
        return res.json({
          reachable: false,
          status: result.status,
          latencyMs,
          contentType,
          code,
          explanation,
        });
      }

      return res.json({
        reachable: true,
        status: result.status,
        latencyMs,
        contentType,
        code: 'OK',
        explanation: `Yayın uç noktası erişilebilir (${latencyMs} ms, ${contentType}).`,
      });
    } catch (err: unknown) {
      const latencyMs = Date.now() - startedAt;
      if (err instanceof Error) {
        if (err.name === 'AbortError' || err.message === 'TIMEOUT') {
          return res.json({
            reachable: false,
            status: 504,
            latencyMs,
            code: 'TIMEOUT',
            explanation: 'Bağlantı zaman aşımı (7 sn): Yayın sunucusu yanıt vermedi.',
          });
        }
        if (
          err.message === 'INVALID_URL' ||
          err.message === 'UNSUPPORTED_PROTOCOL' ||
          err.message === 'BLOCKED_HOST' ||
          err.message === 'TOO_MANY_REDIRECTS'
        ) {
          return res.status(400).json({
            reachable: false,
            code: err.message,
            explanation: 'Geçersiz, yönlendirme sınırını aşan veya güvenlik nedeniyle engellenen yayın adresi.',
          });
        }
        if (err.message === 'TOO_LARGE') {
          return res.json({
            reachable: true,
            status: 200,
            latencyMs,
            code: 'STREAM_ACTIVE_LARGE',
            explanation: `Yayın akışı veri gönderiyor (${latencyMs} ms, prob veri sınırı aşıldı).`,
          });
        }
        return res.json({
          reachable: false,
          status: 0,
          latencyMs,
          code: 'NETWORK_ERROR',
          explanation: `Ağ / DNS hatası: ${err.message}`,
        });
      }
      return res.json({
        reachable: false,
        status: 0,
        latencyMs,
        code: 'UNKNOWN',
        explanation: 'Bilinmeyen bağlantı hatası.',
      });
    } finally {
      activeIptvRequests = Math.max(0, activeIptvRequests - 1);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AutoVision X server listening on http://localhost:${PORT}`);
  });
}

startServer();
