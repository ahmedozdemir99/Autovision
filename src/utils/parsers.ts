import { DiagnosticLogEntry, EpgProgramme, IptvChannel } from '../types/autovision';

const ATTR_REGEX = /([a-zA-Z0-9-]+)="([^"]*)"/g;

export function parseM3uPlaylist(content: string, playlistId: string): IptvChannel[] {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const channels: IptvChannel[] = [];
  let pendingAttrs: Record<string, string> = {};
  let pendingName = '';

  for (const line of lines) {
    if (line.startsWith('#EXTINF:')) {
      const attrs: Record<string, string> = {};
      let match: RegExpExecArray | null;
      ATTR_REGEX.lastIndex = 0;
      while ((match = ATTR_REGEX.exec(line)) !== null) {
        attrs[match[1].toLowerCase()] = match[2];
      }
      const commaIdx = line.lastIndexOf(',');
      pendingName =
        commaIdx !== -1 && commaIdx + 1 < line.length
          ? line.substring(commaIdx + 1).trim()
          : attrs['tvg-name'] || 'İsimsiz Kanal';
      pendingAttrs = attrs;
    } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
      const name = pendingName || `Kanal ${channels.length + 1}`;
      channels.push({
        id: `${playlistId}-${channels.length}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        playlistId,
        name,
        url: line,
        logo: pendingAttrs['tvg-logo'] || undefined,
        group: pendingAttrs['group-title'] || 'Genel',
        country: (pendingAttrs['tvg-country'] || 'TR').toUpperCase(),
        epgId: pendingAttrs['tvg-id'] || undefined,
      });
      pendingAttrs = {};
      pendingName = '';
    }
  }

  return channels;
}

export function parseXmltvEpg(xmlContent: string): EpgProgramme[] {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlContent, 'text/xml');
    const parseError = doc.querySelector('parsererror');
    if (parseError) {
      return [];
    }
    const nodes = Array.from(doc.querySelectorAll('programme'));
    return nodes
      .map((node) => {
        const channelId = node.getAttribute('channel') || '';
        const start = node.getAttribute('start') || '';
        const stop = node.getAttribute('stop') || '';
        const title = node.querySelector('title')?.textContent?.trim() || '';
        const description = node.querySelector('desc')?.textContent?.trim() || undefined;
        return { channelId, start, stop, title, description };
      })
      .filter((item) => item.channelId && item.title);
  } catch {
    return [];
  }
}

export function formatXmltvTime(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 12) {
    return `${digits.slice(8, 10)}:${digits.slice(10, 12)}`;
  }
  return raw;
}

export function convertSrtToVtt(srtText: string): string {
  const normalized = srtText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const vttBody = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  return `WEBVTT\n\n${vttBody}`;
}

export function extractYoutubeId(input: string): { id: string; kind: 'video' | 'playlist' } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { id: trimmed, kind: 'video' };
  }

  try {
    const url = new URL(trimmed);
    const listParam = url.searchParams.get('list');
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      return { id: vParam, kind: 'video' };
    }
    if (listParam) {
      return { id: listParam, kind: 'playlist' };
    }
    if (url.hostname.includes('youtu.be')) {
      const seg = url.pathname.replace('/', '').trim();
      if (seg) return { id: seg, kind: 'video' };
    }
    if (url.pathname.includes('/shorts/') || url.pathname.includes('/embed/')) {
      const parts = url.pathname.split('/').filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return { id: last, kind: 'video' };
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeDiagnosticReport(payload: {
  deviceSummary: Record<string, unknown>;
  logs: DiagnosticLogEntry[];
}): string {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const tokenRegex = /(key|token|password|secret|auth)=([^&\s]+)/gi;
  const ipRegex = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;

  const cleanText = (val: string) =>
    val
      .replace(emailRegex, '[EPOSTA_GİZLENDİ]')
      .replace(tokenRegex, '$1=[ANAHTAR_GİZLENDİ]')
      .replace(ipRegex, '[IP_GİZLENDİ]');

  const sanitized = {
    generatedAt: new Date().toISOString(),
    app: 'AutoVision X Web Prototipi',
    privacyNote: 'Kişisel e-posta, erişim anahtarı ve IP bilgileri dışa aktarımdan temizlenmiştir.',
    deviceSummary: payload.deviceSummary,
    logs: payload.logs.map((entry) => ({
      ...entry,
      message: cleanText(entry.message),
    })),
  };

  return JSON.stringify(sanitized, null, 2);
}
