import { useState } from 'react';
import { Navigation, MapPin, Home, Briefcase, Star, ExternalLink, Plus, Mic, Trash2 } from 'lucide-react';
import { SavedLocation } from '../../types/autovision';

interface NavigationModuleProps {
  geoPosition: {
    lat: number;
    lng: number;
    accuracy?: number;
    speedMps?: number | null;
    headingDeg?: number | null;
  } | null;
  geoError: string | null;
  geoWatching: boolean;
  onRequestGeo: () => void;
  onToggleWatchGeo: () => void;
  locations: SavedLocation[];
  onAddLocation: (loc: SavedLocation) => void;
  onRemoveLocation: (id: string) => void;
}

export function NavigationModule({
  geoPosition,
  geoError,
  geoWatching,
  onRequestGeo,
  onToggleWatchGeo,
  locations,
  onAddLocation,
  onRemoveLocation,
}: NavigationModuleProps) {
  const [searchDest, setSearchDest] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [tagInput, setTagInput] = useState<SavedLocation['tag']>('favorite');
  const [listening, setListening] = useState(false);

  const buildGoogleMapsUrl = (dest: string) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}${
      geoPosition ? `&origin=${geoPosition.lat},${geoPosition.lng}` : ''
    }`;

  const buildWazeUrl = (dest: string) =>
    `https://waze.com/ul?q=${encodeURIComponent(dest)}&navigate=yes`;

  const handleVoiceDestination = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (evt: any) => {
      const text = evt.results?.[0]?.[0]?.transcript || '';
      setSearchDest(text);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelInput.trim() || !addressInput.trim()) return;
    onAddLocation({
      id: `loc-${Date.now()}`,
      label: labelInput.trim(),
      address: addressInput.trim(),
      tag: tagInput,
    });
    setLabelInput('');
    setAddressInput('');
  };

  const realSpeedKmh =
    geoPosition?.speedMps !== null && geoPosition?.speedMps !== undefined && geoPosition.speedMps >= 0
      ? Math.round(geoPosition.speedMps * 3.6)
      : null;

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Navigation className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Navigasyon Merkezi</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Google Maps &amp; Waze başlatıcı · Gerçek konum servisi (sahte trafik veya sahte rota verisi üretilmez)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleWatchGeo}
            className="px-3.5 py-2.5 rounded-xl border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: geoWatching ? 'var(--av-accent-soft)' : 'var(--av-surface-2)',
              borderColor: geoWatching ? 'var(--av-accent)' : 'var(--av-border)',
              color: geoWatching ? 'var(--av-accent)' : 'var(--av-text)',
            }}
          >
            {geoWatching ? 'Canlı Takibi Durdur' : 'Canlı GPS Takibi'}
          </button>
          <button
            type="button"
            onClick={onRequestGeo}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
          >
            <MapPin className="w-4 h-4" />
            <span>{geoPosition ? 'Konumu Güncelle' : 'GPS Konumunu Al'}</span>
          </button>
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="space-y-1">
          <div className="text-xs font-medium" style={{ color: 'var(--av-muted)' }}>
            Cihaz Konum Durumu
          </div>
          {geoPosition ? (
            <div className="font-mono-tabular text-sm font-semibold flex flex-wrap gap-3" style={{ color: 'var(--av-text)' }}>
              <span>
                Enlem: {geoPosition.lat.toFixed(6)} · Boylam: {geoPosition.lng.toFixed(6)}
              </span>
              {typeof geoPosition.accuracy === 'number' && (
                <span style={{ color: 'var(--av-muted)' }}>(±{Math.round(geoPosition.accuracy)} m)</span>
              )}
              {realSpeedKmh !== null && <span>GPS Hız: {realSpeedKmh} km/sa</span>}
            </div>
          ) : (
            <div className="text-xs" style={{ color: 'var(--av-muted)' }}>
              {geoError || 'Henüz konum izni alınmadı. İzin verdiğinizde koordinatlar burada görünür.'}
            </div>
          )}
        </div>

        {geoPosition && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${geoPosition.lat},${geoPosition.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5"
            style={{
              backgroundColor: 'var(--av-surface-2)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <span>Haritada Göster</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
          Hedef Ara ve Harita Uygulamasında Başlat
        </div>
        <div className="flex flex-wrap gap-2.5">
          <input
            type="text"
            value={searchDest}
            onChange={(e) => setSearchDest(e.target.value)}
            placeholder="Adres, ilçe veya mekan adı yazın..."
            className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl border text-sm outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          />
          <button
            type="button"
            onClick={handleVoiceDestination}
            className="px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: listening ? 'var(--av-accent-soft)' : 'var(--av-surface-2)',
              borderColor: listening ? 'var(--av-accent)' : 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <Mic className="w-4 h-4" />
            <span>{listening ? 'Dinleniyor...' : 'Sesli Hedef'}</span>
          </button>
          {searchDest.trim() && (
            <>
              <a
                href={buildGoogleMapsUrl(searchDest)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={buildWazeUrl(searchDest)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5"
                style={{
                  backgroundColor: 'var(--av-surface-2)',
                  borderColor: 'var(--av-border)',
                  color: 'var(--av-text)',
                }}
              >
                <span>Waze</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-7 rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
            Ev, İş ve Favori Konumlar
          </div>
          {locations.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--av-muted)' }}>
              Henüz kayıtlı adres eklenmedi. Sağdaki formdan Ev, İş veya favori konum ekleyebilirsiniz.
            </p>
          ) : (
            <div className="space-y-2.5">
              {locations.map((loc) => (
                <div
                  key={loc.id}
                  className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3"
                  style={{ backgroundColor: 'var(--av-bg)', borderColor: 'var(--av-border)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {loc.tag === 'home' ? (
                      <Home className="w-4 h-4 shrink-0" style={{ color: 'var(--av-accent)' }} />
                    ) : loc.tag === 'work' ? (
                      <Briefcase className="w-4 h-4 shrink-0 text-amber-400" />
                    ) : (
                      <Star className="w-4 h-4 shrink-0 text-emerald-400" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--av-text)' }}>
                        {loc.label}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--av-muted)' }}>
                        {loc.address}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildGoogleMapsUrl(loc.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg text-xs font-medium"
                      style={{ backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)' }}
                    >
                      Google Maps
                    </a>
                    <a
                      href={buildWazeUrl(loc.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--av-surface-2)',
                        borderColor: 'var(--av-border)',
                        color: 'var(--av-text)',
                      }}
                    >
                      Waze
                    </a>
                    <button
                      type="button"
                      onClick={() => onRemoveLocation(loc.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-400 cursor-pointer"
                      aria-label="Konumu Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSaveLocation}
          className="lg:col-span-5 rounded-2xl border p-4 space-y-3"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="text-sm font-semibold" style={{ color: 'var(--av-text)' }}>
            Konum Kısayolu Ekle
          </div>
          <select
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value as SavedLocation['tag'])}
            className="w-full px-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <option value="home">Ev Adresi</option>
            <option value="work">İş Adresi</option>
            <option value="favorite">Favori Konum</option>
          </select>
          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="Kısayol adı (ör. Ev, Ofis)"
            className="w-full px-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          />
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Açık adres veya semt"
            className="w-full px-3 py-2.5 rounded-xl border text-xs outline-none"
            style={{
              backgroundColor: 'var(--av-bg)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          />
          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
          >
            <Plus className="w-4 h-4" />
            <span>Kısayolu Kaydet</span>
          </button>
        </form>
      </div>
    </div>
  );
}
