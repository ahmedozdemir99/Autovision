import { IptvChannel, RadioStation } from '../types/autovision';

/**
 * Kamuya açık, yasal ve ücretsiz test radyo akışları.
 * Kullanıcı dilediği özel akış URL'sini Radyo modülünden ekleyebilir.
 */
export const STARTER_RADIO_STATIONS: RadioStation[] = [
  {
    id: 'radio-trt-radyo1',
    name: 'TRT Radyo 1',
    genre: 'Haber · Kültür',
    country: 'TR',
    streamUrl: 'https://radio-trtradyo1.medya.trt.com.tr/master.m3u8',
  },
  {
    id: 'radio-trt-fm',
    name: 'TRT FM',
    genre: 'Türkçe Pop · Müzik',
    country: 'TR',
    streamUrl: 'https://radio-trtfm.medya.trt.com.tr/master.m3u8',
  },
  {
    id: 'radio-trt-nagme',
    name: 'TRT Nağme',
    genre: 'Türk Sanat Müziği',
    country: 'TR',
    streamUrl: 'https://radio-trtnagme.medya.trt.com.tr/master.m3u8',
  },
  {
    id: 'radio-trt-turku',
    name: 'TRT Türkü',
    genre: 'Türk Halk Müziği',
    country: 'TR',
    streamUrl: 'https://radio-trtturku.medya.trt.com.tr/master.m3u8',
  },
  {
    id: 'radio-somafm-groovesalad',
    name: 'SomaFM Groove Salad',
    genre: 'Ambient · Chillout',
    country: 'US',
    streamUrl: 'https://ice1.somafm.com/groovesalad-128-mp3',
  },
  {
    id: 'radio-somafm-lush',
    name: 'SomaFM Lush',
    genre: 'Elektronik · Vokal',
    country: 'US',
    streamUrl: 'https://ice1.somafm.com/lush-128-mp3',
  },
];

/**
 * Kamuya açık yasal test akışları (kullanıcı kendi M3U/M3U8/XMLTV listelerini ekleyebilir).
 */
export const PUBLIC_LEGAL_TEST_CHANNELS: IptvChannel[] = [
  {
    id: 'pub-trt-haber',
    playlistId: 'public-legal',
    name: 'TRT Haber (Resmî HLS)',
    url: 'https://tv-trthaber.medya.trt.com.tr/master.m3u8',
    group: 'Haber',
    country: 'TR',
    epgId: 'trthaber.tr',
  },
  {
    id: 'pub-trt-1',
    playlistId: 'public-legal',
    name: 'TRT 1 (Resmî HLS)',
    url: 'https://tv-trt1.medya.trt.com.tr/master.m3u8',
    group: 'Ulusal',
    country: 'TR',
    epgId: 'trt1.tr',
  },
  {
    id: 'pub-trt-belgesel',
    playlistId: 'public-legal',
    name: 'TRT Belgesel (Resmî HLS)',
    url: 'https://tv-trtbelgesel.medya.trt.com.tr/master.m3u8',
    group: 'Belgesel',
    country: 'TR',
    epgId: 'trtbelgesel.tr',
  },
  {
    id: 'pub-mux-test',
    playlistId: 'public-legal',
    name: 'Mux HLS Referans Test Akışı',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    group: 'Teknik Test',
    country: 'GLOBAL',
    epgId: 'mux.test',
  },
];
