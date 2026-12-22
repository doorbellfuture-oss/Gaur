import React, { useMemo, useRef, useState } from 'react';
import {
  Bot,
  Compass,
  ExternalLink,
  MapPin,
  MessageCircle,
  Minimize2,
  Maximize2,
  Music2,
  Phone,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AssistantMessage, SiteSettings } from '../types';
import {
  DEFAULT_WHATSAPP_MESSAGE,
  buildTelUrl,
  buildWhatsAppUrl,
  extractYouTubeVideoId,
} from '../lib/utils';

interface FloatingActionsProps {
  settings: SiteSettings;
  onJumpEnquiry: () => void;
}

const STARTER_PROMPTS = [
  'What plots are available around ₹15 Lakh+?',
  'Compare Jewar and Greater Noida corridors.',
  'What are the indicative booking percentages?',
  'Tell me about agricultural land minimum size.',
];

export const FloatingActions: React.FC<FloatingActionsProps> = ({ settings, onJumpEnquiry }) => {
  const [waOpen, setWaOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [playerMinimized, setPlayerMinimized] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'assistant',
      text: 'Welcome to Door Bell. Ask me about our locations, plot sizes, starting budgets, payment plans, or how to schedule a site visit.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const ytId = useMemo(() => extractYouTubeVideoId(settings.youtubeMusicUrl), [settings.youtubeMusicUrl]);

  const sendAssistantMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || loading) return;
    setInput('');
    setAiError('');
    const nextHistory: AssistantMessage[] = [...messages, { role: 'user', text: prompt }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          history: messages.slice(-6),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Assistant is currently unavailable.');
        return;
      }
      setMessages([...nextHistory, { role: 'assistant', text: data.reply }]);
      window.setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    } catch {
      setAiError('Network error while contacting the assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Optional lazy-loaded YouTube audio frame — starts strictly on user click */}
      {musicOn && ytId && (
        <div
          className="fixed bottom-20 left-4 z-40 rounded-xl overflow-hidden shadow-2xl border border-[#C9A24B]/50 bg-[#0A1628] w-64 sm:w-72"
          aria-label="Background music player"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px] text-[#DFC070] border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 font-semibold truncate">
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Background Music</span>
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setPlayerMinimized((v) => !v)}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label={playerMinimized ? 'Expand music player' : 'Minimize music player'}
                title={playerMinimized ? 'Expand' : 'Minimize'}
              >
                {playerMinimized ? (
                  <Maximize2 className="w-3.5 h-3.5" />
                ) : (
                  <Minimize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMusicOn(false);
                  setPlayerMinimized(false);
                }}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Stop background music"
                title="Stop Music"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className={playerMinimized ? 'h-0 overflow-hidden' : 'block'}>
            <iframe
              width="288"
              height="162"
              src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&rel=0&playsinline=1${
                typeof window !== 'undefined'
                  ? `&origin=${encodeURIComponent(window.location.origin)}`
                  : ''
              }`}
              title="Door Bell Background Music"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              className="block w-full aspect-video border-0"
            />
          </div>

          <div className="px-3 py-2 flex items-center justify-between gap-2 bg-[#112240] text-[11px]">
            <span className="text-slate-300 truncate">
              {playerMinimized ? 'Playing in background' : 'Tap play if paused'}
            </span>
            <a
              href={settings.youtubeMusicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#DFC070] hover:text-white whitespace-nowrap shrink-0"
            >
              <span>YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Floating Bottom-Right Stack (Desktop + Tablet; positioned above mobile nav bar) */}
      <div className="fixed bottom-20 md:bottom-6 right-4 z-40 flex flex-col items-end gap-2.5">
        {/* WhatsApp dual-contact popover */}
        {waOpen && (
          <div
            className="w-72 rounded-2xl bg-white text-[#0A1628] shadow-2xl border border-slate-200 p-4 space-y-3"
            role="dialog"
            aria-label="WhatsApp Advisory Contacts"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">Chat on WhatsApp</span>
              <button
                type="button"
                onClick={() => setWaOpen(false)}
                className="p-1 text-slate-400 hover:text-[#0A1628] cursor-pointer"
                aria-label="Close WhatsApp menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Start with our primary advisor or choose the alternate desk if unavailable.
            </p>
            <a
              href={buildWhatsAppUrl(settings.primaryWhatsApp, DEFAULT_WHATSAPP_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#112240]"
            >
              <span>Primary: {settings.primaryPhone}</span>
              <Send className="w-3.5 h-3.5 text-[#DFC070]" />
            </a>
            <a
              href={buildWhatsAppUrl(settings.secondaryWhatsApp, DEFAULT_WHATSAPP_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-300 text-[#0A1628] text-xs font-semibold hover:border-[#C9A24B]"
            >
              <span>Secondary: {settings.secondaryPhone}</span>
              <Send className="w-3.5 h-3.5 text-[#8F6D22]" />
            </a>
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* Music ON/OFF button */}
          {ytId && (
            <button
              type="button"
              onClick={() => {
                setMusicOn((v) => !v);
                setPlayerMinimized(false);
              }}
              className={`h-11 px-3 rounded-full shadow-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                musicOn
                  ? 'bg-[#C9A24B] text-[#0A1628] border-[#C9A24B]'
                  : 'bg-white text-[#0A1628] border-slate-200 hover:border-[#C9A24B]'
              }`}
              aria-label={musicOn ? 'Turn background music off' : 'Turn background music on'}
              aria-pressed={musicOn}
            >
              {musicOn ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
              <span className="sm:hidden">{musicOn ? 'ON' : 'Music'}</span>
              <span className="hidden sm:inline">{musicOn ? 'Music ON' : 'Music OFF'}</span>
            </button>
          )}

          {/* AI Assistant button */}
          <button
            type="button"
            onClick={() => {
              setWaOpen(false);
              setAiOpen((v) => !v);
            }}
            className="h-11 px-3.5 rounded-full bg-[#0A1628] text-white border border-[#C9A24B]/60 shadow-lg hover:bg-[#112240] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            aria-label="Open Property Assistant"
          >
            <Bot className="w-4 h-4 text-[#DFC070]" />
            <span className="hidden sm:inline">Property Assistant</span>
          </button>

          {/* Floating WhatsApp button */}
          <button
            type="button"
            onClick={() => {
              setAiOpen(false);
              setWaOpen((v) => !v);
            }}
            className="w-12 h-12 rounded-full bg-[#1E8E4A] text-white shadow-xl hover:bg-[#187A3F] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            aria-label="WhatsApp Door Bell"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* AI Property Assistant Drawer */}
      {aiOpen && (
        <div
          className="fixed inset-x-4 bottom-36 md:inset-x-auto md:right-6 md:bottom-24 z-50 md:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[65vh]"
          role="dialog"
          aria-modal="false"
          aria-label="Door Bell AI Property Assistant"
        >
          <div className="px-4 py-3.5 bg-[#0A1628] text-white flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold">Door Bell Property Assistant</h3>
              <p className="text-[11px] text-[#DFC070]">Grounded in current catalog listings</p>
            </div>
            <button
              type="button"
              onClick={() => setAiOpen(false)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={scrollRef} className="p-4 space-y-3 overflow-y-auto flex-1 bg-[#F7F8FA]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#0A1628] text-white'
                      : 'bg-white border border-slate-200 text-[#0A1628]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 px-1">Checking catalog details...</div>
            )}
            {aiError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                {aiError}
              </div>
            )}

            {messages.length <= 1 && (
              <div className="pt-2 flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendAssistantMessage(q)}
                    className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-[#C9A24B] cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendAssistantMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about budget, location, sizes..."
              aria-label="Ask the property assistant"
              className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-xs text-[#0A1628]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-10 px-3.5 rounded-lg bg-[#0A1628] text-white hover:bg-[#112240] disabled:opacity-50 cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Bottom Thumb Navigation Bar (respects <= 15% mobile sticky cap combined with compact header) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#0A1628]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center px-1"
      >
        <a
          href="#explore"
          className="flex flex-col items-center justify-center gap-0.5 text-slate-200 hover:text-[#DFC070] min-h-[44px]"
        >
          <Compass className="w-4 h-4" />
          <span className="text-[10px] font-medium">Explore</span>
        </a>
        <a
          href="#locations"
          className="flex flex-col items-center justify-center gap-0.5 text-slate-200 hover:text-[#DFC070] min-h-[44px]"
        >
          <MapPin className="w-4 h-4" />
          <span className="text-[10px] font-medium">Map</span>
        </a>
        <a
          href={buildTelUrl(settings.primaryPhone)}
          className="flex flex-col items-center justify-center gap-0.5 text-slate-200 hover:text-[#DFC070] min-h-[44px]"
        >
          <Phone className="w-4 h-4" />
          <span className="text-[10px] font-medium">Call</span>
        </a>
        <button
          type="button"
          onClick={onJumpEnquiry}
          className="flex flex-col items-center justify-center gap-0.5 text-[#DFC070] min-h-[44px] cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="text-[10px] font-semibold">Enquire</span>
        </button>
      </nav>
    </>
  );
};
