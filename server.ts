import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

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

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some(Number.isNaN)) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80')) return true;
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrBlockedIp(normalized.slice(7));
    }
    return false;
  }
  return true;
}

async function validateExternalHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('INVALID_URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('UNSUPPORTED_PROTOCOL');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_HOST');
  }
  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('BLOCKED_HOST');
    }
    return parsed;
  }
  const addresses = await dns.lookup(hostname, { all: true });
  if (!addresses.length || addresses.some((a) => isPrivateOrBlockedIp(a.address))) {
    throw new Error('BLOCKED_HOST');
  }
  return parsed;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY',
    );
    const youtubeConfigured = Boolean(process.env.YOUTUBE_API_KEY?.trim());
    res.json({
      status: 'ok',
      geminiConfigured,
      youtubeConfigured,
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
    });
  });

  app.post('/api/assistant', async (req, res) => {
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
        model: 'gemini-4-hydrogen',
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
        reply: typeof parsed.reply === 'string' ? parsed.reply : 'Komut işlendi.',
        action: typeof parsed.action === 'string' ? parsed.action : 'NONE',
        target: typeof parsed.target === 'string' ? parsed.target : undefined,
        safetyNote: typeof parsed.safetyNote === 'string' ? parsed.safetyNote : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen Gemini API hatası';
      return res.status(502).json({
        error: `Gemini API isteği başarısız oldu: ${message}`,
        code: 'UPSTREAM_GEMINI_ERROR',
      });
    }
  });

  app.get('/api/youtube/search', async (req, res) => {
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
      const upstream = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timer);

      if (!upstream.ok) {
        const errData = await upstream.json().catch(() => ({}));
        return res.status(upstream.status).json({
          configured: true,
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

      return res.json({ configured: true, items });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ağ hatası';
      return res.status(502).json({
        configured: true,
        error: `YouTube API bağlantısı kurulamadı: ${message}`,
      });
    }
  });

  app.post('/api/iptv/fetch-playlist', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    try {
      const targetUrl = await validateExternalHttpUrl(rawUrl);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(targetUrl.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'AutoVisionX-IPTV-Client/1.0',
          Accept: '*/*',
        },
      });
      clearTimeout(timer);

      if (!response.ok) {
        return res.status(response.status).json({
          code: response.status >= 500 ? 'SERVER_ERROR' : 'ACCESS_ERROR',
          status: response.status,
          error:
            response.status === 401 || response.status === 403
              ? `Erişim reddedildi (HTTP ${response.status}). Bu liste veya yayın yetki gerektiriyor.`
              : `Liste indirilemedi (HTTP ${response.status} ${response.statusText}).`,
        });
      }

      const contentLength = Number(response.headers.get('content-length') || '0');
      if (contentLength > 8 * 1024 * 1024) {
        return res.status(413).json({
          code: 'TOO_LARGE',
          error: 'Liste dosyası 8 MB sınırını aşıyor.',
        });
      }

      const text = await response.text();
      if (text.length > 8 * 1024 * 1024) {
        return res.status(413).json({
          code: 'TOO_LARGE',
          error: 'Liste içeriği 8 MB sınırını aşıyor.',
        });
      }

      return res.json({
        ok: true,
        contentType: response.headers.get('content-type') || 'text/plain',
        text,
      });
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === 'INVALID_URL' || err.message === 'UNSUPPORTED_PROTOCOL') {
          return res.status(400).json({ code: 'INVALID_URL', error: 'Yalnızca geçerli http:// veya https:// adresleri desteklenir.' });
        }
        if (err.message === 'BLOCKED_HOST') {
          return res.status(403).json({ code: 'BLOCKED_HOST', error: 'Yerel ağ veya özel IP adreslerine sunucu üzerinden erişilemez.' });
        }
        if (err.name === 'AbortError') {
          return res.status(504).json({ code: 'TIMEOUT', error: 'Bağlantı zaman aşımına uğradı (10 sn).' });
        }
        return res.status(502).json({ code: 'NETWORK_ERROR', error: `Sunucuya ulaşılamadı: ${err.message}` });
      }
      return res.status(500).json({ code: 'UNKNOWN', error: 'Bilinmeyen liste yükleme hatası.' });
    }
  });

  app.post('/api/iptv/probe', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const startedAt = Date.now();
    try {
      const targetUrl = await validateExternalHttpUrl(rawUrl);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      let response = await fetch(targetUrl.toString(), {
        method: 'HEAD',
        signal: controller.signal,
        headers: { 'User-Agent': 'AutoVisionX-Probe/1.0' },
      }).catch(() => null);

      if (!response || response.status === 405 || response.status === 501) {
        response = await fetch(targetUrl.toString(), {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'User-Agent': 'AutoVisionX-Probe/1.0',
            Range: 'bytes=0-1023',
          },
        });
      }
      clearTimeout(timer);

      const latencyMs = Date.now() - startedAt;
      const contentType = response.headers.get('content-type') || 'bilinmiyor';

      if (!response.ok) {
        let code = 'HTTP_ERROR';
        let explanation = `Yayın sunucusu HTTP ${response.status} hatası döndürdü.`;
        if (response.status === 401 || response.status === 403) {
          code = 'ACCESS_DENIED';
          explanation = `Erişim hatası (HTTP ${response.status}): Yetkisiz erişim, coğrafi kısıtlama veya geçersiz oturum anahtarı.`;
        } else if (response.status === 404 || response.status === 410) {
          code = 'STREAM_NOT_FOUND';
          explanation = `Yayın bulunamadı (HTTP ${response.status}): Kanal akış adresi kaldırılmış veya değişmiş olabilir.`;
        } else if (response.status >= 500) {
          code = 'SERVER_ERROR';
          explanation = `Yayın sunucusu hatası (HTTP ${response.status}): Kaynak sunucu şu anda yanıt veremiyor.`;
        }
        return res.json({
          reachable: false,
          status: response.status,
          latencyMs,
          contentType,
          code,
          explanation,
        });
      }

      return res.json({
        reachable: true,
        status: response.status,
        latencyMs,
        contentType,
        code: 'OK',
        explanation: `Yayın uç noktası erişilebilir (${latencyMs} ms, ${contentType}).`,
      });
    } catch (err: unknown) {
      const latencyMs = Date.now() - startedAt;
      if (err instanceof Error) {
        if (err.name === 'AbortError') {
          return res.json({
            reachable: false,
            status: 504,
            latencyMs,
            code: 'TIMEOUT',
            explanation: 'Bağlantı zaman aşımı (7 sn): Yayın sunucusu yanıt vermedi.',
          });
        }
        if (err.message === 'INVALID_URL' || err.message === 'UNSUPPORTED_PROTOCOL' || err.message === 'BLOCKED_HOST') {
          return res.status(400).json({
            reachable: false,
            code: err.message,
            explanation: 'Geçersiz veya güvenlik nedeniyle engellenen yayın adresi.',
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
