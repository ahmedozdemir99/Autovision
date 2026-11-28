import { useState } from 'react';
import { Bot, Mic, Send, Volume2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { DriveMode } from '../../types/autovision';

export interface AssistantActionResult {
  reply: string;
  action: string;
  target?: string;
  safetyNote?: string;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  action?: string;
  safetyNote?: string;
}

interface AssistantModuleProps {
  driveMode: DriveMode;
  geminiConfigured: boolean;
  geminiModel: string;
  isDark: boolean;
  online: boolean;
  onExecuteAction: (res: AssistantActionResult) => void;
}

const SAMPLE_COMMANDS = [
  "TRT Haber'i aç",
  'Müziği durdur',
  'Sonraki şarkıya geç',
  'Navigasyonu aç',
  'Eve git',
  'Gece temasına geç',
  'Favori radyomu aç',
  'Bağlantı durumunu kontrol et',
];

export function AssistantModule({
  driveMode,
  geminiConfigured,
  geminiModel,
  isDark,
  online,
  onExecuteAction,
}: AssistantModuleProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      text: 'Merhaba. Ben AutoVision X Türkçe sesli asistanıyım. Medya, navigasyon, tema veya bağlantı durumu için Türkçe komut verebilirsiniz. Araç mekaniği veya güvenlik sistemlerine müdahale etmem.',
    },
  ]);

  const speakTurkish = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 1;
    window.speechSynthesis.speak(utter);
  };

  const sendCommand = async (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd || loading) return;
    setErrorMsg(null);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: cmd }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: cmd,
          context: {
            driveMode,
            themeMode: isDark ? 'dark' : 'light',
            online,
            vehicle: 'Opel Astra K 2016 R 4.0 IntelliLink',
          },
        }),
      });
      const raw = await res.text();
      let data;
      try { data = JSON.parse(raw); } catch {
        setErrorMsg('Sunucu geçerli yanıt vermedi (HTTP ' + res.status + '). Lütfen tekrar deneyin.');
        return;
      }
      if (!res.ok) {
        const errText = data.error || 'Gemini API yanıt vermedi.';
        setErrorMsg(errText);
        return;
      }

      const result: AssistantActionResult = {
        reply: data.reply,
        action: data.action,
        target: data.target,
        safetyNote: data.safetyNote,
      };
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: result.reply,
          action: result.action,
          safetyNote: result.safetyNote,
        },
      ]);
      speakTurkish(result.reply);
      onExecuteAction(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sunucu bağlantısı kurulamadı.');
    } finally {
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg('Bu tarayıcı Web Speech API ses tanımayı desteklemiyor.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (evt: any) => {
      const transcript = evt.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (transcript) {
        sendCommand(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setErrorMsg('Mikrofon erişimi alınamadı veya konuşma algılanamadı.');
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-4 min-w-0 w-full">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Bot className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Gemini Yapay Zekâ Asistanı (Türkçe)</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Sunucu tarafı Gemini API + Web Speech API (tr-TR) · Güvenlik kritik araç sistemlerine erişmez
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--av-text)' }}>
            <input
              type="checkbox"
              checked={ttsEnabled}
              onChange={(e) => setTtsEnabled(e.target.checked)}
            />
            <Volume2 className="w-4 h-4" />
            <span>Sesli Yanıt (TTS)</span>
          </label>
          <span
            className="text-xs flex items-center gap-1"
            style={{ color: geminiConfigured ? '#10B981' : '#F59E0B' }}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{geminiConfigured ? `Sunucu Gemini Hazır (${geminiModel})` : 'GEMINI_API_KEY Bekleniyor'}</span>
          </span>
        </div>
      </div>

      {/* Quick Commands */}
      <div className="flex flex-wrap gap-2">
        {SAMPLE_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => sendCommand(cmd)}
            className="px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--av-surface)',
              borderColor: 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div
        className="rounded-2xl border p-4 space-y-3 min-h-[280px] max-h-[420px] overflow-y-auto"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3.5 rounded-xl border max-w-2xl text-sm ${
              m.role === 'user' ? 'ml-auto' : 'mr-auto'
            }`}
            style={{
              backgroundColor: m.role === 'user' ? 'var(--av-accent-soft)' : 'var(--av-bg)',
              borderColor: m.role === 'user' ? 'var(--av-accent)' : 'var(--av-border)',
              color: 'var(--av-text)',
            }}
          >
            <div className="leading-relaxed break-words">{m.text}</div>
            {m.safetyNote && (
              <div className="mt-2 text-xs text-amber-400">{m.safetyNote}</div>
            )}
            {m.action && m.action !== 'NONE' && (
              <div className="mt-1.5 text-[11px] font-mono-tabular" style={{ color: 'var(--av-muted)' }}>
                Eylem: {m.action}
              </div>
            )}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendCommand(input);
        }}
        className="grid grid-cols-2 gap-2 min-w-0 w-full sm:flex sm:flex-wrap sm:items-center"
      >
        <button
          type="button"
          onClick={startVoiceInput}
          className="order-2 sm:order-1 h-12 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer shrink-0"
          style={{
            backgroundColor: listening ? 'var(--av-accent)' : 'var(--av-surface)',
            borderColor: 'var(--av-border)',
            color: listening ? '#080C12' : 'var(--av-text)',
          }}
        >
          <Mic className="w-4 h-4" />
          <span>{listening ? 'Dinleniyor...' : 'Konuş'}</span>
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Türkçe komut yazın…" aria-label="Türkçe komut" maxLength={500}
          className="order-1 col-span-2 sm:order-2 sm:flex-1 min-w-0 w-full h-12 px-3 rounded-xl border text-sm outline-none"
          style={{
            backgroundColor: 'var(--av-surface)',
            borderColor: 'var(--av-border)',
            color: 'var(--av-text)',
          }}
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="order-3 h-12 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          <Send className="w-4 h-4" />
          <span>{loading ? 'İşleniyor...' : 'Gönder'}</span>
        </button>
      </form>
    </div>
  );
}
